import dotenv from 'dotenv';

// stdout is reserved for MCP protocol messages
dotenv.config({ quiet: true });

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const { authenticateApiKey } = await import('../auth/apiKeyAuth.js');

const { retrieveKnowledge, listSources, getDocumentSection } =
  await import('../services/knowledgeService.js');

const { withAudit } = await import('../utils/withAudit.js');

const server = new McpServer({
  name: 'secure-knowledge-assistant',
  version: '1.0.0',
});

// Authenticate the configured MCP identity
const user = authenticateApiKey(process.env.MCP_API_KEY);

if (!user) {
  console.error('MCP authentication failed');
  process.exit(1);
}

// Common tool execution wrapper
async function executeTool(tool, query, operation) {
  try {
    const result = await withAudit(
      {
        user,
        tool,
        query,
      },
      operation,
    );

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    console.error(`MCP tool failed: ${tool}`);

    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'Unable to execute tool',
        },
      ],
    };
  }
}

// Tool 1: Search knowledge
server.registerTool(
  'search_knowledge',
  {
    description:
      'Search authorized company knowledge using a natural language question.',
    inputSchema: {
      question: z.string().trim().min(1).max(2000),
    },
  },
  async ({ question }) => {
    return executeTool('search_knowledge', question, () =>
      retrieveKnowledge(question, user),
    );
  },
);

// Tool 2: List accessible sources
server.registerTool(
  'list_sources',
  {
    description:
      'List current company documents accessible to the authenticated user.',
    inputSchema: {},
  },
  async () => {
    return executeTool('list_sources', '', () => listSources(user));
  },
);

// Tool 3: Get document section
server.registerTool(
  'get_document_section',
  {
    description: 'Retrieve an authorized section from a company document.',
    inputSchema: {
      docId: z.string().trim().min(1).max(200),
      section: z.string().trim().min(1).max(500),
    },
  },
  async ({ docId, section }) => {
    return executeTool('get_document_section', `${docId} ${section}`, () =>
      getDocumentSection(docId, section, user),
    );
  },
);

const transport = new StdioServerTransport();

await server.connect(transport);

console.error('Secure Knowledge MCP Server started');
console.error(`Authenticated team: ${user.team}`);
