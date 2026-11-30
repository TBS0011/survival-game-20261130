// Seeded random numbers (mulberry32). The world, the weather and the
// screenshot scenes all draw from one seed, so the same seed always
// grows the same clearing and the same night.
export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] from `rand`. */
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** Float in [min, max) from `rand`. */
export function randRange(rand, min, max) {
  return min + rand() * (max - min);
}

/** One element of `items`, picked by `rand`. */
export function randPick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
