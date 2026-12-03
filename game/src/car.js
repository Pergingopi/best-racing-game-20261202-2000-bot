// Senja Circuit — car physics and drivers. One arcade model drives both the
// player car and the AI rival; the only difference is who fills in the
// controls each step (keyboard, or the autopilot that chases the racing line).
import { PHYS } from './config.js';
import {
  TRACK_LENGTH,
  curvatureAhead,
  isOffTrack,
  nearestSample,
  pointAtDistance,
} from './track.js';

export function createCar({ x, y, angle, color, dark, number, name }) {
  return {
    x, y, angle,
    vx: 0, vy: 0,
    speed: 0, // signed forward speed, px/s
    color, dark, number, name,
    progress: 0, // unwrapped distance along the lap, px
    lastIndex: 0,
    lap: 1,
    lapStart: 0, // race clock at the start of the current lap
    lapTimes: [],
    bestLap: null,
    finished: false,
    finishTime: null,
    offTrack: false,
    drifting: false,
    wrongWaySince: null,
    wrongWay: false,
    smokeTimer: 0,
  };
}

// Place a car on the grid: a distance behind the start line, offset across
// the road so two cars sit side by side.
export function placeOnGrid(car, distanceBehind, lateral) {
  const p = pointAtDistance(-distanceBehind);
  const nx = -Math.sin(p.angle);
  const ny = Math.cos(p.angle);
  car.x = p.x + nx * lateral;
  car.y = p.y + ny * lateral;
  car.angle = p.angle;
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.progress = -distanceBehind;
  car.lastIndex = p.index;
  car.lap = 1;
  car.lapTimes = [];
  car.bestLap = null;
  car.finished = false;
  car.finishTime = null;
  car.wrongWay = false;
  car.wrongWaySince = null;
}

// Advance one car one fixed step. `ctrl` is { throttle, brake, steer (-1..1),
// handbrake }. Returns nothing; the car's fields are updated in place.
export function stepCar(car, ctrl, dt) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const lx = -fy;
  const ly = fx;

  let vF = car.vx * fx + car.vy * fy;
  let vL = car.vx * lx + car.vy * ly;

  car.offTrack = isOffTrack(car.x, car.y);
  const maxSpeed = car.offTrack ? PHYS.grassMaxSpeed : PHYS.roadMaxSpeed;

  // Steering: full lock turns hardest at moderate speed, less at top speed,
  // and a little extra when crawling out of a hairpin.
  const speedFactor = Math.min(1, Math.abs(vF) / 200);
  const steerAuthority = PHYS.steerRate * (0.35 + 0.65 * (1 - Math.min(1, Math.abs(vF) / PHYS.roadMaxSpeed)))
    * (speedFactor < 0.15 ? PHYS.steerLowSpeedBoost : 1);
  // No turning while stationary: the turn rate scales with road speed.
  const move = Math.min(1, Math.abs(vF) / 50);
  car.angle += ctrl.steer * steerAuthority * Math.sign(vF || 1) * dt * move;

  // Recompute the forward axis after steering.
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nlx = -nfy;
  const nly = nfx;
  vF = car.vx * nfx + car.vy * nfy;
  vL = car.vx * nlx + car.vy * nly;

  if (ctrl.throttle) vF += PHYS.engineAccel * dt;
  if (ctrl.brake) {
    vF -= (vF > 30 ? PHYS.brakeAccel : PHYS.engineAccel * 0.7) * dt;
  }
  if (vF > maxSpeed) vF = Math.max(maxSpeed, vF - PHYS.engineAccel * 2.4 * dt);
  if (vF < -PHYS.reverseMax) vF = -PHYS.reverseMax;
  // Drag: stronger on grass, plus rolling drag always.
  vF -= vF * (PHYS.drag + (car.offTrack ? PHYS.grassDrag : 0)) * dt;
  if (!ctrl.throttle && !ctrl.brake && Math.abs(vF) < 8) vF = 0;

  // Lateral grip: the handbrake (Space) breaks the rear loose for drifting.
  const grip = ctrl.handbrake ? PHYS.gripHandbrake : car.offTrack ? PHYS.gripGrass : PHYS.gripRoad;
  vL *= Math.exp(-grip * dt);
  car.drifting = ctrl.handbrake && Math.abs(vF) > 140;

  car.vx = nfx * vF + nlx * vL;
  car.vy = nfy * vF + nly * vL;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = vF;

  // Smoke while drifting or scrubbing across grass.
  car.smokeTimer -= dt;
  if ((car.drifting || (car.offTrack && Math.abs(vF) > 200)) && car.smokeTimer <= 0) {
    car.smokeTimer = 0.05;
    car.emitSmoke = true;
  } else {
    car.emitSmoke = false;
  }

  // Lap progress: nearest sample, unwrapped so crossing the start line
  // keeps counting up instead of jumping back to zero.
  const near = nearestSample(car.x, car.y);
  // 720 samples around the lap: a jump past half the lap means we wrapped.
  const SAMPLE_COUNT = 720;
  let delta = near.index - car.lastIndex;
  if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
  if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
  car.lastIndex = near.index;
  const prev = car.progress;
  car.progress += delta * (TRACK_LENGTH / SAMPLE_COUNT);
  car.progress = Math.max(car.progress, prev - 4); // never teleport backwards

  // Wrong-way detection: sustained backwards progress while moving.
  if (car.progress < prev - 1 && Math.abs(vF) > 60) {
    if (car.wrongWaySince === null) car.wrongWaySince = 0;
    car.wrongWaySince += dt;
    car.wrongWay = car.wrongWaySince > 1.2;
  } else {
    car.wrongWaySince = null;
    car.wrongWay = false;
  }
}

// The autopilot: chase a lookahead point on the racing line and brake for
// corners. `pace` scales the target speed (1.0 = full attack); `lane` is a
// lateral offset from the centreline in px, so two cars hold different
// lines instead of stacking on top of each other.
export function autopilot(car, pace = 1, lane = 0) {
  const look = pointAtDistance(car.progress + 110);
  const nx = -Math.sin(look.angle);
  const ny = Math.cos(look.angle);
  const desired = Math.atan2(look.y + ny * lane - car.y, look.x + nx * lane - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Corner speed from the curvature ahead: tight corners mean slow down.
  const c1 = Math.abs(curvatureAhead(car.progress, 90));
  const c2 = Math.abs(curvatureAhead(car.progress, 190));
  const corner = Math.max(c1, c2);
  let target = PHYS.roadMaxSpeed * pace;
  if (corner > 0.004) target = Math.min(target, 260);
  else if (corner > 0.0022) target = Math.min(target, 350);
  else if (corner > 0.0012) target = Math.min(target, 420);

  return {
    steer,
    throttle: car.speed < target,
    brake: car.speed > target + 25,
    handbrake: false,
  };
}

// Keep two cars from overlapping: push them apart along the line between
// their centres and bleed a little speed.
export function collideCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = 30;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  const push = (min - d) / 2;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (rel < 0) {
    a.vx += nx * rel * 0.4;
    a.vy += ny * rel * 0.4;
    b.vx -= nx * rel * 0.4;
    b.vy -= ny * rel * 0.4;
  }
}

// Record a lap crossing for a car at race time `t`. Returns the lap time.
export function crossLapLine(car, t) {
  const lapTime = t - car.lapStart;
  car.lapTimes.push(lapTime);
  if (car.bestLap === null || lapTime < car.bestLap) car.bestLap = lapTime;
  car.lapStart = t;
  car.lap += 1;
  return lapTime;
}
