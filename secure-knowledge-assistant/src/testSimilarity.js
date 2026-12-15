import { generateEmbedding } from './retrieval/embeddings.js';
import { cosineSimilarity } from './retrieval/similarity.js';

const question = 'How long is the trial period for new employees?';

const documents = [
  'New employees have a probation period of 3 months.',

  'Employees receive 24 days of annual leave.',

  'All employees must reset their passwords regularly.',

  'New joiners are evaluated during their initial employment period.',

  'The company reimburses travel expenses.',
];

const queryEmbedding = await generateEmbedding(question);

const results = [];

for (const document of documents) {
  const embedding = await generateEmbedding(document);

  const score = cosineSimilarity(queryEmbedding, embedding);

  results.push({
    document,
    score,
  });
}

results.sort((a, b) => b.score - a.score);

console.log('Question:', question);

console.table(results);
