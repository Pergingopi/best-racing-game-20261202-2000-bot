// Senja Circuit — game entry point: state machine (title → countdown →
// racing → finished, plus pause), the fixed-step loop, and the deterministic
// screenshot hooks (?shot=start|race|corner|finish). Lap, position and
// finish logic live in race.js; all drawing in draw.js and its draw-*
// modules.
import { COLORS, TOTAL_LAPS, VIEW_W, VIEW_H } from './config.js';
import { TRACK_LENGTH } from './track.js';
import {
  autopilot,
  collideCars,
  createCar,
  placeOnGrid,
  stepCar,
} from './car.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { draw } from './draw.js';
import { applyShot } from './shots.js';
import {
  checkLapCrossings,
  finishPlayer as finishPlayerRace,
  resetRaceState,
  updatePosition,
} from './race.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);

function loadBest() {
  try {
    const v = window.localStorage.getItem('senja-circuit-best');
    return v === null ? null : Number(v);
  } catch {
    return null;
  }
}

function saveBest(t) {
  try {
    window.localStorage.setItem('senja-circuit-best', String(t));
  } catch {
    // Storage unavailable (private mode, file://): best time just isn't kept.
  }
}

const player = createCar({
  x: 0, y: 0, angle: 0,
  color: COLORS.player, dark: COLORS.playerDark, number: 7, name: 'KAMU',
});
const rival = createCar({
  x: 0, y: 0, angle: 0,
  color: COLORS.rival, dark: COLORS.rivalDark, number: 21, name: 'RAKA',
});

const state = {
  phase: 'title', // title | countdown | racing | paused | finished
  countdown: 3,
  raceTime: 0,
  position: 2,
  particles: [],
  bestTotal: loadBest(),
  startButton: { x: VIEW_W / 2 - 150, y: 420, w: 300, h: 64 },
  restartButton: { x: VIEW_W / 2 - 150, y: 420, w: 300, h: 64 },
  hoverStart: false,
  hoverRestart: false,
  muted: false,
  player,
  rival,
};

function resetRace() {
  placeOnGrid(player, 34, -28);
  placeOnGrid(rival, 34, 28);
  resetRaceState(state);
}

function startCountdown() {
  resetRace();
  state.phase = 'countdown';
  audio.unlock();
  audio.click();
}

// Finish for the player: race.js closes the race, this wires the side
// effects (fanfare, best-time save) around it.
function finishPlayer() {
  finishPlayerRace(state, (t) => {
    audio.finishFanfare();
    if (state.bestTotal === null || t < state.bestTotal) {
      state.bestTotal = t;
      saveBest(t);
    }
  });
}

function spawnSmoke(car) {
  if (state.particles.length > 220) return;
  const bx = car.x - Math.cos(car.angle) * 16;
  const by = car.y - Math.sin(car.angle) * 16;
  state.particles.push({
    x: bx + (Math.random() - 0.5) * 8,
    y: by + (Math.random() - 0.5) * 8,
    r: 7 + Math.random() * 5,
    life: 1,
  });
}

function updateParticles(dt) {
  for (const p of state.particles) p.life -= dt * 1.5;
  state.particles = state.particles.filter((p) => p.life > 0);
}

