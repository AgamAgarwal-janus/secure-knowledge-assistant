import { pool } from '../db/connection.js';
import { searchKnowledge } from '../retrieval/vectorSearch.js';
import { rerankResults } from '../retrieval/reranker.js';

function validateUser(user) {
  const allowedTeams = ['employee', 'hr', 'finance'];

  if (!user || !allowedTeams.includes(user.team)) {
    throw new Error('Unauthorized');
  }
}

// Tool 1: Search knowledge
export async function retrieveKnowledge(question, user) {
  validateUser(user);

  const candidates = await searchKnowledge(question, user.team, 20);

  return rerankResults(question, candidates, 5);
}

// Tool 2: Get document section
export async function getDocumentSection(docId, section, user) {
  validateUser(user);

  if (
    typeof docId !== 'string' ||
    !docId.trim() ||
    typeof section !== 'string' ||
    !section.trim()
  ) {
    throw new Error('Invalid input');
  }

  const result = await pool.query(
    `
    SELECT
      chunk_id,
      doc_id,
      title,
      section,
      parent_section,
      content,
      version,
      document_date
    FROM document_chunks
    WHERE doc_id = $1
      AND section = $2
      AND (team = 'all' OR team = $3)
      AND is_current = true
    ORDER BY chunk_id
    `,
    [docId, section, user.team],
  );

  if (result.rows.length === 0) {
    return {
      found: false,
      message: 'Not found',
    };
  }

  return {
    found: true,
    sections: result.rows,
  };
}

// Tool 3: List accessible sources
export async function listSources(user) {
  validateUser(user);

  const result = await pool.query(
    `
    SELECT DISTINCT
      doc_id,
      title,
      file_name,
      team,
      version,
      document_date
    FROM document_chunks
    WHERE (team = 'all' OR team = $1)
      AND is_current = true
    ORDER BY title
    `,
    [user.team],
  );

  return result.rows;
}
