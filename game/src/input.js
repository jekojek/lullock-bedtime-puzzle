// Lullock — input.js
// Hands on the dial: drag it slowly with the mouse or a finger, or nudge it
// with the arrow keys. Dragging never spins the wheel fast — the angle change
// of each move is capped — and letting go lets the wheel glide to a soft stop.
// Left and right are verified by the angle itself: dragging clockwise turns
// the wheel clockwise, and ← turns it the other way.

import { WHEEL } from './config.js';

export class GentleInput {
  constructor(canvas, dial, callbacks) {
    this.canvas = canvas;
    this.dial = dial;
    this.callbacks = callbacks; // { onFirstTouch, onToggleSound, onRestart }
    this.dragging = false;
    this.lastAngle = 0;
    this.keys = new Set();
    this.attach();
  }

  /** Pointer angle around the dial's centre, from the canvas centre. */
  pointerAngle(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height * 0.52;
    return Math.atan2(y, x);
  }

  attach() {
    const canvas = this.canvas;

    canvas.addEventListener('pointerdown', (event) => {
      this.callbacks.onFirstTouch();
      if (this.callbacks.onRestart && this.callbacks.isBreathFinished?.()) {
        this.callbacks.onRestart();
        return;
      }
      if (this.isOnSoundButton(event)) {
        this.callbacks.onToggleSound();
        return;
      }
      this.dragging = true;
      this.lastAngle = this.pointerAngle(event);
      this.dial.velocity = 0;
      canvas.classList.add('dragging');
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging) return;
      const a = this.pointerAngle(event);
      let delta = a - this.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      // One move can turn the wheel at most a small step: no fast spins.
      const cap = WHEEL.maxTurnSpeed * 0.05;
      const capped = Math.max(-cap, Math.min(cap, delta));
      this.dial.turn(capped);
      this.dial.velocity = capped / 0.016;
      this.lastAngle = a;
    });

    const endDrag = () => {
      this.dragging = false;
      // Letting go never flings the wheel: keep only a whisper of the spin.
      this.dial.velocity = Math.max(-0.35, Math.min(0.35, this.dial.velocity * 0.2));
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.callbacks.onFirstTouch();
        this.keys.add(event.key);
      } else if (event.key === 'm' || event.key === 'M') {
        this.callbacks.onToggleSound();
      } else if (event.key === 'r' || event.key === 'R') {
        if (this.callbacks.onRestart) this.callbacks.onRestart();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
  }

  /** Arrow keys nudge the wheel at a gentle, fixed pace. */
  update(dt) {
    if (this.dragging) return;
    if (this.keys.has('ArrowLeft')) this.dial.turn(-WHEEL.keyNudgeSpeed * dt);
    if (this.keys.has('ArrowRight')) this.dial.turn(WHEEL.keyNudgeSpeed * dt);
  }

  /** The sound note lives in the top-right corner of the canvas. */
  isOnSoundButton(event) {
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const bx = rect.width - 34;
    const by = 30 * (rect.height / this.canvas.height);
    return Math.hypot(x - bx, y - by) < 26;
  }
}
