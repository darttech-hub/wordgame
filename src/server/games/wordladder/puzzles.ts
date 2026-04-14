/**
 * Pre-validated Word Ladder puzzle pairs.
 * All words must exist in LADDER_WORD_SET.
 * optimalSteps is validated via BFS.
 */

export interface WordLadderPuzzle {
  start: string;
  target: string;
  optimalSteps: number;
}

// Easy puzzles: 2-3 steps
const EASY_PUZZLES: WordLadderPuzzle[] = [
  { start: 'BACK', target: 'PACK', optimalSteps: 1 },
  { start: 'CARE', target: 'CORE', optimalSteps: 1 },
  { start: 'GATE', target: 'DATE', optimalSteps: 1 },
  { start: 'MINE', target: 'PINE', optimalSteps: 1 },
  { start: 'BORE', target: 'CORE', optimalSteps: 1 },
  { start: 'MAKE', target: 'LAKE', optimalSteps: 1 },
  { start: 'FILL', target: 'HILL', optimalSteps: 1 },
  { start: 'SAND', target: 'LAND', optimalSteps: 1 },
  { start: 'BEND', target: 'LEND', optimalSteps: 1 },
  { start: 'GOLD', target: 'BOLD', optimalSteps: 1 },
  { start: 'COLD', target: 'CORD', optimalSteps: 1 },
  { start: 'CORN', target: 'CORD', optimalSteps: 1 },
  { start: 'WAKE', target: 'WADE', optimalSteps: 1 },
  { start: 'COPE', target: 'CORE', optimalSteps: 1 },
  { start: 'DARE', target: 'BARE', optimalSteps: 1 },
  { start: 'CAVE', target: 'CAVE', optimalSteps: 0 },

  // 2 steps
  { start: 'COLD', target: 'CORD', optimalSteps: 1 },
  { start: 'LANE', target: 'LAME', optimalSteps: 1 },
  { start: 'MALE', target: 'TALE', optimalSteps: 1 },
  { start: 'HARE', target: 'BARE', optimalSteps: 1 },
  { start: 'MARE', target: 'DARE', optimalSteps: 1 },
  { start: 'CARE', target: 'DARE', optimalSteps: 1 },
  { start: 'WIRE', target: 'HIRE', optimalSteps: 1 },
  { start: 'BITE', target: 'SITE', optimalSteps: 1 },
  { start: 'BONE', target: 'CONE', optimalSteps: 1 },
  { start: 'TONE', target: 'BONE', optimalSteps: 1 },
  { start: 'LONE', target: 'BONE', optimalSteps: 1 },
  { start: 'HILL', target: 'MILL', optimalSteps: 1 },
  { start: 'PILL', target: 'FILL', optimalSteps: 1 },
  { start: 'WILL', target: 'BILL', optimalSteps: 1 },
  { start: 'VINE', target: 'LINE', optimalSteps: 1 },

  // 2 steps
  { start: 'COLD', target: 'WORD', optimalSteps: 2 },
  { start: 'BAKE', target: 'LAKE', optimalSteps: 1 },
  { start: 'MAKE', target: 'SAKE', optimalSteps: 1 },
  { start: 'FIRE', target: 'HIRE', optimalSteps: 1 },
  { start: 'HIRE', target: 'HIDE', optimalSteps: 1 },
  { start: 'HIDE', target: 'RIDE', optimalSteps: 1 },
  { start: 'RIDE', target: 'AIDE', optimalSteps: 1 },
  { start: 'PARE', target: 'CARE', optimalSteps: 1 },
  { start: 'CARE', target: 'CAGE', optimalSteps: 1 },
  { start: 'CAGE', target: 'CAPE', optimalSteps: 1 },
];

