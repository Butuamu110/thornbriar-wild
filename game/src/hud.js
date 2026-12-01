// CORALSHORE hud.js — vitals bars, inventory strip, day clock, craft menu, messages.
'use strict';
window.CS = window.CS || {};
CS.bar = function (ctx, x, y, w, val, color, label) {
  ctx.fillStyle = 'rgba(10,20,30,0.72)'; ctx.fillRect(x - 3, y - 13, w + 6, 30);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.fillText(label, x, y - 3);
  ctx.fillStyle = '#333'; ctx.fillRect(x, y + 1, w, 8);
  ctx.fillStyle = color; ctx.fillRect(x, y + 1, Math.max(0, w * val / 100), 8);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText(String(Math.round(val)), x + w + 8, y + 9);
};
CS.drawHUD = function (ctx, w, s, showCraft) {
  const night = CS.isNight(s);
  ctx.fillStyle = 'rgba(8,24,38,0.78)'; ctx.fillRect(0, 0, CS.W, 58);
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 21px sans-serif';
  ctx.fillText('CORALSHORE', 16, 27);
  ctx.fillStyle = '#bfefff'; ctx.font = 'bold 14px sans-serif';
  const phase = night ? 'NIGHT — sharks bold, shells emerge' : (s.tDay < 0.35 ? 'MORNING — pools full of fish' : (s.tDay < 0.68 ? 'MIDDAY — brutal heat' : 'DUSK — surge rising'));
  ctx.fillText('Day ' + s.day + ' / 5 · ' + phase, 16, 49);
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Shells goal: ' + Math.min(s.inv.shell + (s.built.hut ? 6 : 0), 15) + ' / 15 · Surges survived: ' + w.surge.hits + '+', 880, 27);
  ctx.fillStyle = '#bfefff'; ctx.fillText('Water stored: ' + s.waterStore + ' · Fish trap: ' + (s.built.trap ? 'SET' : '—'), 880, 49);
  CS.bar(ctx, 16, 84, 150, s.health, '#ef5350', 'HEALTH');
  CS.bar(ctx, 16, 118, 150, s.hunger, '#ffa726', 'HUNGER');
  CS.bar(ctx, 210, 84, 150, s.heat, '#ff7043', 'HEAT');
  CS.bar(ctx, 210, 118, 150, s.stamina, '#66bb6a', 'STAMINA');
  // inventory strip
  ctx.fillStyle = 'rgba(8,24,38,0.78)'; ctx.fillRect(0, CS.H - 46, CS.W, 46);
  ctx.font = 'bold 14px sans-serif'; ctx.fillStyle = '#fff';
  const items = [['Kelp', s.inv.kelp, '#27ae60'], ['Coral Shell', s.inv.shell, '#ffb7c5'], ['Fish', s.inv.fish, '#ff8c42'], ['Coconut', s.inv.coconut, '#6db33f'], ['Driftwood', s.inv.drift, '#9a7b52']];
  items.forEach(function (it, i) {
    ctx.fillStyle = it[2]; ctx.beginPath(); ctx.arc(30 + i * 168, CS.H - 23, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(it[0] + ' x' + it[1], 46 + i * 168, CS.H - 18);
  });
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('[E] gather · [C] craft · [F] eat coconut · [G] store water · [Q] drink', 856, CS.H - 18);
  if (s.msg && s.msgT > 0) {
    ctx.fillStyle = 'rgba(8,24,38,0.85)'; ctx.fillRect(340, 140, 600, 30);
    ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.msg, 640, 161); ctx.textAlign = 'left';
  }
  if (s.gatherKind) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Gathering ' + s.gatherKind + '…', s.px, s.py - 48); ctx.textAlign = 'left';
  }
  if (showCraft) CS.drawCraft(ctx, s);
  if (s.over) {
    ctx.fillStyle = 'rgba(4,10,20,0.78)'; ctx.fillRect(0, 0, CS.W, CS.H);
    ctx.fillStyle = s.won ? '#ffd34d' : '#ef5350'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(s.won ? 'YOU SURVIVED 5 TIDE DAYS!' : 'THE SHORE CLAIMS YOU', 640, 330);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText(s.won ? 'Shell hut standing · ' + w.surge.hits + ' surge hits weathered' : 'Reach the Shell Hut before Day 5 ends', 640, 372);
    ctx.textAlign = 'left';
  }
};
CS.drawCraft = function (ctx, s) {
  ctx.fillStyle = 'rgba(6,20,32,0.92)'; ctx.fillRect(330, 120, 620, 380);
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.strokeRect(330, 120, 620, 380);
  ctx.fillStyle = '#ffd34d'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText('CRAFTING — Coral Workshop', 362, 162);
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#bfefff';
  ctx.fillText('Chain: kelp+shell → Fish Trap · shell+driftwood → Shell Hut · kelp+driftwood → Shade Sail', 362, 186);
  CS.RECIPES.forEach(function (r, i) {
    const y = 226 + i * 62, ok = CS.canCraft(s, r), done = !!s.built[r.id];
    ctx.fillStyle = done ? 'rgba(60,140,80,0.35)' : (ok ? 'rgba(255,211,77,0.18)' : 'rgba(255,255,255,0.06)');
    ctx.fillRect(362, y - 24, 556, 52);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText((i + 1) + '. ' + r.name + (done ? '  ✓ BUILT' : ''), 374, y);
    ctx.font = '12px sans-serif'; ctx.fillStyle = '#ffd34d';
    const cost = Object.keys(r.cost).map(function (k) { return k + ' ' + (s.inv[k] || 0) + '/' + r.cost[k]; }).join(' · ');
    ctx.fillText(cost + '   — ' + r.desc, 374, y + 19);
  });
  ctx.fillStyle = '#bfefff'; ctx.font = '12px sans-serif';
  ctx.fillText('Press 1-4 to build · C to close', 362, 486);
};
