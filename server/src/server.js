import { env } from './config/env.js';
import { createApp } from './app.js';
import { connectDatabase, sequelize } from './config/database.js';
// Importing the registry once wires up every model association.
import './models/index.js';

const start = async () => {
  try {
    await connectDatabase();
    console.info(`[db] connected to mysql://${env.db.host}:${env.db.port}/${env.db.name}`);
  } catch (error) {
    console.error('[db] connection failed:', error.message);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.info(`[api] listening on http://localhost:${env.port} (${env.nodeEnv})`);
    console.info(`[api] CORS origin: ${env.clientOrigin}`);
  });

  const shutdown = async (signal) => {
    console.info(`\n[api] ${signal} received, shutting down`);
    server.close(async () => {
      await sequelize.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start();
