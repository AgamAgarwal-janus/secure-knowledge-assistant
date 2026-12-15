import path from 'node:path';
import { loadDocuments } from './retrieval/documentLoader.js';
import { chunkDocument } from './retrieval/chunker.js';

const directoryPath = path.resolve('../sample_docs');

const documents = await loadDocuments(directoryPath);

const chunks = documents.flatMap(chunkDocument);

console.log('Total documents:', documents.length);
console.log('Total chunks:', chunks.length);

console.table(
  documents.map((doc) => ({
    document: doc.fileName,
    chunks: chunkDocument(doc).length,
  })),
);

const sampleChunk = chunks.find(
  (chunk) =>
    chunk.metadata.doc_id === 'all-employee-handbook' &&
    chunk.metadata.section === '3.5 Probation',
);

console.log('Sample public-access chunk:');
console.log(JSON.stringify(sampleChunk, null, 2));
