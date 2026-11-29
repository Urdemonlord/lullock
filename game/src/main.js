// Lullock entry point: game loop, state machine, screenshot presets.
// States: playing -> breathing -> done. No score, no timer, no fail.
import { CANVAS_WIDTH, CANVAS_HEIGHT, MOON, BREATH_START_DELAY } from './config.js';
import { createRings, updateRings, locksCount, allLocked } from './rings.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createDim, setDimTarget, updateDim } from './dim.js';
import { createBreath, startBreath, updateBreath } from './breath.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'playing',
  time: 0,
  rings: createRings(),
  dim: createDim(),
  breath: createBreath(),
  audio: createAudio(),
  breathDelay: 0,
  input: null,
};

function onLock() {
  const locks = locksCount(game.rings);
  setDimTarget(game.dim, locks);
  game.audio.setLocks(locks);
  game.audio.chime();
}

game.input = createInput(canvas, game.rings, {
  onGesture: () => game.audio.ensure(),
  toggleMute: () => game.audio.toggleMute(),
  onLock,
  // A tap on the done screen restarts. Returns true when it handled the tap.
  onTap: () => {
    if (game.state !== 'done') return false;
    resetGame();
    return true;
  },
});

function resetGame() {
  game.state = 'playing';
  game.rings = createRings();
  game.dim = createDim();
  game.breath = createBreath();
  game.breathDelay = 0;
  game.audio.setLocks(0);
  game.input.selected = 0;
  game.input.dragging = null;
}

// Screenshot presets, real renders of the game at three moments. The starter
// kit uses the same ?shot= approach for its own screenshots.
function applyShotPreset() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot === 'dimmed') {
    // Two rings locked, the scene visibly dimmer, one ring still to turn.
    for (let i = 0; i < 2; i++) {
      game.rings[i].angle = 0;
      game.rings[i].locked = true;
    }
    game.rings[2].angle = 1.4;
    game.dim.level = 2;
    game.dim.target = 2;
    game.audio.setLocks(2);
  } else if (shot === 'breathing') {
    // All rings locked, the scene at its dimmest, mid breath in.
    for (const ring of game.rings) {
      ring.angle = 0;
      ring.locked = true;
    }
    game.dim.level = 3;
    game.dim.target = 3;
    game.audio.setLocks(3);
    game.state = 'breathing';
    startBreath(game.breath);
    game.breath.phaseTime = 1.8;
  } else if (shot === 'end') {
    // The session is over: full moon, dimmest room, "Sleep well".
    for (const ring of game.rings) {
      ring.angle = 0;
      ring.locked = true;
    }
    game.dim.level = 3;
    game.dim.target = 3;
    game.audio.setLocks(3);
    game.breath.done = true;
    game.state = 'done';
  }
}

applyShotPreset();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  updateRings(game.rings, dt);
  updateDim(game.dim, dt);

  if (game.state === 'playing' && allLocked(game.rings)) {
    game.breathDelay += dt;
    if (game.breathDelay >= BREATH_START_DELAY) {
      game.state = 'breathing';
      startBreath(game.breath);
    }
  } else if (game.state === 'breathing') {
    updateBreath(game.breath, dt);
    if (game.breath.done) game.state = 'done';
  }

  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for headless playthrough tests: state, and the same lock
// path a real drag takes, so tests exercise the real code.
window.__lullock = {
  game,
  state() {
    return {
      state: game.state,
      locks: locksCount(game.rings),
      dimLevel: game.dim.level,
      breathDone: game.breath.done,
      breathCycle: game.breath.cycle,
      breathPhase: game.breath.phaseIndex,
      muted: game.audio.muted,
      audioLevel: game.audio.level(),
      audioStarted: game.audio.started,
    };
  },
  lockRing(i) {
    const ring = game.rings[i];
    if (!ring || ring.locked) return false;
    ring.angle = 0;
    ring.locked = true;
    onLock();
    return true;
  },
};
