import { ROUND_SECONDS, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  createGame,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_PAUSED,
  SCREEN_OVER,
  autoForge
} from './game.js';
import {
  ACTION_FORGE,
  ACTION_SHUFFLE,
  ACTION_SWAP,
  ACTION_CLEAR,
  ACTION_PAUSE,
  ACTION_MUTE,
  ACTION_START,
  ACTION_RESTART,
  createInput
} from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const FIXED_STEP = 1 / 60;
const MAX_STEPS_PER_FRAME = 5; // spiral-of-death guard

function readBest() {
  try {
    return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0;
  } catch (e) {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch (e) {}
}

window.onerror = (msg, src, line, col, err) => {
  window.__shotError = String(err && err.stack ? err.stack : (msg || 'Error'));
};

window.addEventListener('unhandledrejection', (e) => {
  window.__shotError = String(e.reason && e.reason.stack ? e.reason.stack : e.reason);
});

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const seed = seedParam !== null ? parseInt(seedParam, 10) || 0 : 7;

const game = createGame(seed);
const render = createRenderer(document);
const audio = createAudio();
let best = readBest();
let input;
let prevScreen = game.screen;

function doForge() {
  const ok = game.forge();
  if (ok) {
    if (game.isMolten()) audio.molten();
    else audio.forge();
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
  } else {
    audio.error();
  }
}

function handleActions(flags) {
  if (!flags) return;
  if (flags & ACTION_START) {
    if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) {
      audio.unlock();
      game.newRound();
    }
  }
  if (flags & ACTION_RESTART) {
    if (game.screen === SCREEN_OVER) {
      audio.unlock();
      game.newRound();
    }
  }
  if (flags & ACTION_PAUSE) {
    game.pause();
  }
  if (flags & ACTION_MUTE) {
    audio.toggleMute();
  }
  if (game.screen === SCREEN_PLAY) {
    if (flags & ACTION_FORGE) {
      doForge();
    }
    if (flags & ACTION_SHUFFLE) {
      if (game.shuffleRack()) audio.shuffle();
      else audio.error();
    }
    if (flags & ACTION_SWAP) {
      if (game.swapSelected()) audio.melt();
      else audio.error();
    }
    if (flags & ACTION_CLEAR) {
      game.clearTray();
    }
  }
}

function runShot(name) {
  try {
    stageShot(name, game);
    render(game, best);
    requestAnimationFrame(() => {
      render(game, best);
      requestAnimationFrame(() => {
        window.__shotReady = true;
      });
    });
  } catch (err) {
    window.__shotError = String(err && err.stack ? err.stack : err);
  }
}

function runGame() {
  input = createInput({
    onLetter: (letter) => {
      audio.unlock();
      if (game.screen === SCREEN_PLAY && game.addLetter(letter)) {
        audio.select();
      }
    },
    onBackspace: () => {
      if (game.screen === SCREEN_PLAY) {
        game.removeLastTray();
      }
    }
  });

  const bindBtn = (id, actionFlag) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => handleActions(actionFlag));
    }
  };

  bindBtn('btn-start', ACTION_START);
  bindBtn('btn-again', ACTION_RESTART);
  bindBtn('btn-forge', ACTION_FORGE);
  bindBtn('btn-shuffle', ACTION_SHUFFLE);
  bindBtn('btn-swap', ACTION_SWAP);
  bindBtn('btn-clear', ACTION_CLEAR);
  bindBtn('btn-mute', ACTION_MUTE);

  const rackEl = document.getElementById('rack');
  if (rackEl) {
    rackEl.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-id]');
      if (!b || game.screen !== SCREEN_PLAY) return;
      audio.unlock();
      game.toggleTile(b.dataset.id);
      audio.select();
    });
  }

  const pauseScreenEl = document.querySelector('.screen-pause') || document.getElementById('screen-pause');
  if (pauseScreenEl) {
    pauseScreenEl.addEventListener('click', () => handleActions(ACTION_PAUSE));
  }

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    accumulator += dt;

    let steps = 0;
    while (accumulator >= FIXED_STEP && steps < 5) {
      const prevTimeLeft = game.timeLeft;
      game.step(FIXED_STEP);
      if (
        game.screen === SCREEN_PLAY &&
        prevTimeLeft > 5 &&
        game.timeLeft <= 5 &&
        game.timeLeft > 0
      ) {
        audio.tick();
      }
      accumulator -= FIXED_STEP;
      steps++;
    }

    const flags = input.takeActions();
    if (flags) {
      handleActions(flags);
    }

    if (prevScreen !== SCREEN_OVER && game.screen === SCREEN_OVER) {
      if (game.won) audio.win();
      else audio.lose();
    }
    prevScreen = game.screen;

    render(game, best);
  }

  requestAnimationFrame(frame);
}

if (shot) {
  runShot(shot);
} else {
  runGame();
}
