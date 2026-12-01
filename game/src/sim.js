// sim.js — the survival simulation, advanced one fixed 1/60s tick at a time.
// No Date, no Math.random here: everything flows from the state and the
// seeded world, so the same inputs always give the same forest.
import { WORLD_W, WORLD_H } from './world.js';

export const DT = 1 / 60;
export const DAY_LENGTH_TICKS = 60 * 240; // one full day = 240 seconds
const PLAYER_SPEED = 230;
const BEAST_DAY_SPEED = 95;
const BEAST_NIGHT_SPEED = 165;

function isNight(state) {
  return state.timeOfDay > 0.5 && state.timeOfDay < 0.98;
}

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function clampToWorld(p) {
  p.x = Math.max(40, Math.min(WORLD_W - 40, p.x));
  p.y = Math.max(40, Math.min(WORLD_H - 40, p.y));
}

function nearestResource(state, kind) {
  const list = kind === 'vine' ? state.world.vines : state.world.bushes;
  let best = null;
  let bestD = 1e9;
  for (const r of list) {
    const have = kind === 'vine' ? r.amount : r.fruit;
    if (have <= 0) continue;
    const d = dist(state.player.x, state.player.y, r.x, r.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return bestD < 90 ? { node: best, d: bestD } : null;
}

export function tryGather(state) {
  const p = state.player;
  const vine = nearestResource(state, 'vine');
  const bush = nearestResource(state, 'bush');
  let target = null;
  if (vine && (!bush || vine.d <= bush.d)) target = { kind: 'vine', node: vine.node };
  else if (bush) target = { kind: 'bush', node: bush.node };
  if (!target) return false;
  p.gatherTarget = target.kind;
  p.gatherProgress += DT * 1.4;
  if (p.gatherProgress >= 1) {
    p.gatherProgress = 0;
    if (target.kind === 'vine') {
      target.node.amount -= 1;
      target.node.regrow = 60 * 45;
      state.inv.vine += 1;
      state.log.push('Gathered thorn-vine. (+1 Vine)');
    } else {
      target.node.fruit -= 1;
      target.node.regrow = 60 * 60;
      state.inv.glowfruit += 1;
      state.log.push('Picked a glowfruit. (+1 Glowfruit)');
    }
    state.log = state.log.slice(-3);
  }
  return true;
}

export function tryCraft(state, recipeId) {
  const recipes = {
    wall: { vine: 3 },
    poultice: { glowfruit: 2 },
    trap: { vine: 2, glowfruit: 1 },
  };
  const cost = recipes[recipeId];
  if (!cost) return false;
  for (const k of Object.keys(cost)) {
    if (state.inv[k] < cost[k]) {
      state.log.push('Not enough ' + k + ' to craft.');
      state.log = state.log.slice(-3);
      return false;
    }
  }
  for (const k of Object.keys(cost)) state.inv[k] -= cost[k];
  const p = state.player;
  if (recipeId === 'wall') {
    state.walls.push({
      x: p.x + p.facing * 90,
      y: p.y,
      built: 1,
    });
    state.log.push('Built a thorn-wall. Beasts cannot pass.');
  } else if (recipeId === 'poultice') {
    state.inv.poultice += 1;
    state.log.push('Brewed a herbal poultice. (+1 Poultice)');
  } else {
    state.traps.push({ x: p.x + p.facing * 90, y: p.y + 30, sprung: false });
    state.log.push('Set a spore-trap. Baited with glowfruit.');
  }
  state.log = state.log.slice(-3);
  return true;
}

export function usePoultice(state) {
  if (state.inv.poultice <= 0) return false;
  state.inv.poultice -= 1;
  state.player.hp = Math.min(100, state.player.hp + 30);
  state.log.push('Used a poultice. (+30 HP)');
  state.log = state.log.slice(-3);
  return true;
}

export function eatGlowfruit(state) {
  // The sacrifice choice: eat the fruit, or keep it as trap bait.
  if (state.inv.glowfruit <= 0) return false;
  state.inv.glowfruit -= 1;
  state.player.hunger = Math.min(100, state.player.hunger + 25);
  state.feedFlash = 0.8;
  state.log.push('Ate a glowfruit. (+25 Hunger — that fruit could have baited a trap.)');
  state.log = state.log.slice(-3);
  return true;
}

export function swingClub(state) {
  const p = state.player;
  if (p.swing > 0) return;
  p.swing = 0.45;
  for (const b of state.beasts) {
    if (dist(p.x, p.y, b.x, b.y) < 110) {
      b.hp -= 12;
      b.hitFlash = 0.5;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / d) * 46;
      b.y += (dy / d) * 46;
      state.log.push('Thorn-club hit! Spore-beast reeling.');
      if (b.hp <= 0) {
        state.beastsRepelled += 1;
        state.log.push('Spore-beast repelled! (+1 repelled)');
      }
      state.log = state.log.slice(-3);
    }
  }
}

function updateBeasts(state) {
  const p = state.player;
  const night = isNight(state);
  const speed = night ? BEAST_NIGHT_SPEED : BEAST_DAY_SPEED;
  state.beasts = state.beasts.filter((b) => b.hp > 0);
  for (const b of state.beasts) {
    if (b.hitFlash > 0) b.hitFlash -= DT;
    if (b.lunge > 0) b.lunge -= DT;
    const d = dist(p.x, p.y, b.x, b.y);
    const aggro = night ? 620 : 380;
    if (b.mode === 'wander') {
      const wob = Math.sin((state.tick + b.wanderSeed * 100) * 0.013) * 0.9;
      b.x += Math.cos(b.dir + wob) * 34 * DT;
      b.y += Math.sin(b.dir + wob) * 34 * DT;
      if (state.tick % 240 === 0) b.dir += 1.1;
      if (d < aggro) b.mode = 'chase';
    } else if (b.mode === 'chase') {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dd = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / dd) * speed * DT;
      b.y += (dy / dd) * speed * DT;
      if (d > aggro + 160) b.mode = 'wander';
      if (d < 130 && b.lunge <= 0) {
        b.mode = 'lunge';
        b.lunge = 0.5;
      }
    } else if (b.mode === 'lunge') {
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const dd = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / dd) * 300 * DT;
      b.y += (dy / dd) * 300 * DT;
      if (d < 64) {
        p.hp -= 9;
        state.hitFlash = 0.6;
        b.mode = 'chase';
        b.lunge = 0;
        state.log.push('Spore-beast bit you! (-9 HP)');
        state.log = state.log.slice(-3);
      } else if (b.lunge <= 0) {
        b.mode = 'chase';
      }
    }
    // Thorn-walls block beasts: push them back out of the wall ring.
    for (const w of state.walls) {
      if (w.built >= 1 && dist(b.x, b.y, w.x, w.y) < 52) {
        const dx = b.x - w.x;
        const dy = b.y - w.y;
        const dd = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        b.x = w.x + (dx / dd) * 52;
        b.y = w.y + (dy / dd) * 52;
      }
    }
    // Spore-traps spring when a beast steps on them.
    for (const t of state.traps) {
      if (!t.sprung && dist(b.x, b.y, t.x, t.y) < 48) {
        t.sprung = true;
        b.hp -= 20;
        b.hitFlash = 0.8;
        state.log.push('Spore-trap sprung! Beast caught in thorns. (-20)');
        state.log = state.log.slice(-3);
      }
    }
    clampToWorld(b);
  }
  // Spawn one beast each night from a den, capped at three alive.
  if (night && state.beasts.length < 3 && state.tick % (60 * 40) === 0) {
    const den = state.world.dens[state.beasts.length % state.world.dens.length];
    state.beasts.push({
      x: den.x,
      y: den.y,
      hp: 30,
      maxHp: 30,
      mode: 'chase',
      dir: 0,
      speed: 0,
      lunge: 0,
      hitFlash: 0,
      wanderSeed: den.x * 0.31,
    });
    state.log.push('Something stirs in the briar… a spore-beast approaches!');
    state.log = state.log.slice(-3);
  }
}

