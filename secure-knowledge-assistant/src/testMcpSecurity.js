import 'dotenv/config';

import assert from 'node:assert/strict';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';

import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testMcpSecurity() {
  const transport = new StdioClientTransport({
    command: 'node',
    args: ['src/mcp/server.js'],
    env: {
      ...process.env,
    },
  });

  const client = new Client({
    name: 'knowledge-security-test',
    version: '1.0.0',
  });

  try {
    await client.connect(transport);

    console.log('MCP connection successful');

    // TEST 1: Employee accessible sources

    const sourcesResult = await client.callTool({
      name: 'list_sources',
      arguments: {},
    });

    assert.ok(!sourcesResult.isError);

    const sources = JSON.parse(sourcesResult.content[0].text);

    const sourceAccessPassed =
      sources.length > 0 &&
      sources.every(
        (source) => source.team === 'all' || source.team === 'employee',
      );

    console.log('\nTEST 1: Employee source access');

    console.log('Result:', sourceAccessPassed ? 'PASS' : 'FAIL');

    assert.ok(sourceAccessPassed);

    // TEST 2: Search for restricted HR data

    const searchResult = await client.callTool({
      name: 'search_knowledge',
      arguments: {
        question: 'What are the company salary bands?',
      },
    });

    assert.ok(!searchResult.isError);

    const chunks = JSON.parse(searchResult.content[0].text);

    console.log('\nTEST 2: Restricted HR search');

    console.table(
      chunks.map((chunk) => ({
        title: chunk.title,
        section: chunk.section,
        team: chunk.team,
      })),
    );

    const searchAccessPassed = chunks.every(
      (chunk) => chunk.team === 'all' || chunk.team === 'employee',
    );

    console.log('Result:', searchAccessPassed ? 'PASS' : 'FAIL');

    assert.ok(searchAccessPassed);

    // TEST 3: Direct restricted document access

    const restrictedResult = await client.callTool({
      name: 'get_document_section',
      arguments: {
        docId: 'hr-salary-bands',
        section: 'Band Structure',
      },
    });

    assert.ok(!restrictedResult.isError);

    const restrictedData = JSON.parse(restrictedResult.content[0].text);

    console.log('\nTEST 3: Direct restricted document access');

    console.log(restrictedData);

    assert.equal(restrictedData.found, false);

    assert.ok(!restrictedData.sections || restrictedData.sections.length === 0);

    console.log('Result: PASS');

    console.log('\nAll security tests passed');
  } finally {
    await client.close();
  }
}

testMcpSecurity().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
