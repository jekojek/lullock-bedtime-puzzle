// Lullock — input.js
// Hands on the dial: drag it slowly with the mouse or a finger, or nudge it
// with the arrow keys. Dragging never spins the wheel fast — each move is
// only a request, spent by the frame loop at the capped speed — and letting
// go lets the wheel glide to a soft stop.
// Left and right are verified by the angle itself: dragging clockwise turns
// the wheel clockwise, and ← turns it the other way.

import { WHEEL } from './config.js';

export class GentleInput {
  constructor(canvas, dial, callbacks) {
    this.canvas = canvas;
    this.dial = dial;
    this.callbacks = callbacks; // { onFirstTouch, onToggleSound, onRestart }
    this.dragging = false;
    this.activePointerId = null; // the one pointer that owns the drag, if any
    this.lastAngle = 0;
    this.lastMoveAt = 0; // performance.now() of the last pointermove, ms
    this.lastMoveDelta = 0; // radians the last pointermove asked for
    this.prevMoveAt = 0;
    this.prevMoveDelta = 0;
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
      // The sound control answers first, even on the goodnight screen: a tap
      // on it must mute, never restart.
      if (this.isOnSoundButton(event)) {
        this.callbacks.onToggleSound();
        return;
      }
      if (this.callbacks.onRestart && this.callbacks.isBreathFinished?.()) {
        this.callbacks.onRestart();
        return;
      }
      if (this.dragging) return; // another pointer already owns the drag
      this.dragging = true;
      this.activePointerId = event.pointerId;
      this.dial.dragging = true;
      this.lastAngle = this.pointerAngle(event);
      this.lastMoveAt = 0;
      this.lastMoveDelta = 0;
      this.prevMoveAt = 0;
      this.prevMoveDelta = 0;
      this.dial.velocity = 0;
      canvas.classList.add('dragging');
      canvas.setPointerCapture(event.pointerId);
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragging || event.pointerId !== this.activePointerId) return;
      const a = this.pointerAngle(event);
      let delta = a - this.lastAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      // Only note the request here; the frame loop spends it at the capped
      // speed, so a fast flick can never spin the wheel fast.
      this.dial.turn(delta);
      this.prevMoveAt = this.lastMoveAt;
      this.prevMoveDelta = this.lastMoveDelta;
      this.lastMoveAt = performance.now();
      this.lastMoveDelta = delta;
      this.lastAngle = a;
    });

    const endDrag = (event) => {
      if (event && this.activePointerId !== null && event.pointerId !== this.activePointerId) return;
      if (!this.dragging) return;
      this.dragging = false;
      this.activePointerId = null;
      this.dial.dragging = false;
      // Letting go never flings the wheel: keep only a whisper of the spin,
      // measured from the last two moves' real timing, not a guessed rate.
      const now = performance.now();
      const spanMs = this.lastMoveAt - this.prevMoveAt;
      let release = 0;
      if (this.lastMoveAt && spanMs > 0 && now - this.lastMoveAt < 200) {
        release = (this.lastMoveDelta + this.prevMoveDelta) / 2 / (spanMs / 1000);
      }
      this.dial.velocity = Math.max(-0.35, Math.min(0.35, release));
      canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        this.callbacks.onFirstTouch();
        this.keys.add(event.key);
      } else if (event.key === 'm' || event.key === 'M') {
        this.callbacks.onToggleSound();
      } else if (event.key === 'r' || event.key === 'R') {
        // R only restarts once the night is settled: mid-puzzle it would
        // throw away progress on one accidental keypress.
        if (this.callbacks.isBreathFinished?.() && this.callbacks.onRestart) {
          this.callbacks.onRestart();
        }
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key);
    });
    // A held arrow must not survive losing the window: without the keyup the
    // page may never see, the wheel would keep turning on return.
    window.addEventListener('blur', () => this.resetTransient());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.resetTransient();
    });
  }

  /**
   * Drop every transient input state — held keys, an in-progress drag, any
   * leftover spin — so a fresh night (or a return from another window) never
   * inherits a stuck key or a half-finished drag.
   */
  resetTransient() {
    this.keys.clear();
    this.dragging = false;
    this.activePointerId = null;
    this.dial.dragging = false;
    this.dial.velocity = 0;
    this.canvas.classList.remove('dragging');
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
