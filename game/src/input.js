// Senja Circuit — keyboard and mouse input. Keys are tracked as a live set;
// mouse clicks are delivered as canvas coordinates, consumed once, so the
// game can offer clickable Start / Restart buttons alongside the keys.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // keys hit since the last frame (edge-triggered)
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'handbrake',
    Enter: 'start', NumpadEnter: 'start',
    KeyR: 'restart',
    KeyP: 'pause', Escape: 'pause',
    KeyM: 'mute',
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    event.preventDefault();
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('click', (event) => {
    const p = canvasPos(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.clicked = true;
  });

  return {
    keys,
    mouse,
    // True once, on the frame the key went down.
    wasPressed(action) { return pressed.has(action); },
    // True while a movement key is held, for the player car.
    driveControls() {
      return {
        throttle: keys.has('up'),
        brake: keys.has('down'),
        steer: (keys.has('left') ? -1 : 0) + (keys.has('right') ? 1 : 0),
        handbrake: keys.has('handbrake'),
      };
    },
    // Was the point clicked this frame? Consumes the click.
    clickedIn(rect) {
      if (!mouse.clicked) return false;
      const hit = mouse.x >= rect.x && mouse.x <= rect.x + rect.w
        && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
      if (hit) mouse.clicked = false;
      return hit;
    },
    isHover(rect) {
      return mouse.x >= rect.x && mouse.x <= rect.x + rect.w
        && mouse.y >= rect.y && mouse.y <= rect.y + rect.h;
    },
    // Call at the end of each frame: clears edge-triggered state.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
