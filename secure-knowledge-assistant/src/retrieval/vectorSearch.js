import pgvector from 'pgvector';

import { pool } from '../db/connection.js';
import { generateEmbedding } from './embeddings.js';

export async function searchKnowledge(question, userTeam, limit = 5) {
  const allowedTeams = ['employee', 'hr', 'finance'];

  if (!allowedTeams.includes(userTeam)) {
    throw new Error('Invalid user team');
  }

  if (typeof question !== 'string' || !question.trim()) {
    throw new Error('Question is required');
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error('Invalid limit');
  }

  const queryEmbedding = await generateEmbedding(question);

  const result = await pool.query(
    `
    SELECT
      chunk_id,
      doc_id,
      title,
      section,
      parent_section,
      content,
      team,
      version,
      document_date,

      1 - (embedding <=> $1::vector) AS similarity

    FROM document_chunks

    WHERE (team = 'all' OR team = $2)
      AND is_current = true

    ORDER BY embedding <=> $1::vector

    LIMIT $3
    `,
    [pgvector.toSql(queryEmbedding), userTeam, limit],
  );

  return result.rows;
}
