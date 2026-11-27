'use client';
// Synthesized UI sound design. No audio assets; everything is generated with WebAudio.
import { useGame } from './store';

let ctx: AudioContext | null = null;
function ac() {
  if (typeof window === 'undefined') return null;
  if (!useGame.getState().sfx) return null;
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, when = 0, slideTo?: number) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  const f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 4200;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(dur: number, gain = 0.05, when = 0, hp = 1200) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + when;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = c.createBufferSource(); s.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = c.createGain(); g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(c.destination);
  s.start(t);
}

export const sfx = {
  click: () => { tone(1800, 0.04, 'square', 0.025); },
  hover: () => { tone(2600, 0.025, 'sine', 0.012); },
  select: () => { tone(880, 0.06, 'triangle', 0.05); tone(1320, 0.08, 'triangle', 0.035, 0.04); },
  correct: () => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, i * 0.07)); },
  certain: () => { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.28, 'sawtooth', 0.03, i * 0.06)); noise(0.3, 0.02, 0.25, 6000); },
  wrong: () => { tone(220, 0.28, 'sawtooth', 0.05, 0, 110); tone(233, 0.28, 'square', 0.025, 0.02, 116); },
  alarm: () => { [0, 0.35, 0.7].forEach((w) => tone(660, 0.25, 'square', 0.035, w, 520)); },
  levelUp: () => { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.35, 'triangle', 0.06, i * 0.09)); noise(0.6, 0.025, 0.5, 5000); },
  whoosh: () => { noise(0.35, 0.04, 0, 800); },
  strike: () => { noise(0.12, 0.05, 0, 2500); tone(180, 0.1, 'square', 0.03); },
  reveal: () => { tone(440, 0.12, 'sine', 0.04, 0, 880); },
  tick: () => { tone(1200, 0.02, 'square', 0.015); },
};
