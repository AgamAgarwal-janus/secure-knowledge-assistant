import { generateAnswer } from './services/answerService.js';

const chunks = [
  {
    title: 'Employee Handbook 2026',
    section: '3.5 Probation',
    version: '4',
    content: `
      New employees start with a probation
      period of 3 months.
      Employees who join as people managers
      have a probation period of 6 months.
    `,
  },
];

async function testAnswer() {
  const tests = [
    {
      question: 'How long is the trial period for new employees?',
      chunks,
    },
    {
      question: 'What is the probation period for people managers?',
      chunks,
    },
    {
      question: "What is the CEO's salary?",
      chunks,
    },
    {
      question: 'What is the annual leave policy?',
      chunks: [],
    },
  ];

  for (const test of tests) {
    const startTime = Date.now();

    const result = await generateAnswer(test.question, test.chunks);

    console.log('\nQuestion:', test.question);
    console.log(JSON.stringify(result, null, 2));

    console.log('Time taken:', (Date.now() - startTime) / 1000, 'seconds');
  }
}

testAnswer();
