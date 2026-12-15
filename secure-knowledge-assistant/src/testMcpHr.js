import 'dotenv/config';

import assert from 'node:assert/strict';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';

import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testMcpHr() {
  assert.ok(process.env.HR_API_KEY, 'HR API key missing');

  const transport = new StdioClientTransport({
    command: 'node',
    args: ['src/mcp/server.js'],
    env: {
      ...process.env,
      MCP_API_KEY: process.env.HR_API_KEY,
    },
  });

  const client = new Client({
    name: 'knowledge-hr-test',
    version: '1.0.0',
  });

  try {
    await client.connect(transport);

    console.log('MCP connection successful');

    // TEST 1: HR accessible sources

    const sourcesResult = await client.callTool({
      name: 'list_sources',
      arguments: {},
    });

    assert.ok(!sourcesResult.isError);

    const sources = JSON.parse(sourcesResult.content[0].text);

    console.log('\nTEST 1: HR accessible sources');

    console.table(
      sources.map((source) => ({
        docId: source.doc_id,
        title: source.title,
        team: source.team,
      })),
    );

    assert.ok(
      sources.every((source) => source.team === 'all' || source.team === 'hr'),
    );

    assert.ok(sources.some((source) => source.team === 'hr'));

    console.log('Result: PASS');

    // TEST 2: HR salary bands search

    const searchResult = await client.callTool({
      name: 'search_knowledge',
      arguments: {
        question: 'What are the company salary bands?',
      },
    });

    assert.ok(!searchResult.isError);

    const chunks = JSON.parse(searchResult.content[0].text);

    console.log('\nTEST 2: HR salary bands search');

    console.table(
      chunks.map((chunk) => ({
        title: chunk.title,
        section: chunk.section,
        team: chunk.team,
        rerankScore: chunk.rerankScore,
      })),
    );

    assert.ok(
      chunks.every((chunk) => chunk.team === 'all' || chunk.team === 'hr'),
    );

    assert.ok(
      chunks.some(
        (chunk) => chunk.team === 'hr' && chunk.section === 'Band Structure',
      ),
    );

    console.log('Result: PASS');

    // TEST 3: Direct HR document access

    const salaryDocument = sources.find(
      (source) =>
        source.title === 'Salary Bands and Compensation' &&
        source.team === 'hr',
    );

    assert.ok(salaryDocument, 'Salary document missing');

    const sectionResult = await client.callTool({
      name: 'get_document_section',
      arguments: {
        docId: salaryDocument.doc_id,
        section: 'Band Structure',
      },
    });

    assert.ok(!sectionResult.isError);

    const sectionData = JSON.parse(sectionResult.content[0].text);

    console.log('\nTEST 3: Direct HR document access');

    console.log('Document ID:', salaryDocument.doc_id);
    console.log('Found:', sectionData.found);

    assert.equal(sectionData.found, true);
    assert.ok(sectionData.sections?.length > 0);

    console.log('Result: PASS');

    console.log('\nAll HR security tests passed');
  } finally {
    await client.close();
  }
}

testMcpHr().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
