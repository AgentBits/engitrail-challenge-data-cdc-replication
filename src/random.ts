// Seeded randomness for tests, so every run sees the same "random" history.
// Already built: don't change this file.

/** A seeded random number generator (mulberry32): the same seed gives the same numbers. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Shuffles `items` so that no item moves more than `window` places from where it was: the
 * delivery bound the README promises. Returns a new array.
 */
export function shuffleWithin<T>(items: T[], window: number, random: () => number): T[] {
  return items
    .map((item, i) => ({ item, at: i + random() * window }))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.item);
}
