// render3d.js — the 3D forest renderer (variants 3D A and 3D B).
// Written from scratch as a software 3D projector on the plain 2D canvas:
// the machine's browsers cannot create a WebGL context at all (verified:
// three.js throws "Error creating WebGL context" in both chrome binaries),
// so a real 3D projection in canvas code is what actually renders here.
// Same world, same state, one axis changed: a 3D camera.
// 3D A ("fog"): low camera behind the warden, mist between the trunks.
// 3D B ("ruins"): high camera looking down over the broken stone ruins.
import { WORLD_W, WORLD_H } from './world.js';
import { isNightTime } from './sim.js';

let ctx = null;
let W = 1280;
let H = 720;
const SCALE = 0.09; // world pixels -> scene units

function px(v) {
  return (v - WORLD_W / 2) * SCALE;
}
function pz(v) {
  return (v - WORLD_H / 2) * SCALE;
}

// Camera rig: eye position, yaw (compass), pitch (down is negative).
function makeCamera(state, mode) {
  const p = state.player;
  if (mode === 'ruins') {
    return {
      ex: px(p.x) + 26,
      ey: 42,
      ez: pz(p.y) + 34,
      yaw: Math.atan2(px(p.x) - (px(p.x) + 26), pz(p.y) - (pz(p.y) + 34)),
      pitch: -0.62,
      focal: 900,
    };
  }
  const dir = p.facing > 0 ? 1 : -1;
  return {
    ex: px(p.x) - dir * 13,
    ey: 7.5,
    ez: pz(p.y) + 14,
    yaw: Math.atan2(dir * 8, -6),
    pitch: -0.06,
    focal: 700,
  };
}

// Project a 3D point to screen space. Returns null behind the camera.
function project(cam, x, y, z) {
  let dx = x - cam.ex;
  let dy = y - cam.ey;
  let dz = z - cam.ez;
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const rx = dx * cy - dz * sy;
  const rz = dx * sy + dz * cy;
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const ry = dy * cp - rz * sp;
  const rz2 = dy * sp + rz * cp;
  const depth = rz2;
  if (depth < 0.6) return null;
  const s = cam.focal / depth;
  return { x: W / 2 + rx * s, y: H / 2 - ry * s, s, depth };
}

function fogFade(depth, night) {
  const far = night ? 55 : 95;
  return Math.max(0, Math.min(1, 1 - depth / far));
}

function drawGround(ctx2, cam, state) {
  const night = isNightTime(state);
  const g = ctx2.createLinearGradient(0, 0, 0, H);
  if (night) {
    g.addColorStop(0, '#140d33');
    g.addColorStop(0.6, '#1d2f1a');
    g.addColorStop(1, '#0e1f0c');
  } else {
    g.addColorStop(0, '#9fc98a');
    g.addColorStop(0.55, '#5d8a42');
    g.addColorStop(1, '#2e5d23');
  }
  ctx2.fillStyle = g;
  ctx2.fillRect(0, 0, W, H);
  // Horizon glow: sun low in the day, moon at night.
  const hx = W * 0.72;
  const hy = H * 0.30;
  const halo = ctx2.createRadialGradient(hx, hy, 4, hx, hy, 190);
  halo.addColorStop(0, night ? 'rgba(220,200,255,0.5)' : 'rgba(255,240,170,0.55)');
  halo.addColorStop(1, 'rgba(255,240,170,0)');
  ctx2.fillStyle = halo;
  ctx2.fillRect(0, 0, W, H);
}

