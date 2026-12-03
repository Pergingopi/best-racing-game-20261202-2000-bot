// Senja Circuit — race state: lap crossings, position and finish. Pure
// logic over the shared state object; the caller (main.js) owns audio and
// persistence, supplied as hooks, so this module stays side-effect free
// except for the state it is given.
import { TOTAL_LAPS } from './config.js';
import { TRACK_LENGTH } from './track.js';
import { crossLapLine } from './car.js';

// Reset the per-race counters on the shared state (grid placement itself
// stays in main.js, next to the car objects).
export function resetRaceState(state) {
  state.raceTime = 0;
  state.countdown = 3;
  state.position = 2;
  state.particles = [];
  state.player.lapStart = 0;
  state.rival.lapStart = 0;
}

// Close the race for the player at the current race time. `onFinish` runs
// the caller's side effects (finish fanfare, best-time save) with the
// finish time.
export function finishPlayer(state, onFinish) {
  const { player } = state;
  player.finished = true;
  player.finishTime = state.raceTime;
  state.phase = 'finished';
  onFinish(state.raceTime);
}

// P1/P2: from finish times once a car is done, else from lap progress.
export function updatePosition(state) {
  const { player, rival } = state;
  if (player.finished && rival.finished) {
    state.position = player.finishTime <= rival.finishTime ? 1 : 2;
  } else if (player.finished) {
    state.position = 1;
  } else if (rival.finished) {
    state.position = 2;
  } else {
    state.position = player.progress >= rival.progress ? 1 : 2;
  }
}

// Lap crossings for both cars, in the order the loop always ran them:
// player first, then rival. Hooks: onPlayerLap (a lap line, race goes on),
// onPlayerFinish (the player just completed the last lap).
export function checkLapCrossings(state, hooks) {
  const { player, rival } = state;
  if (!player.finished && player.progress >= player.lap * TRACK_LENGTH) {
    crossLapLine(player, state.raceTime);
    if (player.lap > TOTAL_LAPS) hooks.onPlayerFinish();
    else hooks.onPlayerLap();
  }
  if (!rival.finished && rival.progress >= rival.lap * TRACK_LENGTH) {
    crossLapLine(rival, state.raceTime);
    if (rival.lap > TOTAL_LAPS) {
      rival.finished = true;
      rival.finishTime = state.raceTime;
    }
  }
}
