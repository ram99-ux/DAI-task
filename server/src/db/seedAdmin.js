/**
 * Section 3.1: seed one admin account on first run.
 *
 *   npm run db:seed
 *
 * Credentials come from SEED_ADMIN_* in .env and are documented in the README.
 * Running this twice is harmless: an existing admin is left untouched.
 */
import { env } from '../config/env.js';
import { sequelize, User } from '../models/index.js';
import { hashPassword, PASSWORD_POLICY, PASSWORD_POLICY_MESSAGE } from '../utils/password.js';

const run = async () => {
  if (!PASSWORD_POLICY.test(env.seedAdmin.password)) {
    throw new Error(`SEED_ADMIN_PASSWORD is invalid. ${PASSWORD_POLICY_MESSAGE}`);
  }

  await sequelize.authenticate();

  const existing = await User.findOne({ where: { email: env.seedAdmin.email } });
  if (existing) {
    console.info(`[seed] admin "${env.seedAdmin.email}" already exists, nothing to do`);
    await sequelize.close();
    return;
  }

  await User.create({
    name: env.seedAdmin.name,
    email: env.seedAdmin.email,
    passwordHash: await hashPassword(env.seedAdmin.password),
    role: 'admin',
    // Pre-verified, so the seeded admin can log in without the registration OTP.
    isVerified: true,
  });

  console.info('[seed] admin created');
  console.info(`       email    : ${env.seedAdmin.email}`);
  console.info(`       password : ${env.seedAdmin.password}`);
  console.info('       (login still requires the two-step email OTP)');

  await sequelize.close();
};

run().catch(async (error) => {
  console.error('[seed] failed:', error.message);
  await sequelize.close().catch(() => {});
  process.exit(1);
});
