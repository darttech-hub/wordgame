import { createGameRouter } from '../createGameRouter.js';
import { wordleService } from './wordle.service.js';
import { wordleRepository } from './wordle.repository.js';

export const wordleRouter = createGameRouter(wordleService, wordleRepository);
