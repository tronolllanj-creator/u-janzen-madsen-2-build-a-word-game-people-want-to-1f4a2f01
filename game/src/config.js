// WORD FORGE - Configuration, Palette, Tuning, and Letter Values

// Every tuning number and colour lives here and nowhere else.
export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 150;
export const RACK_SIZE = 10;
export const MIN_WORD = 3;
export const MAX_TRAY = 8;
export const STREAK_WINDOW = 6;
export const HEAT_MAX = 5;
export const MOLTEN_SECONDS = 10;
export const SHUFFLES = 3;
export const SWAPS = 3;

export const PALETTE = {
  backdrop: '#171009',
  panel: '#241a10',
  panelEdge: '#4a3419',
  ember: '#ff7a1a',
  gold: '#ffc93c',
  molten: '#e23b2e',
  steel: '#9aa7b0',
  text: '#f5ead9',
  muted: '#b09a7a',
  tile: '#2e2113',
  tileEdge: '#5a4226',
  tileUsed: '#1a120a',
  good: '#59d867',
  bad: '#e05a4e'
};

export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4,
  I: 1, J: 8, K: 5, L: 1, M: 3, N: 1, O: 1, P: 3,
  Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10
};

export const LENGTH_MULT = {
  3: 1,
  4: 1.5,
  5: 2,
  6: 2.5,
  7: 3,
  8: 3
};

export const STREAK_MULT = [1, 1.25, 1.5, 1.75, 2, 2.5];
export const KEY_MULT = 2;
export const MOLTEN_MULT = 3;
export const KEY_LETTERS = ['E', 'A', 'R', 'T', 'S', 'N'];

export const BAG_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2,
  I: 9, J: 1, K: 1, L: 4, M: 2, N: 6, O: 8, P: 2,
  Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1,
  Y: 2, Z: 1
};

export const BEST_KEY = 'word-forge.best';
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
