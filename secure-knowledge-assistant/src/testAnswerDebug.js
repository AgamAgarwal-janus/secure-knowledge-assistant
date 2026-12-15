import { retrieveKnowledge } from './services/knowledgeService.js';
import { generateAnswer } from './services/answerService.js';

async function debugAnswer() {
  const question = 'What are the company salary bands?';
  const user = { team: 'hr' };

  const chunks = await retrieveKnowledge(question, user);

  const bandStructure = chunks.filter(
    (chunk) => chunk.team === 'hr' && chunk.section === 'Band Structure',
  );

  const confidentiality = chunks.filter(
    (chunk) => chunk.team === 'hr' && chunk.section === 'Confidentiality',
  );

  if (!bandStructure.length || !confidentiality.length) {
    throw new Error('Required test sections not retrieved');
  }

  const tests = [
    {
      name: 'Only Band Structure',
      chunks: bandStructure,
    },
    {
      name: 'Confidentiality + Band Structure',
      chunks: [...confidentiality, ...bandStructure],
    },
    {
      name: 'All retrieved chunks',
      chunks,
    },
  ];

  for (const test of tests) {
    const result = await generateAnswer(question, test.chunks);

    console.log('\nTest:', test.name);
    console.log('Chunks:', test.chunks.length);

    console.log('Refused:', /I don't know/i.test(result.answer));

    console.log('Citations:', result.citations.length);
  }
}

debugAnswer().catch(console.error);
