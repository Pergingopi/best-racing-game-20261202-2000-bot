// Senja Circuit — draw orchestrator: the one call the main loop makes each
// frame, in the same order the old render.js drew: track scene, cars, HUD,
// centre message, screens, mute badge.
import { drawTrackScene } from './draw-track.js';
import { drawCars } from './draw-cars.js';
import { drawCentreMessage, drawHud } from './draw-hud.js';
import { drawFinish, drawMutedBadge, drawPaused, drawTitle } from './draw-screens.js';

export function draw(ctx, state) {
  drawTrackScene(ctx);
  drawCars(ctx, state);
  if (state.phase !== 'title') drawHud(ctx, state);
  drawCentreMessage(ctx, state);
  if (state.phase === 'title') {
    drawTitle(ctx, state, state.hoverStart);
  } else if (state.phase === 'finished') {
    drawFinish(ctx, state, state.hoverRestart);
  } else if (state.phase === 'paused') {
    drawPaused(ctx);
  }
  if (state.muted) drawMutedBadge(ctx);
}

export { TRACK_LENGTH } from './track.js';
