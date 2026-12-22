import { sequelize } from '../models/index.js'
import { seedUsers } from './seedUsers.js'

async function run() {
  await sequelize.authenticate()
  await seedUsers()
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
