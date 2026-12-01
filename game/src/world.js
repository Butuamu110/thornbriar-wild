// CORALSHORE world.js — rocky coral shore, tide pools, shipwreck, shark, storm surge.
// Variant A: straight shore. Variant B: curved bay with a big tide pool crescent.
'use strict';
window.CS = window.CS || {};
CS.W = 1280; CS.H = 720;
CS.shoreY = function (x, variant) {
  if (variant === 'B') return 250 + Math.sin((x / CS.W) * Math.PI) * 95 + Math.sin(x * 0.011) * 14;
  return 268 + Math.sin(x * 0.006) * 10;
};
CS.buildWorld = function (variant) {
  const rng = CS.makeRng(CS.SEED + (variant === 'B' ? 77 : 0));
  const w = { variant: variant, nodes: [], corals: [], palms: [], wreck: { x: 1150, y: 150 }, rocks: [] };
  const kinds = ['kelp', 'shell', 'fish', 'coconut', 'drift'];
  for (let i = 0; i < 46; i++) {
    const x = rng.range(40, 1240);
    const sy = CS.shoreY(x, variant);
    const kind = kinds[i % kinds.length];
    let y;
    if (kind === 'fish') y = sy - rng.range(28, 95);            // tide pools in the shallows
    else if (kind === 'kelp') y = sy - rng.range(4, 60);
    else if (kind === 'shell') y = sy + rng.range(6, 120);
    else if (kind === 'coconut') y = sy + rng.range(120, 210);
    else y = sy + rng.range(20, 170);
    w.nodes.push({ kind: kind, x: x, y: Math.max(70, Math.min(660, y)), amt: rng.int(1, 3), ph: rng.range(0, 6.28) });
  }
  for (let i = 0; i < 90; i++) { // branching coral fans in the shallows
    const x = rng.range(10, 1270), sy = CS.shoreY(x, variant);
    w.corals.push({ x: x, y: sy - rng.range(8, 150), s: rng.range(6, 17), hue: rng.pick([350, 16, 28, 320]), ph: rng.range(0, 6.28) });
  }
  for (let i = 0; i < 26; i++) {
    const x = rng.range(20, 1260), sy = CS.shoreY(x, variant);
    w.rocks.push({ x: x, y: sy + rng.range(30, 300), s: rng.range(8, 30) });
  }
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 205 + rng.range(-30, 30), sy = CS.shoreY(x, variant);
    w.palms.push({ x: x, y: sy + rng.range(150, 235), s: rng.range(0.85, 1.2) });
  }
  w.shark = { a: 0.6, r: 120, cx: 430, cy: 150, speed: 0.55 };
  w.sharks = [w.shark,
    { a: 2.8, r: 95, cx: 820, cy: 130, speed: -0.7 },
    { a: 5.1, r: 140, cx: 180, cy: 110, speed: 0.42 }];
  w.surge = { phase: 0, y: -80, active: false, timer: 26, hits: 0 };
  return w;
};
CS.stepWorld = function (w, s, dt, t) {
  for (const sh of w.sharks) {
    sh.a += sh.speed * dt * (CS.isNight(s) ? 1.5 : 1); // bolder at night, into the shallows
    sh.x = sh.cx + Math.cos(sh.a) * sh.r; sh.y = sh.cy + Math.sin(sh.a) * sh.r * 0.42;
  }
  const sg = w.surge;
  sg.timer -= dt;
  if (!sg.active && sg.timer <= 0) { sg.active = true; sg.y = -60; s.msg = 'STORM SURGE INCOMING!'; s.msgT = 2.5; CS.sfx('surge'); }
  if (sg.active) {
    sg.y += dt * (CS.isNight(s) ? 300 : 235);
    const reach = CS.shoreY(s.px, w.variant) + 120;
    if (!s.surgeHit && sg.y > s.py - 14 && sg.y < s.py + 60 && s.py < reach + 190) {
      s.surgeHit = true;
      if (!s.built.hut || s.py < CS.shoreY(s.px, w.variant) + 60) {
        s.health -= 14; s.hitFlash = 0.7; sg.hits++; CS.sfx('hit');
        s.msg = 'Surge slammed you! (-14 HP)'; s.msgT = 2.5;
      }
    }
    if (sg.y > CS.H + 90) { sg.active = false; sg.timer = CS.isNight(s) ? 17 : 26; s.surgeHit = false; }
  }
  // shark bite: wading near a circling fin while fishing is dangerous
  if (s.gatherKind === 'fish') {
    for (const sh of w.sharks) {
      const d = Math.hypot(sh.x - s.px, sh.y - s.py);
      if (d < 46 && s.hitFlash <= 0) {
        s.health -= 10; s.hitFlash = 0.9; CS.sfx('hit');
        s.msg = 'REEF SHARK BITE! (-10 HP) Get out of the shallows!'; s.msgT = 2.5;
      }
    }
  }
};
CS.nearestNode = function (w, s) {
  let best = null, bd = 52;
  for (const n of w.nodes) { const d = Math.hypot(n.x - s.px, n.y - s.py); if (d < bd) { bd = d; best = n; } }
  return best;
};
