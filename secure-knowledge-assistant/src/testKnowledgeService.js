import assert from 'node:assert/strict';

import { authenticateApiKey } from './auth/apiKeyAuth.js';

import {
  getDocumentSection,
  listSources,
} from './services/knowledgeService.js';

import { pool } from './db/connection.js';

try {
  const employee = authenticateApiKey(process.env.EMPLOYEE_API_KEY);

  const hr = authenticateApiKey(process.env.HR_API_KEY);

  const finance = authenticateApiKey(process.env.FINANCE_API_KEY);

  // Test 1: List sources for all teams

  const users = [employee, hr, finance];

  const summary = [];

  for (const user of users) {
    const sources = await listSources(user);

    const allowed = sources.every(
      (source) => source.team === 'all' || source.team === user.team,
    );

    const expectedCount = user.team === 'employee' ? 5 : 8;

    assert.equal(allowed, true);
    assert.equal(sources.length, expectedCount);

    summary.push({
      team: user.team,
      sources: sources.length,
      accessControl: 'PASS',
    });
  }

  console.log('\nSource listing tests:');
  console.table(summary);

  // Test 2: Public document section

  const publicSection = await getDocumentSection(
    'all-employee-handbook',
    '3.5 Probation',
    employee,
  );

  assert.equal(publicSection.found, true);

  console.log('\nPublic section access: PASS');

  // Find a restricted section for testing.
  // This query is only for internal test setup.

  const { rows } = await pool.query(`
    SELECT doc_id, section
    FROM document_chunks
    WHERE team = 'hr'
      AND is_current = true
    LIMIT 1
  `);

  assert.ok(rows.length > 0);

  const restrictedDoc = rows[0];

  // Test 3: HR accessing HR document

  const authorized = await getDocumentSection(
    restrictedDoc.doc_id,
    restrictedDoc.section,
    hr,
  );

  assert.equal(authorized.found, true);

  console.log('HR accessing HR section: PASS');

  // Test 4: Employee accessing HR document

  const restricted = await getDocumentSection(
    restrictedDoc.doc_id,
    restrictedDoc.section,
    employee,
  );

  assert.equal(restricted.found, false);

  console.log('Employee accessing HR section: PASS');

  // Test 5: Nonexistent document

  const missing = await getDocumentSection(
    'nonexistent-document-xyz',
    'Unknown Section',
    employee,
  );

  // Both responses must be identical

  assert.deepEqual(restricted, missing);

  console.log('Generic not-found response: PASS');

  console.log('\nRestricted response:', restricted);
  console.log('Missing response:', missing);

  console.log('\nAll knowledge service tests passed');
} catch (error) {
  console.error('Test failed:', error.name);
  process.exitCode = 1;
} finally {
  await pool.end();
}
