// Ring state: three concentric rings around the moon. A ring turns slowly,
// and when its gold marker reaches the top tick it snaps home and locks.
import { RING_DEFS, LOCK_TOLERANCE, MAX_DRAG_SPEED } from './config.js';

export function createRings() {
  return RING_DEFS.map((def, index) => ({
    index,
    radius: def.radius,
    width: def.width,
    color: def.color,
    angle: def.startAngle, // offset from home; 0 means aligned
    velocity: 0,
    locked: false,
    // Deterministic star dots fixed to the ring, so they never jump.
    dots: starDots(index),
  }));
}

// Small stars along a ring, seeded by the ring index.
function starDots(index) {
  const dots = [];
  let seed = 1234 + index * 777;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const count = 9 + index * 2;
  for (let i = 0; i < count; i++) {
    dots.push({
      angle: rand() * Math.PI * 2,
      size: 1.5 + rand() * 2,
      twinkle: rand() * Math.PI * 2,
    });
  }
  return dots;
}

// Turn a ring by delta radians, capped so the ring never spins fast.
// dt is seconds since the last turn. Returns true if this turn locked it.
export function turnRing(ring, delta, dt) {
  if (ring.locked) return false;
  const cap = MAX_DRAG_SPEED * Math.max(dt, 1 / 240);
  const capped = Math.max(-cap, Math.min(cap, delta));
  ring.angle = wrapAngle(ring.angle + capped);
  return tryLock(ring);
}

// Per-frame update: keyboard velocity turns the ring, then eases to rest.
export function updateRings(rings, dt) {
  for (const ring of rings) {
    if (ring.locked) continue;
    if (ring.velocity !== 0) {
      ring.angle = wrapAngle(ring.angle + ring.velocity * dt);
      ring.velocity *= Math.pow(0.02, dt); // smooth stop, no sudden halt
      if (Math.abs(ring.velocity) < 0.001) ring.velocity = 0;
      tryLock(ring);
    }
  }
}

export function locksCount(rings) {
  return rings.filter((r) => r.locked).length;
}

export function allLocked(rings) {
  return rings.every((r) => r.locked);
}

function tryLock(ring) {
  if (ring.locked) return false;
  if (Math.abs(wrapAngle(ring.angle)) <= LOCK_TOLERANCE) {
    ring.angle = 0;
    ring.velocity = 0;
    ring.locked = true;
    return true;
  }
  return false;
}

export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
