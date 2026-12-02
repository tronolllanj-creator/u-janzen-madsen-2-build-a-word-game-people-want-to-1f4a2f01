// The same seed gives the same game.
export function createRandom(seed) {
  // Coerce any seed to a 32-bit integer first.
  let a = seed | 0;
  return function() {
    let t = a = (a + 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(random, min, max) {
  return min + random() * (max - min);
}

export function pick(random, array) {
  return array[Math.floor(random() * array.length)];
}
