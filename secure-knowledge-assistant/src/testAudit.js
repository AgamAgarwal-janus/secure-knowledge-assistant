import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

import { authenticateApiKey } from './auth/apiKeyAuth.js';

import {
  listSources,
  getDocumentSection,
} from './services/knowledgeService.js';

import { withAudit } from './utils/withAudit.js';
import { pool } from './db/connection.js';

try {
  const user = authenticateApiKey(process.env.EMPLOYEE_API_KEY);

  assert.ok(user);

  // Test 1: Successful operation

  await withAudit(
    {
      user,
      tool: 'list_sources',
    },
    () => listSources(user),
  );

  // Test 2: Missing document

  await withAudit(
    {
      user,
      tool: 'get_document_section',
      query: 'nonexistent-document',
    },
    () => getDocumentSection('nonexistent-document', 'Unknown Section', user),
  );

  // Test 3: Failed operation

  await assert.rejects(
    () =>
      withAudit(
        {
          user,
          tool: 'search_knowledge',
          query: 'Test error',
        },
        async () => {
          throw new Error('Simulated error');
        },
      ),
    /Simulated error/,
  );

  // Read generated logs

  const content = await fs.readFile('logs/audit.jsonl', 'utf8');

  const entries = content
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));

  const latest = entries.slice(-3);

  assert.deepEqual(
    latest.map((entry) => entry.outcome),
    ['success', 'not_found', 'error'],
  );

  // Verify raw API keys are not logged

  const keys = [
    process.env.EMPLOYEE_API_KEY,
    process.env.HR_API_KEY,
    process.env.FINANCE_API_KEY,
  ];

  for (const key of keys) {
    assert.ok(key);
    assert.equal(content.includes(key), false);
  }

  console.table(
    latest.map((entry) => ({
      team: entry.team,
      tool: entry.tool,
      outcome: entry.outcome,
      durationMs: entry.durationMs,
    })),
  );

  console.log('API key leakage test: PASS');
  console.log('All audit tests passed');
} catch (error) {
  console.error('Audit test failed:', error.name);
  process.exitCode = 1;
} finally {
  await pool.end();
}
