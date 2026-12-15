import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const logDirectory = path.resolve('logs');

const logFile = path.join(logDirectory, 'audit.jsonl');

const allowedTeams = ['employee', 'hr', 'finance'];

const allowedTools = [
  'search_knowledge',
  'get_document_section',
  'list_sources',
  'ask',
  'authentication',
];

const allowedOutcomes = [
  'success',
  'not_found',
  'unauthorized',
  'invalid_input',
  'refused',
  'error',
];

export async function logAudit({
  team,
  tool,
  query = '',
  outcome,
  durationMs = 0,
}) {
  const queryText = typeof query === 'string' ? query : '';

  const entry = {
    timestamp: new Date().toISOString(),

    team: allowedTeams.includes(team) ? team : 'unknown',

    tool: allowedTools.includes(tool) ? tool : 'unknown',

    query: {
      hash: createHash('sha256').update(queryText).digest('hex'),

      length: queryText.length,
    },

    outcome: allowedOutcomes.includes(outcome) ? outcome : 'error',

    durationMs: Number.isFinite(durationMs) ? Math.max(0, durationMs) : 0,
  };

  await fs.mkdir(logDirectory, {
    recursive: true,
    mode: 0o700,
  });

  await fs.appendFile(logFile, JSON.stringify(entry) + '\n', {
    encoding: 'utf8',
    mode: 0o600,
  });
}
