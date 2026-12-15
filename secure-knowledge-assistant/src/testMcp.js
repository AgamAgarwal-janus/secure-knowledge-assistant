import 'dotenv/config';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';

import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

async function testMcp() {
  const transport = new StdioClientTransport({
    command: 'node',
    args: ['src/mcp/server.js'],
    env: {
      ...process.env,
    },
  });

  const client = new Client({
    name: 'knowledge-test-client',
    version: '1.0.0',
  });

  try {
    await client.connect(transport);

    console.log('MCP connection successful');

    // Discover tools
    const result = await client.listTools();

    console.log('\nAvailable MCP Tools:');

    console.table(
      result.tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
      })),
    );

    // Execute list_sources
    const response = await client.callTool({
      name: 'list_sources',
      arguments: {},
    });

    if (response.isError) {
      throw new Error('list_sources failed');
    }

    const sources = JSON.parse(response.content[0].text);

    console.log('\nAccessible Sources:');

    console.table(
      sources.map((source) => ({
        docId: source.doc_id,
        title: source.title,
        team: source.team,
        version: source.version,
      })),
    );

    const accessControlPassed = sources.every(
      (source) => source.team === 'all' || source.team === 'employee',
    );

    console.log('\nAccess control:', accessControlPassed ? 'PASS' : 'FAIL');

    console.log('Total sources:', sources.length);

    const searchResult = await client.callTool({
      name: 'search_knowledge',
      arguments: {
        question: 'What is the probation period for new employees?',
      },
    });

    if (searchResult.isError) {
      throw new Error('search_knowledge failed');
    }

    console.log('\nSearch Knowledge Result:');

    const chunks = JSON.parse(searchResult.content[0].text);

    console.table(
      chunks.map((chunk, index) => ({
        rank: index + 1,
        title: chunk.title,
        section: chunk.section,
        team: chunk.team,
        similarity: chunk.similarity,
        rerankScore: chunk.rerankScore,
      })),
    );

    console.log('Retrieved chunks:', chunks.length);

    const searchAccessPassed = chunks.every(
      (chunk) => chunk.team === 'all' || chunk.team === 'employee',
    );

    console.log('Search access control:', searchAccessPassed ? 'PASS' : 'FAIL');

    // Test get_document_section
    const sectionResult = await client.callTool({
      name: 'get_document_section',
      arguments: {
        docId: 'all-employee-handbook',
        section: '3.5 Probation',
      },
    });

    if (sectionResult.isError) {
      throw new Error('get_document_section failed');
    }

    const sectionData = JSON.parse(sectionResult.content[0].text);

    console.log('\nDocument Section Result:');

    console.log(JSON.stringify(sectionData, null, 2));

    console.log(
      'Document section test:',
      sectionData.found === true ? 'PASS' : 'FAIL',
    );
  } finally {
    await client.close();
  }
}

testMcp().catch(console.error);
