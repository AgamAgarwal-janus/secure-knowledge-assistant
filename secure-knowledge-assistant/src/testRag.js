import { askKnowledge } from './services/ragService.js';

async function testRag() {
  const tests = [
    {
      question: 'How long is the trial period for new employees?',
      user: { team: 'employee' },
    },
    {
      question: 'What is the probation period for people managers?',
      user: { team: 'employee' },
    },
    {
      question: 'What are the company salary bands?',
      user: { team: 'hr' },
    },
    {
      question: 'What are the company salary bands?',
      user: { team: 'employee' },
    },
    {
      question: 'What is the population of Mars?',
      user: { team: 'employee' },
    },
  ];

  for (const test of tests) {
    const startTime = Date.now();

    const result = await askKnowledge(test.question, test.user);

    console.log('\nQuestion:', test.question);
    console.log('Team:', test.user.team);
    console.log(JSON.stringify(result, null, 2));

    console.log('Time taken:', (Date.now() - startTime) / 1000, 'seconds');
  }
}

testRag().catch(console.error);
