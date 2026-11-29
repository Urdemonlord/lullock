// Dimming: a slow veil over the scene, one step per lock, eased over ~2s.
import { DIM_STEP_ALPHA, DIM_EASE_PER_SECOND } from './config.js';

export function createDim() {
  return { level: 0, target: 0 };
}

export function setDimTarget(dim, locks) {
  dim.target = locks;
}

export function updateDim(dim, dt) {
  const diff = dim.target - dim.level;
  const step = DIM_EASE_PER_SECOND * dt;
  if (Math.abs(diff) <= step) dim.level = dim.target;
  else dim.level += Math.sign(diff) * step;
}

// The dark veil's opacity right now, eased between steps.
export function overlayAlpha(dim) {
  const lo = Math.floor(dim.level);
  const hi = Math.min(3, lo + 1);
  const f = dim.level - lo;
  return DIM_STEP_ALPHA[lo] + (DIM_STEP_ALPHA[hi] - DIM_STEP_ALPHA[lo]) * f;
}

// How far the palette has darkened, 0 at the bright opening, 1 at the dimmest.
export function darken(dim) {
  return dim.level / 3;
}
