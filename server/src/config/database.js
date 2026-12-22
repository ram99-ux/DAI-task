import { Sequelize } from 'sequelize'
import { env } from './env.js'

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  logging: env.db.logging ? console.log : false,
  dialectOptions: {
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval
  },
  define: {
    underscored: true
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
})

export async function connectDatabase() {
  await sequelize.authenticate()
}
