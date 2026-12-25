// input.js — keyboard and mouse, turned into held keys, edge-triggered presses, a movement axis and a click.
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);
const RUN_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(target) {
  const input = {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false },
    gestured: false,
  };
  const down = (event) => {
    if (MOVE_KEYS.has(event.code)) event.preventDefault();
    if (!input.held.has(event.code)) input.pressed.add(event.code);
    input.held.add(event.code);
    input.gestured = true;
  };
  const up = (event) => {
    input.held.delete(event.code);
  };
  const move = (event) => {
    const rect = event.currentTarget.getBoundingClientRect ? event.currentTarget.getBoundingClientRect() : { left: 0, top: 0 };
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  };
  const mouseDown = (event) => {
    move(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.gestured = true;
  };
  const mouseUp = () => {
    input.mouse.down = false;
  };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  target.addEventListener('blur', () => input.held.clear());
  target.addEventListener('mousemove', move, { passive: true });
  target.addEventListener('mousedown', mouseDown);
  target.addEventListener('mouseup', mouseUp);
  return input;
}

/** The movement axis from WASD and the arrow keys: x in {-1, 0, 1}, y in {-1, 0, 1} (y positive is south). */
export function axis(input) {
  let x = 0;
  let y = 0;
  if (input.held.has('KeyA') || input.held.has('ArrowLeft')) x -= 1;
  if (input.held.has('KeyD') || input.held.has('ArrowRight')) x += 1;
  if (input.held.has('KeyW') || input.held.has('ArrowUp')) y -= 1;
  if (input.held.has('KeyS') || input.held.has('ArrowDown')) y += 1;
  return { x, y };
}

export function isHeld(input, code) {
  return input.held.has(code);
}

/** True while Shift is held. */
export function isRunning(input) {
  for (const key of RUN_KEYS) if (input.held.has(key)) return true;
  return false;
}

/** The movement order for one step: the axis and whether to run, for the walker and the pickup to read. */
export function steer(input) {
  return { ...axis(input), run: isRunning(input) };
}

/** True once per key press; the press is consumed. */
export function consumePress(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

/** A synthetic key press, for poses and tests. */
export function press(input, code) {
  input.pressed.add(code);
  input.held.add(code);
}

export function release(input, code) {
  input.held.delete(code);
}
/** Call at the end of every fixed step so presses and clicks last exactly one step. */
export function endStep(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
