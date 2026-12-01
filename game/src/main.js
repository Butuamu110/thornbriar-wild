// main.js — boots Thornbriar Wild: picks the view from ?view=,
// stages a photo state from ?scene=, runs the fixed-timestep loop,
// and routes input. No network, no clock in the simulation.
import { freshState, stageScene } from './state.js';
import { step, DT } from './sim.js';
import { renderTopDown } from './render2d.js';
import { renderSideView } from './renderSide.js';
import { init3d, build3dWorld, render3d } from './render3d.js';
import { drawHud } from './hud.js';
import { tryCraft, usePoultice, eatGlowfruit, swingClub } from './sim.js';

const params = new URLSearchParams(window.location.search);
const view = params.get('view') || 'top'; // top | side | 3d-fog | 3d-ruins
const sceneName = params.get('scene') || '';

const state = freshState();
if (sceneName) stageScene(state, sceneName);
// A fresh live game starts with one beast already prowling.
if (!sceneName) {
  const den = state.world.dens[0];
  state.beasts.push({
    x: den.x,
    y: den.y,
    hp: 30,
    maxHp: 30,
    mode: 'wander',
    dir: 0,
    speed: 0,
    lunge: 0,
    hitFlash: 0,
    wanderSeed: 1.3,
  });
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let overlay = null;
let overlayCtx = null;

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  gather: false,
};

function bindKeys() {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = true;
    if (k === 'arrowright' || k === 'd') input.right = true;
    if (k === 'arrowup' || k === 'w') input.up = true;
    if (k === 'arrowdown' || k === 's') input.down = true;
    if (k === 'e') input.gather = true;
    if (k === ' ') {
      e.preventDefault();
      swingClub(state);
    }
    if (k === '1') tryCraft(state, 'wall');
    if (k === '2') usePoultice(state);
    if (k === '3') tryCraft(state, 'trap');
    if (k === 'f') eatGlowfruit(state);
    if (k === 'c') state.craftOpen = !state.craftOpen;
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = false;
    if (k === 'arrowright' || k === 'd') input.right = false;
    if (k === 'arrowup' || k === 'w') input.up = false;
    if (k === 'arrowdown' || k === 's') input.down = false;
    if (k === 'e') input.gather = false;
  });
  // Mouse: click near the player to swing the club, click a resource to walk
  // toward it is out of scope — clicks swing, which is always readable.
  canvas.addEventListener('mousedown', () => swingClub(state));
}

function render() {
  if (view === 'side') {
    renderSideView(ctx, state);
  } else if (view === '3d-fog' || view === '3d-ruins') {
    render3d(state, view === '3d-ruins' ? 'ruins' : 'fog');
    if (overlayCtx) {
      overlayCtx.clearRect(0, 0, 1280, 720);
      drawHud(overlayCtx, 1280, 720, state);
    }
  } else {
    renderTopDown(ctx, state);
  }
}

// Fixed-timestep loop: accumulator clamped so a frame spike can never
// fast-forward the day/night cycle or the hunger bar.
let last = 0;
let acc = 0;
function frame(now) {
  if (!last) last = now;
  let delta = (now - last) / 1000;
  last = now;
  if (delta > 0.25) delta = 0.25;
  acc += delta;
  let steps = 0;
  while (acc >= DT && steps < 5) {
    step(state, input);
    acc -= DT;
    steps += 1;
  }
  if (steps === 5) acc = 0;
  render();
  requestAnimationFrame(frame);
}

function boot() {
  bindKeys();
  if (view === '3d-fog' || view === '3d-ruins') {
    overlay = document.getElementById('hud');
    overlayCtx = overlay.getContext('2d');
    init3d(canvas);
    build3dWorld(state);
    canvas.style.position = 'absolute';
    canvas.style.left = '0';
    canvas.style.top = '0';
    overlay.style.position = 'absolute';
    overlay.style.left = '0';
    overlay.style.top = '0';
  }
  document.getElementById('title').textContent =
    'THORNBRIAR WILD — Day ' + state.day + ' in the thorn forest';
  requestAnimationFrame(frame);
}

boot();
