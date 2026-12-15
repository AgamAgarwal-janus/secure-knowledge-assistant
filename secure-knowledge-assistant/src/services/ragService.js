import { retrieveKnowledge } from './knowledgeService.js';
import { generateAnswer } from './answerService.js';

export async function askKnowledge(question, user) {
  if (!question || !question.trim()) {
    throw new Error('Question is required');
  }

  if (!user || !['employee', 'hr', 'finance'].includes(user.team)) {
    throw new Error('Authentication required');
  }

  // Step 1: Retrieve authorized chunks
  const chunks = await retrieveKnowledge(question, user);

  // Step 2: Generate answer with citations
  const result = await generateAnswer(question, chunks);

  return result;
}
