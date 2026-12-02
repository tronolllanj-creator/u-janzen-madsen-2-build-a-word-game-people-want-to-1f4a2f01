// Game keys: Enter forge, Backspace undo, Esc clear, S shuffle, X swap, P pause, M mute, R restart.
export const ACTION_FORGE = 1;
export const ACTION_SHUFFLE = 2;
export const ACTION_SWAP = 4;
export const ACTION_CLEAR = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;
export const ACTION_START = 64;
export const ACTION_RESTART = 128;

export function createInput(callbacks) {
  let flags = 0;
  const GAME_KEYS = new Set(['Enter', 'Backspace', 'Escape', 'KeyS', 'KeyX', 'KeyP', 'KeyM', 'KeyR']);

  function handleKeyDown(e) {
    if (e.repeat) return;
    const hasMod = e.ctrlKey || e.altKey || e.metaKey;
    
    if (e.code === 'Enter') {
      e.preventDefault();
      flags |= ACTION_FORGE;
    } else if (e.code === 'Backspace') {
      e.preventDefault();
      if (callbacks && typeof callbacks.onBackspace === 'function') {
        callbacks.onBackspace();
      }
    } else if (e.code === 'Space') {
      e.preventDefault();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      flags |= ACTION_CLEAR;
    } else if (e.code === 'KeyS') {
      if (!hasMod) { e.preventDefault(); flags |= ACTION_SHUFFLE; }
    } else if (e.code === 'KeyX') {
      if (!hasMod) { e.preventDefault(); flags |= ACTION_SWAP; }
    } else if (e.code === 'KeyP') {
      if (!hasMod) { e.preventDefault(); flags |= ACTION_PAUSE; }
    } else if (e.code === 'KeyM') {
      if (!hasMod) { e.preventDefault(); flags |= ACTION_MUTE; }
    } else if (e.code === 'KeyR') {
      if (!hasMod) { e.preventDefault(); flags |= ACTION_RESTART; }
    } else if (!hasMod && e.key.length === 1 && e.key >= 'a' && e.key <= 'z') {
      if (callbacks && typeof callbacks.onLetter === 'function') {
        callbacks.onLetter(e.key);
      }
    } else if (!hasMod && e.key.length === 1 && e.key >= 'A' && e.key <= 'Z') {
      if (callbacks && typeof callbacks.onLetter === 'function') {
        callbacks.onLetter(e.key.toLowerCase());
      }
    }
  }

  document.addEventListener('keydown', handleKeyDown);

  return {
    takeActions() {
      const f = flags;
      flags = 0;
      return f;
    },
    destroy() {
      document.removeEventListener('keydown', handleKeyDown);
    }
  };
}
