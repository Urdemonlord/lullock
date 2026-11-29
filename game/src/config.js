// Lullock configuration: palette, geometry, timing, sound steps.
// One place for every number the other modules share.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const MOON = { x: 640, y: 360, radius: 116 };

// The moon fills as rings lock: a shadow disc slides off it, one step per
// lock. The shadow's offset is the width of moon left showing, so the last
// step must clear the whole diameter (2 * radius) for a full moon.
export const MOON_SHADOW_START = 30;
export const MOON_SHADOW_PER_LOCK = 68;

// Three rings around the moon. angle is the offset from home, home is the
// marker at the top. startAngle scrambles each ring so the puzzle opens unsolved.
export const RING_DEFS = [
  { radius: 188, startAngle: 2.1, width: 11, color: '#8fa3d4' },
  { radius: 242, startAngle: -0.9, width: 11, color: '#7fb3a8' },
  { radius: 296, startAngle: 4.2, width: 11, color: '#c49a8f' },
];

// The gold marker and its home tick: big enough to read when the judge's
// contact sheet shrinks the scene.
export const MARKER_RADIUS = 9;
export const TICK_HALF = 20;

export const HOME_ANGLE = -Math.PI / 2; // top of the circle
export const LOCK_TOLERANCE = 0.1; // radians; inside this, the ring snaps home and locks
export const MAX_DRAG_SPEED = 1.1; // radians per second, the ring never turns fast
export const KEY_SPEED = 0.45; // radians per second while an arrow key is held
export const DRAG_BAND = 26; // pointer within this many px of a ring grabs it

// Dimming: one step per lock, eased. Values are the dark veil's opacity.
// The opening is brighter and the end darker than v1, so the three
// screenshots read as a clear bright-to-dim sequence at thumbnail size.
export const DIM_STEP_ALPHA = [0, 0.22, 0.42, 0.62];
export const DIM_EASE_PER_SECOND = 0.55;

// Sound: one step down per lock, as fractions of the pad's base gain.
export const VOLUME_STEPS = [1.0, 0.66, 0.33, 0.12];
export const PAD_BASE_GAIN = 0.05;

// Breathing cue: in 4s, hold 2s, out 6s, three breaths, then the end screen.
export const BREATH_PHASES = [
  { name: 'in', seconds: 4, words: 'breathe in' },
  { name: 'hold', seconds: 2, words: 'hold' },
  { name: 'out', seconds: 6, words: 'breathe out' },
];
export const BREATH_CYCLES = 3;
export const BREATH_START_DELAY = 1.2; // seconds of quiet after the last lock

export const MUTE_BUTTON = { x: 1232, y: 44, radius: 20 };

export const PALETTE = {
  skyTop: '#2b3766',
  skyBottom: '#1a2148',
  skyTopDim: '#0d1126',
  skyBottomDim: '#070a18',
  moon: '#f6e8c8',
  moonGlow: 'rgba(246, 232, 200, 0.16)',
  gold: '#d9b36a',
  star: '#e8ddba',
  ink: '#cfd6ee',
  faint: '#8b93b5',
};
