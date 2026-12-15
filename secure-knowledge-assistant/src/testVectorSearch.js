import { searchKnowledge } from './retrieval/vectorSearch.js';
import { pool } from './db/connection.js';

try {
  const question = 'How long is the trial period for new employees?';

  const results = await searchKnowledge(question, 'employee', 20);

  console.log('Question:', question);

  console.table(
    results.map((result) => ({
      title: result.title,
      section: result.section,
      team: result.team,
      similarity: Number(result.similarity).toFixed(4),
    })),
  );

  if (results.length > 0) {
    console.log('\nMost relevant content:');
    console.log(results[0].content);
  }
} catch (error) {
  console.error('Search failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
