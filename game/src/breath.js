// Lullock — breath.js
// The closing breathing cue: after the last tile settles, the wheel fades
// away and one soft circle breathes with the player — slow in, slower out —
// for three breaths, then a quiet goodnight. No counting down, no timer
// shown: just the circle and the words.

import { BREATH } from './config.js';

export class BreathingCue {
  constructor() {
    this.active = false;
    this.elapsed = 0; // seconds since the cue began
    this.finished = false;
  }

  /** Open the cue: the wheel has faded, the breathing begins. */
  begin() {
    this.active = true;
    this.elapsed = 0;
    this.finished = false;
  }

  get cycleSeconds() {
    return BREATH.inhaleSeconds + BREATH.exhaleSeconds;
  }

  get totalSeconds() {
    return this.cycleSeconds * BREATH.breaths;
  }

  /** Advance the cue by `dt` seconds. */
  update(dt) {
    if (!this.active || this.finished) return;
    this.elapsed += dt;
    if (this.elapsed >= this.totalSeconds) {
      this.elapsed = this.totalSeconds; // land exactly on the end, no overshoot
      this.finished = true;
    }
  }

  /** Which breath the player is on, 1-based. */
  get breathNumber() {
    return Math.min(BREATH.breaths, Math.floor(this.elapsed / this.cycleSeconds) + 1);
  }

  /** True while the circle is growing (breathing in). */
  get inhaling() {
    return (this.elapsed % this.cycleSeconds) < BREATH.inhaleSeconds;
  }

  /**
   * Circle size, 0..1: grows through the inhale, shrinks through the exhale,
   * easing at both ends so nothing ever snaps.
   */
  get circleSize() {
    const t = this.elapsed % this.cycleSeconds;
    if (t < BREATH.inhaleSeconds) {
      const u = t / BREATH.inhaleSeconds;
      return 0.45 + 0.55 * (u * u * (3 - 2 * u));
    }
    const u = (t - BREATH.inhaleSeconds) / BREATH.exhaleSeconds;
    return 1 - 0.55 * (u * u * (3 - 2 * u));
  }

  /** The word the cue is whispering right now. */
  get word() {
    if (this.finished) return 'goodnight.';
    return this.inhaling ? 'breathe in…' : 'breathe out…';
  }

  reset() {
    this.active = false;
    this.elapsed = 0;
    this.finished = false;
  }
}
