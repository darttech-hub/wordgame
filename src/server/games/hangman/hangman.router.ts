import { createGameRouter } from '../createGameRouter.js';
import { hangmanService } from './hangman.service.js';
import { hangmanRepository } from './hangman.repository.js';

export const hangmanRouter = createGameRouter(hangmanService, hangmanRepository);
