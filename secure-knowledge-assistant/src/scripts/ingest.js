import path from 'node:path';
import pgvector from 'pgvector';

import { pool } from '../db/connection.js';
import { loadDocuments } from '../retrieval/documentLoader.js';
import { chunkDocument } from '../retrieval/chunker.js';
import { generateEmbedding } from '../retrieval/embeddings.js';

async function ingestDocuments() {
  const directoryPath = path.resolve('../sample_docs');

  const documents = await loadDocuments(directoryPath);
  const chunks = documents.flatMap(chunkDocument);

  console.log('Total documents:', documents.length);
  console.log('Total chunks:', chunks.length);

  if (chunks.length === 0) {
    throw new Error('No chunks found');
  }

  const records = [];

  // Step 1: Generate embeddings
  for (const [index, chunk] of chunks.entries()) {
    const text = [
      chunk.metadata.title,
      chunk.metadata.parentSection,
      chunk.metadata.section,
      chunk.content,
    ]
      .filter(Boolean)
      .join('\n');

    const embedding = await generateEmbedding(text);

    records.push({
      ...chunk,
      embedding,
    });

    console.log(`Processed ${index + 1}/${chunks.length}`);
  }

  // Step 2: Store records in PostgreSQL
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM document_chunks');

    for (const record of records) {
      const { metadata } = record;

      await client.query(
        `INSERT INTO document_chunks (
          chunk_id,
          doc_id,
          title,
          file_name,
          section,
          parent_section,
          content,
          team,
          version,
          document_date,
          status,
          is_current,
          embedding
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13
        )`,
        [
          record.chunkId,
          metadata.doc_id,
          metadata.title,
          metadata.fileName,
          metadata.section,
          metadata.parentSection,
          record.content,
          metadata.team,
          metadata.version,
          metadata.date,
          metadata.status,
          metadata.isCurrent,
          pgvector.toSql(record.embedding),
        ],
      );
    }

    await client.query('COMMIT');

    console.log('Ingestion completed successfully');
    console.log('Total inserted chunks:', records.length);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

try {
  await ingestDocuments();
} catch (error) {
  console.error('Ingestion failed:', error.code || error.name);
  process.exitCode = 1;
} finally {
  await pool.end();
}
