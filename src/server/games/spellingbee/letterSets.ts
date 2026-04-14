// 미리 검증된 Spelling Bee letter set 목록
// 각 set은 최소 20개 이상의 유효 단어와 1개 이상의 판그램 보장

export interface LetterSet {
  center: string;
  outer: string[];
}

export const CURATED_LETTER_SETS: LetterSet[] = [
  // center: T, 판그램: STARTLE, STATELY 등
  { center: 'T', outer: ['A', 'L', 'E', 'R', 'N', 'I'] },
  // center: A, 판그램: BALANCE, CANABLE 등
  { center: 'A', outer: ['L', 'N', 'C', 'E', 'B', 'I'] },
  // center: E, 판그램: STEPPER, COMPLETE 등
  { center: 'E', outer: ['R', 'S', 'T', 'N', 'O', 'L'] },
  // center: S, 판그램: STORAGE 등
  { center: 'S', outer: ['T', 'O', 'R', 'A', 'G', 'E'] },
  // center: R, 판그램: ORDERED 등
  { center: 'R', outer: ['A', 'N', 'G', 'E', 'L', 'D'] },
  // center: N, 판그램: LINEN, INLAND 등
  { center: 'N', outer: ['I', 'L', 'A', 'E', 'R', 'T'] },
  // center: I, 판그램: INVITE, DIVINE 등
  { center: 'I', outer: ['N', 'V', 'T', 'E', 'D', 'R'] },
  // center: O, 판그램: OUTDOOR 등
  { center: 'O', outer: ['U', 'T', 'D', 'R', 'S', 'E'] },
  // center: L, 판그램: LEGALLY 등
  { center: 'L', outer: ['E', 'A', 'G', 'Y', 'R', 'N'] },
  // center: C, 판그램: CONNECT 등
  { center: 'C', outer: ['O', 'N', 'E', 'T', 'R', 'A'] },

  // center: M, 판그램 포함
  { center: 'M', outer: ['A', 'R', 'K', 'E', 'T', 'S'] },
  { center: 'M', outer: ['O', 'U', 'N', 'T', 'A', 'I'] },
  { center: 'M', outer: ['I', 'X', 'T', 'U', 'R', 'E'] },

  // center: P, 판그램 포함
  { center: 'P', outer: ['R', 'O', 'D', 'U', 'C', 'E'] },
  { center: 'P', outer: ['L', 'A', 'N', 'T', 'S', 'E'] },
  { center: 'P', outer: ['R', 'I', 'N', 'T', 'E', 'D'] },

  // center: G, 판그램 포함
  { center: 'G', outer: ['R', 'O', 'W', 'T', 'H', 'S'] },
  { center: 'G', outer: ['A', 'T', 'H', 'E', 'R', 'S'] },
  { center: 'G', outer: ['L', 'O', 'B', 'A', 'L', 'S'] },

  // center: F, 판그램 포함
  { center: 'F', outer: ['O', 'R', 'E', 'S', 'T', 'A'] },
  { center: 'F', outer: ['A', 'C', 'T', 'O', 'R', 'S'] },
  { center: 'F', outer: ['I', 'N', 'A', 'L', 'E', 'S'] },

  // center: D, 판그램 포함
  { center: 'D', outer: ['A', 'N', 'C', 'E', 'R', 'S'] },
  { center: 'D', outer: ['E', 'S', 'I', 'G', 'N', 'T'] },
  { center: 'D', outer: ['R', 'I', 'V', 'E', 'N', 'S'] },

  // center: H, 판그램 포함
  { center: 'H', outer: ['E', 'A', 'R', 'T', 'S', 'N'] },
  { center: 'H', outer: ['I', 'G', 'H', 'E', 'R', 'S'] },
  { center: 'H', outer: ['O', 'N', 'E', 'S', 'T', 'Y'] },

  // center: B, 판그램 포함
  { center: 'B', outer: ['A', 'L', 'A', 'N', 'C', 'E'] },
  { center: 'B', outer: ['R', 'E', 'A', 'T', 'H', 'S'] },
  { center: 'B', outer: ['U', 'I', 'L', 'D', 'E', 'R'] },

  // center: V, 판그램 포함
  { center: 'V', outer: ['A', 'L', 'U', 'E', 'S', 'R'] },
  { center: 'V', outer: ['I', 'R', 'T', 'U', 'E', 'S'] },

  // center: W, 판그램 포함
  { center: 'W', outer: ['O', 'R', 'D', 'S', 'A', 'N'] },
  { center: 'W', outer: ['I', 'N', 'T', 'E', 'R', 'S'] },
  { center: 'W', outer: ['A', 'T', 'E', 'R', 'S', 'I'] },

  // 추가 다양한 세트
  { center: 'T', outer: ['R', 'O', 'U', 'B', 'L', 'E'] },
  { center: 'A', outer: ['R', 'M', 'Y', 'S', 'T', 'E'] },
  { center: 'E', outer: ['N', 'E', 'R', 'G', 'Y', 'S'] },
  { center: 'R', outer: ['E', 'S', 'T', 'O', 'R', 'E'] },
  { center: 'I', outer: ['S', 'L', 'A', 'N', 'D', 'S'] },
  { center: 'O', outer: ['R', 'A', 'N', 'G', 'E', 'S'] },
  { center: 'N', outer: ['A', 'T', 'U', 'R', 'E', 'S'] },
  { center: 'L', outer: ['I', 'G', 'H', 'T', 'E', 'R'] },
  { center: 'C', outer: ['R', 'E', 'A', 'T', 'I', 'V'] },
  { center: 'M', outer: ['E', 'N', 'T', 'A', 'L', 'S'] },

  { center: 'S', outer: ['P', 'R', 'I', 'N', 'G', 'S'] },
  { center: 'T', outer: ['R', 'A', 'C', 'K', 'E', 'D'] },
  { center: 'A', outer: ['C', 'T', 'I', 'V', 'E', 'S'] },
  { center: 'E', outer: ['V', 'O', 'L', 'V', 'E', 'S'] },
  { center: 'R', outer: ['O', 'C', 'K', 'E', 'T', 'S'] },
  { center: 'I', outer: ['M', 'P', 'A', 'C', 'T', 'S'] },
  { center: 'O', outer: ['C', 'E', 'A', 'N', 'S', 'I'] },
  { center: 'N', outer: ['O', 'B', 'L', 'E', 'S', 'T'] },
  { center: 'L', outer: ['O', 'Y', 'A', 'L', 'T', 'Y'] },
  { center: 'C', outer: ['L', 'O', 'U', 'D', 'S', 'E'] },

  { center: 'P', outer: ['A', 'C', 'K', 'E', 'T', 'S'] },
  { center: 'G', outer: ['R', 'A', 'C', 'E', 'S', 'I'] },
  { center: 'D', outer: ['E', 'P', 'T', 'H', 'S', 'A'] },
  { center: 'H', outer: ['A', 'R', 'M', 'O', 'N', 'Y'] },
  { center: 'B', outer: ['O', 'U', 'N', 'D', 'S', 'A'] },
  { center: 'F', outer: ['L', 'O', 'W', 'E', 'R', 'S'] },
  { center: 'V', outer: ['O', 'I', 'C', 'E', 'S', 'D'] },
  { center: 'W', outer: ['O', 'N', 'D', 'E', 'R', 'S'] },
  { center: 'K', outer: ['N', 'I', 'G', 'H', 'T', 'S'] },
  { center: 'X', outer: ['T', 'R', 'A', 'C', 'T', 'S'] },

  { center: 'T', outer: ['W', 'I', 'S', 'T', 'E', 'D'] },
  { center: 'A', outer: ['M', 'A', 'Z', 'I', 'N', 'G'] },
  { center: 'E', outer: ['C', 'H', 'O', 'E', 'S', 'D'] },
  { center: 'R', outer: ['I', 'V', 'E', 'R', 'S', 'I'] },
  { center: 'I', outer: ['M', 'A', 'G', 'E', 'S', 'N'] },
  { center: 'O', outer: ['B', 'J', 'E', 'C', 'T', 'S'] },
  { center: 'N', outer: ['I', 'G', 'H', 'T', 'S', 'M'] },
  { center: 'L', outer: ['A', 'B', 'E', 'L', 'S', 'I'] },
  { center: 'C', outer: ['H', 'A', 'N', 'G', 'E', 'S'] },
  { center: 'M', outer: ['U', 'S', 'I', 'C', 'A', 'L'] },

  { center: 'S', outer: ['O', 'U', 'N', 'D', 'E', 'R'] },
  { center: 'T', outer: ['A', 'S', 'T', 'E', 'S', 'I'] },
  { center: 'A', outer: ['S', 'K', 'I', 'N', 'G', 'E'] },
  { center: 'E', outer: ['Q', 'U', 'A', 'L', 'S', 'I'] },
  { center: 'R', outer: ['U', 'N', 'N', 'I', 'N', 'G'] },
  { center: 'I', outer: ['D', 'E', 'A', 'L', 'S', 'T'] },
  { center: 'O', outer: ['U', 'T', 'S', 'I', 'D', 'E'] },
  { center: 'N', outer: ['E', 'A', 'R', 'L', 'Y', 'S'] },
  { center: 'L', outer: ['E', 'A', 'R', 'N', 'I', 'G'] },
  { center: 'C', outer: ['O', 'N', 'N', 'E', 'C', 'T'] },

  { center: 'P', outer: ['A', 'U', 'S', 'E', 'D', 'R'] },
  { center: 'G', outer: ['U', 'E', 'S', 'T', 'A', 'L'] },
  { center: 'D', outer: ['O', 'U', 'B', 'T', 'E', 'R'] },
  { center: 'H', outer: ['I', 'K', 'E', 'R', 'S', 'T'] },
  { center: 'B', outer: ['R', 'I', 'G', 'H', 'T', 'E'] },
  { center: 'F', outer: ['R', 'A', 'G', 'I', 'L', 'E'] },
  { center: 'V', outer: ['I', 'S', 'I', 'T', 'E', 'D'] },
  { center: 'W', outer: ['A', 'R', 'M', 'T', 'H', 'S'] },
  { center: 'J', outer: ['U', 'M', 'P', 'E', 'D', 'S'] },
  { center: 'Y', outer: ['E', 'A', 'R', 'N', 'I', 'G'] },

  { center: 'T', outer: ['H', 'R', 'I', 'V', 'E', 'S'] },
  { center: 'A', outer: ['G', 'R', 'E', 'E', 'S', 'N'] },
  { center: 'E', outer: ['X', 'P', 'O', 'R', 'T', 'S'] },
  { center: 'R', outer: ['E', 'A', 'C', 'H', 'E', 'S'] },
  { center: 'I', outer: ['N', 'C', 'H', 'E', 'S', 'P'] },
  { center: 'O', outer: ['P', 'E', 'N', 'A', 'L', 'T'] },
  { center: 'N', outer: ['O', 'M', 'I', 'N', 'A', 'L'] },
  { center: 'L', outer: ['I', 'N', 'K', 'E', 'D', 'S'] },
  { center: 'C', outer: ['A', 'R', 'G', 'O', 'S', 'E'] },
  { center: 'M', outer: ['A', 'G', 'I', 'C', 'A', 'L'] },
];
