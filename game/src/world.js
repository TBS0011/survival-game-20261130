// Emberwild — the world: one state object and the step that moves it.
// Everything the player can do (walk, gather, craft, eat, scare a wolf)
// and everything the world does back (hunger, night, wolves, dawn)
// lives here, so the screenshots stage the same rules a player plays.
import { CLOCK, COLORS, COSTS, NEEDS, PLAYER, WOLF, WORLD, YIELDS } from './config.js';
import { makeRandom, randInt, randRange } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_TUFT = 'tuft';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const STEP_SECONDS = 1 / 60;

/** A fresh world from `seed`. Resources are scattered by the seeded RNG. */
export function createWorld(seed = 7) {
  const rand = makeRandom(seed);
  const place = (kind, count, radius) => {
    const items = [];
    for (let i = 0; i < count; i += 1) {
      items.push({
        kind,
        x: randRange(rand, WORLD.edge, WORLD.width - WORLD.edge),
        y: randRange(rand, WORLD.edge, WORLD.height - WORLD.edge),
        radius,
        amount: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 3 : kind === KIND_BUSH ? 3 : 2,
        maxAmount: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 3 : kind === KIND_BUSH ? 3 : 2,
        sway: rand() * Math.PI * 2,
      });
    }
    return items;
  };
  const resources = [
    ...place(KIND_TREE, WORLD.trees, 22),
    ...place(KIND_ROCK, WORLD.rocks, 20),
    ...place(KIND_BUSH, WORLD.bushes, 18),
    ...place(KIND_TUFT, WORLD.tufts, 14),
  ];
  // Keep the spawn clearing open so the first seconds are readable.
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  for (const r of resources) {
    if (Math.hypot(r.x - cx, r.y - cy) < 150) {
      r.x = cx + (r.x - cx) * 2.2;
      r.y = cy + (r.y - cy) * 2.2;
    }
  }
  return {
    seed,
    rand,
    time: 0, // seconds since the first morning
    day: 1,
    wasNight: false,
    player: {
      x: cx, y: cy, radius: PLAYER.radius,
      hp: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
      facing: 1, moving: false, swing: 0,
    },
    inventory: { wood: 0, stone: 0, fiber: 0, berries: 2 },
    resources,
    campfires: [],
    walls: [],
    wolves: [],
    wolvesSpawnedTonight: 0,
    target: null, // resource being walked to / gathered
    gather: null, // { resource, progress }
    messages: [],
    messageTime: 0,
    over: false,
    won: false,
    kills: 0,
    gathered: 0,
    built: 0,
    nightsSurvived: 0,
    shake: 0,
  };
}

export function isNight(world) {
  return (world.time % CLOCK.cycle) >= CLOCK.dayLength;
}

/** 0 = high noon, 1 = deep night; drives light, sky and wolf courage. */
export function darkness(world) {
  const t = world.time % CLOCK.cycle;
  if (t < CLOCK.dayLength - 8) return 0;
  if (t < CLOCK.dayLength) return (t - (CLOCK.dayLength - 8)) / 8;
  if (t < CLOCK.dayLength + 8) return 1;
  if (t < CLOCK.cycle - 8) return 1;
  return 1 - (t - (CLOCK.cycle - 8)) / 8;
}

export function dayPhaseName(world) {
  const t = world.time % CLOCK.cycle;
  if (t < 20) return 'Morning';
  if (t < 44) return 'Afternoon';
  if (t < CLOCK.dayLength) return 'Dusk';
  if (t < CLOCK.dayLength + 18) return 'Night';
  return 'Deep night';
}

function say(world, text) {
  world.messages.push(text);
  if (world.messages.length > 3) world.messages.shift();
  world.messageTime = 0;
}

function nearestFire(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const fire of world.campfires) {
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestD) { bestD = d; best = fire; }
  }
  return { fire: best, distance: bestD };
}

function spawnWolf(world) {
  const angle = world.rand() * Math.PI * 2;
  const px = world.player.x;
  const py = world.player.y;
  const x = Math.max(WORLD.edge, Math.min(WORLD.width - WORLD.edge, px + Math.cos(angle) * 620));
  const y = Math.max(WORLD.edge, Math.min(WORLD.height - WORLD.edge, py + Math.sin(angle) * 620));
  world.wolves.push({
    x, y, radius: WOLF.radius,
    hp: 1, cooldown: 0, fleeing: false, fleeTime: 0,
    phase: world.rand() * Math.PI * 2,
  });
  world.wolvesSpawnedTonight += 1;
}

