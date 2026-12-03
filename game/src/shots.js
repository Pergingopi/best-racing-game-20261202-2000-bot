// Senja Circuit — deterministic screenshot setups (?shot=...&seed=...).
// Each shot drives the real physics with the autopilot for a fixed number
// of steps, so the frame a screenshot catches is reproducible: same seed,
// same frame, every run. No wall clock, no Math.random, no audio.
import { TOTAL_LAPS } from './config.js';
import { TRACK_LENGTH, curvatureAhead } from './track.js';

const STEP = 1 / 60;

// Run the world for `seconds` with both cars on autopilot. `playerPace`
// makes the player a touch faster than the rival so the race reads as a
// contest the player is winning. The player's autopilot holds lane +22,
// the rival lane -26, so the two cars never stack on one line.
function simulate(game, seconds, playerPace = 1.0) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const ctrl = game.autopilotFor(game.player, playerPace, 22);
    game.stepWorld(STEP, ctrl);
    if (game.state.phase !== 'racing') break;
  }
}

export function applyShot(game, name) {
  const { state } = game;
  if (name === 'start') {
    // The cover: lights just went out, both cars launching off the grid,
    // the checkered line right behind them, HUD fully readable.
    game.beginRacing();
    simulate(game, 0.7, 1.0);
    state.raceTime = 0.67;
    return;
  }
  if (name === 'race') {
    // Mid-race on lap 2: flat out on a straight, rival in the mirror.
    game.beginRacing();
    simulate(game, 13.5, 1.0);
    return;
  }
  if (name === 'corner') {
    // A tight corner on lap 2: brake, turn in, handbrake drift with smoke.
    game.beginRacing();
    simulate(game, 8.0, 1.0);
    // Keep driving until the road ahead bends hard, then drift through it.
    let guard = 0;
    while (Math.abs(curvatureAhead(game.player.progress, 70)) < 0.0042 && guard++ < 60 * 12) {
      game.stepWorld(STEP, game.autopilotFor(game.player, 1.0, 22));
    }
    for (let i = 0; i < 26; i++) {
      const ctrl = game.autopilotFor(game.player, 1.0, 22);
      ctrl.handbrake = true;
      ctrl.steer = Math.sign(curvatureAhead(game.player.progress, 40)) * 1;
      game.stepWorld(STEP, ctrl);
    }
    return;
  }
  if (name === 'finish') {
    // The results screen after three laps: player wins, times on the board.
    game.beginRacing();
    simulate(game, 95, 1.03);
    if (state.phase !== 'finished') game.forceFinish(true);
    return;
  }
  // Unknown shot name: fall back to the title screen.
  game.resetRace();
  state.phase = 'title';
}

export { TOTAL_LAPS, TRACK_LENGTH };
