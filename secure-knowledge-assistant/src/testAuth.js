import { authenticateApiKey } from './auth/apiKeyAuth.js';

const testCases = [
  {
    name: 'Employee key',
    key: process.env.EMPLOYEE_API_KEY,
    expected: 'employee',
  },
  {
    name: 'HR key',
    key: process.env.HR_API_KEY,
    expected: 'hr',
  },
  {
    name: 'Finance key',
    key: process.env.FINANCE_API_KEY,
    expected: 'finance',
  },
  {
    name: 'Invalid key',
    key: 'wrong-key',
    expected: null,
  },
  {
    name: 'Missing key',
    key: undefined,
    expected: null,
  },
  {
    name: 'Empty key',
    key: '',
    expected: null,
  },
];

const results = testCases.map((test) => {
  const user = authenticateApiKey(test.key);

  const actual = user?.team ?? null;

  return {
    test: test.name,
    expected: test.expected,
    actual,
    result: actual === test.expected ? 'PASS' : 'FAIL',
  };
});

console.table(results);

if (results.some((item) => item.result === 'FAIL')) {
  process.exitCode = 1;
}