function drawTree3d(ctx2, cam, t, night) {
  const base = project(cam, px(t.x), 0, pz(t.y));
  if (!base) return;
  const top = project(cam, px(t.x), 9, pz(t.y));
  const mid = project(cam, px(t.x), 5.5, pz(t.y));
  if (!top || !mid) return;
  const fade = fogFade(base.depth, night);
  const w = Math.max(1, 90 * base.s * 0.02);
  ctx2.save();
  ctx2.globalAlpha = fade;
  // Trunk.
  ctx2.strokeStyle = '#3a2412';
  ctx2.lineWidth = Math.max(1.5, w * 0.22);
  ctx2.beginPath();
  ctx2.moveTo(base.x, base.y);
  ctx2.lineTo(mid.x, mid.y);
  ctx2.stroke();
  // Canopy: stacked triangles.
  const cw = 150 * mid.s * 0.02;
  const ch = 170 * mid.s * 0.02;
  ctx2.fillStyle = night ? '#1d3a1a' : '#2c5f22';
  ctx2.beginPath();
  ctx2.moveTo(mid.x - cw, mid.y);
  ctx2.lineTo(mid.x, mid.y - ch);
  ctx2.lineTo(mid.x + cw, mid.y);
  ctx2.closePath();
  ctx2.fill();
  ctx2.fillStyle = night ? '#2a4d24' : '#3a7a2e';
  ctx2.beginPath();
  ctx2.moveTo(top.x - cw * 0.62, top.y + ch * 0.42);
  ctx2.lineTo(top.x, top.y - ch * 0.55);
  ctx2.lineTo(top.x + cw * 0.62, top.y + ch * 0.42);
  ctx2.closePath();
  ctx2.fill();
  ctx2.restore();
}

function drawRuin3d(ctx2, cam, r, night) {
  const c = project(cam, px(r.x), 0, pz(r.y));
  if (!c) return;
  const w = 200 * c.s * 0.02;
  const h = 130 * c.s * 0.02;
  const fade = fogFade(c.depth, night);
  ctx2.save();
  ctx2.globalAlpha = fade;
  ctx2.fillStyle = night ? '#4a4a44' : '#8d8d84';
  ctx2.strokeStyle = '#5c5c55';
  ctx2.lineWidth = 2;
  ctx2.fillRect(c.x - w / 2, c.y - h, w, h);
  ctx2.strokeRect(c.x - w / 2, c.y - h, w, h);
  ctx2.fillStyle = 'rgba(74,140,60,0.85)';
  ctx2.fillRect(c.x - w / 2, c.y - h, w, Math.max(3, h * 0.12));
  ctx2.strokeStyle = '#6f6f66';
  ctx2.beginPath();
  ctx2.moveTo(c.x - w * 0.3, c.y - h);
  ctx2.lineTo(c.x - w * 0.1, c.y - h * 0.4);
  ctx2.stroke();
  ctx2.restore();
}

function drawMushroom3d(ctx2, cam, m, night) {
  const c = project(cam, px(m.x), 0.4, pz(m.y));
  if (!c) return;
  const r = Math.max(2, 26 * c.s * 0.02);
  ctx2.save();
  if (night) {
    const g = ctx2.createRadialGradient(c.x, c.y, 1, c.x, c.y, r * 4);
    g.addColorStop(0, 'rgba(178,102,255,0.55)');
    g.addColorStop(1, 'rgba(178,102,255,0)');
    ctx2.fillStyle = g;
    ctx2.beginPath();
    ctx2.arc(c.x, c.y, r * 4, 0, Math.PI * 2);
    ctx2.fill();
  }
  ctx2.fillStyle = night ? '#b266ff' : '#8a5fc0';
  ctx2.beginPath();
  ctx2.arc(c.x, c.y - r * 0.4, r, Math.PI, 0);
  ctx2.fill();
  ctx2.restore();
}

function drawBush3d(ctx2, cam, b, night) {
  const c = project(cam, px(b.x), 1, pz(b.y));
  if (!c) return;
  const r = Math.max(3, 60 * c.s * 0.02);
  ctx2.save();
  ctx2.globalAlpha = fogFade(c.depth, night);
  ctx2.fillStyle = '#1f4d1c';
  ctx2.beginPath();
  ctx2.arc(c.x, c.y, r, 0, Math.PI * 2);
  ctx2.fill();
  for (let i = 0; i < b.fruit; i++) {
    ctx2.fillStyle = '#ff9a2e';
    ctx2.beginPath();
    ctx2.arc(c.x - r * 0.5 + i * r * 0.5, c.y - r * 0.3, Math.max(2, r * 0.2), 0, Math.PI * 2);
    ctx2.fill();
  }
  ctx2.restore();
}

