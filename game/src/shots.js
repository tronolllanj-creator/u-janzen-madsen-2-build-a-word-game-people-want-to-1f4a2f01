import { ROUND_SECONDS } from './config.js';
import { autoForge, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';

// Scenes: start (title), play, molten, end (real end screen).
export function stageShot(name, game) {
  game.newRound();
  if (name === 'start') {
    game.screen = SCREEN_TITLE;
    return game;
  }
  if (name === 'play') {
    for (let i = 0; i < 3; i++) {
      let forged = false;
      for (let t = 0; t < 12; t++) {
        if (autoForge(game, false)) { forged = true; break; }
        game.shuffleRack();
      }
      if (!forged) game.shuffleRack();
    }
    for (let t = 0; t < 20 && game.heat < 3; t++) {
      if (!autoForge(game, true)) {
        if (!autoForge(game, false)) game.shuffleRack();
      }
    }
    for (let k = 0; k < 3 && k < game.rack.length; k++) {
      game.addLetter(game.rack[k].letter);
    }
    game.timeLeft = 47;
    game.elapsed = 43;
    game.streak = 2;
    game.lastForgeAt = 43;
    game.screen = SCREEN_PLAY;
    return game;
  }
  if (name === 'molten') {
    for (let t = 0; t < 60 && !game.isMolten(); t++) {
      if (!autoForge(game, true)) {
        if (!autoForge(game, false)) {
          if (!game.shuffleRack()) break;
        }
      }
    }
    autoForge(game, false);
    game.timeLeft = 61;
    game.elapsed = 29;
    // The forge set moltenUntil from elapsed 0, so the staged clock
    // (29 s) is past the window: re-anchor it, but only if molten was
    // really reached, so a missed molten is never faked.
    if (game.moltenUntil > 0) game.moltenUntil = game.elapsed + 10;
    game.screen = SCREEN_PLAY;
    return game;
  }
  if (name === 'end') {
    for (let t = 0; t < 80 && game.score < game.target; t++) {
      if (!autoForge(game, false)) {
        if (!game.shuffleRack()) break;
      }
    }
    game.timeLeft = 0.1;
    game.screen = SCREEN_PLAY;
    game.step(0.2);
    return game;
  }
  game.screen = SCREEN_TITLE;
  return game;
}
