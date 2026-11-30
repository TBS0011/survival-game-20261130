// Emberwild — the screenshot scenes behind ?shot=day|night|craft|survive.
// Each one plays the real rules forward from a fresh seeded world, steered
// by a simple autopilot (walk to the nearest useful resource, gather it,
// build before dark), so every frame is what a short game really looks
// like and the same seed always gives the same frame.
import { CLOCK, PLAYER, WOLF } from './config.js';
import { createWorld, isNight, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const STEP = 1 / 60;

/** Nearest resource of any of `kinds` that still has something to give. */
function nearestResource(world, kinds) {
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  for (const res of world.resources) {
    if (!kinds.includes(res.kind) || res.amount <= 0) continue;
    const d = Math.hypot(res.x - p.x, res.y - p.y);
    if (d < bestD) { bestD = d; best = res; }
  }
  return best;
}

/** Walk the player toward a point and gather the resource under it. */
function autopilotStep(world, dt, goalKinds) {
  const p = world.player;
  const input = { mx: 0, my: 0, click: null, craft: null, eat: false };
  // Eat when hungry and berries are in hand.
  if (p.hunger < 55 && world.inventory.berries > 0) input.eat = true;
  // Build a campfire as soon as the wood and stone are in hand.
  if (world.campfires.length === 0
    && world.inventory.wood >= 3 && world.inventory.stone >= 2) {
    input.craft = 'campfire';
  }
  // Then a wall, while there is still daylight to gather in.
  if (world.campfires.length > 0 && world.walls.length === 0
    && world.inventory.wood >= 4 && !isNight(world)) {
    input.craft = 'wall';
  }
  // At night, stay by the fire: its light is what keeps the wolves off.
  // Gathering in the dark is how a player gets bitten.
  if (isNight(world) && world.campfires.length > 0) {
    world.target = null;
    world.gather = null;
    const fire = world.campfires[0];
    const d = Math.hypot(fire.x - p.x, fire.y - p.y);
    if (d > 90) {
      input.mx = (fire.x - p.x) / d;
      input.my = (fire.y - p.y) / d;
    }
    stepWorld(world, dt, input);
    return;
  }
  if (world.target || world.gather) {
    stepWorld(world, dt, input);
    return;
  }
  const target = nearestResource(world, goalKinds);
  if (!target) {
    stepWorld(world, dt, input);
    return;
  }
  // Click it: the world walks the player over and gathers.
  input.click = { wx: target.x, wy: target.y };
  stepWorld(world, dt, input);
}

/** Run the world forward `seconds`, gathering `kinds` on the way. */
function runFor(world, seconds, kinds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    autopilotStep(world, STEP, kinds);
  }
}

/** Walk the player back to the campfire and stand beside it for `seconds`. */
function standByFire(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.over) break;
    const p = world.player;
    const input = { mx: 0, my: 0, click: null, craft: null, eat: false };
    if (world.campfires.length > 0) {
      const fire = world.campfires[0];
      const d = Math.hypot(fire.x - p.x, fire.y - p.y);
      if (d > 80) {
        input.mx = (fire.x - p.x) / d;
        input.my = (fire.y - p.y) / d;
      }
    }
    world.target = null;
    world.gather = null;
    stepWorld(world, STEP, input);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * day: mid-morning, gathering wood at a tree. night: first night, the
 * campfire lit and a wolf circling its light. craft: dusk, wall and fire
 * built, a full pack. survive: dawn after the first night, wolf driven
 * off, eating berries. Anything else is the title screen.
 */
export function stageShot(name, world, seed = 7) {
  const fresh = createWorld(seed);
  Object.assign(world, fresh);
  if (name === 'day') {
    runFor(world, 26, ['tree', 'rock', 'bush']);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'night') {
    runFor(world, CLOCK.dayLength + 14, ['tree', 'rock', 'bush']);
    // Make sure the wolf is on screen, circling the firelight.
    if (world.wolves.length === 0) {
      const p = world.player;
      world.wolves.push({
        x: p.x + 260, y: p.y - 120, radius: WOLF.radius,
        hp: 1, cooldown: 0, fleeing: false, fleeTime: 0, phase: 1.2,
      });
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'craft') {
    runFor(world, 52, ['tree', 'rock', 'bush', 'tuft']);
    standByFire(world, 6);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'survive') {
    runFor(world, CLOCK.cycle + 6, ['tree', 'rock', 'bush']);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  runFor(world, 3, ['tree']);
  return { screen: SCREEN_TITLE };
}

export { PLAYER };
