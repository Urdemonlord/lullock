// Pointer and keyboard input. Drag a ring to turn it; keys 1/2/3 pick a ring,
// arrow keys turn the picked ring. Nothing here moves a locked ring.
import { DRAG_BAND, KEY_SPEED, HOME_ANGLE, MOON, MUTE_BUTTON } from './config.js';
import { turnRing, wrapAngle } from './rings.js';

export function createInput(canvas, rings, hooks) {
  const input = {
    selected: 0,
    dragging: null, // { ring, lastAngle, lastTime }
    keys: new Set(),
  };

  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const ringAt = (x, y) => {
    const dx = x - MOON.x;
    const dy = y - MOON.y;
    const r = Math.hypot(dx, dy);
    let best = null;
    let bestDist = Infinity;
    for (const ring of rings) {
      if (ring.locked) continue;
      const dist = Math.abs(r - ring.radius);
      if (dist <= DRAG_BAND && dist < bestDist) {
        best = ring;
        bestDist = dist;
      }
    }
    return best;
  };

  canvas.addEventListener('pointerdown', (event) => {
    hooks.onGesture();
    const p = toGame(event);
    // The mute button is a real button, not a ring.
    if (Math.hypot(p.x - MUTE_BUTTON.x, p.y - MUTE_BUTTON.y) <= MUTE_BUTTON.radius + 4) {
      hooks.toggleMute();
      return;
    }
    if (hooks.onTap()) return; // done screen: a tap restarts
    const ring = ringAt(p.x, p.y);
    if (!ring) return;
    input.selected = ring.index;
    input.dragging = {
      ring,
      lastAngle: Math.atan2(p.y - MOON.y, p.x - MOON.x),
      lastTime: performance.now(),
    };
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const p = toGame(event);
    const now = performance.now();
    const dt = Math.max(1 / 240, (now - input.dragging.lastTime) / 1000);
    const angle = Math.atan2(p.y - MOON.y, p.x - MOON.x);
    const delta = wrapAngle(angle - input.dragging.lastAngle);
    const locked = turnRing(input.dragging.ring, delta, dt);
    input.dragging.lastAngle = angle;
    input.dragging.lastTime = now;
    if (locked) {
      input.dragging = null;
      hooks.onLock();
    }
  });

  const endDrag = () => {
    input.dragging = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      const ring = rings[Number(event.key) - 1];
      if (ring && !ring.locked) input.selected = ring.index;
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      hooks.onGesture();
      hooks.toggleMute();
      return;
    }
    if (event.key === 'r' || event.key === 'R') {
      if (hooks.onTap()) return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    hooks.onGesture();
    if (input.keys.has(event.key)) return;
    input.keys.add(event.key);
    const ring = rings[input.selected];
    if (ring && !ring.locked) {
      ring.velocity = event.key === 'ArrowLeft' ? -KEY_SPEED : KEY_SPEED;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    input.keys.delete(event.key);
    const ring = rings[input.selected];
    if (!ring) return;
    if (event.key === 'ArrowLeft' && input.keys.has('ArrowRight')) {
      ring.velocity = KEY_SPEED;
    } else if (event.key === 'ArrowRight' && input.keys.has('ArrowLeft')) {
      ring.velocity = -KEY_SPEED;
    } else {
      ring.velocity = 0;
    }
  });

  return input;
}
