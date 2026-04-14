import { createGameRouter } from '../createGameRouter.js';
import { connectionsService } from './connections.service.js';
import { connectionsRepository } from './connections.repository.js';

export const connectionsRouter = createGameRouter(connectionsService, connectionsRepository);
