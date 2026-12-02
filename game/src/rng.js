// Golden Hour Garden — seeded randoms, so one seed always plays one garden.
// No Math.random anywhere in the game: every draw comes from this stream,
// in a fixed order, so a staged scene and a replay agree exactly.

/** mulberry32: a small, fast seeded generator with a full 32-bit period. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tiny wrapper around one stream, so call sites read plainly. */
export function createRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    /** A float in [0, 1). */
    float() {
      return next();
    },
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** True with probability p. */
    chance(p) {
      return next() < p;
    },
    /** One element of a non-empty array, uniformly. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
  };
}
