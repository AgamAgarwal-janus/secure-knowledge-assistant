import { Annotation, StateGraph, START, END } from '@langchain/langgraph';
import { rewriteQuery } from '../services/queryRewrite.js';
import { generateAnswer } from '../services/answerService.js';
import { executeMcpTool } from '../mcp/client.js';

const KnowledgeState = Annotation.Root({
  question: Annotation(),

  searchQuery: Annotation(),

  team: Annotation(),

  chunks: Annotation({
    default: () => [],
    reducer: (previous, current) => current,
  }),

  retryCount: Annotation({
    default: () => 0,
    reducer: (previous, current) => current,
  }),

  answer: Annotation({
    default: () => '',
    reducer: (previous, current) => current,
  }),

  citations: Annotation({
    default: () => [],
    reducer: (previous, current) => current,
  }),

  isRelevant: Annotation({
    reducer: (_, value) => value,
    default: () => false,
  }),

  bestRerankScore: Annotation({
    reducer: (_, value) => value,
    default: () => null,
  }),
});

async function initializeNode(state) {
  return {
    searchQuery: state.question,
  };
}

async function retrievalNode(state) {
  const chunks = await executeMcpTool(state.team, 'search_knowledge', {
    question: state.searchQuery,
  });

  if (!Array.isArray(chunks)) {
    throw new Error('Invalid retrieval response');
  }

  return {
    chunks,
  };
}

function evaluateRelevanceNode(state) {
  const threshold = Number(process.env.RELEVANCE_THRESHOLD ?? 0);

  const scores = state.chunks
    .map((chunk) => chunk.rerankScore)
    .filter(Number.isFinite);

  const bestRerankScore = scores.length ? Math.max(...scores) : null;

  const isRelevant = bestRerankScore !== null && bestRerankScore >= threshold;

  return {
    isRelevant,
    bestRerankScore,
  };
}

function routeAfterEvaluation(state) {
  const maxRetries = Number(process.env.MAX_QUERY_RETRIES ?? 1);

  if (state.isRelevant) {
    return 'generate';
  }

  if (state.retryCount < maxRetries) {
    return 'rewrite';
  }

  return 'refuse';
}

async function generateAnswerNode(state) {
  console.log('Route selected: Generate Answer');

  const threshold = Number(process.env.RELEVANCE_THRESHOLD ?? 0);

  const relevantChunks = state.chunks.filter(
    (chunk) =>
      Number.isFinite(chunk.rerankScore) && chunk.rerankScore >= threshold,
  );

  console.log('Total chunks:', state.chunks.length);
  console.log('Relevant chunks:', relevantChunks.length);

  const result = await generateAnswer(state.question, relevantChunks);

  return {
    answer: result.answer,
    citations: result.citations,
  };
}

async function rewriteQueryNode(state) {
  const rewrittenQuery = await rewriteQuery(state.question);

  console.log('Original query:', state.question);
  console.log('Rewritten query:', rewrittenQuery);
  console.log('Retry attempt:', state.retryCount + 1);

  return {
    searchQuery: rewrittenQuery,
    retryCount: state.retryCount + 1,
  };
}

function refusalNode() {
  console.log('Route selected: Refuse');

  return {
    answer: "I don't know",
    citations: [],
  };
}

const workflow = new StateGraph(KnowledgeState)
  .addNode('initialize', initializeNode)
  .addNode('retrieve', retrievalNode)
  .addNode('evaluate', evaluateRelevanceNode)
  .addNode('generate', generateAnswerNode)
  .addNode('rewrite', rewriteQueryNode)
  .addNode('refuse', refusalNode)

  .addEdge(START, 'initialize')
  .addEdge('initialize', 'retrieve')
  .addEdge('retrieve', 'evaluate')

  .addConditionalEdges('evaluate', routeAfterEvaluation, {
    generate: 'generate',
    rewrite: 'rewrite',
    refuse: 'refuse',
  })

  .addEdge('rewrite', 'retrieve')
  .addEdge('generate', END)
  .addEdge('refuse', END);

const knowledgeGraph = workflow.compile();

export default knowledgeGraph;
