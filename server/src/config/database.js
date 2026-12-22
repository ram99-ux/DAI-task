import { Sequelize } from 'sequelize';
import { env } from './env.js';

export const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  logging: env.db.logging ? console.log : false,
  define: {
    underscored: true,
    freezeTableName: false,
  },
  pool: { max: 10, min: 0, acquire: 30_000, idle: 10_000 },
});

export const connectDatabase = async () => {
  await sequelize.authenticate();
};
