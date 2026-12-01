// render2d.js — the top-down forest renderer (variant 2D A).
// Draws the world on a 2D canvas: canopy, god-rays, ruins, vines,
// glowfruit, bioluminescent mushrooms, thorn-walls, beasts and the player.
import { WORLD_W, WORLD_H } from './world.js';
import { mulberry32 } from './rng.js';
import { isNightTime } from './sim.js';
import { drawHud } from './hud.js';

const VIEW_W = 1280;
const VIEW_H = 720;

function camera(state) {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2)),
  };
}

function ground(ctx, cam) {
  ctx.fillStyle = '#2e5d23';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Mottled forest floor, same patches every frame (fixed seed).
  const rng = mulberry32(99);
  for (let i = 0; i < 130; i++) {
    const x = rng() * WORLD_W - cam.x;
    const y = rng() * WORLD_H - cam.y;
    if (x < -40 || x > VIEW_W + 40 || y < -40 || y > VIEW_H + 40) continue;
    const g = rng();
    ctx.fillStyle = g < 0.5 ? 'rgba(46,110,44,0.32)' : 'rgba(24,64,26,0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + rng() * 60, 18 + rng() * 40, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Leaf litter specks.
  const rng2 = mulberry32(7);
  ctx.fillStyle = 'rgba(190,220,120,0.35)';
  for (let i = 0; i < 160; i++) {
    const x = rng2() * WORLD_W - cam.x;
    const y = rng2() * WORLD_H - cam.y;
    if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) continue;
    ctx.fillRect(x, y, 3, 2);
  }
}

