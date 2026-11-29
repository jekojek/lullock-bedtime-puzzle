// Lullock — audio.js
// All sound is made, never loaded: a barely-there night hum (two detuned
// sines through a low-pass filter) and one soft chime per settled tile.
// Everything starts only after the player's first touch, as browsers require,
// and the hum quietly loses volume as the room dims. Nothing here is loud,
// sudden or rhythmic enough to wake anyone.

import { SOUND } from './config.js';

// One soft note per settled tile, rising gently up a pentatonic ladder so the
// eighth settle lands on the octave above the first.
const SETTLE_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoftSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.padGain = null;
    this.muted = false;
    this.started = false;
  }

  /** Build the audio graph on the player's first gesture. Safe to call twice. */
  ensureStarted() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      this.startPad();
      this.started = true;
    } catch {
      // No audio on this machine: the game plays silently, which is fine.
      this.ctx = null;
    }
  }

  /** The night hum: two low sines, slightly detuned, through a soft filter. */
  startPad() {
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    this.padGain = ctx.createGain();
    this.padGain.gain.value = SOUND.padGain;
    this.padGain.connect(filter);
    filter.connect(this.master);
    for (const freq of [110, 164.81]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = freq === 110 ? -4 : 5;
      osc.connect(this.padGain);
      osc.start();
    }
  }

  /** Ease the hum down as tiles settle: `progress` is 0..1 of the session. */
  setProgress(progress) {
    if (!this.padGain || !this.ctx) return;
    const target = SOUND.padGain * (1 - SOUND.quietAtSettled * progress);
    this.padGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.8);
  }

  /** One soft chime when a tile settles: a sine that blooms and fades slowly. */
  playSettleChime(settledCount) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const freq = SETTLE_NOTES[Math.min(settledCount, SETTLE_NOTES.length - 1)];
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(SOUND.chimeGain, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 3);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.2);
    }
  }
}
