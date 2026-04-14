// Mini Crossword Puzzles
// 5×5 격자, '#' = 블랙 칸, 'A'-'Z' = 정답 글자

export interface CrosswordPuzzle {
  id: string;
  difficulty: 'easy' | 'medium';
  grid: string[][];
  clues: {
    across: Array<{ number: number; clue: string; row: number; col: number }>;
    down: Array<{ number: number; clue: string; row: number; col: number }>;
  };
}

export const PUZZLES: CrosswordPuzzle[] = [
  // ── EASY 퍼즐 10개 ──────────────────────────────────────────────────────

  // Puzzle 1: CRANE / APPLE
  {
    id: 'puzzle-001',
    difficulty: 'easy',
    grid: [
      ['C', 'R', 'A', 'N', 'E'],
      ['R', '#', 'P', '#', 'A'],
      ['A', 'P', 'P', 'L', 'E'],
      ['B', '#', 'L', '#', 'G'],
      ['#', '#', 'E', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Tall wading bird', row: 0, col: 0 },
        { number: 3, clue: 'Red or green fruit', row: 2, col: 0 },
      ],
      down: [
        { number: 1, clue: 'Grabbed', row: 0, col: 0 },
        { number: 2, clue: 'To put on or use', row: 0, col: 2 },
        { number: 4, clue: 'Teenager\'s age word', row: 0, col: 4 },
      ],
    },
  },

  // Puzzle 2: BREAD / FLAME
  {
    id: 'puzzle-002',
    difficulty: 'easy',
    grid: [
      ['B', 'R', 'E', 'A', 'D'],
      ['#', 'O', '#', 'I', '#'],
      ['F', 'L', 'A', 'M', 'E'],
      ['#', 'L', '#', '#', '#'],
      ['#', '#', '#', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Baked loaf food', row: 0, col: 0 },
        { number: 3, clue: 'Fire tongue', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Cylinder shape', row: 0, col: 1 },
        { number: 4, clue: 'Shooting star wish', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 3: PLANT / TIGER
  {
    id: 'puzzle-003',
    difficulty: 'easy',
    grid: [
      ['P', 'L', 'A', 'N', 'T'],
      ['#', 'I', '#', '#', 'I'],
      ['#', 'G', '#', '#', 'G'],
      ['#', 'H', '#', '#', 'E'],
      ['#', 'T', '#', '#', 'R'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Green growing thing', row: 0, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Bright illumination', row: 0, col: 1 },
        { number: 3, clue: 'Striped big cat', row: 0, col: 4 },
      ],
    },
  },

  // Puzzle 4: STORM / BRAVE
  {
    id: 'puzzle-004',
    difficulty: 'easy',
    grid: [
      ['S', 'T', 'O', 'R', 'M'],
      ['#', 'R', '#', 'O', '#'],
      ['#', 'A', '#', 'S', '#'],
      ['#', 'P', '#', 'E', '#'],
      ['B', 'S', 'A', 'V', 'E'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Thunder and lightning event', row: 0, col: 0 },
        { number: 3, clue: 'Rescue from danger', row: 4, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Leg joint', row: 0, col: 1 },
        { number: 4, clue: 'Pink flower', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 5: CHESS / QUEEN
  {
    id: 'puzzle-005',
    difficulty: 'easy',
    grid: [
      ['C', 'H', 'E', 'S', 'S'],
      ['#', '#', 'L', '#', '#'],
      ['Q', 'U', 'E', 'E', 'N'],
      ['#', '#', 'C', '#', '#'],
      ['#', '#', 'T', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Board game with kings', row: 0, col: 0 },
        { number: 3, clue: 'Royal female ruler', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Choose someone', row: 0, col: 2 },
      ],
    },
  },

  // Puzzle 6: RIVER / STONE
  {
    id: 'puzzle-006',
    difficulty: 'easy',
    grid: [
      ['R', 'I', 'V', 'E', 'R'],
      ['#', 'C', '#', 'A', '#'],
      ['S', 'T', 'O', 'N', 'E'],
      ['#', 'H', '#', '#', '#'],
      ['#', '#', '#', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Flowing water body', row: 0, col: 0 },
        { number: 3, clue: 'Small rock', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Frozen water', row: 0, col: 1 },
        { number: 4, clue: 'Angry', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 7: BEACH / CRANE
  {
    id: 'puzzle-007',
    difficulty: 'easy',
    grid: [
      ['B', 'E', 'A', 'C', 'H'],
      ['#', 'L', '#', 'A', '#'],
      ['#', 'S', '#', 'R', '#'],
      ['#', 'E', '#', 'G', '#'],
      ['#', '#', '#', 'O', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Sandy shore', row: 0, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Lift vehicle or wading bird', row: 0, col: 1 },
        { number: 3, clue: 'Automobile', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 8: GHOST / NIGHT
  {
    id: 'puzzle-008',
    difficulty: 'easy',
    grid: [
      ['G', 'H', 'O', 'S', 'T'],
      ['#', '#', 'R', '#', 'R'],
      ['N', 'I', 'G', 'H', 'T'],
      ['#', '#', 'A', '#', 'H'],
      ['#', '#', 'N', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Halloween spirit', row: 0, col: 0 },
        { number: 3, clue: 'Darkness time', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Organ that produces fruit', row: 0, col: 2 },
        { number: 4, clue: 'Three times', row: 0, col: 4 },
      ],
    },
  },

  // Puzzle 9: FLOCK / SHEEP
  {
    id: 'puzzle-009',
    difficulty: 'easy',
    grid: [
      ['F', 'L', 'O', 'C', 'K'],
      ['#', 'A', '#', '#', '#'],
      ['S', 'H', 'E', 'E', 'P'],
      ['#', 'B', '#', 'L', '#'],
      ['#', '#', '#', 'S', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Group of birds', row: 0, col: 0 },
        { number: 3, clue: 'Wool animal', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Work', row: 0, col: 1 },
        { number: 4, clue: 'Flexible, bendy', row: 2, col: 3 },
      ],
    },
  },

  // Puzzle 10: CLOCK / TOWER
  {
    id: 'puzzle-010',
    difficulty: 'easy',
    grid: [
      ['C', 'L', 'O', 'C', 'K'],
      ['#', 'O', '#', 'A', '#'],
      ['T', 'O', 'W', 'E', 'R'],
      ['#', 'N', '#', '#', '#'],
      ['#', '#', '#', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Tells the time', row: 0, col: 0 },
        { number: 3, clue: 'Tall structure', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Solitary, single', row: 0, col: 1 },
        { number: 4, clue: 'Tin or soda container', row: 0, col: 3 },
      ],
    },
  },

  // ── MEDIUM 퍼즐 10개 ─────────────────────────────────────────────────────

  // Puzzle 11: GLOBE / ORBIT
  {
    id: 'puzzle-011',
    difficulty: 'medium',
    grid: [
      ['G', 'L', 'O', 'B', 'E'],
      ['R', '#', 'C', '#', 'R'],
      ['O', 'R', 'B', 'I', 'T'],
      ['A', '#', 'E', '#', '#'],
      ['N', '#', 'A', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Spherical world map', row: 0, col: 0 },
        { number: 3, clue: 'Circular path around a planet', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Frog sound', row: 0, col: 0 },
        { number: 4, clue: 'Underwater creature', row: 0, col: 2 },
        { number: 5, clue: 'Slip and fall', row: 0, col: 4 },
      ],
    },
  },

  // Puzzle 12: PHONE / DIGIT
  {
    id: 'puzzle-012',
    difficulty: 'medium',
    grid: [
      ['P', 'H', 'O', 'N', 'E'],
      ['#', 'A', '#', 'O', '#'],
      ['D', 'I', 'G', 'I', 'T'],
      ['#', 'R', '#', 'S', '#'],
      ['#', '#', '#', 'E', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Calling device', row: 0, col: 0 },
        { number: 3, clue: 'Finger or number', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Head covering', row: 0, col: 1 },
        { number: 4, clue: 'Evening meal', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 13: FLAME / EMBER
  {
    id: 'puzzle-013',
    difficulty: 'medium',
    grid: [
      ['F', 'L', 'A', 'M', 'E'],
      ['#', 'E', '#', 'O', '#'],
      ['E', 'M', 'B', 'E', 'R'],
      ['#', 'O', '#', 'S', '#'],
      ['#', 'N', '#', 'S', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Burning fire tongue', row: 0, col: 0 },
        { number: 3, clue: 'Glowing fire coal', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Citrus fruit', row: 0, col: 1 },
        { number: 4, clue: 'Sunday church service', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 14: SPACE / ORBIT
  {
    id: 'puzzle-014',
    difficulty: 'medium',
    grid: [
      ['S', 'P', 'A', 'C', 'E'],
      ['T', '#', 'R', '#', 'A'],
      ['A', 'R', 'E', 'N', 'A'],
      ['R', '#', 'S', '#', 'G'],
      ['#', '#', '#', '#', 'L'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Outer universe', row: 0, col: 0 },
        { number: 3, clue: 'Sports stadium', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Night sky objects', row: 0, col: 0 },
        { number: 4, clue: 'Area or region', row: 0, col: 2 },
        { number: 5, clue: 'Bald bird', row: 0, col: 4 },
      ],
    },
  },

  // Puzzle 15: SOLAR / PANEL
  {
    id: 'puzzle-015',
    difficulty: 'medium',
    grid: [
      ['S', 'O', 'L', 'A', 'R'],
      ['#', 'P', '#', 'P', '#'],
      ['P', 'A', 'N', 'E', 'L'],
      ['#', 'L', '#', '#', 'O'],
      ['#', 'E', '#', '#', 'B'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Relating to the sun', row: 0, col: 0 },
        { number: 3, clue: 'Flat board section', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Fruit skin', row: 0, col: 1 },
        { number: 4, clue: 'Religious leader', row: 0, col: 3 },
        { number: 5, clue: 'Gentle toss underhand', row: 2, col: 4 },
      ],
    },
  },

  // Puzzle 16: MUSIC / CHORD
  {
    id: 'puzzle-016',
    difficulty: 'medium',
    grid: [
      ['M', 'U', 'S', 'I', 'C'],
      ['#', 'N', '#', 'C', '#'],
      ['C', 'H', 'O', 'R', 'D'],
      ['#', 'I', '#', 'E', '#'],
      ['#', 'T', '#', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Sound art form', row: 0, col: 0 },
        { number: 3, clue: 'Musical combination of notes', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Only, just one', row: 0, col: 1 },
        { number: 4, clue: 'Frozen water', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 17: BLAZE / EMBER
  {
    id: 'puzzle-017',
    difficulty: 'medium',
    grid: [
      ['B', 'L', 'A', 'Z', 'E'],
      ['#', 'E', '#', 'E', '#'],
      ['E', 'M', 'B', 'E', 'R'],
      ['#', 'O', '#', 'R', '#'],
      ['#', 'N', '#', 'O', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Roaring fire', row: 0, col: 0 },
        { number: 3, clue: 'Hot coal remnant', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Citrus yellow fruit', row: 0, col: 1 },
        { number: 4, clue: 'Nothing, zilch', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 18: STORM / CLOUD
  {
    id: 'puzzle-018',
    difficulty: 'medium',
    grid: [
      ['S', 'T', 'O', 'R', 'M'],
      ['#', 'W', '#', 'A', '#'],
      ['C', 'L', 'O', 'U', 'D'],
      ['#', 'I', '#', 'N', '#'],
      ['#', 'G', '#', '#', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Weather with lightning', row: 0, col: 0 },
        { number: 3, clue: 'Fluffy sky formation', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Rotating toy', row: 0, col: 1 },
        { number: 4, clue: 'Circular track for running', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 19: DRINK / STRAW
  {
    id: 'puzzle-019',
    difficulty: 'medium',
    grid: [
      ['D', 'R', 'I', 'N', 'K'],
      ['#', 'E', '#', 'A', '#'],
      ['S', 'T', 'R', 'A', 'W'],
      ['#', 'A', '#', 'I', '#'],
      ['#', 'D', '#', 'L', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Consume liquid', row: 0, col: 0 },
        { number: 3, clue: 'Drinking tube', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Skim words', row: 0, col: 1 },
        { number: 4, clue: 'Finger and toe growth', row: 0, col: 3 },
      ],
    },
  },

  // Puzzle 20: PRIZE / MONEY
  {
    id: 'puzzle-020',
    difficulty: 'medium',
    grid: [
      ['P', 'R', 'I', 'Z', 'E'],
      ['#', 'O', '#', 'E', '#'],
      ['M', 'O', 'N', 'E', 'Y'],
      ['#', 'F', '#', 'A', '#'],
      ['#', '#', '#', 'L', '#'],
    ],
    clues: {
      across: [
        { number: 1, clue: 'Award for winning', row: 0, col: 0 },
        { number: 3, clue: 'Currency for buying', row: 2, col: 0 },
      ],
      down: [
        { number: 2, clue: 'Ceiling of a room', row: 0, col: 1 },
        { number: 4, clue: 'Real, authentic', row: 0, col: 3 },
      ],
    },
  },
];
