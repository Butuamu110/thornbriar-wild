// CORALSHORE audio.js — original WebAudio synth: filtered-noise surf, shell clicks, gull cries.
// No audio assets; every sound is generated from oscillators and noise buffers in code.
'use strict';
window.CS = window.CS || {};
CS.audio = { ctx: null, surfGain: null };
CS.audioInit = function () {
  if (CS.audio.ctx) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    CS.audio.ctx = ctx;
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.03 * white) / 1.03; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.028;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(filt); filt.connect(g); g.connect(ctx.destination);
    src.start(); lfo.start();
    CS.audio.surfGain = g;
  } catch (e) { /* silent if audio unavailable */ }
};
CS.sfx = function (name) {
  const ctx = CS.audio.ctx; if (!ctx) return;
  const t = ctx.currentTime;
  function tone(f0, f1, dur, type, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  if (name === 'pick') tone(1250, 700, 0.07, 'square', 0.06);          // shell click
  else if (name === 'gull') { tone(1450, 1900, 0.16, 'sine', 0.05); tone(1300, 1750, 0.14, 'sine', 0.04); }
  else if (name === 'craft') { tone(300, 620, 0.18, 'triangle', 0.1); tone(620, 900, 0.15, 'triangle', 0.08); }
  else if (name === 'hit') tone(180, 55, 0.3, 'sawtooth', 0.14);
  else if (name === 'surge') tone(90, 240, 0.7, 'sine', 0.12);
  else if (name === 'eat') tone(500, 300, 0.12, 'sine', 0.07);
};
