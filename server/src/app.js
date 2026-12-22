import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiRouter } from './routes/index.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

export const createApp = () => {
  const app = express();

  // Behind a proxy this makes req.ip the real client IP, which the auth
  // rate limiter and captcha verification both depend on.
  app.set('trust proxy', 1);

  app.use(helmet());

  // Section 4.2: CORS for the frontend origin only, with credentials so the
  // browser will attach the httpOnly refresh cookie.
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: true, limit: '100kb' }));
  app.use(cookieParser());

  if (!env.isProduction) app.use(morgan('dev'));

  app.use('/api', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
