// Chiptune sound for Play mode, made in the browser with Web Audio: no sound files to download.
// Off by default. The learner turns it on with the Sound button; the choice is kept in this browser.

export type Sfx = 'hit' | 'miss' | 'win' | 'lose' | 'encounter' | 'blip' | 'fanfare' | 'select' | 'heal';

const KEY = 'play.sound';
let ctx: AudioContext | null = null, master: GainNode | null = null;
let music: {stop: () => void} | null = null, musicTheme = -1;

export function soundOn(): boolean {
 try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
}
export function setSoundOn(on: boolean) {
 try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode: sound stays for this visit only */ }
 if (on) { audio(); sfx('select'); } else stopMusic();
}

function audio(): AudioContext | null {
 if (typeof window === 'undefined') return null;
 if (!ctx) {
  const AC = window.AudioContext ?? (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.18; master.connect(ctx.destination);
 }
 if (ctx.state === 'suspended') void ctx.resume();
 return ctx;
}

/** One note: a square or triangle wave with a short, clicky envelope. */
function note(freq: number, at: number, len: number, type: OscillatorType = 'square', vol = 1, slide?: number) {
 const a = audio(); if (!a || !master) return;
 const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
 o.type = type; o.frequency.setValueAtTime(freq, t);
 if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
 g.gain.setValueAtTime(0.0001, t);
 g.gain.exponentialRampToValueAtTime(0.5 * vol, t + 0.01);
 g.gain.exponentialRampToValueAtTime(0.0001, t + len);
 o.connect(g); g.connect(master);
 o.start(t); o.stop(t + len + 0.02);
}
/** A burst of noise: hits and footfalls. */
function noise(at: number, len: number, vol = 1) {
 const a = audio(); if (!a || !master) return;
 const buf = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * len)), a.sampleRate), d = buf.getChannelData(0);
 for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
 const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime + at;
 g.gain.value = 0.35 * vol; s.buffer = buf; s.connect(g); g.connect(master); s.start(t);
}

const N = (semis: number) => 440 * 2 ** (semis / 12);   // semitones from A4

export function sfx(name: Sfx) {
 if (!soundOn()) return;
 switch (name) {
  case 'select': note(N(3), 0, 0.06); note(N(10), 0.05, 0.07); break;
  case 'blip': note(N(7), 0, 0.04, 'square', 0.5); break;
  case 'hit': noise(0, 0.12); note(N(-5), 0, 0.14, 'square', 0.8, N(-17)); break;
  case 'miss': note(N(-2), 0, 0.12, 'triangle'); note(N(-6), 0.1, 0.2, 'triangle'); break;
  case 'heal': [0, 4, 7, 12].forEach((s, i) => note(N(s + 3), i * 0.05, 0.1, 'triangle')); break;
  case 'encounter': [0, 1, 0, 1, 0, 1].forEach((s, i) => note(N(s - 3), i * 0.06, 0.06)); note(N(-15), 0.36, 0.3, 'triangle'); break;
  case 'win': [0, 4, 7, 12, 7, 12].forEach((s, i) => note(N(s + 3), i * 0.09, i === 5 ? 0.45 : 0.1)); break;
  case 'lose': [7, 4, 0, -5].forEach((s, i) => note(N(s - 2), i * 0.16, 0.22, 'triangle')); break;
  case 'fanfare': [0, 0, 0, 4, 7, 4, 12].forEach((s, i) => note(N(s + 3), i * 0.11, i === 6 ? 0.6 : 0.1)); break;
 }
}

// Background music: a short loop per kind of place, quiet under the effects.
// Each theme is a bass line and a melody over 16 steps; null is a rest.
type Theme = {tempo: number; bass: (number | null)[]; lead: (number | null)[]};
const THEMES: Theme[] = [
 // 0: the world map, bright and walking
 {tempo: 0.2, bass: [-21, null, -14, null, -19, null, -12, null, -24, null, -17, null, -16, null, -14, null],
  lead: [3, null, 7, 10, 12, null, 10, 7, 8, null, 7, 5, 3, null, null, null]},
 // 1: a battle, faster and in a minor key
 {tempo: 0.14, bass: [-24, -24, -12, -24, -24, -12, -24, -12, -26, -26, -14, -26, -22, -22, -10, -22],
  lead: [0, null, 3, null, 7, 8, 7, null, 3, null, 2, 0, -2, null, 0, null]},
];

export function playMusic(theme: 0 | 1) {
 if (!soundOn()) return;
 if (music && musicTheme === theme) return;
 stopMusic();
 const a = audio(); if (!a) return;
 const t = THEMES[theme];
 let step = 0, alive = true;
 const tick = () => {
  if (!alive) return;
  const b = t.bass[step % 16], l = t.lead[step % 16];
  if (b !== null) note(N(b), 0, t.tempo * 0.9, 'triangle', 0.55);
  if (l !== null) note(N(l), 0, t.tempo * 0.8, 'square', 0.16);
  step++;
 };
 const id = window.setInterval(tick, t.tempo * 1000);
 music = {stop: () => { alive = false; window.clearInterval(id); }};
 musicTheme = theme;
}
export function stopMusic() {
 music?.stop(); music = null; musicTheme = -1;
}