/** Drive a wolf off with a thrown stone (a click on it, close enough). */
export function scareWolf(world, wx, wy) {
  for (const wolf of world.wolves) {
    if (Math.hypot(wolf.x - wx, wolf.y - wy) < 70) {
      wolf.fleeing = true;
      wolf.fleeTime = 2.5;
      say(world, 'You drive the wolf off!');
      return true;
    }
  }
  return false;
}

function tryCraft(world, what) {
  const p = world.player;
  if (what === 'campfire') {
    const cost = COSTS.campfire;
    if (world.inventory.wood < cost.wood || world.inventory.stone < cost.stone) {
      say(world, `Campfire needs ${cost.wood} wood + ${cost.stone} stone`);
      return;
    }
    world.inventory.wood -= cost.wood;
    world.inventory.stone -= cost.stone;
    world.campfires.push({ x: p.x + p.facing * 44, y: p.y + 30, radius: 20, lit: true, flicker: 0 });
    world.built += 1;
    say(world, 'Campfire lit — its light keeps wolves back');
  } else if (what === 'wall') {
    const cost = COSTS.wall;
    if (world.inventory.wood < cost.wood) {
      say(world, `A wall needs ${cost.wood} wood`);
      return;
    }
    world.inventory.wood -= cost.wood;
    world.walls.push({ x: p.x + p.facing * 52, y: p.y, radius: 26, hp: 3 });
    world.built += 1;
    say(world, 'Wooden wall raised');
  }
}

function eatBerry(world) {
  const p = world.player;
  if (world.inventory.berries <= 0) {
    say(world, 'No berries — pick some from a bush');
    return;
  }
  world.inventory.berries -= 1;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + NEEDS.berryHunger);
  p.hp = Math.min(PLAYER.maxHealth, p.hp + NEEDS.berryHeal);
  say(world, 'Ate berries (+hunger)');
}

function gatherStep(world, dt) {
  const g = world.gather;
  if (!g) return;
  const res = g.resource;
  const p = world.player;
  const d = Math.hypot(res.x - p.x, res.y - p.y);
  if (d > PLAYER.reach + res.radius) {
    world.gather = null;
    return;
  }
  p.swing += dt * 6;
  g.progress += dt / PLAYER.gatherTime;
  if (g.progress >= 1) {
    const yieldFor = YIELDS[res.kind];
    for (const [item, count] of Object.entries(yieldFor)) {
      world.inventory[item] += count;
    }
    world.gathered += 1;
    res.amount -= 1;
    world.gather = null;
    const names = { tree: 'wood', rock: 'stone', bush: 'berries', tuft: 'fiber' };
    say(world, `+${Object.values(yieldFor)[0]} ${names[res.kind]}`);
  }
}

function wolfStep(world, wolf, dt) {
  const p = world.player;
  wolf.cooldown = Math.max(0, wolf.cooldown - dt);
  if (wolf.fleeing) {
    wolf.fleeTime -= dt;
    const dx = wolf.x - p.x;
    const dy = wolf.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    wolf.x += (dx / d) * WOLF.fleeSpeed * dt;
    wolf.y += (dy / d) * WOLF.fleeSpeed * dt;
    if (wolf.fleeTime <= 0) wolf.fleeing = false;
    return;
  }
  const { distance: fireD } = nearestFire(world, wolf.x, wolf.y);
  const dx = p.x - wolf.x;
  const dy = p.y - wolf.y;
  const d = Math.hypot(dx, dy) || 1;
  // A wolf will not step into firelight: it backs off when close to the
  // player and circles just outside the glow, waiting for an opening.
  if (fireD < WOLF.fireKeepAway) {
    const nx = dx / d;
    const ny = dy / d;
    if (d < 150) {
      wolf.x -= nx * WOLF.speed * 0.8 * dt;
      wolf.y -= ny * WOLF.speed * 0.8 * dt;
    } else {
      const tangent = Math.sin(world.time * 0.8 + wolf.phase) * 0.9;
      wolf.x += (nx * 0.15 - ny * tangent) * WOLF.speed * dt;
      wolf.y += (ny * 0.15 + nx * tangent) * WOLF.speed * dt;
    }
    return;
  }
  wolf.x += (dx / d) * WOLF.speed * dt;
  wolf.y += (dy / d) * WOLF.speed * dt;
  // Walls hold wolves out: push them back around the logs.
  for (const wall of world.walls) {
    const wd = Math.hypot(wolf.x - wall.x, wolf.y - wall.y);
    const min = wall.radius + wolf.radius;
    if (wd < min && wd > 0) {
      wolf.x = wall.x + ((wolf.x - wall.x) / wd) * min;
      wolf.y = wall.y + ((wolf.y - wall.y) / wd) * min;
    }
  }
  if (d < p.radius + wolf.radius + 6 && wolf.cooldown <= 0) {
    p.hp -= WOLF.attackDamage;
    wolf.cooldown = WOLF.attackCooldown;
    world.shake = 0.35;
    say(world, 'A wolf bites you!');
    if (p.hp <= 0) {
      p.hp = 0;
      world.over = true;
    }
  }
}

