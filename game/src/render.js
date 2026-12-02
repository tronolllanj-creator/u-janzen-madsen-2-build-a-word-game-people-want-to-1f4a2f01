import { PALETTE, LETTER_VALUES, TARGET_SCORE, HEAT_MAX, ROUND_SECONDS, MIN_WORD } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './game.js';

// The renderer never touches the rules; it only shows the game.
export function createRenderer(document) {
  const el = {
    title: document.getElementById('screen-title'),
    play: document.getElementById('screen-play'),
    pause: document.getElementById('screen-pause'),
    end: document.getElementById('screen-end'),
    hud: document.getElementById('hud'),
    hudScore: document.getElementById('hud-score'),
    valScore: document.getElementById('val-score'),
    hudTime: document.getElementById('hud-time'),
    valTime: document.getElementById('val-time'),
    timeBar: document.getElementById('time-bar'),
    timeBarFill: document.getElementById('time-bar-fill'),
    hudHeat: document.getElementById('hud-heat'),
    valHeat: document.getElementById('val-heat'),
    hudKey: document.getElementById('hud-key'),
    valKey: document.getElementById('val-key'),
    hudStreak: document.getElementById('hud-streak'),
    valStreak: document.getElementById('val-streak'),
    btnMute: document.getElementById('btn-mute'),
    feedbackArea: document.getElementById('feedback-area'),
    feedback: document.getElementById('feedback'),
    popupContainer: document.getElementById('popup-container'),
    forgeMiddle: document.getElementById('forge-middle'),
    trayContainer: document.getElementById('tray-container'),
    tray: document.getElementById('tray'),
    forgedContainer: document.getElementById('forged-container'),
    forged: document.getElementById('forged'),
    rackContainer: document.getElementById('rack-container'),
    rack: document.getElementById('rack'),
    actions: document.getElementById('actions'),
    btnForge: document.getElementById('btn-forge'),
    btnShuffle: document.getElementById('btn-shuffle'),
    btnSwap: document.getElementById('btn-swap'),
    btnClear: document.getElementById('btn-clear'),
    btnStart: document.getElementById('btn-start'),
    btnAgain: document.getElementById('btn-again'),
    endTitle: document.getElementById('end-title'),
    endStats: document.getElementById('end-stats'),
    status: document.getElementById('status')
  };

  let initialized = false;
  let lastRenderVersion = -1;
  let shakeTimeout = null;

  function initClasses() {
    if (initialized) return;
    initialized = true;
    if (el.hud) el.hud.classList.add('hud');
    [el.hudScore, el.hudTime, el.hudHeat, el.hudKey, el.hudStreak].forEach(node => {
      if (node) node.classList.add('hud-box');
    });
    if (el.feedback) el.feedback.classList.add('feedback');
    if (el.tray) el.tray.classList.add('tray');
    if (el.rack) el.rack.classList.add('rack');
    if (el.forged) el.forged.classList.add('forged-list');
    if (el.timeBar) el.timeBar.classList.add('bar');
    if (el.timeBarFill) el.timeBarFill.classList.add('fill');
    if (el.hudHeat) el.hudHeat.classList.add('heat-meter');
  }

  return function render(game, bestScore) {
    initClasses();

    const screen = game.screen;
    // The sections carry the hidden attribute: an empty inline display does NOT override it, so toggle .hidden.
    if (el.title) el.title.hidden = (screen !== SCREEN_TITLE);
    if (el.play) el.play.hidden = !(screen === SCREEN_PLAY || screen === SCREEN_PAUSED);
    if (el.pause) el.pause.hidden = (screen !== SCREEN_PAUSED);
    if (el.end) el.end.hidden = (screen !== SCREEN_OVER);

    document.body.classList.toggle('molten', game.isMolten());

    if (el.timeBarFill) {
      const pct = Math.max(0, Math.min(100, (game.timeLeft / ROUND_SECONDS) * 100));
      el.timeBarFill.style.width = pct + '%';
      el.timeBarFill.style.background = (game.timeLeft <= 10) ? PALETTE.bad : PALETTE.gold;
    }

    if (el.hudHeat) {
      let pipsHTML = '';
      for (let i = 0; i < HEAT_MAX; i++) {
        pipsHTML += (i < game.heat) ? '<span class="heat-pip filled"></span>' : '<span class="heat-pip"></span>';
      }
      pipsHTML += '<span>HEAT</span>';
      if (game.isMolten()) {
        pipsHTML += '<span class="molten-text">MOLTEN!</span>';
      }
      el.hudHeat.innerHTML = pipsHTML;
    }

    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      lastRenderVersion = -1;
      if (screen === SCREEN_OVER) {
        if (el.endTitle) {
          el.endTitle.textContent = game.won ? 'MASTER THE FORGE!' : 'THE FORGE COOLS...';
        }
        if (el.endStats) {
          const totalAttempts = game.stats.attempts || 0;
          const totalForged = game.stats.forged || 0;
          const accuracy = totalAttempts > 0 ? Math.round((totalForged / totalAttempts) * 100) : 0;

          const lines = [
            'Score ' + game.score.toLocaleString('en-US') + ' / ' + TARGET_SCORE.toLocaleString('en-US') + ' target',
            'Rating: ' + game.rating(),
            'Words forged: ' + totalForged.toLocaleString('en-US'),
            'Best word: ' + (game.stats.bestWord ? game.stats.bestWord + ' (+' + game.stats.bestPoints.toLocaleString('en-US') + ')' : 'None'),
            'Longest word: ' + (game.stats.longest ? game.stats.longest : 'None'),
            'Key-letter words: ' + (game.stats.keyWords || 0).toLocaleString('en-US'),
            'Accuracy: ' + accuracy + '% (' + totalForged + '/' + totalAttempts + ' attempts)',
            'Best score: ' + (bestScore !== undefined && bestScore !== null ? bestScore.toLocaleString('en-US') : '0')
          ];
          el.endStats.innerHTML = lines.join('<br>');
        }
      }
      return;
    }

    if (el.valTime) {
      el.valTime.textContent = Math.ceil(game.timeLeft);
    }

    const needsFullRender = (game.version !== lastRenderVersion);
    if (needsFullRender) {
      lastRenderVersion = game.version;

      if (el.valScore) el.valScore.textContent = game.score.toLocaleString('en-US');
      if (el.valKey) el.valKey.textContent = game.keyLetter;

      if (el.hudStreak) {
        if (game.streak > 0) {
          el.hudStreak.textContent = 'STREAK x' + game.streak;
          el.hudStreak.style.display = '';
        } else {
          el.hudStreak.textContent = '';
          el.hudStreak.style.display = 'none';
        }
      }

      if (el.feedback) {
        el.feedback.textContent = game.message || '';
        el.feedback.className = 'feedback ' + (game.messageKind || '');
      }

      if (el.tray) {
        if (game.tray.length === 0) {
          el.tray.innerHTML = '<span class="placeholder">Build a word...</span>';
        } else {
          const wordStr = game.trayWord();
          let html = '';
          for (let i = 0; i < wordStr.length; i++) {
            html += '<span>' + wordStr[i] + '</span>';
          }
          el.tray.innerHTML = html;
        }

        if (game.messageKind === 'bad') {
          el.tray.classList.add('shake');
          if (shakeTimeout) clearTimeout(shakeTimeout);
          shakeTimeout = setTimeout(() => {
            if (el.tray) el.tray.classList.remove('shake');
          }, 350);
        } else {
          el.tray.classList.remove('shake');
        }
      }

      if (el.rack) {
        let rackHtml = '';
        const traySet = new Set(game.tray);
        for (let i = 0; i < game.rack.length; i++) {
          const tile = game.rack[i];
          const isSel = (tile.id === game.selectedId);
          const isInTray = traySet.has(tile.id);
          const val = LETTER_VALUES[tile.letter] || 1;

          let cls = 'tile';
          if (isSel) cls += ' selected';
          if (isInTray) cls += ' in-tray';

          rackHtml += '<button class="' + cls + '" data-id="' + tile.id + '">' +
            tile.letter +
            '<span class="val">' + val + '</span>' +
            '</button>';
        }
        el.rack.innerHTML = rackHtml;
      }

      if (el.forged) {
        const recent = game.forged.slice(-8).reverse();
        let forgedHtml = '';
        for (let i = 0; i < recent.length; i++) {
          const entry = recent[i];
          const itemCls = 'forged-item' + (entry.key ? ' key-word' : '');
          forgedHtml += '<div class="' + itemCls + '">' +
            '<span>' + entry.word + '</span>' +
            '<span>+' + entry.points + '</span>' +
            '</div>';
        }
        el.forged.innerHTML = forgedHtml;
      }

      if (el.btnForge) {
        el.btnForge.disabled = (game.tray.length < MIN_WORD);
      }

      if (el.btnShuffle) {
        el.btnShuffle.textContent = 'SHUFFLE (' + game.shufflesLeft + ')';
      }

      if (el.btnSwap) {
        el.btnSwap.textContent = 'SWAP (' + game.swapsLeft + ')';
      }

      if (el.status) {
        el.status.textContent = 'Score ' + game.score + ', ' + Math.ceil(game.timeLeft) + ' seconds left';
      }
    }
  };
}
