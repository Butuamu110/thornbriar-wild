// CORALSHORE main.js — fixed-timestep 60 Hz loop, gather logic, deterministic scene modes.
// Scenes (?scene=cover|night|craft|threat) pin a fixed state so screenshots are real renders.
'use strict';
window.CS = window.CS || {};
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const q = new URLSearchParams(location.search);
  const variant = (q.get('variant') || 'B').toUpperCase() === 'A' ? 'A' : 'B'; // duel winner: curved bay
  const scene = q.get('scene') || '';
  const game = { state: CS.newState(), world: CS.buildWorld(variant), showCraft: false, keys: {} };
  game.tryGather = function () {
    const n = CS.nearestNode(game.world, game.state);
    if (!n || n.amt <= 0) return;
    const s = game.state;
    s.gatherKind = n.kind; s.gatherT = 0.8;
    n.amt--; s.inv[n.kind] = (s.inv[n.kind] || 0) + 1;
    if (n.kind === 'fish' && Math.random() < 0) s.inv.fish += 0; // deterministic: no rng in gather
    s.msg = 'Gathered ' + n.kind + ' (+1)'; s.msgT = 1.6;
    CS.sfx('pick');
    setTimeout(function () { s.gatherKind = null; }, 650);
  };
  CS.bindInput(game);
  // ---- deterministic scene presets for screenshots ----
  function preset(name) {
    const s = game.state, w = game.world;
    if (name === 'cover') {
      s.tDay = 0.42; s.day = 2; s.health = 86; s.hunger = 64; s.heat = 47; s.stamina = 78;
      s.inv = { kelp: 4, shell: 9, fish: 3, coconut: 2, drift: 3 }; s.waterStore = 2;
      s.built.trap = true; s.built.hut = true;
      s.px = 452; s.py = 300; s.gatherKind = 'fish'; s.msg = 'Gathering tidepool fish — watch the shark fin!'; s.msgT = 99;
      w.sharks[0].cx = 520; w.sharks[0].cy = 215; w.sharks[0].a = 3.6; w.sharks[0].r = 40;
    } else if (name === 'night') {
      s.tDay = 0.93; s.day = 3; s.health = 74; s.hunger = 52; s.heat = 8; s.stamina = 66;
      s.inv = { kelp: 5, shell: 12, fish: 4, coconut: 1, drift: 2 }; s.waterStore = 3;
      s.built.trap = true; s.built.sail = true; s.built.barrel = true;
      s.px = 700; s.py = 430; s.msg = 'Night: sharks hunt the shallows, shells glitter on the reef'; s.msgT = 99;
      w.surge.active = true; w.surge.y = 120;
      for (const n of w.nodes) if (n.kind === 'shell') n.amt = Math.max(n.amt, 2);
    } else if (name === 'craft') {
      s.tDay = 0.36; s.day = 2; s.health = 92; s.hunger = 70; s.heat = 30; s.stamina = 85;
      s.inv = { kelp: 5, shell: 8, fish: 2, coconut: 2, drift: 4 }; s.waterStore = 1;
      s.built.trap = true;
      s.px = 560; s.py = 480; game.showCraft = true;
    } else if (name === 'threat') {
      s.tDay = 0.55; s.day = 4; s.health = 58; s.hunger = 44; s.heat = 71; s.stamina = 40;
      s.inv = { kelp: 3, shell: 13, fish: 5, coconut: 0, drift: 1 }; s.waterStore = 0;
      s.built.trap = true; s.built.sail = true;
      s.px = 520; s.py = 356; s.hitFlash = 0.55;
      s.msg = 'STORM SURGE SLAMS THE SHORE! (-14 HP)'; s.msgT = 99;
      w.surge.active = true; w.surge.y = 372; w.surge.hits = 2;
      w.sharks[1].cx = 560; w.sharks[1].cy = 300; w.sharks[1].a = 1.1; w.sharks[1].r = 55;
    }
  }
  if (scene) preset(scene);
  // ---- fixed timestep loop (60 Hz simulation, deterministic) ----
  let acc = 0, last = performance.now(), simT = 0;
  const STEP = 1 / 60;
  function frame(now) {
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.25) dt = 0.25;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP; simT += STEP;
      if (!scene) { // live play advances; scenes hold their pinned state
        CS.movePlayer(game, STEP);
        CS.stepState(game.state, STEP);
        CS.stepWorld(game.world, game.state, STEP, simT);
      } else {
        CS.stepWorld(game.world, game.state, 0, simT); // positions sharks, no surge motion
        for (const sh of game.world.sharks) { sh.x = sh.cx + Math.cos(sh.a) * sh.r; sh.y = sh.cy + Math.sin(sh.a) * sh.r * 0.42; }
      }
    }
    CS.drawWorld(ctx, game.world, game.state, simT);
    CS.drawHUD(ctx, game.world, game.state, game.showCraft);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__coralshore = game;
})();