function godRays(ctx, cam, state) {
  if (isNightTime(state)) return;
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 3; i++) {
    const x = 260 + i * 380 - cam.x * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, -20);
    ctx.lineTo(x + 55, -20);
    ctx.lineTo(x + 170, VIEW_H + 20);
    ctx.lineTo(x + 95, VIEW_H + 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, t, cam) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  ctx.save();
  // Trunk, drawn long so it reads under the canopy.
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(x - 6, y - 4, 12, 22);
  // Canopy with a dark rim so it separates from the forest floor.
  ctx.fillStyle = 'hsl(' + t.hue + ', 50%, 20%)';
  ctx.beginPath();
  ctx.arc(x + t.lean * 30, y - 26, t.r + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'hsl(' + t.hue + ', 48%, 30%)';
  ctx.beginPath();
  ctx.arc(x + t.lean * 30, y - 26, t.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'hsl(' + (t.hue + 18) + ', 55%, 42%)';
  ctx.beginPath();
  ctx.arc(x + t.lean * 30 - t.r * 0.25, y - 26 - t.r * 0.3, t.r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'hsl(' + (t.hue + 30) + ', 65%, 58%)';
  ctx.beginPath();
  ctx.arc(x + t.lean * 30 - t.r * 0.3, y - 26 - t.r * 0.45, t.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRuin(ctx, r, cam) {
  const x = r.x - cam.x;
  const y = r.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r.rot);
  ctx.fillStyle = '#8d8d84';
  ctx.strokeStyle = '#5c5c55';
  ctx.lineWidth = 3;
  ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
  ctx.strokeRect(-r.w / 2, -r.h / 2, r.w, r.h);
  ctx.strokeStyle = '#6f6f66';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r.w / 2 + 8, -r.h / 2 + 10);
  ctx.lineTo(-r.w / 4, r.h / 2 - 12);
  ctx.lineTo(0, -r.h / 2 + 18);
  ctx.stroke();
  // Moss on the old stone.
  ctx.fillStyle = 'rgba(74,140,60,0.8)';
  ctx.beginPath();
  ctx.ellipse(-r.w / 4, -r.h / 2 + 6, 26, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(r.w / 5, r.h / 2 - 8, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (r.broken) {
    ctx.fillStyle = '#2e5d23';
    ctx.beginPath();
    ctx.moveTo(r.w / 2 - 26, -r.h / 2);
    ctx.lineTo(r.w / 2, -r.h / 2 + 22);
    ctx.lineTo(r.w / 2 - 8, -r.h / 2 + 30);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawVine(ctx, v, cam) {
  const x = v.x - cam.x;
  const y = v.y - cam.y;
  ctx.save();
  ctx.strokeStyle = '#3f7d2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const px = x - 26 + t * 52;
    const py = y - 18 + Math.sin(t * 9) * 9 + t * 30;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#57a83e';
  for (let i = 0; i < v.amount; i++) {
    ctx.beginPath();
    ctx.ellipse(x - 18 + i * 18, y + 6 + (i % 2) * 8, 9, 5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (v.amount > 0) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VINE ×' + v.amount, x, y - 30);
  }
  ctx.restore();
}

function drawBush(ctx, b, cam, night) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.save();
  ctx.fillStyle = '#1f4d1c';
  ctx.beginPath();
  ctx.arc(x, y, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f6b26';
  ctx.beginPath();
  ctx.arc(x - 12, y - 8, 18, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < b.fruit; i++) {
    const fx = x - 14 + i * 12;
    const fy = y - 4 + (i % 2) * 10;
    if (night) {
      const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 16);
      g.addColorStop(0, 'rgba(255,170,60,0.9)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (b.fruit > 0) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GLOWFRUIT ×' + b.fruit, x, y - 38);
  }
  ctx.restore();
}

function drawMushroom(ctx, m, cam, night) {
  const x = m.x - cam.x;
  const y = m.y - cam.y;
  if (night) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 42 * m.glow);
    g.addColorStop(0, 'rgba(178,102,255,0.55)');
    g.addColorStop(1, 'rgba(178,102,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 42 * m.glow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.fillStyle = '#e8dcc8';
  ctx.fillRect(x - 2, y, 4, 8);
  ctx.fillStyle = night ? '#b266ff' : '#8a5fc0';
  ctx.beginPath();
  ctx.arc(x, y, m.r, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(x - m.r * 0.3, y - m.r * 0.4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnare(ctx, s, cam) {
  if (!s.armed) return;
  const x = s.x - cam.x;
  const y = s.y - cam.y;
  ctx.save();
  ctx.strokeStyle = '#7a9a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, 22, 12, 0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, 12, 7, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWall(ctx, w, cam) {
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  ctx.save();
  ctx.strokeStyle = '#5d3a1a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 14);
  ctx.lineTo(x - 10, y - 26);
  ctx.lineTo(x + 14, y + 10);
  ctx.lineTo(x + 34, y - 22);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 14);
  ctx.lineTo(x + 34, y - 22);
  ctx.stroke();
  if (w.built < 1) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUILDING ' + Math.round(w.built * 100) + '%', x, y - 34);
  } else {
    ctx.fillStyle = '#d8e6b0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THORN-WALL', x, y - 32);
  }
  ctx.restore();
}

function drawTrap(ctx, t, cam) {
  const x = t.x - cam.x;
  const y = t.y - cam.y;
  ctx.save();
  if (t.sprung) {
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 14);
    ctx.lineTo(x + 18, y + 14);
    ctx.moveTo(x + 18, y - 14);
    ctx.lineTo(x - 18, y + 14);
    ctx.stroke();
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRAP SPRUNG!', x, y - 22);
  } else {
    ctx.strokeStyle = '#b266ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPORE-TRAP', x, y - 24);
  }
  ctx.restore();
}

function drawBeast(ctx, b, cam) {
  const x = b.x - cam.x;
  const y = b.y - cam.y;
  ctx.save();
  if (b.hitFlash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(b.hitFlash * 40);
  // Spiky silhouette.
  ctx.fillStyle = '#5b2a86';
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = i % 2 === 0 ? 30 : 20;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a3fb0';
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fill();
  // Glowing eyes.
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.arc(x - 7, y - 5, 4, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c0f2e';
  ctx.beginPath();
  ctx.arc(x - 7, y - 5, 2, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 5, 2, 0, Math.PI * 2);
  ctx.fill();
  // HP bar.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 24, y - 44, 48, 7);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 23, y - 43, 46 * Math.max(0, b.hp / b.maxHp), 5);
  ctx.fillStyle = '#ffb3ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPORE-BEAST', x, y - 50);
  ctx.restore();
}

function drawPlayer(ctx, p, cam) {
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.tick * 0.3) * 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.55, 1.55);
  ctx.translate(-x, -y);
  // Warm halo so the warden never drowns in the green.
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 52);
  halo.addColorStop(0, 'rgba(255,233,168,0.30)');
  halo.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 52, 0, Math.PI * 2);
  ctx.fill();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 22, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak, bright moss green with a pale rim.
  ctx.fillStyle = '#57a83e';
  ctx.strokeStyle = '#e8f5c8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 26 + bob);
  ctx.lineTo(x - 17, y + 20);
  ctx.lineTo(x + 17, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Hood + face.
  ctx.fillStyle = '#2c4f22';
  ctx.beginPath();
  ctx.arc(x, y - 18 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8a0';
  ctx.beginPath();
  ctx.arc(x + p.facing * 4, y - 17 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // Thorn-club while swinging.
  if (p.swing > 0) {
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + p.facing * 10, y - 6);
    ctx.lineTo(x + p.facing * 42, y - 26 + Math.sin(p.swing * 20) * 8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,168,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + p.facing * 20, y - 8, 34, -0.9, 0.9);
    ctx.stroke();
  }
  if (p.rooted > 0) {
    ctx.strokeStyle = '#a8d94a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 24, 10, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SNARED!', x, y - 40);
  }
  // Gather progress ring.
  if (p.gatherTarget) {
    ctx.strokeStyle = 'rgba(255,233,168,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y - 8, 30, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU — RANJA, THORN-WARDEN', x, y + 40);
  ctx.restore();
}

function nightOverlay(ctx, state) {
  if (!isNightTime(state)) return;
  ctx.save();
  ctx.fillStyle = 'rgba(16,12,48,0.52)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Pools of violet light around every mushroom.
  ctx.globalCompositeOperation = 'lighter';
  const cam = camera(state);
  for (const m of state.world.mushrooms) {
    const x = m.x - cam.x;
    const y = m.y - cam.y;
    if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 70 * m.glow);
    g.addColorStop(0, 'rgba(150,80,255,0.30)');
    g.addColorStop(1, 'rgba(150,80,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 70 * m.glow, 0, Math.PI * 2);
    ctx.fill();
  }
  // Warm light around the player.
  const px = state.player.x - cam.x;
  const py = state.player.y - cam.y;
  const g = ctx.createRadialGradient(px, py, 4, px, py, 190);
  g.addColorStop(0, 'rgba(255,190,90,0.28)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(px, py, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderTopDown(ctx, state) {
  const cam = camera(state);
  const night = isNightTime(state);
  ground(ctx, cam);
  godRays(ctx, cam, state);
  const inView = (o, m) =>
    o.x - cam.x > -m && o.x - cam.x < VIEW_W + m && o.y - cam.y > -m && o.y - cam.y < VIEW_H + m;
  for (const r of state.world.ruins) if (inView(r, 160)) drawRuin(ctx, r, cam);
  for (const t of state.world.trees) if (inView(t, 90)) drawTree(ctx, t, cam);
  for (const r of state.world.rocks) {
    if (!inView(r, 40)) continue;
    ctx.fillStyle = '#6f6f66';
    ctx.beginPath();
    ctx.arc(r.x - cam.x, r.y - cam.y, r.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.world.snares) if (inView(s, 40)) drawSnare(ctx, s, cam);
  for (const v of state.world.vines) if (inView(v, 50)) drawVine(ctx, v, cam);
  for (const b of state.world.bushes) if (inView(b, 50)) drawBush(ctx, b, cam, night);
  for (const m of state.world.mushrooms) if (inView(m, 60)) drawMushroom(ctx, m, cam, night);
  for (const w of state.walls) if (inView(w, 60)) drawWall(ctx, w, cam);
  for (const t of state.traps) if (inView(t, 40)) drawTrap(ctx, t, cam);
  // Spores drifting.
  ctx.save();
  ctx.fillStyle = night ? 'rgba(200,140,255,0.8)' : 'rgba(255,240,180,0.55)';
  for (const s of state.spores) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < 0 || x > VIEW_W || y < 0 || y > VIEW_H) continue;
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Beasts + player sorted by y so nearer figures overlap correctly.
  const actors = [
    ...state.beasts.map((b) => ({ y: b.y, draw: () => drawBeast(ctx, b, cam) })),
    {
      y: state.player.y,
      draw: () => drawPlayer(ctx, { ...state.player, tick: state.tick }, cam),
    },
  ];
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) a.draw();
  nightOverlay(ctx, state);
  drawHud(ctx, VIEW_W, VIEW_H, state);
}
