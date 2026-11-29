// Lullock — phases.js
// Drawing one moon phase: a disc whose lit part is the sunlit side and whose
// dark part is the night side. The lit fraction grows from new (0) to full
// (1) and the lit side flips from right (waxing) to left (waning) at full.

import { PALETTE } from './config.js';

/** Illuminated fraction of the disc for a cycle position 0..1. */
export function illuminatedFraction(phase) {
  return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

/**
 * Draw a moon of radius `r` at (x, y) for cycle position `phase`.
 * `lit` and `dark` are the colours of the two sides; the disc is clipped so
 * the shadow never spills outside it.
 */
export function drawMoonPhase(ctx, x, y, r, phase, lit = PALETTE.moonLit, dark = PALETTE.moonDark) {
  const litRight = phase < 0.5; // waxing lights the right side, waning the left
  // The terminator is an ellipse whose flat side is the phase: at a quarter
  // it is a straight line (half lit), at new/full it hugs the limb (none/all
  // lit). cos(2π·phase) gives its half-width, with the sign choosing whether
  // the lit side is a crescent or a gibbous.
  const k = Math.cos(2 * Math.PI * phase);
  const rx = r * Math.abs(k);

  ctx.save();
  ctx.translate(x, y);
  // Mirror the drawing for waning moons so the lit side sits on the left.
  ctx.scale(litRight ? 1 : -1, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  // The whole disc starts dark.
  ctx.fillStyle = dark;
  ctx.fillRect(-r, -r, r * 2, r * 2);

  // The lit region: the limb semicircle on the lit side, closed by the
  // elliptical terminator. A crescent's terminator bows toward the lit limb,
  // a gibbous one's bows away from it.
  ctx.fillStyle = lit;
  ctx.beginPath();
  ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
  ctx.ellipse(0, 0, rx, r, 0, Math.PI / 2, (3 * Math.PI) / 2, k >= 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // A faint rim so even a new moon stays visible against the night sky.
  // Keep whatever alpha the caller set (the wheel fade) instead of forcing 1.
  const baseAlpha = ctx.globalAlpha;
  ctx.strokeStyle = PALETTE.moonRim;
  ctx.globalAlpha = baseAlpha * 0.55;
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = baseAlpha;
}
