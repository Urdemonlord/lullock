// Canvas drawing: sky, stars, moon, rings, dimming veil, breathing cue.
// Everything is code-drawn, no images. The scene stays readable as it darkens.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  MOON,
  MOON_SHADOW_START,
  MOON_SHADOW_PER_LOCK,
  MARKER_RADIUS,
  TICK_HALF,
  HOME_ANGLE,
  MUTE_BUTTON,
  PALETTE,
} from './config.js';
import { overlayAlpha, darken } from './dim.js';
import { breathView, breathScale } from './breath.js';

// A fixed star field, seeded once so the sky never jumps between frames.
const STARS = (() => {
  const stars = [];
  let seed = 987654;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 80; i++) {
    stars.push({
      x: rand() * CANVAS_WIDTH,
      y: rand() * 620,
      size: 0.8 + rand() * 2.2,
      phase: rand() * Math.PI * 2,
      speed: 0.15 + rand() * 0.25,
    });
  }
  return stars;
})();

export function render(ctx, game) {
  const { rings, dim, breath, audio, input, time } = game;
  const dark = darken(dim);
  const sky = skyGradient(ctx, dark);

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawStars(ctx, time, dark);
  drawMoon(ctx, rings, sky, dark, time);
  drawRings(ctx, rings, input, time, game.state);

  // The veil darkens the scene one step per lock, eased.
  const veil = overlayAlpha(dim);
  if (veil > 0) {
    ctx.fillStyle = `rgba(5, 8, 20, ${veil.toFixed(3)})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // The moon is the room's light, so its glow returns after the veil: the
  // fuller moon still shines in the dimmest room instead of going grey.
  drawMoonLight(ctx, rings);

  drawChrome(ctx, game);

  if (game.state === 'breathing') drawBreath(ctx, breath);
  if (game.state === 'done') drawEnd(ctx);
}

function skyGradient(ctx, dark) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, mix(PALETTE.skyTop, PALETTE.skyTopDim, dark));
  g.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.skyBottomDim, dark));
  return g;
}

// Blend two hex colors by t (0 keeps a, 1 keeps b).
function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${out[0]}, ${out[1]}, ${out[2]})`;
}

function drawStars(ctx, time, dark) {
  ctx.fillStyle = PALETTE.star;
  for (const star of STARS) {
    // Very slow twinkle, and the stars fade a little as the room darkens.
    const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
    ctx.globalAlpha = twinkle * (1 - 0.45 * dark) * 0.9;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// The moon fills as rings lock: a shadow circle slides off it, one step per lock.
function drawMoon(ctx, rings, sky, dark, time) {
  const locks = rings.filter((r) => r.locked).length;
  const glowR = MOON.radius + 70 + locks * 8;
  const glow = ctx.createRadialGradient(
    MOON.x, MOON.y, MOON.radius * 0.4, MOON.x, MOON.y, glowR,
  );
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(246, 232, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Crescent: cream disc, then the sky itself slid over it. The shadow's
  // offset grows with each lock, so the moon fills as the room darkens:
  // a thin crescent at the opening, a full moon when all three rings lock.
  ctx.save();
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = PALETTE.moon;
  ctx.fillRect(MOON.x - MOON.radius, MOON.y - MOON.radius, MOON.radius * 2, MOON.radius * 2);
  const shadowX = MOON.x + MOON_SHADOW_START + locks * MOON_SHADOW_PER_LOCK;
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.arc(shadowX, MOON.y, MOON.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A faint breathing halo so the moon feels alive, never flashing.
  ctx.strokeStyle = `rgba(246, 232, 200, ${0.05 + 0.03 * Math.sin(time * 0.4)})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
}

// The moon's own light, drawn after the veil: a halo around it and a
// little of its cream back on the disc, growing with the locks, so the
// fuller moon still shines in the dimmest room instead of going grey.
function drawMoonLight(ctx, rings) {
  const locks = rings.filter((r) => r.locked).length;
  if (locks === 0) return;
  const halo = ctx.createRadialGradient(
    MOON.x, MOON.y, MOON.radius * 0.5, MOON.x, MOON.y, MOON.radius + 90,
  );
  halo.addColorStop(0, `rgba(246, 232, 200, ${(0.06 + 0.04 * locks).toFixed(2)})`);
  halo.addColorStop(1, 'rgba(246, 232, 200, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.radius + 90, 0, Math.PI * 2);
  ctx.fill();
  if (locks >= 2) {
    ctx.fillStyle = `rgba(246, 232, 200, ${(0.12 + 0.20 * (locks - 2)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, MOON.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRings(ctx, rings, input, time, state) {
  // While breathing, the puzzle fades to faint outlines so the breath
  // circle and its words are the whole picture.
  const fade = state === 'breathing' ? 0.28 : 1;
  for (const ring of rings) {
    const a = HOME_ANGLE + ring.angle;
    ctx.save();
    ctx.globalAlpha *= fade;
    if (ring.locked) {
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 24;
    }
    // The ring itself.
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = (ring.locked ? 0.95 : 0.75) * fade;
    ctx.lineWidth = ring.width;
    ctx.beginPath();
    ctx.arc(MOON.x, MOON.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Its star dots turn with it.
    ctx.fillStyle = PALETTE.star;
    for (const dot of ring.dots) {
      const da = dot.angle + ring.angle;
      const twinkle = 0.6 + 0.4 * Math.sin(time * 0.5 + dot.twinkle);
      ctx.globalAlpha = twinkle * 0.9 * fade;
      ctx.beginPath();
      ctx.arc(
        MOON.x + Math.cos(da) * ring.radius,
        MOON.y + Math.sin(da) * ring.radius,
        dot.size, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    // The gold marker the player turns to the top tick, with a soft glow
    // so it reads at contact-sheet size.
    ctx.globalAlpha = 1 * fade;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(
      MOON.x + Math.cos(a) * ring.radius,
      MOON.y + Math.sin(a) * ring.radius,
      MARKER_RADIUS, 0, Math.PI * 2,
    );
    ctx.fill();
    ctx.shadowBlur = 0;
    // The home tick at the top, the target for the marker, with the
    // ring's number beside it so the three rings read as three pieces.
    if (!ring.locked) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.globalAlpha = 0.8 * fade;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(MOON.x, MOON.y - ring.radius - TICK_HALF);
      ctx.lineTo(MOON.x, MOON.y - ring.radius + TICK_HALF);
      ctx.stroke();
      ctx.fillStyle = PALETTE.gold;
      ctx.globalAlpha = 0.7 * fade;
      ctx.font = '14px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(ring.index + 1), MOON.x + 12, MOON.y - ring.radius);
    }
    // The picked ring gets a thin dashed halo.
    if (state === 'playing' && input.selected === ring.index && !ring.locked) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.arc(MOON.x, MOON.y, ring.radius + 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawChrome(ctx, game) {
  const { audio } = game;
  // Title, quiet in the corner.
  ctx.fillStyle = PALETTE.ink;
  ctx.globalAlpha = 0.75;
  ctx.font = '30px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Lullock', 36, 52);
  ctx.globalAlpha = 0.5;
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('a bedtime puzzle', 38, 76);
  ctx.globalAlpha = 1;

  // Mute button, top right.
  ctx.strokeStyle = PALETTE.faint;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(MUTE_BUTTON.x, MUTE_BUTTON.y, MUTE_BUTTON.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u266A', MUTE_BUTTON.x, MUTE_BUTTON.y + 1);
  if (audio.muted) {
    ctx.strokeStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.moveTo(MUTE_BUTTON.x - 11, MUTE_BUTTON.y + 11);
    ctx.lineTo(MUTE_BUTTON.x + 11, MUTE_BUTTON.y - 11);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // One hint line at the bottom while playing.
  if (game.state === 'playing') {
    ctx.fillStyle = PALETTE.faint;
    ctx.globalAlpha = 0.75;
    ctx.font = '15px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'drag a ring to turn it  ·  keys 1 2 3 pick a ring, arrow keys turn it  ·  m mutes',
      CANVAS_WIDTH / 2, 758,
    );
    ctx.globalAlpha = 0.55;
    ctx.fillText('the room darkens as the moon fills', CANVAS_WIDTH / 2, 782);
    ctx.globalAlpha = 1;
  }
}

function drawBreath(ctx, breath) {
  const view = breathView(breath);
  const scale = breathScale(view);
  // The breath circle rings the full moon, big enough to be the picture
  // at contact-sheet size; the words sit below it, not on top of the moon.
  const cx = MOON.x;
  const cy = MOON.y;
  const radius = 150 * scale;
  ctx.strokeStyle = PALETTE.moon;
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(246, 232, 200, 0.07)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = PALETTE.ink;
  ctx.font = '48px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(view.words, cx, cy + 232);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '18px Georgia, "Times New Roman", serif';
  ctx.fillText(`breath ${view.cycle} of ${view.cycles}`, cx, cy + 266);
}

function drawEnd(ctx) {
  const cx = MOON.x;
  // A faint gold ring around the full moon, then the words below the moon,
  // never on top of it: cream text on a cream moon was unreadable in v1.
  ctx.strokeStyle = PALETTE.gold;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, MOON.y, MOON.radius + 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.moon;
  ctx.font = '64px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Sleep well', cx, MOON.y + MOON.radius + 76);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '16px Georgia, "Times New Roman", serif';
  ctx.fillText('tap anywhere or press R to play again', cx, MOON.y + MOON.radius + 112);
}
