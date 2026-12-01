// CORALSHORE state.js — player vitals, inventory, crafting chain, sacrifice choice.
// Survive 5 tide days: eat, drink, dodge the heat, build shelter before the surges.
'use strict';
window.CS = window.CS || {};
CS.RECIPES = [
  { id: 'trap',   name: 'Fish Trap (Bubu Karang)', cost: { kelp: 2, shell: 2 },  desc: 'Passive tidepool fish every dawn' },
  { id: 'sail',   name: 'Sun Shade Sail',          cost: { kelp: 3, drift: 1 }, desc: 'Halves midday heat drain' },
  { id: 'hut',    name: 'Shell Hut',               cost: { shell: 6, drift: 3 },desc: 'Surge-proof shelter, restores stamina' },
  { id: 'barrel', name: 'Coral Rain Barrel',       cost: { shell: 3, kelp: 1 }, desc: 'Stores rain + coconut water' }
];
CS.newState = function () {
  return {
    day: 1, tDay: 0.32,            // tDay 0..1, 0.25 dawn, 0.5 noon, 0.8 dusk, 0 night
    health: 100, hunger: 78, heat: 22, stamina: 92, waterStore: 1,
    inv: { kelp: 2, shell: 1, fish: 1, coconut: 1, drift: 0 },
    built: { trap: false, sail: false, hut: false, barrel: false },
    px: 620, py: 470, face: 1, moving: false, gatherT: 0, gatherKind: null,
    hitFlash: 0, surgeHit: false, msg: '', msgT: 0, over: false, won: false,
    fishTrapBank: 0, shellsGoal: 15
  };
};
CS.isNight = function (s) { return s.tDay > 0.82 || s.tDay < 0.18; };
CS.heatRate = function (s) {
  // Midday sun is the daytime enemy; a shade sail softens it.
  const noon = Math.max(0, 1 - Math.abs(s.tDay - 0.5) * 4);
  let r = noon * 2.4;
  if (s.built.sail) r *= 0.5;
  return r;
};
CS.canCraft = function (s, r) {
  if (s.built[r.id]) return false;
  for (const k in r.cost) if ((s.inv[k] || 0) < r.cost[k]) return false;
  return true;
};
CS.craft = function (s, r) {
  if (!CS.canCraft(s, r)) return false;
  for (const k in r.cost) s.inv[k] -= r.cost[k];
  s.built[r.id] = true;
  s.msg = 'Built: ' + r.name; s.msgT = 3;
  return true;
};
CS.eatCoconut = function (s) { // sacrifice choice A: flesh now
  if (s.inv.coconut < 1) return;
  s.inv.coconut--; s.hunger = Math.min(100, s.hunger + 26);
  s.msg = 'Ate coconut flesh (+hunger)'; s.msgT = 2.5;
};
CS.storeCoconut = function (s) { // sacrifice choice B: water for the hot hours
  if (s.inv.coconut < 1 || !s.built.barrel) return;
  s.inv.coconut--; s.waterStore = Math.min(5, s.waterStore + 1);
  s.msg = 'Stored coconut water in barrel'; s.msgT = 2.5;
};
CS.drink = function (s) {
  if (s.waterStore < 1) return;
  s.waterStore--; s.heat = Math.max(0, s.heat - 38);
  s.msg = 'Drank stored water (-heat)'; s.msgT = 2;
};
CS.stepState = function (s, dt) {
  if (s.over || s.won) return;
  s.tDay += dt / 150; // one tide day = 150 s
  if (s.tDay >= 1) {
    s.tDay -= 1; s.day++;
    if (s.built.trap) { s.fishTrapBank++; s.inv.fish++; }
    if (s.day > 5) { s.won = s.built.hut; s.over = true; }
  }
  const night = CS.isNight(s);
  s.heat = Math.max(0, Math.min(100, s.heat + (CS.heatRate(s) - (night ? 1.6 : 0.35)) * dt));
  s.hunger = Math.max(0, s.hunger - dt * 0.55);
  s.stamina = Math.max(0, Math.min(100, s.stamina + (s.moving ? -4.5 : 3.2) * dt * 0.4));
  if (s.heat >= 100) { s.health -= dt * 3.2; s.msg = 'HEATSTROKE! Find shade or drink!'; s.msgT = 1; }
  if (s.hunger <= 0) s.health -= dt * 1.6;
  if (s.health <= 0) { s.health = 0; s.over = true; }
  if (s.msgT > 0) s.msgT -= dt;
  if (s.hitFlash > 0) s.hitFlash -= dt;
};