export function step(state, input) {
  if (state.frozen) return;
  state.tick += 1;
  const p = state.player;
  state.timeOfDay = (state.timeOfDay + 1 / DAY_LENGTH_TICKS) % 1;
  if (state.tick % DAY_LENGTH_TICKS === 0) {
    state.day += 1;
    state.daysSurvived += 1;
    state.log.push('Day ' + state.day + ' dawns over Thornbriar Wild.');
    state.log = state.log.slice(-3);
  }
  if (p.swing > 0) p.swing -= DT;
  if (p.rooted > 0) p.rooted -= DT;
  if (state.hitFlash > 0) state.hitFlash -= DT;
  if (state.feedFlash > 0) state.feedFlash -= DT;

  // Movement (blocked while rooted in a vine-snare).
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving && p.rooted <= 0) {
    const len = Math.sqrt(mx * mx + my * my);
    p.x += (mx / len) * PLAYER_SPEED * DT;
    p.y += (my / len) * PLAYER_SPEED * DT;
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
  }
  clampToWorld(p);

  // Vine-snares in the wild root the player briefly.
  for (const s of state.world.snares) {
    if (s.armed && dist(p.x, p.y, s.x, s.y) < 34) {
      s.armed = false;
      s.cooldown = 60 * 20;
      p.rooted = 1.5;
      state.log.push('Vine-snare! Tangled — you cannot move for a moment.');
      state.log = state.log.slice(-3);
    } else if (!s.armed) {
      s.cooldown -= 1;
      if (s.cooldown <= 0) s.armed = true;
    }
  }

  // Gathering (hold E near a vine or glowfruit bush).
  if (input.gather) {
    if (!tryGather(state)) {
      p.gatherTarget = null;
      p.gatherProgress = 0;
    }
  } else {
    p.gatherTarget = null;
    p.gatherProgress = 0;
  }

  // Regrow gathered nodes.
  for (const v of state.world.vines) {
    if (v.amount < 3 && v.regrow > 0) {
      v.regrow -= 1;
      if (v.regrow <= 0) v.amount = 3;
    }
  }
  for (const b of state.world.bushes) {
    if (b.fruit < 4 && b.regrow > 0) {
      b.regrow -= 1;
      if (b.regrow <= 0) b.fruit = 4;
    }
  }

  // Hunger and health drain; starving hurts.
  p.hunger = Math.max(0, p.hunger - 0.045 * DT * 60 * 0.016);
  p.hunger = Math.max(0, p.hunger - DT * 0.09);
  if (p.hunger <= 0) p.hp = Math.max(0, p.hp - DT * 0.8);
  if (p.hp <= 0) {
    p.hp = 0;
    state.log.push('You fell in the briar… but dawn brings another try.');
    state.log = state.log.slice(-3);
    // Respawns at camp with half health — the run continues.
    p.hp = 50;
    p.hunger = 60;
    p.x = WORLD_W / 2;
    p.y = WORLD_H / 2;
  }

  // Drifting spores, purely decorative, seeded by tick.
  if (state.tick % 6 === 0 && state.spores.length < 40) {
    const a = ((state.tick * 7919) % 360) * (Math.PI / 180);
    state.spores.push({
      x: p.x + Math.cos(a) * 420,
      y: p.y + Math.sin(a) * 300,
      r: 2 + ((state.tick * 13) % 5),
      life: 1,
    });
  }
  for (const s of state.spores) {
    s.y -= 0.25;
    s.x += 0.15;
    s.life -= 0.004;
  }
  state.spores = state.spores.filter((s) => s.life > 0);

  updateBeasts(state);
}

export function isNightTime(state) {
  return isNight(state);
}
