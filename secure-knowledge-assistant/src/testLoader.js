import { loadDocuments } from './retrieval/documentLoader.js';
import path from 'node:path';

const directoryPath = path.resolve('../sample_docs');

const documents = await loadDocuments(directoryPath);

console.log('Total documents:', documents.length);

console.table(
  documents.map((doc) => ({
    fileName: doc.fileName,
    team: doc.metadata.team,
    version: doc.metadata.version,
    status: doc.metadata.status,
    contentLength: doc.content.length,
  })),
);
