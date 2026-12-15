import { generateEmbedding } from './retrieval/embeddings.js';

const text = 'New employees have a probation period';

const embedding = await generateEmbedding(text);

console.log('Text:', text);

console.log('Dimensions:', embedding.length);

console.log('First 10 values:', embedding.slice(0, 10));
