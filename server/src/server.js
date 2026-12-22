import { env } from './config/env.js'
import { createApp } from './app.js'
import { connectDatabase, sequelize } from './config/database.js'
import { seedAdmin } from './db/seedAdmin.js'
import './models/index.js'

async function start() {
  try {
    await connectDatabase()
    console.info('[db] connected to mysql://' + env.db.host + ':' + env.db.port + '/' + env.db.name)
  } catch (error) {
    console.error('[db] connection failed:', error.message)
    process.exit(1)
  }

  try {
    await seedAdmin()
  } catch (error) {
    console.error('[seed] failed:', error.message)
    console.error('[seed] if the tables are missing, run "npm run db:schema" first')
    process.exit(1)
  }

  const app = createApp()

  const server = app.listen(env.port, function () {
    console.info('[api] listening on http://localhost:' + env.port + ' (' + env.nodeEnv + ')')
    console.info('[api] CORS origin: ' + env.clientOrigin)
  })

  function shutdown(signal) {
    console.info('')
    console.info('[api] ' + signal + ' received, shutting down')

    server.close(async function () {
      await sequelize.close()
      process.exit(0)
    })
  }

  process.on('SIGINT', function () {
    shutdown('SIGINT')
  })

  process.on('SIGTERM', function () {
    shutdown('SIGTERM')
  })
}

start()
