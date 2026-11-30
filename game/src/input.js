// Emberwild — keyboard and mouse. The game reads this one object each
// frame: a move vector, a queued click in world coordinates, and one-shot
// craft / eat requests. The canvas translates screen clicks to world
// points with the camera it was drawn with.
export function createInput() {
  return {
    keys: new Set(),
    mx: 0,
    my: 0,
    click: null, // { wx, wy } consumed by the next step
    craft: null, // 'campfire' | 'wall' — one shot
    eat: false, // one shot
    restart: false, // one shot (R on the game-over screen)
    // Hotbar buttons the HUD draws, in screen pixels, for click tests.
    hotbar: [],
  };
}

const KEY_CRAFT = { Digit1: 'campfire', KeyQ: 'campfire', Digit2: 'wall', KeyE: 'wall' };

export function attachInput(input, canvas, toWorld) {
  const down = (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    const craft = KEY_CRAFT[event.code];
    if (craft) input.craft = craft;
    if (event.code === 'Digit3') input.eat = true;
    if (event.code === 'KeyR') input.restart = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  };
  const up = (event) => input.keys.delete(event.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (event.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (event.clientY - rect.top) * (canvas.height / rect.height);
    // Hotbar first: a click on a recipe button crafts or eats.
    for (const button of input.hotbar) {
      if (sx >= button.x && sx <= button.x + button.w && sy >= button.y && sy <= button.y + button.h) {
        if (button.action === 'eat') input.eat = true;
        else input.craft = button.action;
        return;
      }
    }
    input.click = toWorld(sx, sy);
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

/** Recompute the move vector from the keys held down this frame. */
export function pollKeys(input) {
  const k = input.keys;
  let mx = 0;
  let my = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) my -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) my += 1;
  input.mx = mx;
  input.my = my;
}

/** Take the one-shot requests out of the input for this step. */
export function takeShots(input) {
  const shots = { click: input.click, craft: input.craft, eat: input.eat, restart: input.restart };
  input.click = null;
  input.craft = null;
  input.eat = false;
  input.restart = false;
  return shots;
}