function drawWall3d(ctx2, cam, w, night) {
  const c = project(cam, px(w.x), 0, pz(w.y));
  if (!c) return;
  const h = 110 * c.s * 0.02;
  const ww = 130 * c.s * 0.02;
  ctx2.save();
  ctx2.globalAlpha = fogFade(c.depth, night);
  ctx2.strokeStyle = '#5d3a1a';
  ctx2.lineWidth = Math.max(2, 12 * c.s * 0.02);
  ctx2.beginPath();
  ctx2.moveTo(c.x - ww / 2, c.y);
  ctx2.lineTo(c.x - ww / 4, c.y - h);
  ctx2.lineTo(c.x, c.y);
  ctx2.lineTo(c.x + ww / 4, c.y - h * 0.9);
  ctx2.lineTo(c.x + ww / 2, c.y);
  ctx2.stroke();
  ctx2.fillStyle = '#d8e6b0';
  ctx2.font = 'bold ' + Math.max(11, Math.round(16 * c.s * 0.02)) + 'px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText(w.built < 1 ? 'BUILDING ' + Math.round(w.built * 100) + '%' : 'THORN-WALL', c.x, c.y - h - 8);
  ctx2.restore();
}

function drawTrap3d(ctx2, cam, t, night) {
  const c = project(cam, px(t.x), 0.3, pz(t.y));
  if (!c) return;
  const r = Math.max(3, 40 * c.s * 0.02);
  ctx2.save();
  ctx2.strokeStyle = t.sprung ? '#c0392b' : '#b266ff';
  ctx2.lineWidth = 3;
  ctx2.beginPath();
  ctx2.ellipse(c.x, c.y, r, r * 0.4, 0, 0, Math.PI * 2);
  ctx2.stroke();
  ctx2.fillStyle = '#e9d5ff';
  ctx2.font = 'bold 12px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText(t.sprung ? 'TRAP SPRUNG!' : 'SPORE-TRAP', c.x, c.y - r - 6);
  ctx2.restore();
}

function drawBeast3d(ctx2, cam, b, night) {
  const c = project(cam, px(b.x), 1.6, pz(b.y));
  if (!c) return;
  const r = Math.max(4, 55 * c.s * 0.02);
  ctx2.save();
  ctx2.globalAlpha = fogFade(c.depth, night);
  ctx2.fillStyle = '#5b2a86';
  ctx2.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = i % 2 === 0 ? r * 1.25 : r * 0.8;
    const x = c.x + Math.cos(a) * rr;
    const y = c.y + Math.sin(a) * rr;
    if (i === 0) ctx2.moveTo(x, y);
    else ctx2.lineTo(x, y);
  }
  ctx2.closePath();
  ctx2.fill();
  ctx2.fillStyle = '#ffe14d';
  ctx2.beginPath();
  ctx2.arc(c.x - r * 0.3, c.y - r * 0.2, Math.max(1.5, r * 0.16), 0, Math.PI * 2);
  ctx2.arc(c.x + r * 0.3, c.y - r * 0.2, Math.max(1.5, r * 0.16), 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = 'rgba(0,0,0,0.6)';
  ctx2.fillRect(c.x - r, c.y - r * 1.9, r * 2, 6);
  ctx2.fillStyle = '#c0392b';
  ctx2.fillRect(c.x - r + 1, c.y - r * 1.9 + 1, (r * 2 - 2) * Math.max(0, b.hp / b.maxHp), 4);
  ctx2.fillStyle = '#ffb3ff';
  ctx2.font = 'bold 12px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText('SPORE-BEAST', c.x, c.y - r * 1.9 - 6);
  ctx2.restore();
}

