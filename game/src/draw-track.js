// Senja Circuit — the track scene: grass and trackside dressing, the
// asphalt ribbon with kerbs and the checkered start line. Drawn first, in
// this order, under everything else.
import { COLORS, TRACK_HALF_WIDTH, VIEW_W, VIEW_H } from './config.js';
import { DECOR, KERBS, pointAtDistance } from './track.js';
import { traceCentreline, traceOffset } from './canvas-helpers.js';

function drawGrass(ctx) {
  ctx.fillStyle = COLORS.grassA;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Subtle mow stripes across the infield.
  ctx.fillStyle = COLORS.grassB;
  for (let y = 0; y < VIEW_H; y += 96) {
    ctx.fillRect(0, y, VIEW_W, 48);
  }
}

function drawDecor(ctx) {
  // Tyre stacks ringing the outside of the circuit.
  for (const t of DECOR.tyres) {
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Trees: dark canopy with a lighter crown.
  for (const tr of DECOR.trees) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.arc(tr.x + 3, tr.y + 4, tr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tr.shade > 0.5 ? '#2c5a24' : '#356b2a';
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c8a3c';
    ctx.beginPath();
    ctx.arc(tr.x - tr.r * 0.25, tr.y - tr.r * 0.25, tr.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrack(ctx) {
  // Runoff apron, then asphalt, then edge and centre lines.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = COLORS.runoff;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2 + 26;
  traceCentreline(ctx);
  ctx.stroke();
  ctx.strokeStyle = COLORS.asphalt;
  ctx.lineWidth = TRACK_HALF_WIDTH * 2;
  traceCentreline(ctx);
  ctx.stroke();
  ctx.strokeStyle = COLORS.asphaltEdge;
  ctx.lineWidth = 3;
  traceOffset(ctx, TRACK_HALF_WIDTH - 4);
  ctx.stroke();
  traceOffset(ctx, -(TRACK_HALF_WIDTH - 4));
  ctx.stroke();
  ctx.strokeStyle = COLORS.centreLine;
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  traceCentreline(ctx);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kerb blocks on the outside of tight corners.
  for (const k of KERBS) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);
    ctx.fillStyle = k.red ? COLORS.kerbRed : COLORS.kerbWhite;
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
}

function drawStartLine(ctx) {
  const p = pointAtDistance(0);
  const cols = 8;
  const rows = 2;
  const cellW = (TRACK_HALF_WIDTH * 2) / cols;
  const cellH = 9;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? COLORS.checkLight : COLORS.checkDark;
      ctx.fillRect(-TRACK_HALF_WIDTH + c * cellW, -cellH + r * cellH, cellW, cellH);
    }
  }
  ctx.restore();
  // "SENJA" painted on the verge beside the start straight, kept upright:
  // when the start-line tangent points left, rotate it half a turn back.
  ctx.save();
  ctx.translate(p.x, p.y);
  let textAngle = p.angle;
  if (Math.cos(textAngle) < 0) textAngle += Math.PI;
  ctx.rotate(textAngle);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S E N J A', 0, -TRACK_HALF_WIDTH - 26);
  ctx.restore();
}

// The whole static scene, in the order the old render.js drew it.
export function drawTrackScene(ctx) {
  drawGrass(ctx);
  drawTrack(ctx);
  drawStartLine(ctx);
  drawDecor(ctx);
}
