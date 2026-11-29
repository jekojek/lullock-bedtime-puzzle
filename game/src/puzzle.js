// Lullock — puzzle.js
// The night dial: one slow rotating puzzle. Eight moon-phase tiles ride a
// wheel; the centre names the phase to find. Turn the wheel gently until
// that tile rests in the glowing notch at the top, and it settles with a soft
// chime. Nothing is timed, nothing can fail, and a wrong tile in the notch
// simply drifts on by.

import { MOON_PHASES, WHEEL } from './config.js';

const TWO_PI = Math.PI * 2;
const NOTCH_ANGLE = -Math.PI / 2; // the top of the dial

/** Shortest signed distance between two angles, in (-PI, PI]. */
export function angleDistance(a, b) {
  let d = (a - b) % TWO_PI;
  if (d > Math.PI) d -= TWO_PI;
  if (d <= -Math.PI) d += TWO_PI;
  return d;
}

export class NightDial {
  constructor(onSettle) {
    this.onSettle = onSettle; // called with the settled count after each settle
    this.angle = 0; // the wheel's rotation
    this.velocity = 0; // leftover spin after a drag, radians per second
    this.pendingTurn = 0; // rotation asked for but not yet applied, radians
    this.dragging = false; // true while a pointer is holding the wheel
    this.settled = new Set(); // tile indexes that have settled into place
    this.wanted = 0; // the tile the centre is asking for
    this.dwellMs = 0; // how long the wanted tile has rested in the notch
    this.done = false; // every tile settled: the night is complete
    this.pickNextWanted();
  }

  /** The world angle of tile `i` on the dial right now. */
  tileAngle(i) {
    return this.angle + (i * TWO_PI) / WHEEL.tiles;
  }

  /** How many tiles have settled. */
  get settledCount() {
    return this.settled.size;
  }

  /** Session progress, 0..1, which also drives the dimming and the quieting. */
  get progress() {
    return this.settledCount / WHEEL.tiles;
  }

  /** Choose the next phase to find among the tiles still loose. */
  pickNextWanted() {
    const loose = MOON_PHASES.map((_, i) => i).filter((i) => !this.settled.has(i));
    if (loose.length === 0) {
      this.done = true;
      return;
    }
    this.wanted = loose[Math.floor(Math.random() * loose.length)];
    this.dwellMs = 0;
  }

  /**
   * Ask for a turn of `delta` radians. Nothing moves here: the request waits
   * in a queue and the frame loop spends it a little at a time, so however
   * many pointer events arrive in one frame, the wheel can never turn faster
   * than maxTurnSpeed. Keyboard nudges queue through the same path.
   */
  turn(delta) {
    this.pendingTurn += delta;
  }

  /**
   * Spend the queued rotation for this frame, at most maxTurnSpeed × dt.
   * Returns the radians actually applied.
   */
  consumePending(dt) {
    const budget = WHEEL.maxTurnSpeed * dt;
    const spent = Math.max(-budget, Math.min(budget, this.pendingTurn));
    this.angle += spent;
    this.pendingTurn -= spent;
    return spent;
  }

  /** True while the wanted tile sits inside the notch. */
  wantedInNotch() {
    return Math.abs(angleDistance(this.tileAngle(this.wanted), NOTCH_ANGLE)) <= WHEEL.settleWindow;
  }

  /**
   * Advance the dial by `dt` seconds: decay leftover spin, and watch whether
   * the wanted tile has rested in the notch long enough to settle.
   */
  update(dt) {
    if (this.done) return;
    // One shared speed budget per frame: the queued turn, the leftover coast
    // and the magnetic pull together may move the wheel at most
    // maxTurnSpeed × dt. Because one frame can only move the wheel a fraction
    // of the settle window, the wanted tile cannot slip out of the notch and
    // back between two updates — any exit is seen here and the dwell restarts.
    const budget = WHEEL.maxTurnSpeed * dt;
    let moved = this.consumePending(dt);
    // Leftover spin only coasts after the pointer lets go, never while held.
    if (!this.dragging && this.velocity !== 0) {
      const coast = Math.max(-budget - moved, Math.min(budget - moved, this.velocity * dt));
      this.angle += coast;
      moved += coast;
      const decay = Math.exp(-WHEEL.dragFriction * dt);
      this.velocity *= decay;
      if (Math.abs(this.velocity) < 0.005) this.velocity = 0;
    }
    if (this.wantedInNotch()) {
      // A soft magnetic pull eases the tile to the centre of the notch, so a
      // gentle drag ends in a quiet click instead of a near miss.
      const pull = angleDistance(NOTCH_ANGLE, this.tileAngle(this.wanted)) * Math.min(1, 3 * dt);
      this.angle += Math.max(-budget - moved, Math.min(budget - moved, pull));
      this.velocity *= Math.exp(-6 * dt);
      this.dwellMs += dt * 1000;
      if (this.dwellMs >= WHEEL.dwellToSettleMs) this.settleWanted();
    } else {
      this.dwellMs = 0;
    }
  }

  /** Lock the wanted tile in place and ask for the next phase. */
  settleWanted() {
    if (this.done || this.settled.has(this.wanted)) return;
    this.settled.add(this.wanted);
    this.dwellMs = 0;
    this.velocity = 0;
    // The old target is gone: drop rotation queued for it, don't carry it
    // into the hunt for the next phase.
    this.pendingTurn = 0;
    if (this.onSettle) this.onSettle(this.settledCount);
    this.pickNextWanted();
  }

  /** Start over: a fresh night, every tile loose again. */
  reset() {
    this.angle = 0;
    this.velocity = 0;
    this.pendingTurn = 0;
    this.dragging = false;
    this.settled.clear();
    this.done = false;
    this.pickNextWanted();
  }
}
