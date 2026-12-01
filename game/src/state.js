// state.js — the single game state object, crafting recipes, and the
// staged photo states used for screenshots (?scene=cover|night|craft|threat).
// Staged states are real game states with the simulation frozen, so the
// screenshot is exactly what the game renders.
import { buildWorld, WORLD_W, WORLD_H, WORLD_SEED } from './world.js';

export const RECIPES = [
  {
    key: '1',
    id: 'wall',
    name: 'Thorn-Wall',
    cost: { vine: 3 },
    text: '3 Vine — blocks beasts',
  },
  {
    key: '2',
    id: 'poultice',
    name: 'Herbal Poultice',
    cost: { glowfruit: 2 },
    text: '2 Glowfruit — heals +30 HP',
  },
  {
    key: '3',
    id: 'trap',
    name: 'Spore-Trap',
    cost: { vine: 2, glowfruit: 1 },
    text: '2 Vine + 1 Glowfruit — snares beasts',
  },
];

export function freshState() {
  return {
    world: buildWorld(WORLD_SEED),
    tick: 0,
    day: 1,
    // timeOfDay: 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight.
    timeOfDay: 0.18,
    player: {
      x: WORLD_W / 2,
      y: WORLD_H / 2,
      hp: 100,
      hunger: 100,
      facing: 1,
      moving: false,
      swing: 0,
      rooted: 0,
      gatherTarget: null,
      gatherProgress: 0,
    },
    inv: { vine: 0, glowfruit: 0, poultice: 0, trap: 0 },
    walls: [],
    traps: [],
    beasts: [],
    spores: [],
    log: ['Day 1 — Gather vine and glowfruit before dark.'],
    craftOpen: false,
    hitFlash: 0,
    feedFlash: 0,
    beastsRepelled: 0,
    daysSurvived: 0,
    frozen: false,
    banner: '',
  };
}

function addBeast(state, x, y, hp, mode) {
  state.beasts.push({
    x,
    y,
    hp,
    maxHp: hp,
    mode: mode || 'wander',
    dir: 0,
    speed: 0,
    lunge: 0,
    hitFlash: 0,
    wanderSeed: x * 0.37 + y * 0.11,
  });
}

function addWall(state, x, y, built) {
  state.walls.push({ x, y, built: built === undefined ? 1 : built });
}

function addTrap(state, x, y, sprung) {
  state.traps.push({ x, y, sprung: !!sprung });
}

function setLog(state, lines) {
  state.log = lines.slice(-3);
}

// Staged photo states. Each one is a complete, legal game state.
export function stageScene(state, scene) {
  state.frozen = true;
  if (scene === 'cover') {
    state.day = 3;
    state.timeOfDay = 0.22; // bright morning, god-rays through canopy
    state.player.x = 1180;
    state.player.y = 880;
    state.player.hp = 86;
    state.player.hunger = 74;
    state.player.facing = 1;
    state.player.gatherTarget = 'vine';
    state.player.gatherProgress = 0.55;
    state.inv = { vine: 6, glowfruit: 4, poultice: 1, trap: 1 };
    state.world.vines[0].x = 1246;
    state.world.vines[0].y = 852;
    state.world.vines[0].amount = 3;
    state.world.bushes[0].x = 1010;
    state.world.bushes[0].y = 1030;
    state.world.bushes[0].fruit = 3;
    addWall(state, 1420, 830, 1);
    addWall(state, 1420, 900, 1);
    addTrap(state, 1330, 950, false);
    addBeast(state, 1560, 860, 30, 'chase');
    addBeast(state, 980, 720, 30, 'wander');
    state.beastsRepelled = 2;
    setLog(state, [
      'Day 3 — Thorn-wall holding. Spore-beast closing in!',
      'Gathering vine… (E)',
      'Glowfruit: eat it (F) or bait a trap (3)?',
    ]);
    state.banner = 'DAY 3 — MORNING';
  } else if (scene === 'night') {
    state.day = 4;
    state.timeOfDay = 0.78; // deep night, mushrooms glowing
    state.player.x = 1200;
    state.player.y = 900;
    state.player.hp = 64;
    state.player.hunger = 58;
    state.player.facing = -1;
    state.inv = { vine: 4, glowfruit: 2, poultice: 2, trap: 0 };
    addWall(state, 1380, 860, 1);
    addWall(state, 1380, 930, 1);
    addTrap(state, 1300, 980, false);
    addBeast(state, 1270, 820, 22, 'chase');
    addBeast(state, 1080, 780, 30, 'chase');
    state.beastsRepelled = 5;
    setLog(state, [
      'Night 4 — the forest glows. Beasts hunt in the dark.',
      'Stay inside the thorn-wall. Spores drift…',
    ]);
    state.banner = 'NIGHT 4 — SPORE-BEASTS HUNT';
  } else if (scene === 'craft') {
    state.day = 2;
    state.timeOfDay = 0.3; // midday crafting
    state.player.x = 1150;
    state.player.y = 900;
    state.player.hp = 92;
    state.player.hunger = 81;
    state.player.facing = 1;
    state.inv = { vine: 7, glowfruit: 5, poultice: 0, trap: 1 };
    state.craftOpen = true;
    addWall(state, 1330, 860, 0.55); // half-built wall
    addWall(state, 1330, 930, 1);
    addTrap(state, 1260, 970, false);
    state.world.vines[0].x = 1080;
    state.world.vines[0].y = 830;
    state.world.bushes[0].x = 1040;
    state.world.bushes[0].y = 1010;
    state.world.bushes[0].fruit = 4;
    addBeast(state, 1620, 760, 30, 'wander');
    setLog(state, [
      'Day 2 — Crafting at the ruin camp.',
      'Thorn-wall half built. Press 1 / 2 / 3 to craft.',
    ]);
    state.banner = 'DAY 2 — CRAFTING';
  } else if (scene === 'threat') {
    state.day = 5;
    state.timeOfDay = 0.5; // dusk: warm low light, no night wash
    state.player.x = 1200;
    state.player.y = 900;
    state.player.hp = 52;
    state.player.hunger = 47;
    state.player.facing = 1;
    state.player.swing = 0.6;
    state.player.rooted = 0.4;
    state.hitFlash = 0.35;
    state.inv = { vine: 3, glowfruit: 1, poultice: 1, trap: 0 };
    addWall(state, 1470, 1000, 1);
    addTrap(state, 1360, 960, true); // sprung trap, clear of the beast label
    addBeast(state, 1305, 895, 12, 'lunge');
    addBeast(state, 1470, 780, 30, 'chase');
    state.beastsRepelled = 8;
    setLog(state, [
      'Day 5 — DUSK ATTACK! Spore-beast lunged through the snare!',
      'Swing the thorn-club (SPACE) — poultice ready (2).',
    ]);
    state.banner = 'DAY 5 — DUSK ATTACK!';
  }
  return state;
}