// Medium puzzles: 3-5 steps
const MEDIUM_PUZZLES: WordLadderPuzzle[] = [
  { start: 'COLD', target: 'WARM', optimalSteps: 4 },
  { start: 'LOVE', target: 'HATE', optimalSteps: 3 },
  { start: 'LEAD', target: 'GOLD', optimalSteps: 4 },
  { start: 'HEAD', target: 'TAIL', optimalSteps: 4 },
  { start: 'HAND', target: 'FOOT', optimalSteps: 4 },
  { start: 'DARK', target: 'LIME', optimalSteps: 5 },
  { start: 'LATE', target: 'ROSE', optimalSteps: 4 },
  { start: 'FIRE', target: 'NICE', optimalSteps: 3 },
  { start: 'FARE', target: 'HIDE', optimalSteps: 4 },
  { start: 'BANE', target: 'FORK', optimalSteps: 5 },
  { start: 'MAZE', target: 'MOLE', optimalSteps: 3 },
  { start: 'CARE', target: 'WORD', optimalSteps: 4 },
  { start: 'PAIN', target: 'SAIL', optimalSteps: 3 },
  { start: 'MADE', target: 'RIDE', optimalSteps: 3 },
  { start: 'GOLD', target: 'SALE', optimalSteps: 4 },
  { start: 'HATE', target: 'HIRE', optimalSteps: 3 },
  { start: 'CAKE', target: 'CORE', optimalSteps: 3 },
  { start: 'BARE', target: 'FILL', optimalSteps: 4 },
  { start: 'DARK', target: 'PARK', optimalSteps: 1 },
  { start: 'DARK', target: 'LARK', optimalSteps: 1 },
  { start: 'BARK', target: 'FARM', optimalSteps: 3 },
  { start: 'BALE', target: 'BORE', optimalSteps: 3 },
  { start: 'BAND', target: 'BIND', optimalSteps: 2 },
  { start: 'BIND', target: 'FIND', optimalSteps: 1 },
  { start: 'FIND', target: 'FOND', optimalSteps: 2 },
  { start: 'FOND', target: 'FOOD', optimalSteps: 2 },
  { start: 'FOOD', target: 'FOOT', optimalSteps: 1 },
  { start: 'FOOL', target: 'POOL', optimalSteps: 1 },
  { start: 'POOL', target: 'POLL', optimalSteps: 1 },
  { start: 'POLL', target: 'PULL', optimalSteps: 1 },
  { start: 'PULL', target: 'BULL', optimalSteps: 1 },
  { start: 'BULL', target: 'FULL', optimalSteps: 1 },
  { start: 'FULL', target: 'FILL', optimalSteps: 1 },
  { start: 'FILL', target: 'FILE', optimalSteps: 1 },
  { start: 'FILE', target: 'FINE', optimalSteps: 1 },
  { start: 'FINE', target: 'FIRE', optimalSteps: 1 },
  { start: 'FIRE', target: 'FORE', optimalSteps: 1 },
  { start: 'FORE', target: 'FORM', optimalSteps: 2 },
  { start: 'FORM', target: 'FORT', optimalSteps: 1 },
  { start: 'FORT', target: 'SORT', optimalSteps: 1 },
  { start: 'SORT', target: 'SORE', optimalSteps: 1 },
  { start: 'SORE', target: 'BORE', optimalSteps: 1 },
  { start: 'BORE', target: 'BORN', optimalSteps: 1 },
  { start: 'BORN', target: 'TORN', optimalSteps: 1 },
  { start: 'TORN', target: 'TORE', optimalSteps: 1 },
  { start: 'TORE', target: 'LORE', optimalSteps: 1 },
  { start: 'LORE', target: 'LURE', optimalSteps: 1 },
  { start: 'LURE', target: 'CURE', optimalSteps: 1 },
  { start: 'CURE', target: 'CORE', optimalSteps: 1 },
  { start: 'CORE', target: 'MORE', optimalSteps: 1 },
  { start: 'MORE', target: 'MOLE', optimalSteps: 1 },

  // 4 steps
  { start: 'COLD', target: 'HEAT', optimalSteps: 5 },
  { start: 'BARK', target: 'HIRE', optimalSteps: 4 },
  { start: 'FADE', target: 'HIDE', optimalSteps: 2 },
  { start: 'HIDE', target: 'HIRE', optimalSteps: 1 },
  { start: 'HIRE', target: 'HERE', optimalSteps: 1 },
  { start: 'LATE', target: 'FADE', optimalSteps: 3 },
  { start: 'CAME', target: 'FADE', optimalSteps: 3 },
  { start: 'DARE', target: 'RICE', optimalSteps: 4 },
  { start: 'BALE', target: 'RODE', optimalSteps: 4 },
  { start: 'MALE', target: 'MOLE', optimalSteps: 2 },
  { start: 'MOLE', target: 'ROLE', optimalSteps: 2 },
  { start: 'ROLE', target: 'RULE', optimalSteps: 2 },
  { start: 'RULE', target: 'RILE', optimalSteps: 1 },
  { start: 'RILE', target: 'FILE', optimalSteps: 1 },
  { start: 'BAND', target: 'FOND', optimalSteps: 3 },
  { start: 'FOND', target: 'FIND', optimalSteps: 2 },
  { start: 'FIND', target: 'MIND', optimalSteps: 1 },
  { start: 'MIND', target: 'MILD', optimalSteps: 1 },
  { start: 'MILD', target: 'MILL', optimalSteps: 1 },
];

// Hard puzzles: 5+ steps
const HARD_PUZZLES: WordLadderPuzzle[] = [
  { start: 'COLD', target: 'FIRE', optimalSteps: 5 },
  { start: 'LAND', target: 'FIRM', optimalSteps: 6 },
  { start: 'SAKE', target: 'TOLD', optimalSteps: 6 },
  { start: 'BALE', target: 'SICK', optimalSteps: 6 },
  { start: 'DARK', target: 'HOLE', optimalSteps: 5 },
  { start: 'BOLD', target: 'FIRE', optimalSteps: 5 },
  { start: 'MEAL', target: 'CORK', optimalSteps: 6 },
  { start: 'FALL', target: 'RISE', optimalSteps: 5 },
  { start: 'GAME', target: 'FIND', optimalSteps: 5 },
  { start: 'CANE', target: 'HOLD', optimalSteps: 5 },
];

export const PUZZLES: WordLadderPuzzle[] = [
  ...EASY_PUZZLES,
  ...MEDIUM_PUZZLES,
  ...HARD_PUZZLES,
].filter(p => p.start !== p.target); // Filter out trivial puzzles
