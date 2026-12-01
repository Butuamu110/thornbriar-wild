// CORALSHORE render.js — hand-drawn canvas 2D top-down coral shore.
// Pink branching coral, cream sand, bright aqua sea, animated foam, day/night light.
'use strict';
window.CS = window.CS || {};
CS.drawWorld = function (ctx, w, s, t) {
  const W = CS.W, H = CS.H, night = CS.isNight(s);
  const noon = Math.max(0, 1 - Math.abs(s.tDay - 0.5) * 3.4);
  // sea
  const sea = ctx.createLinearGradient(0, 0, 0, 330);
  if (night) { sea.addColorStop(0, '#062a4a'); sea.addColorStop(1, '#0b4a6e'); }
  else { sea.addColorStop(0, '#0e7fa8'); sea.addColorStop(1, '#39c2c9'); }
  ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
  // branching coral fans
  for (const c of w.corals) {
    ctx.strokeStyle = 'hsla(' + c.hue + ',85%,' + (night ? 38 : 62) + '%,0.85)';
    ctx.lineWidth = 2; ctx.beginPath();
    (function branch(x, y, ang, len, dep) {
      if (dep <= 0 || len < 2) return;
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      ctx.moveTo(x, y); ctx.lineTo(nx, ny);
      branch(nx, ny, ang - 0.5, len * 0.68, dep - 1);
      branch(nx, ny, ang + 0.45, len * 0.68, dep - 1);
    })(c.x, c.y + c.s, -Math.PI / 2, c.s, 3);
    ctx.stroke();
  }
  // sand below the shoreline curve
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) ctx.lineTo(x, CS.shoreY(x, w.variant));
  ctx.lineTo(W, H); ctx.closePath();
  ctx.fillStyle = night ? '#8a7a5c' : '#f2dfae'; ctx.fill();
  // wet sand sheen + animated foam line
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) { const y = CS.shoreY(x, w.variant) + Math.sin(t * 1.7 + x * 0.02) * 4; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.strokeStyle = night ? 'rgba(200,230,255,0.5)' : 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.stroke();
  for (let i = 0; i < 26; i++) { // foam flecks drifting
    const fx = (i * 173 + t * 22) % W, fy = CS.shoreY(fx, w.variant) - 8 + Math.sin(t * 2 + i) * 6;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(fx, fy, 3 + (i % 3), 0, 6.29); ctx.fill();
  }
  // tide pools: bright ellipses with fish shadows by day
  for (const n of w.nodes) if (n.kind === 'fish') {
    ctx.fillStyle = night ? 'rgba(120,200,255,0.35)' : 'rgba(160,240,255,0.55)';
    ctx.beginPath(); ctx.ellipse(n.x, n.y, 30, 13, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke();
  }
  // shipwreck at the far end of the beach
  ctx.save(); ctx.translate(w.wreck.x, w.wreck.y); ctx.rotate(-0.32);
  ctx.fillStyle = night ? '#3d2c1c' : '#6e4f2c';
  ctx.beginPath(); ctx.moveTo(-58, 12); ctx.lineTo(58, 12); ctx.lineTo(38, -14); ctx.lineTo(-30, -14); ctx.closePath(); ctx.fill();
  ctx.fillRect(-4, -52, 6, 40); ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(34, -30); ctx.lineTo(2, -30); ctx.closePath();
  ctx.fillStyle = night ? '#7a6a4a' : '#d9c491'; ctx.fill(); ctx.restore();
  // rocks + palms
  for (const r of w.rocks) { ctx.fillStyle = night ? '#4c4c55' : '#8d8578'; ctx.beginPath(); ctx.arc(r.x, r.y, r.s, 3.4, 6.0); ctx.fill(); }
  for (const p of w.palms) {
    ctx.strokeStyle = '#7a5a33'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + 8 * p.s, p.y - 30 * p.s, p.x + 16 * p.s, p.y - 52 * p.s); ctx.stroke();
    ctx.strokeStyle = night ? '#1d5c33' : '#2e9e57'; ctx.lineWidth = 4;
    for (let k = 0; k < 6; k++) { const a = -0.4 - k * 0.42; ctx.beginPath(); ctx.moveTo(p.x + 16 * p.s, p.y - 52 * p.s); ctx.quadraticCurveTo(p.x + 16 * p.s + Math.cos(a) * 22 * p.s, p.y - 52 * p.s + Math.sin(a) * 14 * p.s - 6, p.x + 16 * p.s + Math.cos(a) * 34 * p.s, p.y - 52 * p.s + Math.sin(a) * 20 * p.s + 8); ctx.stroke(); }
    ctx.fillStyle = '#6db33f'; ctx.beginPath(); ctx.arc(p.x + 12 * p.s, p.y - 48 * p.s, 5, 0, 6.29); ctx.arc(p.x + 21 * p.s, p.y - 46 * p.s, 5, 0, 6.29); ctx.fill();
  }
  CS.drawStructures(ctx, w, s, t);
  CS.drawNodes(ctx, w, s, t, night);
  // shark fins circling the shallows
  for (const sh of w.sharks) {
    ctx.fillStyle = night ? '#0a1622' : '#274b63';
    ctx.beginPath(); ctx.moveTo(sh.x - 18, sh.y); ctx.quadraticCurveTo(sh.x, sh.y - 24, sh.x + 15, sh.y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sh.x, sh.y + 2, 27, 6, 0, 0.15, 3.0); ctx.stroke();
  }
  // storm surge wall of foam
  if (w.surge.active) {
    const sg = w.surge;
    ctx.fillStyle = 'rgba(210,245,255,0.75)'; ctx.fillRect(0, sg.y - 46, W, 46);
    ctx.fillStyle = '#ffffff';
    for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.arc(x + Math.sin(t * 9 + x) * 4, sg.y - 6 + Math.sin(x * 0.3) * 4, 10, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = 'rgba(120,210,240,0.5)'; ctx.fillRect(0, sg.y - 90, W, 44);
  }
  CS.drawPlayer(ctx, s, t, night);
  // daylight / night grade
  if (night) { ctx.fillStyle = 'rgba(6,16,54,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (noon > 0.6) { ctx.fillStyle = 'rgba(255,246,190,' + ((noon - 0.6) * 0.35) + ')'; ctx.fillRect(0, 0, W, H); }
  if (s.hitFlash > 0) { ctx.fillStyle = 'rgba(230,30,40,' + (s.hitFlash * 0.4) + ')'; ctx.fillRect(0, 0, W, H); }
};
CS.drawStructures = function (ctx, w, s, t) {
  const sy = CS.shoreY(300, w.variant);
  if (s.built.trap) { // bubu: woven cone in the shallows
    ctx.strokeStyle = '#a9803e'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(238 + i * 9, sy - 26); ctx.lineTo(258, sy + 8); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(258, sy - 8, 26, 15, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('FISH TRAP', 216, sy + 26);
  }
  if (s.built.sail) {
    ctx.strokeStyle = '#7a5a33'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(392, 560); ctx.lineTo(392, 486); ctx.moveTo(478, 560); ctx.lineTo(478, 486); ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,90,0.85)';
    ctx.beginPath(); ctx.moveTo(388, 486); ctx.quadraticCurveTo(433, 470 + Math.sin(t * 2) * 3, 482, 486); ctx.lineTo(482, 502); ctx.quadraticCurveTo(433, 488, 388, 502); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('SHADE SAIL', 396, 578);
  }
  if (s.built.hut) { // shell hut: dome of white shells
    ctx.fillStyle = '#f6f1e3'; ctx.beginPath(); ctx.arc(1020, 560, 52, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8b4b8';
    for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; ctx.beginPath(); ctx.arc(1020 + Math.cos(a) * 40, 560 + Math.sin(a) * 40, 7, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#5a4632'; ctx.fillRect(1006, 522, 28, 38);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('SHELL HUT', 982, 578);
  }
  if (s.built.barrel) {
    ctx.fillStyle = '#b56b45'; ctx.fillRect(880, 516, 34, 44);
    ctx.fillStyle = '#57b6e8'; ctx.fillRect(884, 520, 26, 9);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.fillText('RAIN BARREL', 852, 578);
  }
};
CS.drawNodes = function (ctx, w, s, t, night) {
  for (const n of w.nodes) {
    if (n.amt <= 0) continue;
    const bob = Math.sin(t * 2.4 + n.ph) * 2;
    if (n.kind === 'kelp') {
      ctx.strokeStyle = night ? '#1d7a4a' : '#27ae60'; ctx.lineWidth = 4;
      for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(n.x + k * 6, n.y + 6); ctx.quadraticCurveTo(n.x + k * 9, n.y - 6 + bob, n.x + k * 5, n.y - 15 + bob); ctx.stroke(); }
    } else if (n.kind === 'shell') {
      ctx.fillStyle = '#ffb7c5'; ctx.beginPath(); ctx.arc(n.x, n.y, 8, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e2738a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(n.x, n.y, 8, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(n.x - 8, n.y); ctx.lineTo(n.x + 8, n.y); ctx.stroke();
    } else if (n.kind === 'fish') {
      ctx.fillStyle = night ? '#9fd8ef' : '#ff8c42';
      ctx.beginPath(); ctx.ellipse(n.x + Math.sin(t * 3 + n.ph) * 7, n.y, 8, 4, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(n.x + 14 + Math.sin(t * 3 + n.ph) * 7, n.y); ctx.lineTo(n.x + 20 + Math.sin(t * 3 + n.ph) * 7, n.y - 4); ctx.lineTo(n.x + 20 + Math.sin(t * 3 + n.ph) * 7, n.y + 4); ctx.closePath(); ctx.fill();
    } else if (n.kind === 'coconut') {
      ctx.fillStyle = '#6db33f'; ctx.beginPath(); ctx.arc(n.x, n.y, 7, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#4e7d2a'; ctx.beginPath(); ctx.arc(n.x - 2, n.y - 2, 2.4, 0, 6.29); ctx.fill();
    } else { // driftwood
      ctx.strokeStyle = '#9a7b52'; ctx.lineWidth = 6; ctx.beginPath();
      ctx.moveTo(n.x - 14, n.y + 3); ctx.quadraticCurveTo(n.x, n.y - 5, n.x + 14, n.y + 2); ctx.stroke();
    }
  }
};
CS.drawPlayer = function (ctx, s, t, night) {
  ctx.save(); ctx.translate(s.px, s.py);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 14, 13, 5, 0, 0, 6.29); ctx.fill();
  const step = s.moving ? Math.sin(t * 11) * 4 : 0;
  ctx.strokeStyle = '#274b63'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-6, 13 + step); ctx.moveTo(0, 2); ctx.lineTo(6, 13 - step); ctx.stroke();
  ctx.fillStyle = '#ff7043'; ctx.beginPath(); ctx.arc(0, -4, 11, 0, 6.29); ctx.fill(); // coral shirt body
  ctx.fillStyle = '#ffe0b2'; ctx.beginPath(); ctx.arc(0, -19, 8, 0, 6.29); ctx.fill(); // head
  ctx.fillStyle = '#f2dfae'; ctx.beginPath(); ctx.arc(0, -23, 9, Math.PI, 0); ctx.fill(); // straw hat brim
  ctx.fillRect(-9, -24, 18, 3);
  if (s.gatherKind) { // gathering pose: arm reaching to the item
    ctx.strokeStyle = '#ffe0b2'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(17 * s.face, 2 + Math.sin(t * 6) * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -34, 12 + Math.sin(t * 5) * 2, 0, 6.29); ctx.stroke();
  }
  ctx.restore();
  if (night) { // lantern glow at night
    const g = ctx.createRadialGradient(s.px, s.py, 8, s.px, s.py, 95);
    g.addColorStop(0, 'rgba(255,214,120,0.30)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.px, s.py, 95, 0, 6.29); ctx.fill();
  }
};
