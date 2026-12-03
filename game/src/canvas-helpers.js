// Senja Circuit — canvas helpers shared by the draw-* modules: a rounded
// rectangle path, the HUD panel fill, centreline tracing for the track
// ribbon, and race-time formatting.
import { COLORS } from './config.js';
import { TRACK } from './track.js';

// Format a race time in seconds as M:SS.cc.
export function formatTime(t) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A translucent HUD panel: fill only, the caller sets text on top.
export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
}

export function traceCentreline(ctx) {
  ctx.beginPath();
  TRACK.points.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

export function traceOffset(ctx, offset) {
  ctx.beginPath();
  TRACK.points.forEach((_, i) => {
    const [px, py] = TRACK.points[i];
    const [tx, ty] = TRACK.tangents[i];
    const x = px + -ty * offset;
    const y = py + tx * offset;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}
