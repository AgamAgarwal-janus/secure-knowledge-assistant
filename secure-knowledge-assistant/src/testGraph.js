import knowledgeGraph from './graph/knowledgeGraph.js';

async function main() {
  const tests = [
    {
      question: 'How long is the trial period for new employees?',
      team: 'employee',
    },
    {
      question: 'What is the probation period for people managers?',
      team: 'employee',
    },
    {
      question: 'What are the company salary bands?',
      team: 'hr',
    },
    {
      question: 'What are the company salary bands?',
      team: 'employee',
    },
    {
      question: 'What are the company salary bands?',
      team: 'finance',
    },
    {
      question: 'What is the distance between Earth and Mars?',
      team: 'employee',
    },
  ];

  for (const test of tests) {
    console.log('\n----------------------------');
    console.log('Question:', test.question);
    console.log('Team:', test.team);

    const startTime = Date.now();

    const result = await knowledgeGraph.invoke({
      question: test.question,
      team: test.team,
    });

    console.log('Final search query:', result.searchQuery);
    console.log('Retrieved chunks:', result.chunks.length);
    console.log('Best rerank score:', result.bestRerankScore);
    console.log('Is relevant:', result.isRelevant);
    console.log('Retry count:', result.retryCount);

    console.log(
      JSON.stringify(
        {
          answer: result.answer,
          citations: result.citations,
        },
        null,
        2,
      ),
    );

    const allowedTeams =
      test.team === 'employee' ? ['all'] : ['all', test.team];

    const accessControlPassed = result.chunks.every((chunk) =>
      allowedTeams.includes(chunk.team),
    );

    console.log('Access control:', accessControlPassed ? 'PASS' : 'FAIL');

    console.log('Time taken:', (Date.now() - startTime) / 1000, 'seconds');
  }
}

main().catch(console.error);
