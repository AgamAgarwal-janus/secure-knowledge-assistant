import fs from 'node:fs/promises';
import { pool } from './connection.js';

try {
  const schema = await fs.readFile(
    new URL('./schema.sql', import.meta.url),
    'utf-8',
  );

  await pool.query(schema);

  console.log('Database schema created successfully');
} catch (error) {
  console.error('Database initialization failed:', error.message);

  process.exitCode = 1;
} finally {
  await pool.end();
}
