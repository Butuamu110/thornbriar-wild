// hud.js — draws the whole HUD on top of the world: health + hunger bars,
// inventory, craft menu, day/time, objective and the event log.
// One visual language (moss green, thorn brown, glow violet) in every view.
import { RECIPES } from './state.js';

function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,20,10,0.78)';
  ctx.strokeStyle = '#d8e6b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac));
  if (inner > 0) {
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, (w - 6) * inner, h - 6, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label + ' ' + Math.round(value), x + 10, y + h / 2 + 1);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,20,10,0.78)';
  ctx.strokeStyle = '#d8e6b0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function dayName(state) {
  const t = state.timeOfDay;
  if (t < 0.12) return 'DAWN';
  if (t < 0.42) return 'DAY';
  if (t < 0.55) return 'DUSK';
  return 'NIGHT';
}

export function drawHud(ctx, W, H, state) {
  const p = state.player;
  // Top-left: health + hunger.
  bar(ctx, 16, 14, 250, 26, p.hp / 100, '#c0392b', '♥ HP', p.hp);
  bar(ctx, 16, 46, 250, 26, p.hunger / 100, '#e67e22', '🍖 FOOD', p.hunger);

  // Top-right: day, phase, beasts repelled.
  panel(ctx, W - 268, 14, 252, 58);
  ctx.save();
  ctx.fillStyle = '#f4ffd6';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('DAY ' + state.day + ' — ' + dayName(state), W - 30, 30);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3a8';
  ctx.fillText('Beasts repelled: ' + state.beastsRepelled, W - 30, 54);
  ctx.restore();

  // Banner (staged scenes + big events).
  if (state.banner) {
    ctx.save();
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(state.banner).width;
    panel(ctx, W / 2 - tw / 2 - 16, 84, tw + 32, 34);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.banner, W / 2, 102);
    ctx.restore();
  }

  // Bottom-left: inventory.
  panel(ctx, 16, H - 92, 330, 76);
  ctx.save();
  ctx.fillStyle = '#f4ffd6';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('PACK', 30, H - 72);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6b0';
  ctx.fillText('🌿 Vine ×' + state.inv.vine, 30, H - 48);
  ctx.fillText('🍇 Glowfruit ×' + state.inv.glowfruit, 150, H - 48);
  ctx.fillText('🩹 Poultice ×' + state.inv.poultice, 30, H - 26);
  ctx.fillText('🪤 Trap ×' + state.inv.trap, 150, H - 26);
  ctx.restore();

  // Bottom-right: controls hint.
  panel(ctx, W - 346, H - 92, 330, 76);
  ctx.save();
  ctx.fillStyle = '#f4ffd6';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · E gather · SPACE club', W - 332, H - 72);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6b0';
  ctx.fillText('1 wall · 2 poultice · 3 trap · F eat fruit', W - 332, H - 48);
  ctx.fillText('Fruit: eat it, or bait a trap — choose!', W - 332, H - 26);
  ctx.restore();

  // Craft menu (open with C, shown in the craft photo).
  if (state.craftOpen) {
    const mw = 430;
    const mh = 34 + RECIPES.length * 44;
    const mx = W / 2 - mw / 2;
    const my = 140; // high on screen so the player stays visible below it
    panel(ctx, mx, my, mw, mh);
    ctx.save();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚒ CRAFTING — Thornbriar Bench', mx + 16, my + 22);
    ctx.font = '16px system-ui, sans-serif';
    RECIPES.forEach((r, i) => {
      const y = my + 52 + i * 44;
      ctx.fillStyle = '#f4ffd6';
      ctx.fillText('[' + r.key + '] ' + r.name, mx + 16, y);
      ctx.fillStyle = '#cfe3a8';
      ctx.fillText(r.text, mx + 16, y + 19);
    });
    ctx.restore();
  }

  // Gather progress ring near the player is drawn by the world renderer;
  // here the floating "E — Gather" prompt lives at screen centre-bottom.
  if (p.gatherTarget) {
    ctx.save();
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    const label =
      'Gathering ' + (p.gatherTarget === 'vine' ? 'thorn-vine' : 'glowfruit') +
      '… ' + Math.round(p.gatherProgress * 100) + '%  (hold E)';
    ctx.fillText(label, W / 2, H - 112);
    ctx.restore();
  }

  // Event log, bottom centre above the panels.
  ctx.save();
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  state.log.slice(-2).forEach((line, i) => {
    ctx.fillStyle = i === state.log.slice(-2).length - 1 ? '#ffffff' : '#cfe3a8';
    ctx.fillText(line, W / 2, H - 196 - (state.log.slice(-2).length - 1 - i) * 20);
  });
  ctx.restore();

  // Hit flash + low-health vignette.
  if (state.hitFlash > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(192,32,32,' + (state.hitFlash * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (p.hp < 30) {
    ctx.save();
    ctx.fillStyle = 'rgba(120,0,0,0.18)';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (state.feedFlash > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(230,126,34,' + (state.feedFlash * 0.22).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
