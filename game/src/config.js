// Emberwild — tuning constants. One place for every number the game
// balances on, so a tweak here never means hunting through the logic.
export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  width: 2600,
  height: 1800,
  trees: 46,
  rocks: 26,
  bushes: 20,
  tufts: 34,
  edge: 60,
};

export const PLAYER = {
  radius: 16,
  speed: 230,
  reach: 110,
  gatherTime: 1.1,
  maxHealth: 100,
  maxHunger: 100,
};

// One full day: 64 s of daylight, then 36 s of night. A day is 100 s.
export const CLOCK = {
  dayLength: 64,
  nightLength: 36,
  get cycle() { return this.dayLength + this.nightLength; },
};

export const NEEDS = {
  hungerPerSecond: 0.55,
  starveDamagePerSecond: 2.2,
  regenPerSecond: 1.6,
  regenHungerAbove: 55,
  berryHunger: 26,
  berryHeal: 4,
};

export const COSTS = {
  campfire: { wood: 3, stone: 2 },
  wall: { wood: 4 },
};

export const WOLF = {
  radius: 15,
  speed: 150,
  spawnPerNight: 3,
  attackDamage: 6,
  attackCooldown: 1.6,
  fireKeepAway: 190,
  fleeSpeed: 260,
};

export const YIELDS = {
  tree: { wood: 2 },
  rock: { stone: 2 },
  bush: { berries: 2 },
  tuft: { fiber: 2 },
};

// Palette: mossy greens by day, cold blues by night, ember orange for fire.
export const COLORS = {
  grassA: '#5d8a48',
  grassB: '#527e3f',
  grassC: '#6b9a52',
  dirt: '#8a6b48',
  treeTrunk: '#6b4a2c',
  treeLeaf: '#2f6b2a',
  treeLeafLight: '#3f8540',
  rock: '#8d8d94',
  rockDark: '#6f6f76',
  berryBush: '#2e5d2a',
  berry: '#c94f5e',
  fiber: '#b8a75a',
  playerCloak: '#b8452e',
  playerSkin: '#e8c39a',
  wolf: '#7a7f8a',
  wolfDark: '#565b66',
  fireCore: '#ffd23e',
  fireMid: '#ff8c2e',
  fireOuter: '#e2481e',
  wallWood: '#a67c44',
  wallWoodDark: '#7d5a2e',
  hudPanel: 'rgba(20, 26, 18, 0.78)',
  hudText: '#f2ead8',
  hudAccent: '#ffcf5e',
};
