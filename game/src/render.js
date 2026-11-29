// Lullock — render.js
// Everything the player sees, drawn on one canvas: the night sky and its
// stars, the slow wheel with its eight moon tiles, the glowing notch, the
// dimming veil, and the closing breathing circle. Soft shapes, low contrast,
// nothing that flashes or jumps.

import { BREATH, DIMMING, MOON_PHASES, PALETTE, WHEEL } from './config.js';
import { drawMoonPhase } from './phases.js';
import { angleDistance } from './puzzle.js';

const TWO_PI = Math.PI * 2;

/** Tiny seeded random so the stars sit in the same place every night. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const rand = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.85,
      r: 0.6 + rand() * 1.3,
      twinkle: rand() * TWO_PI,
      speed: 0.3 + rand() * 0.7,
    });
  }
  return stars;
})();

const FIREFLIES = (() => {
  const rand = mulberry32(77);
  const flies = [];
  for (let i = 0; i < 7; i++) {
    flies.push({
      x: 0.15 + rand() * 0.7,
      y: 0.55 + rand() * 0.35,
      r: 1.6 + rand() * 1.4,
      phase: rand() * TWO_PI,
      drift: 6 + rand() * 10,
    });
  }
  return flies;
})();

export class NightRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
  }

  resizeToDisplay() {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(200, Math.round(rect.height));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.width = w;
      this.height = h;
    }
  }

  get centerX() {
    return this.width / 2;
  }

  get wheelY() {
    return this.height * 0.52;
  }

  get wheelRadius() {
    return Math.min(this.width, this.height) * 0.27;
  }

  get tileRadius() {
    return Math.max(26, this.wheelRadius * 0.13);
  }

  /** Paint one whole frame: sky, wheel, veil, then words. */
  draw(state, timeSeconds) {
    const { ctx, width: w, height: h } = this;
    ctx.clearRect(0, 0, w, h);

    this.drawSky(state.dim, timeSeconds);
    if (state.phase === 'breath') {
      this.drawBreath(state, timeSeconds);
    } else {
      // Once the last tile settles, the wheel fades out over
      // BREATH.fadeSeconds instead of vanishing at the breathing cue.
      const fade = state.dial.done
        ? Math.max(0, Math.min(1, 1 - state.fadeT / BREATH.fadeSeconds))
        : 1;
      this.drawDial(state, timeSeconds, fade);
      this.drawTitle(state);
    }
    this.drawVeil(state.dim);
    if (state.phase === 'breath') this.drawBreathWords(state);
    else this.drawDialWords(state);
    this.drawSoundButton(state);
  }

  // ---- the sky ----------------------------------------------------------

  drawSky(dim, t) {
    const { ctx, width: w, height: h } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stars come out as the room dims: the darker it gets, the more there are.
    const starAlpha = 0.25 + DIMMING.starBoost * dim;
    for (const s of STARS) {
      const tw = 0.7 + 0.3 * Math.sin(t * s.speed + s.twinkle);
      ctx.globalAlpha = Math.min(1, starAlpha * tw);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // A few fireflies drift low across the garden, slow as sleep.
    for (const f of FIREFLIES) {
      const x = f.x * w + Math.sin(t * 0.12 + f.phase) * f.drift;
      const y = f.y * h + Math.cos(t * 0.09 + f.phase) * f.drift * 0.6;
      const glow = 0.25 + 0.2 * Math.sin(t * 0.5 + f.phase);
      ctx.globalAlpha = Math.max(0.05, glow) * (1 - dim * 0.4);
      ctx.fillStyle = '#e9d9a0';
      ctx.beginPath();
      ctx.arc(x, y, f.r, 0, TWO_PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /** The dimming veil: a dark wash that deepens one step per settled tile. */
  drawVeil(dim) {
    if (dim <= 0) return;
    const { ctx, width: w, height: h } = this;
    ctx.fillStyle = PALETTE.dimVeil;
    ctx.globalAlpha = dim * DIMMING.maxVeil;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  // ---- the dial ---------------------------------------------------------

  drawDial(state, t, fade = 1) {
    const { ctx } = this;
    const dial = state.dial;
    const cx = this.centerX;
    const cy = this.wheelY;
    const R = this.wheelRadius;

    // Every alpha below is scaled by `fade` so the whole dial — ring, notch,
    // tiles, centre moon — dissolves together instead of cutting out.
    ctx.save();
    ctx.globalAlpha = fade;

    // The wheel itself: a thin ring, breathing almost imperceptibly.
    const breathe = 1 + 0.004 * Math.sin(t * 0.5);
    ctx.strokeStyle = '#3a4370';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R * breathe, 0, TWO_PI);
    ctx.stroke();
    ctx.strokeStyle = '#2a3258';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.72 * breathe, 0, TWO_PI);
    ctx.stroke();

    // The notch at the top: a small crescent cradle that glows when the
    // wanted tile is near, inviting it home.
    const near = dial.wantedInNotch();
    const notchGlow = near ? 0.9 : 0.35;
    ctx.save();
    ctx.translate(cx, cy - R);
    ctx.globalAlpha = notchGlow * fade;
    ctx.strokeStyle = PALETTE.notch;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.tileRadius + 12, Math.PI * 0.15, Math.PI * 0.85, false);
    ctx.stroke();
    ctx.globalAlpha = notchGlow * 0.25 * fade;
    ctx.fillStyle = PALETTE.notch;
    ctx.beginPath();
    ctx.arc(0, 0, this.tileRadius + 20, 0, TWO_PI);
    ctx.fill();
    ctx.restore();

    // The eight moon tiles riding the wheel.
    for (let i = 0; i < WHEEL.tiles; i++) {
      const a = dial.tileAngle(i);
      const x = cx + Math.cos(a) * R;
      const y = cy + Math.sin(a) * R;
      const settled = dial.settled.has(i);
      const wanted = i === dial.wanted && !dial.done;

      if (settled) {
        ctx.globalAlpha = 0.22 * fade;
        ctx.strokeStyle = PALETTE.tileSettledRing;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.tileRadius + 9, 0, TWO_PI);
        ctx.stroke();
        ctx.globalAlpha = fade;
      }
      if (wanted) {
        const pulse = 0.5 + 0.3 * Math.sin(t * 1.4);
        ctx.globalAlpha = pulse * 0.35 * fade;
        ctx.fillStyle = PALETTE.tileGlow;
        ctx.beginPath();
        ctx.arc(x, y, this.tileRadius + 14, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = fade;
      }
      drawMoonPhase(ctx, x, y, this.tileRadius, MOON_PHASES[i].phase);
      if (settled) {
        ctx.globalAlpha = 0.85 * fade;
        ctx.strokeStyle = PALETTE.tileSettledRing;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, this.tileRadius + 4, 0, TWO_PI);
        ctx.stroke();
        ctx.globalAlpha = fade;
      }
    }

    // The centre: the phase the night is asking for, drawn large.
    const wantedPhase = MOON_PHASES[dial.wanted];
    const cr = this.tileRadius * 1.5;
    ctx.globalAlpha = 0.16 * fade;
    ctx.fillStyle = PALETTE.tileGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, cr + 22, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = fade;
    drawMoonPhase(ctx, cx, cy, cr, wantedPhase.phase);
    ctx.restore();
  }

  drawTitle(state) {
    const { ctx } = this;
    const cx = this.centerX;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 ${Math.round(this.height * 0.052)}px Georgia, "Times New Roman", serif`;
    ctx.fillText('Lullock', cx, this.height * 0.09);
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = `italic ${Math.round(this.height * 0.021)}px Georgia, serif`;
    ctx.fillText('one slow puzzle · it dims as you settle · it ends in breath', cx, this.height * 0.125);
    void state;
  }

  drawDialWords(state) {
    const { ctx } = this;
    const dial = state.dial;
    const cx = this.centerX;
    ctx.textAlign = 'center';

    if (!dial.done) {
      const wanted = MOON_PHASES[dial.wanted];
      ctx.fillStyle = PALETTE.textSoft;
      ctx.font = `${Math.round(this.height * 0.024)}px Georgia, serif`;
      ctx.fillText(`find the ${wanted.name}`, cx, this.wheelY + this.wheelRadius + 42);
    }

    // Eight small dots under the dial: one lights per settled tile.
    const dotY = this.wheelY + this.wheelRadius + 72;
    const gap = 26;
    const startX = cx - ((WHEEL.tiles - 1) * gap) / 2;
    for (let i = 0; i < WHEEL.tiles; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * gap, dotY, 4, 0, TWO_PI);
      if (dial.settled.has(i)) {
        ctx.fillStyle = PALETTE.tileSettledRing;
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.textFaint;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.fillStyle = PALETTE.textFaint;
    ctx.font = `italic ${Math.round(this.height * 0.02)}px Georgia, serif`;
    ctx.fillText('drag the dial slowly, or nudge it with ← →', cx, this.height * 0.955);
  }

  // ---- the breathing cue --------------------------------------------------

  drawBreath(state) {
    const { ctx } = this;
    const cue = state.breath;
    const cx = this.centerX;
    const cy = this.height * 0.48;
    const maxR = Math.min(this.width, this.height) * 0.19;
    const r = maxR * (0.45 + 0.55 * cue.circleSize);

    ctx.globalAlpha = 0.12;
    ctx.fillStyle = PALETTE.breathCircle;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.35, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = PALETTE.breathCircle;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TWO_PI);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawBreathWords(state) {
    const { ctx } = this;
    const cue = state.breath;
    const cx = this.centerX;
    ctx.textAlign = 'center';

    ctx.fillStyle = PALETTE.breathText;
    ctx.font = `300 ${Math.round(this.height * 0.042)}px Georgia, serif`;
    ctx.fillText(cue.word, cx, this.height * 0.78);

    if (!cue.finished) {
      // Three small dots: one per breath, filling as the night lets go.
      const dotY = this.height * 0.83;
      const gap = 24;
      const startX = cx - ((BREATH.breaths - 1) * gap) / 2;
      for (let i = 0; i < BREATH.breaths; i++) {
        ctx.beginPath();
        ctx.arc(startX + i * gap, dotY, 4, 0, TWO_PI);
        if (i < cue.breathNumber) {
          ctx.fillStyle = PALETTE.breathCircle;
          ctx.fill();
        } else {
          ctx.strokeStyle = PALETTE.textFaint;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = PALETTE.textSoft;
      ctx.font = `italic ${Math.round(this.height * 0.022)}px Georgia, serif`;
      ctx.fillText('the night is settled — tap anywhere to begin again', cx, this.height * 0.86);
    }
  }

  // ---- the quiet corner ---------------------------------------------------

  drawSoundButton(state) {
    const { ctx } = this;
    const x = this.width - 34;
    const y = 30;
    ctx.textAlign = 'center';
    ctx.globalAlpha = state.sound.muted ? 0.45 : 0.8;
    ctx.fillStyle = PALETTE.textSoft;
    ctx.font = `${Math.round(this.height * 0.024)}px Georgia, serif`;
    ctx.fillText('♪', x, y);
    if (state.sound.muted) {
      ctx.strokeStyle = PALETTE.textSoft;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - 14);
      ctx.lineTo(x + 9, y + 3);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
