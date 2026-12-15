import { pool } from './db/connection.js';

try {
  const result = await pool.query(`
    SELECT
      current_database() AS database,
      NOW() AS connected_at
  `);

  console.log('Database connected successfully');

  console.table(result.rows);

  const extension = await pool.query(`
    SELECT extname, extversion
    FROM pg_extension
    WHERE extname = 'vector'
  `);

  console.table(extension.rows);
} catch (error) {
  console.error('Database connection failed:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
