// world.js — builds the Thornbriar forest from a fixed seed.
// One job: lay out every tree, ruin, vine, glowfruit bush, mushroom,
// rock, snare and beast den, and nothing else.
import { makeRng } from './rng.js';

export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const WORLD_SEED = 1337;

function scatter(rng, count, margin, minGap, placed) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = rng.range(margin, WORLD_W - margin);
    const y = rng.range(margin, WORLD_H - margin);
    let ok = true;
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < minGap * minGap) {
        ok = false;
        break;
      }
    }
    if (ok) {
      out.push({ x, y });
      placed.push({ x, y });
    }
  }
  return out;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const placed = [{ x: WORLD_W / 2, y: WORLD_H / 2 }]; // keep spawn clearing open
  const trees = scatter(rng, 96, 60, 74, placed).map((p) => ({
    ...p,
    r: rng.range(26, 52),
    hue: rng.int(88, 132),
    lean: rng.range(-0.12, 0.12),
  }));
  const ruins = scatter(rng, 7, 140, 260, placed).map((p) => ({
    ...p,
    w: rng.range(90, 170),
    h: rng.range(60, 120),
    rot: rng.range(-0.35, 0.35),
    broken: rng.chance(0.6),
  }));
  const vines = scatter(rng, 16, 80, 120, placed).map((p) => ({
    ...p,
    amount: 3,
    regrow: 0,
  }));
  const bushes = scatter(rng, 11, 80, 150, placed).map((p) => ({
    ...p,
    fruit: rng.int(2, 4),
    regrow: 0,
  }));
  const mushrooms = scatter(rng, 26, 70, 90, placed).map((p) => ({
    ...p,
    r: rng.range(7, 15),
    glow: rng.range(0.6, 1),
  }));
  const rocks = scatter(rng, 22, 70, 90, placed).map((p) => ({
    ...p,
    r: rng.range(10, 26),
  }));
  const snares = scatter(rng, 6, 120, 220, placed).map((p) => ({
    ...p,
    armed: true,
    cooldown: 0,
  }));
  const dens = scatter(rng, 3, 200, 260, placed).map((p) => ({ ...p }));
  // Dens are far apart by design, so the scatter can run dry against the
  // crowded placed-list; top up from fixed corners so live games always
  // have somewhere for beasts to come from.
  const corners = [
    { x: 220, y: 220 },
    { x: WORLD_W - 220, y: 220 },
    { x: 220, y: WORLD_H - 220 },
    { x: WORLD_W - 220, y: WORLD_H - 220 },
  ];
  for (const c of corners) {
    if (dens.length >= 3) break;
    const clash = dens.some(
      (d) => (d.x - c.x) * (d.x - c.x) + (d.y - c.y) * (d.y - c.y) < 300 * 300,
    );
    if (!clash) dens.push({ ...c });
  }
  return { trees, ruins, vines, bushes, mushrooms, rocks, snares, dens };
}
