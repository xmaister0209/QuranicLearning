// Recitation audio (Mishary Rashid Alafasy) streamed from public Quran audio CDNs,
// plus small sound effects made with the Web Audio API (no files needed).
import { globalAyah } from './data.js';
import { state } from './store.js';

const pad = n => String(n).padStart(3, '0');
const sources = (s, v) => [
  `https://everyayah.com/data/Alafasy_128kbps/${pad(s)}${pad(v)}.mp3`,
  `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalAyah(s, v)}.mp3`,
];

const player = new Audio();
player.preload = 'auto';
let current = null; // { s, v, resolve }
let listeners = new Set();

export function onAudioChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { listeners.forEach(fn => fn(current ? { s: current.s, v: current.v } : null)); }

export function stopRecitation() {
  player.pause();
  if (current) { const c = current; current = null; c.resolve(false); }
  emit();
}

// Plays one verse. Resolves true when it finished, false if stopped or failed.
export function playVerse(s, v) {
  stopRecitation();
  return new Promise(resolve => {
    const list = sources(s, v);
    let i = 0;
    current = { s, v, resolve };
    emit();
    const tryNext = () => {
      if (!current || current.s !== s || current.v !== v) return;
      if (i >= list.length) { current = null; emit(); resolve(false); return; }
      player.src = list[i++];
      player.play().catch(err => {
        if (err && err.name === 'NotAllowedError') { current = null; emit(); resolve(false); }
        // otherwise wait for the error event
      });
    };
    player.onerror = tryNext;
    player.onended = () => { if (current && current.s === s && current.v === v) { current = null; emit(); resolve(true); } };
    tryNext();
  });
}

export function isPlaying(s, v) { return !!current && current.s === s && current.v === v; }

// ---------- Sound effects ----------
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  correct() { if (!state.settings.sound) return; tone(784, 0, 0.16, 'sine'); tone(1175, 0.09, 0.28, 'sine'); },
  wrong() { if (!state.settings.sound) return; tone(220, 0, 0.22, 'triangle', 0.2); tone(165, 0.1, 0.3, 'triangle', 0.18); },
  tap() { if (!state.settings.sound) return; tone(520, 0, 0.06, 'sine', 0.08); },
  done() {
    if (!state.settings.sound) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, 'sine', 0.16));
  },
};
