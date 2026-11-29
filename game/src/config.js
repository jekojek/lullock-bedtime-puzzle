// Lullock — config.js
// One place for every number that shapes the night: palette, pacing, dimming
// and the breathing cue. Nothing here is a score, a timer or a fail state:
// the whole session is tuned to feel unhurried.

export const PALETTE = {
  skyTop: '#232c52',
  skyBottom: '#0b1024',
  dimVeil: '#05081a',
  star: '#e8e4f7',
  moonLit: '#f5e6c4',
  moonDark: '#2b3358',
  moonRim: '#8d93b8',
  tileSettledRing: '#e9c979',
  tileGlow: '#f5e6c4',
  notch: '#e9c979',
  text: '#ddd8ee',
  textSoft: '#a9a3c4',
  textFaint: '#7d7799',
  breathCircle: '#cbbdf0',
  breathText: '#e6e1f5',
};

export const WHEEL = {
  tiles: 8,
  // The wheel turns slowly on purpose: a drag faster than this is eased down.
  maxTurnSpeed: 0.55, // radians per second
  keyNudgeSpeed: 0.28, // radians per second while an arrow key is held
  dragFriction: 2.4, // per second: how fast leftover spin decays after release
  settleWindow: 0.11, // radians either side of the notch that counts as aligned
  dwellToSettleMs: 900, // holding the wanted tile in the notch settles it
};

export const DIMMING = {
  // The room darkens one gentle step per settled tile, never in a jump.
  maxVeil: 0.58, // overlay opacity when every tile is settled
  easePerSecond: 0.45, // how fast the veil catches up to its target
  starBoost: 0.9, // stars grow this much brighter as the room dims
};

export const SOUND = {
  padGain: 0.035, // the night hum, barely there
  chimeGain: 0.11, // one soft note per settled tile
  quietAtSettled: 0.65, // the hum loses this share of its volume by the end
};

export const BREATH = {
  inhaleSeconds: 4,
  exhaleSeconds: 6,
  breaths: 3,
  fadeSeconds: 1.6, // wheel fades out into the breathing cue
};

// The eight moon phases around the dial, in order. `phase` is 0..1 around the
// lunar cycle (0 = new, 0.5 = full); `name` is what the centre of the dial
// asks the player to find.
export const MOON_PHASES = [
  { phase: 0, name: 'new moon' },
  { phase: 0.125, name: 'waxing crescent' },
  { phase: 0.25, name: 'first quarter' },
  { phase: 0.375, name: 'waxing gibbous' },
  { phase: 0.5, name: 'full moon' },
  { phase: 0.625, name: 'waning gibbous' },
  { phase: 0.75, name: 'last quarter' },
  { phase: 0.875, name: 'waning crescent' },
];
