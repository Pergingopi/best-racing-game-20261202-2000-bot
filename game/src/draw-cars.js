// Senja Circuit — the cars and their tyre smoke. The rival draws first so
// the player car sits on top when the two overlap.
import { roundRect } from './canvas-helpers.js';

function drawCar(ctx, car) {
  ctx.save();
  ctx.translate(car.x, car.y);
  // Soft shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(3, 5, 20, 12, car.angle, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(car.angle);
  // Wheels.
  ctx.fillStyle = '#161616';
  const wheels = [[-11, -11], [9, -11], [-11, 9], [9, 9]];
  for (const [wx, wy] of wheels) ctx.fillRect(wx - 1, wy - 4, 7, 8);
  // Body: rounded nose, cockpit, stripe and number.
  ctx.fillStyle = car.color;
  roundRect(ctx, -17, -9, 34, 18, 6);
  ctx.fill();
  ctx.fillStyle = car.dark;
  roundRect(ctx, -17, -9, 8, 18, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(-4, -6, 12, 12);
  ctx.fillStyle = '#1c2733';
  roundRect(ctx, 0, -5, 8, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), -10, 0);
  // Headlights.
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(15, -7, 2, 4);
  ctx.fillRect(15, 3, 2, 4);
  ctx.restore();
}

function drawSmoke(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = `rgba(210, 210, 210, ${0.34 * p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1.6 - p.life * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCars(ctx, state) {
  drawSmoke(ctx, state.particles);
  // Rival first so the player car draws on top when they overlap.
  drawCar(ctx, state.rival);
  drawCar(ctx, state.player);
}
