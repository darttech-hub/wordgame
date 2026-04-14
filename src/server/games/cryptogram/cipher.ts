function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Generate a random substitution cipher (plain → cipher), no fixed points. */
export function generateCipher(): Record<string, string> {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  let shuffled = shuffle([...alpha]);

  // Fix fixed points by swapping with next
  for (let i = 0; i < alpha.length; i++) {
    if (shuffled[i] === alpha[i]) {
      const j = (i + 1) % alpha.length;
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
  }

  const cipher: Record<string, string> = {};
  alpha.forEach((plain, i) => { cipher[plain] = shuffled[i]!; });
  return cipher;
}

/** Encrypt text: replace A-Z using cipher map, preserve non-alpha. */
export function encrypt(text: string, cipher: Record<string, string>): string {
  return text
    .toUpperCase()
    .split('')
    .map(c => (/[A-Z]/.test(c) ? cipher[c]! : c))
    .join('');
}

/** Invert cipher: cipherLetter → plainLetter */
export function invertCipher(cipher: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(cipher).map(([plain, enc]) => [enc, plain]));
}
