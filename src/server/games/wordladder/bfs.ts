/**
 * BFS utilities for Word Ladder game
 */

/**
 * Returns true if two words differ by exactly one letter.
 * Words must be the same length.
 */
export function isOneStep(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
    if (diff > 1) return false;
  }
  return diff === 1;
}

/**
 * Returns the number of positions where two words differ.
 */
export function countDiff(a: string, b: string): number {
  if (a.length !== b.length) return Math.max(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) diff++;
  }
  return diff;
}

/**
 * BFS to find the shortest path length between start and target.
 * Returns -1 if no path exists.
 */
export function bfsDistance(start: string, target: string, wordSet: Set<string>): number {
  if (start === target) return 0;
  if (!wordSet.has(start) || !wordSet.has(target)) return -1;

  const queue: [string, number][] = [[start, 0]];
  const visited = new Set<string>([start]);

  while (queue.length > 0) {
    const [word, dist] = queue.shift()!;
    const chars = word.split('');
    const len = word.length;

    for (let i = 0; i < len; i++) {
      const original = chars[i]!;
      for (let c = 65; c <= 90; c++) {
        const letter = String.fromCharCode(c);
        if (letter === original) continue;
        chars[i] = letter;
        const next = chars.join('');
        if (next === target) return dist + 1;
        if (wordSet.has(next) && !visited.has(next)) {
          visited.add(next);
          queue.push([next, dist + 1]);
        }
      }
      chars[i] = original;
    }
  }

  return -1;
}
