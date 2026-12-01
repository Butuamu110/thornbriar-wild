// renderSide.js — the side-view canopy renderer (variant 2D B).
// Same world, same state, one axis changed: the camera looks at the
// forest from the side, so trunks rise like pillars and the canopy
// becomes a layered ceiling the player walks beneath.
import { WORLD_W } from './world.js';
import { isNightTime } from './sim.js';
import { drawHud } from './hud.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const GROUND_Y = 560;

function camX(state) {
  return Math.max(0, Math.min(WORLD_W - VIEW_W, state.player.x - VIEW_W / 2));
}

function sky(ctx, state) {
  const night = isNightTime(state);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  if (night) {
    g.addColorStop(0, '#1a1038');
    g.addColorStop(0.7, '#2c1a55');
    g.addColorStop(1, '#120a28');
  } else {
    g.addColorStop(0, '#bfe3a0');
    g.addColorStop(0.55, '#7fb85e');
    g.addColorStop(1, '#4a7d33');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant canopy silhouettes.
  ctx.fillStyle = night ? 'rgba(20,10,44,0.9)' : 'rgba(38,84,30,0.55)';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 173 + 40) % 1500) - 100;
    ctx.beginPath();
    ctx.arc(x, 300, 130, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sun / moon.
  if (night) {
    ctx.fillStyle = '#e8dcff';
    ctx.beginPath();
    ctx.arc(1080, 110, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9b8f0';
    ctx.beginPath();
    ctx.arc(1068, 102, 8, 0, Math.PI * 2);
    ctx.arc(1092, 120, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,240,170,0.95)';
    ctx.beginPath();
    ctx.arc(1080, 110, 40, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrunk(ctx, t, cam, night) {
  const x = t.x - cam;
  if (x < -80 || x > VIEW_W + 80) return;
  const top = 120 + (t.r % 40);
  ctx.save();
  ctx.fillStyle = night ? '#2e1f14' : '#4a2f1d';
  ctx.fillRect(x - 9, top, 18, GROUND_Y - top);
  ctx.fillStyle = night ? 'rgba(30,60,26,0.9)' : 'hsl(' + t.hue + ', 48%, 32%)';
  ctx.beginPath();
  ctx.ellipse(x + t.lean * 40, top - 10, t.r + 26, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = night ? 'rgba(40,90,36,0.9)' : 'hsl(' + (t.hue + 18) + ', 55%, 44%)';
  ctx.beginPath();
  ctx.ellipse(x + t.lean * 40 - 20, top - 34, t.r * 0.7, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSideBeast(ctx, b, cam) {
  const x = b.x - cam;
  if (x < -60 || x > VIEW_W + 60) return;
  const y = GROUND_Y - 18;
  ctx.save();
  ctx.fillStyle = '#5b2a86';
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 8);
  ctx.lineTo(x - 44, y - 26);
  ctx.lineTo(x - 16, y - 14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 22, y - 12, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.arc(x + 26, y - 16, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - 24, y - 52, 48, 7);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 23, y - 51, 46 * Math.max(0, b.hp / b.maxHp), 5);
  ctx.fillStyle = '#ffb3ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPORE-BEAST', x, y - 58);
  ctx.restore();
}

function drawSidePlayer(ctx, p, cam) {
  const x = p.x - cam;
  const y = GROUND_Y - 20;
  const bob = p.moving ? Math.sin(p.tick * 0.3) * 3 : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 4, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + cloak, side profile.
  ctx.fillStyle = '#2c4f22';
  ctx.fillRect(x - 8, y - 2 + bob, 6, 22 - bob);
  ctx.fillRect(x + 3, y - 2, 6, 22);
  ctx.fillStyle = '#3d6b2f';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 52 + bob);
  ctx.lineTo(x - 18, y - 2 + bob);
  ctx.lineTo(x + 16, y - 2 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c4f22';
  ctx.beginPath();
  ctx.arc(x + p.facing * 3, y - 52 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8a0';
  ctx.beginPath();
  ctx.arc(x + p.facing * 8, y - 51 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  if (p.swing > 0) {
    ctx.strokeStyle = '#8a5a24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + p.facing * 8, y - 30);
    ctx.lineTo(x + p.facing * 44, y - 52);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU — RANJA, THORN-WARDEN', x, y + 34);
  ctx.restore();
}

export function renderSideView(ctx, state) {
  const cam = camX(state);
  const night = isNightTime(state);
  sky(ctx, state);
  // Ruins as broken pillars on the horizon line.
  for (const r of state.world.ruins) {
    const x = r.x - cam;
    if (x < -120 || x > VIEW_W + 120) continue;
    ctx.save();
    ctx.fillStyle = night ? '#4a4a44' : '#8d8d84';
    ctx.strokeStyle = '#5c5c55';
    ctx.lineWidth = 3;
    ctx.fillRect(x - 30, GROUND_Y - 120, 60, 120);
    ctx.strokeRect(x - 30, GROUND_Y - 120, 60, 120);
    ctx.fillStyle = 'rgba(74,140,60,0.8)';
    ctx.fillRect(x - 30, GROUND_Y - 120, 60, 10);
    ctx.restore();
  }
  // Ground.
  ctx.fillStyle = night ? '#1d3a1a' : '#2e5d23';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = night ? '#24481f' : '#3a6e2c';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 97 + 30) % 1400) - 60;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 40 + (i % 5) * 22, 40, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vines hang from the canopy.
  for (const v of state.world.vines) {
    const x = v.x - cam;
    if (x < -40 || x > VIEW_W + 40 || v.amount <= 0) continue;
    ctx.strokeStyle = '#3f7d2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 180);
    ctx.lineTo(x + 8, GROUND_Y - 120);
    ctx.stroke();
    ctx.fillStyle = '#57a83e';
    ctx.beginPath();
    ctx.ellipse(x + 6, GROUND_Y - 110, 12, 7, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VINE ×' + v.amount, x, GROUND_Y - 140);
  }
  // Glowfruit bushes on the ground line.
  for (const b of state.world.bushes) {
    const x = b.x - cam;
    if (x < -50 || x > VIEW_W + 50) continue;
    ctx.fillStyle = '#1f4d1c';
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 14, 26, Math.PI, 0);
    ctx.fill();
    for (let i = 0; i < b.fruit; i++) {
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath();
      ctx.arc(x - 14 + i * 12, GROUND_Y - 26 + (i % 2) * 8, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.fruit > 0) {
      ctx.fillStyle = '#ffe9a8';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GLOWFRUIT ×' + b.fruit, x, GROUND_Y - 52);
    }
  }
  // Mushrooms glow at night along the ground.
  for (const m of state.world.mushrooms) {
    const x = m.x - cam;
    if (x < -60 || x > VIEW_W + 60) continue;
    const y = GROUND_Y - 4;
    if (night) {
      const g = ctx.createRadialGradient(x, y, 2, x, y, 46 * m.glow);
      g.addColorStop(0, 'rgba(178,102,255,0.5)');
      g.addColorStop(1, 'rgba(178,102,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 46 * m.glow, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8dcc8';
    ctx.fillRect(x - 2, y - 8, 4, 8);
    ctx.fillStyle = night ? '#b266ff' : '#8a5fc0';
    ctx.beginPath();
    ctx.arc(x, y - 8, m.r, Math.PI, 0);
    ctx.fill();
  }
  // Thorn-walls as spiky fences.
  for (const w of state.walls) {
    const x = w.x - cam;
    if (x < -60 || x > VIEW_W + 60) continue;
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 30, GROUND_Y);
    ctx.lineTo(x - 10, GROUND_Y - 70);
    ctx.lineTo(x + 10, GROUND_Y);
    ctx.lineTo(x + 30, GROUND_Y - 64);
    ctx.stroke();
    ctx.fillStyle = w.built < 1 ? '#ffe9a8' : '#d8e6b0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      w.built < 1 ? 'BUILDING ' + Math.round(w.built * 100) + '%' : 'THORN-WALL',
      x,
      GROUND_Y - 82,
    );
  }
  // Traps on the ground.
  for (const t of state.traps) {
    const x = t.x - cam;
    if (x < -40 || x > VIEW_W + 40) continue;
    ctx.strokeStyle = t.sprung ? '#c0392b' : '#b266ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y - 2, 20, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e9d5ff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.sprung ? 'TRAP SPRUNG!' : 'SPORE-TRAP', x, GROUND_Y - 16);
  }
  // Trees rise behind the actors.
  for (const t of state.world.trees) drawTrunk(ctx, t, cam, night);
  // Actors sorted by nothing — side view keeps them on one line.
  for (const b of state.beasts) drawSideBeast(ctx, b, cam);
  drawSidePlayer(ctx, { ...state.player, tick: state.tick }, cam);
  // Spores drift across the frame.
  ctx.save();
  ctx.fillStyle = night ? 'rgba(200,140,255,0.8)' : 'rgba(255,240,180,0.55)';
  for (const s of state.spores) {
    const x = s.x - cam;
    const y = ((s.y % 700) + 700) % 700;
    if (x < 0 || x > VIEW_W) continue;
    ctx.globalAlpha = Math.max(0, s.life);
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (night) {
    ctx.save();
    ctx.fillStyle = 'rgba(16,12,48,0.30)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
  drawHud(ctx, VIEW_W, VIEW_H, state);
}
