import express from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { errorHandler } from './middleware/errorHandler.js';
import { setupRoutes } from './routes.js';

export function createApp() {
  const app = express();

  app.use(corsMiddleware());
  app.use(express.json());

  setupRoutes(app);

  app.use(errorHandler);

  return app;
}
