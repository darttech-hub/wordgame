import type { LetterboxedSide } from '../../../shared/types.js';

interface LetterboxedPuzzle {
  sides: Record<LetterboxedSide, string[]>;
  solution?: string[];
}

export const PUZZLES: LetterboxedPuzzle[] = [
  { sides: { top: ['A', 'B', 'C'], bottom: ['D', 'E', 'F'], left: ['G', 'H', 'I'], right: ['J', 'K', 'L'] } },
  { sides: { top: ['R', 'O', 'S'], bottom: ['T', 'I', 'N'], left: ['E', 'A', 'L'], right: ['P', 'U', 'G'] } },
  { sides: { top: ['C', 'A', 'T'], bottom: ['D', 'O', 'G'], left: ['H', 'E', 'R'], right: ['W', 'I', 'N'] } },
  { sides: { top: ['B', 'L', 'U'], bottom: ['E', 'S', 'T'], left: ['A', 'R', 'K'], right: ['O', 'W', 'N'] } },
  { sides: { top: ['F', 'I', 'R'], bottom: ['C', 'K', 'S'], left: ['T', 'O', 'N'], right: ['E', 'A', 'M'] } },
  { sides: { top: ['P', 'L', 'A'], bottom: ['N', 'G', 'S'], left: ['T', 'R', 'E'], right: ['D', 'O', 'W'] } },
  { sides: { top: ['Q', 'U', 'I'], bottom: ['C', 'K', 'S'], left: ['T', 'O', 'N'], right: ['E', 'A', 'R'] } },
  { sides: { top: ['V', 'O', 'X'], bottom: ['Z', 'I', 'P'], left: ['H', 'U', 'N'], right: ['T', 'E', 'D'] } },
  { sides: { top: ['M', 'A', 'R'], bottom: ['K', 'E', 'T'], left: ['S', 'H', 'O'], right: ['P', 'I', 'N'] } },
  { sides: { top: ['C', 'L', 'O'], bottom: ['U', 'D', 'S'], left: ['T', 'H', 'A'], right: ['E', 'I', 'R'] } },
  { sides: { top: ['B', 'R', 'I'], bottom: ['G', 'H', 'T'], left: ['S', 'K', 'Y'], right: ['A', 'N', 'D'] } },
  { sides: { top: ['W', 'O', 'R'], bottom: ['L', 'D', 'S'], left: ['P', 'E', 'A'], right: ['C', 'K', 'I'] } },
  { sides: { top: ['T', 'R', 'A'], bottom: ['I', 'N', 'S'], left: ['C', 'O', 'M'], right: ['E', 'D', 'G'] } },
  { sides: { top: ['F', 'L', 'O'], bottom: ['W', 'E', 'R'], left: ['S', 'P', 'A'], right: ['T', 'H', 'I'] } },
  { sides: { top: ['M', 'U', 'S'], bottom: ['I', 'C', 'A'], left: ['L', 'T', 'H'], right: ['E', 'O', 'R'] } },
  { sides: { top: ['G', 'R', 'E'], bottom: ['A', 'T', 'S'], left: ['O', 'N', 'D'], right: ['I', 'V', 'U'] } },
  { sides: { top: ['H', 'A', 'P'], bottom: ['Y', 'D', 'S'], left: ['I', 'G', 'N'], right: ['T', 'U', 'R'] } },
  { sides: { top: ['S', 'T', 'E'], bottom: ['P', 'R', 'O'], left: ['N', 'G', 'A'], right: ['I', 'C', 'K'] } },
  { sides: { top: ['B', 'A', 'L'], bottom: ['C', 'O', 'N'], left: ['Y', 'E', 'S'], right: ['T', 'H', 'R'] } },
  { sides: { top: ['D', 'R', 'A'], bottom: ['W', 'S', 'K'], left: ['I', 'N', 'G'], right: ['T', 'H', 'E'] } },
  { sides: { top: ['C', 'H', 'A'], bottom: ['R', 'T', 'S'], left: ['O', 'N', 'D'], right: ['E', 'I', 'P'] } },
  { sides: { top: ['J', 'U', 'M'], bottom: ['P', 'E', 'D'], left: ['O', 'V', 'R'], right: ['T', 'H', 'A'] } },
  { sides: { top: ['S', 'U', 'N'], bottom: ['L', 'I', 'G'], left: ['T', 'H', 'A'], right: ['R', 'E', 'K'] } },
  { sides: { top: ['W', 'I', 'N'], bottom: ['T', 'E', 'R'], left: ['S', 'P', 'O'], right: ['A', 'K', 'G'] } },
];
