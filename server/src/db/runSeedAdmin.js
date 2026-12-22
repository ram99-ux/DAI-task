import { sequelize } from '../models/index.js'
import { seedAdmin } from './seedAdmin.js'

async function run() {
  await sequelize.authenticate()
  await seedAdmin()
  await sequelize.close()
}

run().catch(async function (error) {
  console.error('[seed] failed:', error.message)

  try {
    await sequelize.close()
  } catch (closeError) {
    console.error('[seed] could not close the database connection')
  }

  process.exit(1)
})