/**
 * Advance the world `dt` seconds. `input` is { mx, my, click, craft, eat }
 * where mx/my is a -1..1 move vector and click is a world point or null.
 * Returns nothing; the state is the record.
 */
export function stepWorld(world, dt, input) {
  if (world.over) return;
  const p = world.player;
  const night = isNight(world);

  // Clock, days and dawn.
  world.time += dt;
  world.day = Math.floor(world.time / CLOCK.cycle) + 1;
  if (night && !world.wasNight) {
    world.wolvesSpawnedTonight = 0;
    say(world, `Night ${world.day} — wolves are out`);
  }
  if (!night && world.wasNight) {
    world.nightsSurvived += 1;
    for (const wolf of world.wolves) wolf.fleeing = true, wolf.fleeTime = 3;
    for (const res of world.resources) res.amount = res.maxAmount;
    say(world, `Dawn of day ${world.day} — you survived the night`);
  }
  world.wasNight = night;

  // Wolves arrive through the night, a few at a time.
  if (night && world.wolvesSpawnedTonight < WOLF.spawnPerNight
    && world.wolves.length < WOLF.spawnPerNight
    && world.rand() < dt * 0.35) {
    spawnWolf(world);
  }

  // Movement: keys, or walking to a clicked resource.
  let mx = input.mx || 0;
  let my = input.my || 0;
  if (world.target) {
    const t = world.target;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (d < PLAYER.reach * 0.7 + t.radius) {
      mx = 0; my = 0;
      if (!world.gather) world.gather = { resource: t, progress: 0 };
    } else {
      mx = (t.x - p.x) / d;
      my = (t.y - p.y) / d;
    }
    if (t.amount <= 0) world.target = null;
  }
  const len = Math.hypot(mx, my);
  if (len > 0.01) {
    const nx = mx / Math.max(1, len);
    const ny = my / Math.max(1, len);
    p.x = Math.max(WORLD.edge, Math.min(WORLD.width - WORLD.edge, p.x + nx * PLAYER.speed * dt));
    p.y = Math.max(WORLD.edge, Math.min(WORLD.height - WORLD.edge, p.y + ny * PLAYER.speed * dt));
    p.facing = nx !== 0 ? Math.sign(nx) : p.facing;
    p.moving = true;
    p.swing += dt * 9;
    world.gather = null;
  } else {
    p.moving = false;
  }

  // A click: scare a wolf, or pick a resource to walk to and gather.
  if (input.click) {
    const { wx, wy } = input.click;
    if (!scareWolf(world, wx, wy)) {
      let best = null;
      let bestD = 340;
      for (const res of world.resources) {
        if (res.amount <= 0) continue;
        const d = Math.hypot(res.x - wx, res.y - wy);
        if (d < bestD + res.radius) { bestD = d; best = res; }
      }
      if (best) {
        world.target = best;
        world.gather = null;
      } else {
        world.target = null;
      }
    }
  }

  if (input.craft) tryCraft(world, input.craft);
  if (input.eat) eatBerry(world);

  gatherStep(world, dt);

  // Hunger, starvation and slow healing.
  p.hunger = Math.max(0, p.hunger - NEEDS.hungerPerSecond * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - NEEDS.starveDamagePerSecond * dt);
    if (p.hp <= 0) {
      world.over = true;
      say(world, 'You starved...');
    }
  } else if (p.hunger > NEEDS.regenHungerAbove && p.hp < PLAYER.maxHealth) {
    p.hp = Math.min(PLAYER.maxHealth, p.hp + NEEDS.regenPerSecond * dt);
  }

  // Wolves hunt, circle firelight, and leave at dawn.
  for (const wolf of world.wolves) wolfStep(world, wolf, dt);
  world.wolves = world.wolves.filter((w) => {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    return d < 1400 && !(w.fleeing && w.fleeTime <= 0 && !night);
  });

  // Firelight flickers; messages fade; the camera shake settles.
  for (const fire of world.campfires) fire.flicker = (fire.flicker + dt * 7) % (Math.PI * 2);
  world.messageTime += dt;
  if (world.messageTime > 5 && world.messages.length > 0) {
    world.messages.shift();
    world.messageTime = 0;
  }
  world.shake = Math.max(0, world.shake - dt);
}

export { STEP_SECONDS, COLORS };
export function stepSeconds() { return STEP_SECONDS; }
