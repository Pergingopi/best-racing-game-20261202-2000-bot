// Senja Circuit — the full-screen overlays: title, finish results, pause,
// plus the small mute badge the frame draws last.
import { COLORS, VIEW_W, VIEW_H } from './config.js';
import { formatTime, panel, roundRect } from './canvas-helpers.js';

function drawButton(ctx, rect, label, hover) {
  ctx.fillStyle = hover ? '#ff9a3d' : COLORS.player;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#1c1206';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

export function drawTitle(ctx, state, hoverStart) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 118, 660, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudAccent;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('SENJA CIRCUIT', VIEW_W / 2, 196);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Balapan sirkuit top-down  •  3 lap  •  kalahkan RAKA, rival AI', VIEW_W / 2, 236);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245,242,232,0.9)';
  ctx.fillText('↑ / W — gas      ↓ / S — rem      ← → / A D — belok', VIEW_W / 2, 286);
  ctx.fillText('Spasi — handbrake (drift)      R — restart      P — jeda      M — bisu', VIEW_W / 2, 314);
  ctx.fillText('Lepas dari aspal = rumput, mobil melambat. Potong tikungan dengan drift!', VIEW_W / 2, 342);
  if (state.bestTotal !== null) {
    ctx.fillStyle = COLORS.hudAccent;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText(`Waktu terbaikmu: ${formatTime(state.bestTotal)}`, VIEW_W / 2, 380);
  }
  drawButton(ctx, state.startButton, '▶  MULAI BALAPAN', hoverStart);
  ctx.fillStyle = 'rgba(245,242,232,0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('atau tekan Enter — klik juga bisa', VIEW_W / 2, 512);
}

export function drawFinish(ctx, state, hoverRestart) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 300, 120, 600, 400);
  ctx.textAlign = 'center';
  const won = state.position === 1;
  ctx.fillStyle = won ? COLORS.hudAccent : COLORS.hudText;
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(won ? '🏆  MENANG!' : 'FINISH — P2', VIEW_W / 2, 196);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`Total  ${formatTime(state.player.finishTime)}`, VIEW_W / 2, 244);
  ctx.fillText(`Lap terbaik  ${formatTime(state.player.bestLap)}`, VIEW_W / 2, 278);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245,242,232,0.9)';
  state.player.lapTimes.forEach((t, i) => {
    ctx.fillText(`Lap ${i + 1} — ${formatTime(t)}`, VIEW_W / 2, 312 + i * 26);
  });
  drawButton(ctx, state.restartButton, '↻  BALAPAN LAGI  (R)', hoverRestart);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 14, 10, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Tekan P untuk lanjut', VIEW_W / 2, VIEW_H / 2 + 44);
}

export function drawMutedBadge(ctx) {
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245,242,232,0.8)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('🔇 bisu (M)', VIEW_W - 18, VIEW_H - 118);
}
