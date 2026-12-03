// Senja Circuit — the in-race HUD (lap/time/best, position badge, speed,
// controls hint, rival gap, minimap) and the centre-screen messages
// (countdown, wrong way, final lap).
import { COLORS, PX_TO_KMH, TOTAL_LAPS, VIEW_W, VIEW_H } from './config.js';
import { TRACK, pointAtDistance } from './track.js';
import { formatTime, panel } from './canvas-helpers.js';

export function drawHud(ctx, state) {
  const { player, rival, raceTime } = state;
  ctx.textBaseline = 'alphabetic';

  // Top-left: lap, time, best lap.
  panel(ctx, 16, 14, 250, 108);
  ctx.fillStyle = COLORS.hudText;
  ctx.textAlign = 'left';
  ctx.font = 'bold 30px system-ui, sans-serif';
  const lapText = player.finished ? `FINISH` : `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`;
  ctx.fillText(lapText, 32, 50);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillText(`TIME  ${formatTime(raceTime)}`, 32, 80);
  ctx.fillStyle = COLORS.hudText;
  ctx.fillText(`BEST  ${formatTime(player.bestLap)}`, 32, 106);

  // Position badge under the lap panel.
  const pos = state.position;
  panel(ctx, 16, 130, 110, 44);
  ctx.fillStyle = pos === 1 ? COLORS.hudAccent : COLORS.hudText;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(pos === 1 ? 'P1  ★' : 'P2', 32, 162);

  // Bottom-right: speed.
  panel(ctx, VIEW_W - 236, VIEW_H - 96, 220, 80);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px system-ui, sans-serif';
  const kmh = Math.round(Math.abs(player.speed) * PX_TO_KMH);
  ctx.fillText(String(kmh), VIEW_W - 96, VIEW_H - 36);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.fillText('km/h', VIEW_W - 30, VIEW_H - 36);
  // Speed bar.
  const ratio = Math.min(1, Math.abs(player.speed) / 470);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(VIEW_W - 220, VIEW_H - 26, 188, 8);
  ctx.fillStyle = ratio > 0.85 ? '#e0483e' : COLORS.hudAccent;
  ctx.fillRect(VIEW_W - 220, VIEW_H - 26, 188 * ratio, 8);

  // Bottom-left: controls hint.
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245,242,232,0.85)';
  ctx.fillText('↑/W gas   ↓/S rem   ←→/A D belok   Spasi handbrake   R restart   P jeda', 18, VIEW_H - 16);

  // Rival gap, top-centre.
  const gapM = Math.abs(player.progress - rival.progress) / 10;
  const ahead = player.progress >= rival.progress;
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = COLORS.hudText;
  const gapText = state.phase === 'racing'
    ? (ahead ? `+${gapM.toFixed(1)} m dari RAKA` : `-${gapM.toFixed(1)} m dari RAKA`)
    : 'RAKA — rival AI';
  ctx.fillText(gapText, VIEW_W / 2, 34);

  drawMinimap(ctx, state);
}

function drawMinimap(ctx, state) {
  const w = 196;
  const h = 118;
  const x0 = VIEW_W - w - 16;
  const y0 = 14;
  panel(ctx, x0, y0, w, h);
  const sx = (w - 24) / VIEW_W;
  const sy = (h - 24) / VIEW_H;
  const s = Math.min(sx, sy);
  const ox = x0 + 12;
  const oy = y0 + 12;
  ctx.strokeStyle = 'rgba(245,242,232,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  TRACK.points.forEach(([x, y], i) => {
    const px = ox + x * s;
    const py = oy + y * s;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  const dot = (car, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + car.x * s, oy + car.y * s, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#10160f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };
  dot(state.rival, COLORS.rival);
  dot(state.player, COLORS.player);
  // Start line tick on the minimap.
  const p0 = pointAtDistance(0);
  ctx.fillStyle = COLORS.checkLight;
  ctx.fillRect(ox + p0.x * s - 2, oy + p0.y * s - 2, 4, 4);
}

// Centre-screen message (countdown, wrong way, final lap).
export function drawCentreMessage(ctx, state) {
  ctx.textAlign = 'center';
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    ctx.fillStyle = 'rgba(12,16,12,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = n === 0 ? '#7ee787' : COLORS.hudText;
    ctx.font = 'bold 150px system-ui, sans-serif';
    ctx.fillText(n === 0 ? 'GO!' : String(n), VIEW_W / 2, VIEW_H / 2 + 55);
    return;
  }
  if (state.player.wrongWay && state.phase === 'racing') {
    ctx.fillStyle = '#ff5a4e';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('⚠ ARAH SALAH — PUTAR BALIK', VIEW_W / 2, 120);
  } else if (state.player.lap === TOTAL_LAPS && state.phase === 'racing' && !state.player.finished) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('LAP TERAKHIR!', VIEW_W / 2, 110);
  }
}
