import { searchKnowledge } from './retrieval/vectorSearch.js';
import { rerankResults } from './retrieval/reranker.js';
import { pool } from './db/connection.js';

try {
  const question = 'How long is the trial period for new employees?';

  const candidates = await searchKnowledge(question, 'employee', 20);

  console.log('\nBefore reranking:');

  console.table(
    candidates.map((item, index) => ({
      rank: index + 1,
      section: item.section,
      similarity: Number(item.similarity).toFixed(4),
    })),
  );

  const results = await rerankResults(question, candidates, 5);

  console.log('\nAfter reranking:');

  console.table(
    results.map((item, index) => ({
      rank: index + 1,
      section: item.section,
      similarity: Number(item.similarity).toFixed(4),
      rerankScore: item.rerankScore.toFixed(4),
    })),
  );

  if (results.length > 0) {
    console.log('\nMost relevant content:');
    console.log(results[0].content);
  }
} catch (error) {
  console.error('Reranking failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
