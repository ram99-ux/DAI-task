import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { env } from '../config/env.js'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const schemaPath = path.join(currentDir, 'schema.sql')

async function run() {
  const sql = await readFile(schemaPath, 'utf8')

  const root = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval
  })

  await root.query(
    'CREATE DATABASE IF NOT EXISTS `' +
      env.db.name +
      '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
  )
  await root.end()

  console.info('[schema] database "' + env.db.name + '" is present')

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    database: env.db.name,
    multipleStatements: true,
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval
  })

  await connection.query(sql)

  const [tables] = await connection.query('SHOW TABLES')
  await connection.end()

  const names = tables.map(function (row) {
    return Object.values(row)[0]
  })
  names.sort()

  console.info('[schema] applied. Tables: ' + names.join(', '))
}

run().catch(function (error) {
  console.error('[schema] failed:', error.message)
  process.exit(1)
})