// One fixed physics step. `playerCtrl` is supplied by the caller (keyboard
// in live play, autopilot in screenshot simulation).
function stepWorld(dt, playerCtrl) {
  if (state.phase === 'countdown') {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after < before && after > 0) audio.countdownBeep(false);
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.raceTime = 0;
      audio.countdownBeep(true);
    }
    return;
  }
  if (state.phase !== 'racing') return;

  state.raceTime += dt;

  // Rival AI: full attack on its own line (lane -26, off the player's
  // line), with a gentle rubber band so the race stays close — a little
  // faster when behind, a little slower when ahead.
  const gap = player.progress - rival.progress;
  const rivalPace = gap > 250 ? 1.0 : gap < -350 ? 0.93 : 0.97;
  const rivalCtrl = autopilot(rival, rivalPace, -26);

  stepCar(player, playerCtrl, dt);
  stepCar(rival, rivalCtrl, dt);
  collideCars(player, rival);
  if (player.emitSmoke) spawnSmoke(player);
  if (rival.emitSmoke) spawnSmoke(rival);
  updateParticles(dt);

  // Lap crossings, for both cars (race.js), then the P1/P2 badge.
  checkLapCrossings(state, {
    onPlayerLap: () => audio.lapBeep(),
    onPlayerFinish: () => finishPlayer(),
  });
  updatePosition(state);

  const speedRatio = Math.min(1, Math.abs(player.speed) / 470);
  audio.engine(speedRatio, playerCtrl.throttle ? 1 : 0, true);
  audio.skid(player.drifting ? 1 : player.offTrack && Math.abs(player.speed) > 200 ? 0.5 : 0);
}

// Live-play input, handled once per animation frame.
function handleInput() {
  if (input.wasPressed('mute')) {
    state.muted = audio.toggleMute();
  }
  if (state.phase === 'title') {
    state.hoverStart = input.isHover(state.startButton);
    if (input.wasPressed('start') || input.clickedIn(state.startButton)) {
      startCountdown();
    }
    return;
  }
  if (state.phase === 'finished') {
    state.hoverRestart = input.isHover(state.restartButton);
    if (input.wasPressed('restart') || input.clickedIn(state.restartButton)) {
      startCountdown();
    }
    return;
  }
  if (input.wasPressed('restart')) {
    startCountdown();
    return;
  }
  if (input.wasPressed('pause')) {
    if (state.phase === 'racing' || state.phase === 'countdown') {
      state.phase = 'paused';
      audio.engine(0, 0, false);
      audio.skid(0);
    } else if (state.phase === 'paused') {
      state.phase = state.countdown > 0 ? 'countdown' : 'racing';
    }
  }
}

// The public handle the screenshot module uses: everything it needs to
// drive the world deterministically without touching the live loop.
const game = {
  state,
  player,
  rival,
  resetRace,
  startCountdown,
  stepWorld,
  autopilotFor(car, pace, lane = 0) { return autopilot(car, pace, lane); },
  beginRacing() {
    resetRace();
    state.phase = 'racing';
    state.raceTime = 0;
  },
  forceFinish(playerWon) {
    // Fill in plausible lap times around a 31 s race, then close the race.
    const total = 30.6;
    player.lapTimes = [9.8, 10.2, 10.6];
    player.bestLap = 9.8;
    player.lap = TOTAL_LAPS + 1;
    player.progress = TOTAL_LAPS * TRACK_LENGTH + 40;
    rival.lapTimes = [10.1, 10.4, 10.8];
    rival.bestLap = 10.1;
    rival.lap = TOTAL_LAPS + 1;
    rival.progress = TOTAL_LAPS * TRACK_LENGTH - (playerWon ? 180 : -260);
    rival.finished = true;
    rival.finishTime = total + (playerWon ? 1.8 : -1.6);
    player.finished = true;
    player.finishTime = total;
    state.raceTime = total;
    state.phase = 'finished';
    updatePosition(state);
    if (state.bestTotal === null || total < state.bestTotal) state.bestTotal = total;
  },
};

// --- Main loop ---------------------------------------------------------------
resetRace();

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  handleInput();
  if (state.phase === 'countdown' || state.phase === 'racing') {
    acc += dt;
    while (acc >= STEP) {
      stepWorld(STEP, input.driveControls());
      acc -= STEP;
    }
  }
  draw(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Deterministic screenshot mode: build the frame once, draw it, and hold
  // it still — no wall-clock stepping, no audio, no randomness beyond the
  // fixed seed.
  applyShot(game, shotName);
  draw(ctx, state);
} else {
  requestAnimationFrame(frame);
}