function drawPlayer3d(ctx2, cam, p, state) {
  const c = project(cam, px(p.x), 0, pz(p.y));
  if (!c) return;
  const h = 120 * c.s * 0.02;
  const w = 70 * c.s * 0.02;
  ctx2.save();
  const halo = ctx2.createRadialGradient(c.x, c.y - h / 2, 4, c.x, c.y - h / 2, h);
  halo.addColorStop(0, 'rgba(255,233,168,0.30)');
  halo.addColorStop(1, 'rgba(255,233,168,0)');
  ctx2.fillStyle = halo;
  ctx2.beginPath();
  ctx2.arc(c.x, c.y - h / 2, h, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = 'rgba(0,0,0,0.35)';
  ctx2.beginPath();
  ctx2.ellipse(c.x, c.y, w * 0.6, Math.max(3, h * 0.06), 0, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#57a83e';
  ctx2.strokeStyle = '#e8f5c8';
  ctx2.lineWidth = 2;
  ctx2.beginPath();
  ctx2.moveTo(c.x, c.y - h);
  ctx2.lineTo(c.x - w / 2, c.y);
  ctx2.lineTo(c.x + w / 2, c.y);
  ctx2.closePath();
  ctx2.fill();
  ctx2.stroke();
  ctx2.fillStyle = '#2c4f22';
  ctx2.beginPath();
  ctx2.arc(c.x, c.y - h * 0.82, h * 0.16, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#f2d8a0';
  ctx2.beginPath();
  ctx2.arc(c.x + p.facing * h * 0.06, c.y - h * 0.8, h * 0.08, 0, Math.PI * 2);
  ctx2.fill();
  if (p.swing > 0) {
    ctx2.strokeStyle = '#8a5a24';
    ctx2.lineWidth = 5;
    ctx2.beginPath();
    ctx2.moveTo(c.x, c.y - h * 0.5);
    ctx2.lineTo(c.x + p.facing * w, c.y - h * 0.9);
    ctx2.stroke();
  }
  ctx2.fillStyle = '#ffffff';
  ctx2.font = 'bold 13px system-ui, sans-serif';
  ctx2.textAlign = 'center';
  ctx2.fillText('YOU — RANJA, THORN-WARDEN', c.x, c.y + 22);
  ctx2.restore();
}

export function init3d(canvas) {
  ctx = canvas.getContext('2d');
  W = canvas.width;
  H = canvas.height;
  return true;
}

export function build3dWorld() {
  // Nothing to pre-build: the projector reads the live state every frame.
  return true;
}

export function render3d(state, mode) {
  if (!ctx) return;
  const cam = makeCamera(state, mode);
  const night = isNightTime(state);
  drawGround(ctx, cam, state);
  // Far-to-near painter's order, by distance from the camera.
  const items = [];
  const distTo = (x, z) => {
    const dx = px(x) - cam.ex;
    const dz = pz(z) - cam.ez;
    return dx * dx + dz * dz;
  };
  for (const t of state.world.trees) items.push({ d: distTo(t.x, t.y), f: () => drawTree3d(ctx, cam, t, night) });
  for (const r of state.world.ruins) items.push({ d: distTo(r.x, r.y), f: () => drawRuin3d(ctx, cam, r, night) });
  for (const m of state.world.mushrooms) items.push({ d: distTo(m.x, m.y), f: () => drawMushroom3d(ctx, cam, m, night) });
  for (const b of state.world.bushes) items.push({ d: distTo(b.x, b.y), f: () => drawBush3d(ctx, cam, b, night) });
  for (const w of state.walls) items.push({ d: distTo(w.x, w.y), f: () => drawWall3d(ctx, cam, w, night) });
  for (const t of state.traps) items.push({ d: distTo(t.x, t.y), f: () => drawTrap3d(ctx, cam, t, night) });
  for (const b of state.beasts) items.push({ d: distTo(b.x, b.y), f: () => drawBeast3d(ctx, cam, b, night) });
  items.push({ d: distTo(state.player.x, state.player.y), f: () => drawPlayer3d(ctx, cam, state.player, state) });
  items.sort((a, b) => b.d - a.d);
  for (const it of items) it.f();
  // Mist wash for the fog variant.
  if (mode === 'fog') {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, night ? 'rgba(20,13,51,0.10)' : 'rgba(200,230,180,0.10)');
    g.addColorStop(1, night ? 'rgba(20,13,51,0.34)' : 'rgba(200,230,180,0.30)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
