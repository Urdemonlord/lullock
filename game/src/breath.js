// Breathing cue state machine: in 4s, hold 2s, out 6s, three breaths, then done.
import { BREATH_PHASES, BREATH_CYCLES } from './config.js';

export function createBreath() {
  return { active: false, phaseIndex: 0, phaseTime: 0, cycle: 0, done: false };
}

export function startBreath(breath) {
  breath.active = true;
  breath.phaseIndex = 0;
  breath.phaseTime = 0;
  breath.cycle = 0;
  breath.done = false;
}

export function updateBreath(breath, dt) {
  if (!breath.active || breath.done) return;
  breath.phaseTime += dt;
  const phase = BREATH_PHASES[breath.phaseIndex];
  if (breath.phaseTime < phase.seconds) return;
  breath.phaseTime = 0;
  breath.phaseIndex += 1;
  if (breath.phaseIndex < BREATH_PHASES.length) return;
  breath.phaseIndex = 0;
  breath.cycle += 1;
  if (breath.cycle >= BREATH_CYCLES) {
    breath.done = true;
    breath.active = false;
  }
}

// What the renderer needs: the word to show, where this phase is, which breath.
export function breathView(breath) {
  const phase = BREATH_PHASES[breath.phaseIndex];
  return {
    words: phase.words,
    phase: phase.name,
    progress: Math.min(1, breath.phaseTime / phase.seconds),
    cycle: breath.cycle + 1,
    cycles: BREATH_CYCLES,
  };
}

// Circle scale: grows while breathing in, holds, shrinks while breathing out.
export function breathScale(view) {
  const eased = easeInOut(view.progress);
  if (view.phase === 'in') return 0.55 + 0.45 * eased;
  if (view.phase === 'hold') return 1;
  return 1 - 0.45 * eased;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
