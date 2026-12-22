/**
 * Creates the database if it is missing and applies src/db/schema.sql.
 *
 *   npm run db:schema
 *
 * This is only a convenience wrapper so the schema can be applied without the
 * mysql client on PATH. The schema itself lives entirely in schema.sql and can
 * be piped straight into mysql, exactly as the README describes.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const schemaPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'schema.sql');

const run = async () => {
  const sql = await readFile(schemaPath, 'utf8');

  // Step 1: create the database, connecting without selecting one.
  const root = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
  });

  await root.query(
    `CREATE DATABASE IF NOT EXISTS \`${env.db.name}\`
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await root.end();
  console.info(`[schema] database "${env.db.name}" is present`);

  // Step 2: apply the schema inside that database.
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    multipleStatements: true,
  });

  await connection.query(sql);

  const [tables] = await connection.query('SHOW TABLES');
  await connection.end();

  const names = tables.map((row) => Object.values(row)[0]).sort();
  console.info(`[schema] applied. Tables: ${names.join(', ')}`);
};

run().catch((error) => {
  console.error('[schema] failed:', error.message);
  process.exit(1);
});
