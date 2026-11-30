// Emberwild — the game loop. Wires input, world and render together,
// handles the title / play / game-over screens, and stages a screenshot
// scene when the page is opened with ?shot=day|night|craft|survive.
import { CLOCK, VIEW } from './config.js';
import { attachInput, createInput, pollKeys, takeShots } from './input.js';
import { createWorld, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { cameraFor, render } from './render.js';
import { ensureAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
canvas.width = VIEW.width;
canvas.height = VIEW.height;
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7) || 7;

let world = createWorld(seed);
let screen = SCREEN_TITLE;
const input = createInput();

// The camera the frame was drawn with, so clicks land in the world.
let lastCamera = cameraFor(world);
function toWorld(sx, sy) {
  return { wx: sx + lastCamera.x, wy: sy + lastCamera.y };
}
attachInput(input, canvas, toWorld);

if (shotName) {
  // A staged scene: play the real rules forward, then hold the frame.
  const staged = stageShot(shotName, world, seed);
  screen = staged.screen;
  document.title = `Emberwild — ${shotName}`;
  render(ctx, world, screen, input);
  window.__emberwild = { world, screen };
} else {
  let lastTime = performance.now();
  let lastHp = world.player.hp;
  let lastNight = false;
  let wasOver = false;

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    pollKeys(input);
    const shots = takeShots(input);
    if (screen === SCREEN_TITLE) {
      if (shots.click || input.keys.size > 0) {
        screen = SCREEN_PLAY;
        ensureAudio();
        sfx.dawn();
      }
    } else if (screen === SCREEN_PLAY) {
      stepWorld(world, dt, { mx: input.mx, my: input.my, ...shots });
      if (world.player.hp < lastHp) sfx.hurt();
      lastHp = world.player.hp;
      const night = (world.time % CLOCK.cycle) >= CLOCK.dayLength;
      if (night && !lastNight) sfx.howl();
      lastNight = night;
      if (world.over) {
        screen = SCREEN_OVER;
        wasOver = true;
      }
    } else if (screen === SCREEN_OVER) {
      if (shots.restart || shots.click) {
        world = createWorld(seed);
        window.__emberwild.world = world;
        screen = SCREEN_TITLE;
        lastHp = world.player.hp;
        wasOver = false;
      }
    }
    lastCamera = cameraFor(world);
    render(ctx, world, screen, input);
    window.__emberwild.screen = screen;
    status.textContent = `Day ${world.day}, health ${Math.round(world.player.hp)}, hunger ${Math.round(world.player.hunger)}, wood ${world.inventory.wood}, stone ${world.inventory.stone}.`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

window.__emberwild = window.__emberwild || { world, screen };
