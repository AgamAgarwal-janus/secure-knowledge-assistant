import 'dotenv/config';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';

import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const allowedTeams = ['employee', 'hr', 'finance'];

export async function createMcpClient(team) {
  if (!allowedTeams.includes(team)) {
    throw new Error('Unauthorized');
  }

  const apiKey = process.env[`${team.toUpperCase()}_API_KEY`];

  if (!apiKey) {
    throw new Error('MCP API key not configured');
  }

  const transport = new StdioClientTransport({
    command: 'node',
    args: ['src/mcp/server.js'],
    env: {
      ...process.env,
      MCP_API_KEY: apiKey,
    },
  });

  const client = new Client({
    name: 'knowledge-graph-client',
    version: '1.0.0',
  });

  try {
    await client.connect(transport);

    return client;
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
}

export async function executeMcpTool(team, toolName, args = {}) {
  const client = await createMcpClient(team);

  try {
    const response = await client.callTool({
      name: toolName,
      arguments: args,
    });

    if (response.isError) {
      throw new Error(`MCP tool failed: ${toolName}`);
    }

    const textContent = response.content.find((item) => item.type === 'text');

    if (!textContent) {
      throw new Error('Invalid MCP response');
    }

    return JSON.parse(textContent.text);
  } finally {
    await client.close();
  }
}
