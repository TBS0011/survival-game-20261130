// Emberwild — everything the eye sees: the clearing, its trees and
// stones, the campfire light, the night that falls over it, and the HUD
// drawn in the same hand-painted style. Canvas only, no image assets.
import { CLOCK, COLORS, COSTS, NEEDS, PLAYER, VIEW, WOLF, WORLD } from './config.js';
import { makeRandom } from './random.js';
import { darkness, dayPhaseName, isNight, KIND_TREE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const HUD = { barW: 220, barH: 16 };

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/** Camera: follows the player, clamped to the clearing's edges. */
export function cameraFor(world) {
  const p = world.player;
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake * 22 : 0;
  return {
    x: clamp(p.x - VIEW.width / 2 + shakeX, 0, WORLD.width - VIEW.width),
    y: clamp(p.y - VIEW.height / 2 + shakeY, 0, WORLD.height - VIEW.height),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGround(ctx, world, cam) {
  ctx.fillStyle = COLORS.grassA;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Mottled meadow: seeded patches that never move between frames.
  const rand = makeRandom(world.seed * 31 + 5);
  for (let i = 0; i < 260; i += 1) {
    const x = rand() * WORLD.width - cam.x;
    const y = rand() * WORLD.height - cam.y;
    if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
    ctx.fillStyle = rand() < 0.5 ? COLORS.grassB : COLORS.grassC;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + rand() * 42, 16 + rand() * 26, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Dirt clearing where the player woke up.
  ctx.fillStyle = COLORS.dirt;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(WORLD.width / 2 - cam.x, WORLD.height / 2 - cam.y, 150, 105, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawTree(ctx, res, cam) {
  const x = res.x - cam.x;
  const y = res.y - cam.y;
  const sway = Math.sin(res.sway + performance.now() / 1400) * 2;
  ctx.fillStyle = COLORS.treeTrunk;
  ctx.fillRect(x - 5, y - 18, 10, 26);
  const leaf = res.amount > 0 ? COLORS.treeLeaf : COLORS.treeLeafLight;
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(x + sway, y - 34, 26, 0, Math.PI * 2);
  ctx.arc(x - 14 + sway, y - 20, 18, 0, Math.PI * 2);
  ctx.arc(x + 15 + sway, y - 20, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.treeLeafLight;
  ctx.beginPath();
  ctx.arc(x - 8 + sway, y - 40, 12, 0, Math.PI * 2);
  ctx.fill();
  if (res.amount <= 0) {
    ctx.fillStyle = '#7a5a36';
    ctx.fillRect(x - 8, y - 8, 16, 10);
  }
}

function drawRock(ctx, res, cam) {
  const x = res.x - cam.x;
  const y = res.y - cam.y;
  ctx.fillStyle = COLORS.rockDark;
  ctx.beginPath();
  ctx.moveTo(x - 22, y + 8);
  ctx.lineTo(x - 12, y - 16);
  ctx.lineTo(x + 10, y - 18);
  ctx.lineTo(x + 22, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.rock;
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 4);
  ctx.lineTo(x - 8, y - 12);
  ctx.lineTo(x + 10, y - 12);
  ctx.lineTo(x + 16, y + 4);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, res, cam) {
  const x = res.x - cam.x;
  const y = res.y - cam.y;
  ctx.fillStyle = COLORS.berryBush;
  ctx.beginPath();
  ctx.arc(x - 10, y, 14, 0, Math.PI * 2);
  ctx.arc(x + 10, y, 14, 0, Math.PI * 2);
  ctx.arc(x, y - 10, 15, 0, Math.PI * 2);
  ctx.fill();
  if (res.amount > 0) {
    ctx.fillStyle = COLORS.berry;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(x - 14 + i * 7, y - 12 + (i % 2) * 10, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTuft(ctx, res, cam) {
  const x = res.x - cam.x;
  const y = res.y - cam.y;
  ctx.strokeStyle = COLORS.fiber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = -2; i <= 2; i += 1) {
    ctx.moveTo(x + i * 6, y + 6);
    ctx.quadraticCurveTo(x + i * 8, y - 8, x + i * 10, y - 16 - Math.abs(i));
  }
  ctx.stroke();
}

function drawWall(ctx, wall, cam) {
  const x = wall.x - cam.x;
  const y = wall.y - cam.y;
  ctx.fillStyle = COLORS.wallWoodDark;
  ctx.fillRect(x - 30, y - 26, 60, 34);
  ctx.fillStyle = COLORS.wallWood;
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(x - 28 + i * 15, y - 30, 11, 36);
  }
  ctx.fillStyle = COLORS.wallWoodDark;
  ctx.fillRect(x - 30, y - 12, 60, 5);
}

function drawFire(ctx, fire, cam) {
  const x = fire.x - cam.x;
  const y = fire.y - cam.y;
  const flick = Math.sin(fire.flicker) * 3;
  // Warm pool of light on the ground.
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 150);
  glow.addColorStop(0, 'rgba(255, 170, 60, 0.30)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 150, 0, Math.PI * 2);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = COLORS.rockDark;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 22, y + Math.sin(a) * 16, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs and flame.
  ctx.strokeStyle = COLORS.treeTrunk;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 4); ctx.lineTo(x + 12, y - 2);
  ctx.moveTo(x + 12, y + 4); ctx.lineTo(x - 12, y - 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.fireOuter;
  ctx.beginPath();
  ctx.moveTo(x - 11, y);
  ctx.quadraticCurveTo(x - 8, y - 26 - flick, x, y - 34 - flick);
  ctx.quadraticCurveTo(x + 8, y - 26 - flick, x + 11, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.fireMid;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.quadraticCurveTo(x - 5, y - 18 - flick, x, y - 24 - flick);
  ctx.quadraticCurveTo(x + 5, y - 18 - flick, x + 7, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.fireCore;
  ctx.beginPath();
  ctx.arc(x, y - 6, 5 + flick * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawWolf(ctx, wolf, cam, time) {
  const x = wolf.x - cam.x;
  const y = wolf.y - cam.y;
  const bob = Math.sin(time * 6 + wolf.phase) * 2;
  ctx.fillStyle = COLORS.wolfDark;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 8 + bob);
  ctx.lineTo(x - 22, y - 20 + bob);
  ctx.lineTo(x - 8, y - 12 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 12 + bob);
  ctx.lineTo(x + 16, y - 20 + bob);
  ctx.lineTo(x + 20, y - 8 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.wolf;
  ctx.beginPath();
  ctx.ellipse(x, y + bob, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 18, y - 4 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.wolfDark;
  ctx.beginPath();
  ctx.moveTo(x + 26, y - 6 + bob);
  ctx.lineTo(x + 34, y - 2 + bob);
  ctx.lineTo(x + 26, y + 2 + bob);
  ctx.closePath();
  ctx.fill();
  // Eyes: two amber dots, readable even in the dark.
  ctx.fillStyle = '#ffb13e';
  ctx.beginPath();
  ctx.arc(x + 20, y - 7 + bob, 2, 0, Math.PI * 2);
  ctx.arc(x + 14, y - 7 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, world, cam) {
  const p = world.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.swing) * 2 : Math.sin(performance.now() / 600) * 1;
  const swingArm = world.gather ? Math.sin(p.swing) * 10 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = COLORS.playerCloak;
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 12);
  ctx.quadraticCurveTo(x - 15, y - 6, x - 6, y - 12);
  ctx.lineTo(x + 6, y - 12);
  ctx.quadraticCurveTo(x + 15, y - 6, x + 13, y + 12);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#8e2f1d';
  ctx.beginPath();
  ctx.arc(x, y - 14, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.playerSkin;
  ctx.beginPath();
  ctx.arc(x + p.facing * 3, y - 13, 6, 0, Math.PI * 2);
  ctx.fill();
  // Gathering arm with a little hatchet.
  ctx.strokeStyle = '#5a3a1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + p.facing * 8, y - 2 + bob);
  ctx.lineTo(x + p.facing * (16 + swingArm), y - 10 - Math.abs(swingArm) + bob);
  ctx.stroke();
  // Gather progress ring over the target.
  if (world.gather) {
    const g = world.gather;
    const tx = g.resource.x - cam.x;
    const ty = g.resource.y - cam.y - 44;
    ctx.strokeStyle = 'rgba(20,26,18,0.6)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(tx, ty, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COLORS.hudAccent;
    ctx.beginPath();
    ctx.arc(tx, ty, 12, -Math.PI / 2, -Math.PI / 2 + g.progress * Math.PI * 2);
    ctx.stroke();
  }
  // Target marker.
  if (world.target && !world.gather) {
    const tx = world.target.x - cam.x;
    const ty = world.target.y - cam.y;
    ctx.strokeStyle = 'rgba(255, 207, 94, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(tx, ty, world.target.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawNight(ctx, world, cam) {
  const dark = darkness(world);
  if (dark <= 0.02) return;
  const light = document.createElement('canvas');
  light.width = VIEW.width;
  light.height = VIEW.height;
  const lctx = light.getContext('2d');
  lctx.fillStyle = `rgba(8, 12, 34, ${0.62 * dark})`;
  lctx.fillRect(0, 0, VIEW.width, VIEW.height);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [{ x: world.player.x - cam.x, y: world.player.y - cam.y, r: 150 }];
  for (const fire of world.campfires) {
    holes.push({ x: fire.x - cam.x, y: fire.y - cam.y, r: 210 });
  }
  for (const hole of holes) {
    const g = lctx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
    lctx.fill();
  }
  ctx.drawImage(light, 0, 0);
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 7);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0.02) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 5);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function drawHud(ctx, world, input) {
  const p = world.player;
  const night = isNight(world);
  // Top-left status panel.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 14, 14, 268, 92, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const sun = night ? '☾' : '☀';
  ctx.fillText(`${sun}  Day ${world.day} — ${dayPhaseName(world)}`, 28, 40);
  bar(ctx, 28, 50, HUD.barW, HUD.barH, p.hp / PLAYER.maxHealth, '#d94f3d', `♥ ${Math.round(p.hp)}`);
  bar(ctx, 28, 72, HUD.barW, HUD.barH, p.hunger / PLAYER.maxHunger, '#e8a13c', `🍖 ${Math.round(p.hunger)}`);

  // Top-right tally.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, VIEW.width - 214, 14, 200, 62, 10);
  ctx.fill();
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Nights survived: ${world.nightsSurvived}`, VIEW.width - 28, 38);
  ctx.fillText(`Gathered: ${world.gathered}   Built: ${world.built}`, VIEW.width - 28, 60);

  // Messages, centre top.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  world.messages.forEach((msg, i) => {
    const alpha = world.messageTime > 4 ? Math.max(0, 1 - (world.messageTime - 4)) : 1;
    ctx.fillStyle = `rgba(242, 234, 216, ${alpha})`;
    ctx.fillText(msg, VIEW.width / 2, 132 + i * 22);
  });

  // Bottom hotbar: inventory + craft buttons.
  const inv = world.inventory;
  const slots = [
    { label: `🪵 ${inv.wood}`, sub: 'wood' },
    { label: `🪨 ${inv.stone}`, sub: 'stone' },
    { label: `🌾 ${inv.fiber}`, sub: 'fiber' },
    { label: `🫐 ${inv.berries}`, sub: 'berries' },
  ];
  const buttons = [
    { key: '1', label: `🔥 Campfire`, sub: `${COSTS.campfire.wood}🪵 ${COSTS.campfire.stone}🪨`, action: 'campfire', afford: inv.wood >= COSTS.campfire.wood && inv.stone >= COSTS.campfire.stone },
    { key: '2', label: `🪵 Wall`, sub: `${COSTS.wall.wood}🪵`, action: 'wall', afford: inv.wood >= COSTS.wall.wood },
    { key: '3', label: `🫐 Eat berry`, sub: `+${NEEDS.berryHunger} hunger`, action: 'eat', afford: inv.berries > 0 },
  ];
  const slotW = 86;
  const btnW = 150;
  const totalW = slots.length * slotW + buttons.length * btnW + 20;
  let x = (VIEW.width - totalW) / 2;
  const y = VIEW.height - 66;
  ctx.textAlign = 'center';
  input.hotbar = [];
  for (const slot of slots) {
    ctx.fillStyle = COLORS.hudPanel;
    roundRect(ctx, x, y, slotW - 6, 52, 9);
    ctx.fill();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(slot.label, x + (slotW - 6) / 2, y + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(242,234,216,0.7)';
    ctx.fillText(slot.sub, x + (slotW - 6) / 2, y + 42);
    x += slotW;
  }
  x += 14;
  for (const btn of buttons) {
    ctx.fillStyle = btn.afford ? 'rgba(64, 96, 44, 0.85)' : 'rgba(40, 40, 36, 0.78)';
    roundRect(ctx, x, y, btnW - 6, 52, 9);
    ctx.fill();
    ctx.strokeStyle = btn.afford ? COLORS.hudAccent : 'rgba(242,234,216,0.25)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, btnW - 6, 52, 9);
    ctx.stroke();
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`[${btn.key}] ${btn.label}`, x + (btnW - 6) / 2, y + 22);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(242,234,216,0.75)';
    ctx.fillText(btn.sub, x + (btnW - 6) / 2, y + 41);
    input.hotbar.push({ x, y, w: btnW - 6, h: 52, action: btn.action });
    x += btnW;
  }

  // Hint line, first morning only.
  if (world.day === 1 && world.time < 14 && !world.over) {
    ctx.fillStyle = 'rgba(242, 234, 216, 0.92)';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('Click a tree, rock or bush to gather it · build a campfire before nightfall', VIEW.width / 2, VIEW.height - 82);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffcf5e';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWILD', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '22px Georgia, serif';
  ctx.fillText('A night in the clearing. Gather, build, and outlast the dark.', VIEW.width / 2, 296);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move · click trees, rocks and bushes to gather', VIEW.width / 2, 360);
  ctx.fillText('1 campfire · 2 wall · 3 eat a berry · wolves fear firelight', VIEW.width / 2, 386);
  ctx.fillStyle = '#ffcf5e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click anywhere to begin', VIEW.width / 2, 448);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(12, 8, 8, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8e0cc';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('The clearing claims you', VIEW.width / 2, 320);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You survived ${world.nightsSurvived} night${world.nightsSurvived === 1 ? '' : 's'} · gathered ${world.gathered} times · built ${world.built} things`, VIEW.width / 2, 368);
  ctx.fillStyle = '#ffcf5e';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to try again', VIEW.width / 2, 420);
}

/** Draw one frame. `screen` is title / play / over. */
export function render(ctx, world, screen, input) {
  const cam = cameraFor(world);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawGround(ctx, world, cam);

  const drawables = [];
  for (const res of world.resources) {
    if (res.amount <= 0 && res.kind !== KIND_TREE) continue;
    if (res.x - cam.x < -60 || res.x - cam.x > VIEW.width + 60) continue;
    if (res.y - cam.y < -80 || res.y - cam.y > VIEW.height + 80) continue;
    drawables.push({ y: res.y, draw: () => {
      if (res.kind === 'tree') drawTree(ctx, res, cam);
      else if (res.kind === 'rock') drawRock(ctx, res, cam);
      else if (res.kind === 'bush') drawBush(ctx, res, cam);
      else drawTuft(ctx, res, cam);
    } });
  }
  for (const wall of world.walls) drawables.push({ y: wall.y, draw: () => drawWall(ctx, wall, cam) });
  for (const fire of world.campfires) drawables.push({ y: fire.y, draw: () => drawFire(ctx, fire, cam) });
  for (const wolf of world.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, cam, world.time) });
  drawables.push({ y: world.player.y, draw: () => drawPlayer(ctx, world, cam) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  drawNight(ctx, world, cam);

  if (screen === SCREEN_PLAY || screen === SCREEN_OVER) drawHud(ctx, world, input);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
}

export { CLOCK, WOLF };
