// CORALSHORE input.js — keyboard movement, gathering, crafting keys, sacrifice choice.
'use strict';
window.CS = window.CS || {};
CS.bindInput = function (game) {
  const keys = {};
  addEventListener('keydown', function (e) {
    keys[e.key.toLowerCase()] = true;
    CS.audioInit();
    const s = game.state;
    if (e.key.toLowerCase() === 'c') game.showCraft = !game.showCraft;
    if (game.showCraft && ['1', '2', '3', '4'].indexOf(e.key) >= 0) {
      const r = CS.RECIPES[Number(e.key) - 1];
      if (CS.craft(s, r)) CS.sfx('craft');
    }
    if (e.key.toLowerCase() === 'f') { CS.eatCoconut(s); CS.sfx('eat'); }
    if (e.key.toLowerCase() === 'g') CS.storeCoconut(s);
    if (e.key.toLowerCase() === 'q') CS.drink(s);
    if (e.key.toLowerCase() === 'e') game.tryGather();
  });
  addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  game.keys = keys;
};
CS.movePlayer = function (game, dt) {
  const s = game.state, k = game.keys || {};
  let dx = 0, dy = 0;
  if (k['arrowleft'] || k['a']) dx -= 1;
  if (k['arrowright'] || k['d']) dx += 1;
  if (k['arrowup'] || k['w']) dy -= 1;
  if (k['arrowdown'] || k['s']) dy += 1;
  s.moving = !!(dx || dy);
  if (s.moving) {
    const m = Math.hypot(dx, dy), sp = 175 * (s.stamina > 5 ? 1 : 0.45);
    s.px = Math.max(24, Math.min(CS.W - 24, s.px + dx / m * sp * dt));
    s.py = Math.max(84, Math.min(CS.H - 62, s.py + dy / m * sp * dt));
    if (dx) s.face = dx > 0 ? 1 : -1;
  }
};
