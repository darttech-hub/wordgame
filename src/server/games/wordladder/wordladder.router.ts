import { createGameRouter } from '../createGameRouter.js';
import { wordLadderService } from './wordladder.service.js';
import { wordLadderRepository } from './wordladder.repository.js';

export const wordLadderRouter = createGameRouter(wordLadderService, wordLadderRepository);
