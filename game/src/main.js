// Lullock — main.js
// The night itself: wires the dial, the sound, the dimming and the breathing
// cue together and runs the frame loop. One session is one slow puzzle —
// eight moon phases to settle, the room dimming and quieting a step with each
// one, then three slow breaths to close. No score, no timer, no fail state.

import { DIMMING, BREATH } from './config.js';
import { NightDial } from './puzzle.js';
import { BreathingCue } from './breath.js';
import { NightRenderer } from './render.js';
import { GentleInput } from './input.js';
import { SoftSound } from './audio.js';
import { applyShotState, shotFromUrl } from './shots.js';

export class LullockGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new NightRenderer(canvas);
    this.sound = new SoftSound();
    this.breath = new BreathingCue();
    this.dial = new NightDial((settledCount) => {
      this.sound.playSettleChime(settledCount - 1);
      this.sound.setProgress(this.dial.progress);
    });
    this.input = new GentleInput(canvas, this.dial, {
      onFirstTouch: () => this.sound.ensureStarted(),
      onToggleSound: () => {
        this.sound.ensureStarted();
        this.sound.setMuted(!this.sound.muted);
      },
      onRestart: () => this.beginAgain(),
      isBreathFinished: () => this.phase === 'breath' && this.breath.finished,
    });
    this.phase = 'puzzle'; // 'puzzle' until the last tile settles, then 'breath'
    this.dim = 0; // 0..1: how far the room has dimmed
    this.fadeT = 0; // seconds since the last tile settled
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.lastNow = 0;
  }

  /** Start the frame loop, or render one fixed frame for a screenshot. */
  start() {
    const shot = shotFromUrl();
    if (shot) {
      const t = applyShotState(shot, this);
      this.renderer.resizeToDisplay();
      this.renderer.draw(this, t);
      return;
    }
    const frame = (now) => {
      const dt = Math.min(0.05, (now - this.lastNow) / 1000 || 0.016);
      this.lastNow = now;
      this.update(dt);
      this.renderer.resizeToDisplay();
      // Reduced motion freezes the decorative clock — twinkle, fireflies,
      // wheel breathing, tile pulse — at its opening pose. Input, dwell and
      // the breathing cue's timed words keep running on real time.
      this.renderer.draw(this, this.reducedMotion ? 0 : now / 1000);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  update(dt) {
    if (this.phase === 'puzzle') {
      this.input.update(dt);
      this.dial.update(dt);
      // The veil eases toward the target the settled tiles set: never a jump.
      const target = this.dial.progress;
      this.dim += (target - this.dim) * Math.min(1, DIMMING.easePerSecond * dt * 2);
      if (this.dial.done) {
        this.fadeT += dt;
        if (this.fadeT >= BREATH.fadeSeconds) {
          this.phase = 'breath';
          this.breath.begin();
        }
      }
    } else {
      this.breath.update(dt);
      this.dim += (1 - this.dim) * Math.min(1, DIMMING.easePerSecond * dt * 2);
    }
  }

  /** A fresh night: every tile loose, the room bright, the hum back. */
  beginAgain() {
    this.input.resetTransient();
    this.dial.reset();
    this.breath.reset();
    this.phase = 'puzzle';
    this.dim = 0;
    this.fadeT = 0;
    this.sound.setProgress(0);
  }
}

const canvas = document.getElementById('night');
if (canvas && canvas.getContext) {
  const game = new LullockGame(canvas);
  // Exposed for a quick check in the console; the game never reads it.
  window.__lullock = game;
  game.start();
} else {
  const fallback = document.getElementById('fallback');
  if (fallback) fallback.hidden = false;
}
