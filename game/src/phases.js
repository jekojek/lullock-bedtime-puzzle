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
  const litFraction = illuminatedFraction(phase);
  const litRight = phase < 0.5; // waxing lights the right side, waning the left

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  // The whole disc starts lit.
  ctx.fillStyle = lit;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  // The night side is a second disc of the same size sliding across: centred
  // on the moon at new, off to the lit side at full, half across at quarter.
  const shadowOffset = (litRight ? -1 : 1) * 2 * r * litFraction;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x + shadowOffset, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // A faint rim so even a new moon stays visible against the night sky.
  ctx.strokeStyle = PALETTE.moonRim;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
