import {
  ROUND_SECONDS,
  TARGET_SCORE,
  RACK_SIZE,
  MIN_WORD,
  MAX_TRAY,
  STREAK_WINDOW,
  HEAT_MAX,
  MOLTEN_SECONDS,
  SHUFFLES,
  SWAPS,
  LETTER_VALUES,
  LENGTH_MULT,
  STREAK_MULT,
  KEY_MULT,
  MOLTEN_MULT,
  KEY_LETTERS,
  BAG_COUNTS
} from './config.js';
import { createRandom, pick } from './random.js';
import { isWord, canBuild, findWord } from './words.js';

// Rules only: state in, points out; the renderer draws it.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createGame(seed) {
  let nextId = 1;

  function makeTile(letter) {
    return { letter, id: 't' + (nextId++) };
  }

  function buildBag() {
    const bag = [];
    for (const [letter, count] of Object.entries(BAG_COUNTS)) {
      for (let i = 0; i < count; i++) {
        bag.push(letter);
      }
    }
    return bag;
  }

  const rng = createRandom(seed);
  let bag = buildBag();

  // Shuffle bag
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = bag[i];
    bag[i] = bag[j];
    bag[j] = temp;
  }

  function drawLetter() {
    if (bag.length === 0) {
      bag = buildBag();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const temp = bag[i];
        bag[i] = bag[j];
        bag[j] = temp;
      }
    }
    return bag.pop();
  }

  const game = {
    screen: SCREEN_TITLE,
    seed,
    random: rng,
    bag,
    rack: [],
    tray: [],
    forged: [],
    score: 0,
    target: TARGET_SCORE,
    timeLeft: ROUND_SECONDS,
    elapsed: 0,
    heat: 0,
    moltenUntil: 0,
    streak: 0,
    lastForgeAt: -99,
    shufflesLeft: SHUFFLES,
    swapsLeft: SWAPS,
    selectedId: null,
    message: 'Forge words to melt metal and score points!',
    messageKind: '',
    lastPoints: 0,
    stats: {
      attempts: 0,
      forged: 0,
      bestWord: '',
      bestPoints: 0,
      longest: '',
      keyWords: 0
    },
    keyLetter: 'E',
    over: false,
    won: false,
    version: 1,

    bumpVersion() {
      this.version += 1;
    },

    newRound() {
      this.bag = buildBag();
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        const temp = this.bag[i];
        this.bag[i] = this.bag[j];
        this.bag[j] = temp;
      }
      this.rack = [];
      this.tray = [];
      this.forged = [];
      this.score = 0;
      this.timeLeft = ROUND_SECONDS;
      this.elapsed = 0;
      this.heat = 0;
      this.moltenUntil = 0;
      this.streak = 0;
      this.lastForgeAt = -99;
      this.shufflesLeft = SHUFFLES;
      this.swapsLeft = SWAPS;
      this.selectedId = null;
      this.lastPoints = 0;
      this.stats = {
        attempts: 0,
        forged: 0,
        bestWord: '',
        bestPoints: 0,
        longest: '',
        keyWords: 0
      };
      this.keyLetter = pick(this.random, KEY_LETTERS);
      this.over = false;
      this.won = false;
      this.screen = SCREEN_PLAY;
      this.message = `Round started! Key letter is ${this.keyLetter} (pays x2).`;
      this.messageKind = '';
      this.refillRack();
      this.bumpVersion();
    },

    refillRack() {
      while (this.rack.length < RACK_SIZE) {
        this.rack.push(makeTile(drawLetter()));
      }
      this.ensurePlayable();
      this.bumpVersion();
    },

    // Safety net: a rack with no buildable word stalls the round, because
    // shuffle only reorders tiles. Redraw tiles (vowels first) until a
    // word is buildable. Deterministic: uses the seeded drawLetter.
    ensurePlayable() {
      let guard = 0;
      while (!findWord(this.rack.map(t => t.letter), null) && guard < 40) {
        guard++;
        const vowels = ['A', 'E', 'I', 'O', 'U'];
        let idx = this.rack.findIndex(t => vowels.includes(t.letter));
        if (idx === -1) idx = Math.floor(this.random() * this.rack.length);
        this.rack[idx] = makeTile(drawLetter());
      }
      this.bumpVersion();
    },

    trayWord() {
      return this.tray.map(id => {
        const tile = this.rack.find(t => t.id === id);
        return tile ? tile.letter : '';
      }).join('');
    },

    addLetter(letter) {
      if (this.tray.length >= MAX_TRAY) return false;
      // Find available tile in rack matching letter, not already in tray
      // Rack letters are uppercase but typed words and findWord are lowercase: match either case.
      const tile = this.rack.find(t => t.letter.toLowerCase() === letter.toLowerCase() && !this.tray.includes(t.id));
      if (!tile) return false;
      this.tray.push(tile.id);
      this.selectedId = tile.id;
      this.bumpVersion();
      return true;
    },

    removeLastTray() {
      if (this.tray.length === 0) return false;
      this.tray.pop();
      this.bumpVersion();
      return true;
    },

    clearTray() {
      if (this.tray.length === 0) return;
      this.tray = [];
      this.bumpVersion();
    },

    toggleTile(id) {
      const idx = this.tray.indexOf(id);
      if (idx !== -1) {
        this.tray.splice(idx, 1);
      } else {
        if (this.tray.length >= MAX_TRAY) return;
        const exists = this.rack.some(t => t.id === id);
        if (exists) {
          this.tray.push(id);
        }
      }
      this.selectedId = id;
      this.bumpVersion();
    },

    selectTile(id) {
      this.selectedId = id;
      this.bumpVersion();
    },

    scoreWord(word) {
      let sum = 0;
      for (let i = 0; i < word.length; i++) {
        sum += LETTER_VALUES[word[i]] || 1;
      }
      // LENGTH_MULT is an object keyed by word length, not an array.
      const lenMult = LENGTH_MULT[Math.min(word.length, 8)] || 1;

      const streakIdx = Math.min(this.streak, STREAK_MULT.length - 1);
      const streakMult = STREAK_MULT[streakIdx];

      const hasKey = word.includes(this.keyLetter);
      const keyMult = hasKey ? KEY_MULT : 1;

      const moltenMult = this.isMolten() ? MOLTEN_MULT : 1;

      return Math.round(sum * lenMult * streakMult * keyMult * moltenMult);
    },

    forge() {
      if (this.over) return false;
      this.stats.attempts += 1;
      const word = this.trayWord();

      if (word.length < MIN_WORD) {
        this.message = 'Too short - 3 letters at least.';
        this.messageKind = 'bad';
        this.bumpVersion();
        return false;
      }

      if (!isWord(word)) {
        this.message = 'Not in the forge book.';
        this.messageKind = 'bad';
        this.bumpVersion();
        return false;
      }

      const points = this.scoreWord(word);
      this.score += points;
      this.lastPoints = points;
      const hasKey = word.includes(this.keyLetter);

      this.forged.push({ word, points, key: hasKey });

      this.stats.forged += 1;
      if (points > this.stats.bestPoints) {
        this.stats.bestPoints = points;
        this.stats.bestWord = word;
      }
      if (word.length > this.stats.longest.length) {
        this.stats.longest = word;
      }
      if (hasKey) {
        this.stats.keyWords += 1;
      }

      if (this.elapsed - this.lastForgeAt <= STREAK_WINDOW) {
        this.streak += 1;
      } else {
        this.streak = 0;
      }
      this.lastForgeAt = this.elapsed;

      if (hasKey && this.heat < HEAT_MAX) {
        this.heat += 1;
      }

      if (this.heat >= HEAT_MAX) {
        this.moltenUntil = this.elapsed + MOLTEN_SECONDS;
        this.heat = 0;
        this.message = 'MOLTEN! All words x3 for 10 s!';
      } else {
        let msg = `FORGED! +${points} pts`;
        if (hasKey) msg += ' (key letter x2!)';
        this.message = msg;
      }
      this.messageKind = 'good';

      // Melt used tiles out of rack
      for (const id of this.tray) {
        const idx = this.rack.findIndex(t => t.id === id);
        if (idx !== -1) {
          this.rack.splice(idx, 1);
        }
      }
      this.tray = [];
      this.refillRack();
      this.bumpVersion();
      return true;
    },

    shuffleRack() {
      if (this.shufflesLeft <= 0 || this.tray.length > 0) return false;
      this.shufflesLeft -= 1;
      for (let i = this.rack.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        const temp = this.rack[i];
        this.rack[i] = this.rack[j];
        this.rack[j] = temp;
      }
      this.message = 'Rack shuffled.';
      this.messageKind = '';
      this.bumpVersion();
      return true;
    },

    swapSelected() {
      if (this.swapsLeft <= 0 || !this.selectedId) return false;
      if (this.tray.includes(this.selectedId)) return false;
      const idx = this.rack.findIndex(t => t.id === this.selectedId);
      if (idx === -1) return false;

      this.swapsLeft -= 1;
      this.rack[idx] = makeTile(drawLetter());
      this.message = 'Swapped for a fresh letter.';
      this.messageKind = '';
      this.bumpVersion();
      return true;
    },

    isMolten() {
      return this.elapsed < this.moltenUntil;
    },

    step(dt) {
      if (this.screen !== SCREEN_PLAY) return;
      this.elapsed += dt;
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.endRound();
      }
      if (this.streak > 0 && this.elapsed - this.lastForgeAt > STREAK_WINDOW) {
        this.streak = 0;
        this.bumpVersion();
      }
    },

    endRound() {
      this.over = true;
      this.won = this.score >= this.target;
      this.screen = SCREEN_OVER;
      this.message = this.won ? 'Mastered the forge!' : 'Forge cooled down...';
      this.bumpVersion();
    },

    rating() {
      if (this.score >= 300) return 'GRANDMASTER SMITH';
      if (this.score >= 200) return 'MASTER SMITH';
      if (this.score >= 150) return 'JOURNEYMAN SMITH';
      if (this.score >= 100) return 'APPRENTICE';
      return 'COOLING EMBERS';
    },

    pause() {
      if (this.screen === SCREEN_PLAY) {
        this.screen = SCREEN_PAUSED;
        this.bumpVersion();
      } else if (this.screen === SCREEN_PAUSED) {
        this.screen = SCREEN_PLAY;
        this.bumpVersion();
      }
    },

    resume() {
      if (this.screen === SCREEN_PAUSED) {
        this.screen = SCREEN_PLAY;
        this.bumpVersion();
      }
    }
  };

  return game;
}

export function autoForge(game, needKey) {
  const rackLetters = game.rack.map(t => t.letter);
  const word = findWord(rackLetters, needKey ? game.keyLetter : null);
  if (!word) return null;

  game.clearTray();
  for (let i = 0; i < word.length; i++) {
    const success = game.addLetter(word[i]);
    if (!success) {
      game.clearTray();
      return null;
    }
  }
  const ok = game.forge();
  return ok ? word : null;
}
