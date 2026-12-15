import { retrieveKnowledge } from './services/knowledgeService.js';

async function debugRetrieval() {
  const question = 'What are the company salary bands?';

  const user = {
    team: 'hr',
  };

  const chunks = await retrieveKnowledge(question, user);

  console.log('Question:', question);
  console.log('Team:', user.team);
  console.log('Total retrieved chunks:', chunks.length);

  console.table(
    chunks.map((chunk, index) => ({
      rank: index + 1,
      title: chunk.title,
      section: chunk.section,
      team: chunk.team,
      similarity: chunk.similarity,
      rerankScore: chunk.rerankScore,
      contentLength: chunk.content?.length,
    })),
  );

  console.log(
    'HR salary document retrieved:',
    chunks.some((chunk) => chunk.team === 'hr' && /salary/i.test(chunk.title)),
  );
}

debugRetrieval().catch(console.error);
