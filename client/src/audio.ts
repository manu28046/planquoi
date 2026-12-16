// Tous les sons sont synthétisés en direct (Web Audio) : aucun fichier à télécharger.
import { profile } from './profile.ts';
let ctx: AudioContext | null = null, master: GainNode, noise: AudioBuffer;
let ear = { x: 0, y: 0, z: 0, yaw: 0 };
export function unlock() {
  if (ctx) { void ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  master = ctx.createGain(); master.connect(ctx.destination); setVolume();
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export function setVolume() { if (ctx) master.gain.value = profile.opt.vol ** 1.5 * 0.8; }
export function listen(x: number, y: number, z: number, yaw: number) { ear = { x, y, z, yaw }; }

interface Pos { x: number; y: number; z: number }
function out(p?: Pos, reach = 1): AudioNode | null {
  if (!ctx || ctx.state !== 'running') return null;
  if (!p) return master;
  const dx = p.x - ear.x, dz = p.z - ear.z, d = Math.hypot(dx, p.y - ear.y, dz), g = ctx.createGain(), pan = ctx.createStereoPanner(), lp = ctx.createBiquadFilter();
  g.gain.value = Math.min(1, (7 * reach) / (4 + d)) * Math.max(0, 1 - d / (60 * reach)); if (g.gain.value < 0.01) return null;
  pan.pan.value = d < 0.5 ? 0 : Math.max(-0.9, Math.min(0.9, (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / d));
  lp.type = 'lowpass'; lp.frequency.value = Math.max(900, 14000 - d * 320);
  g.connect(pan).connect(lp).connect(master); return g;
}
function tone(o: AudioNode | null, f: number[], dur: number, type: OscillatorType = 'sine', vol = 0.4, at = 0) {
  if (!ctx || !o) return; const t = ctx.currentTime + at, os = ctx.createOscillator(), g = ctx.createGain(); os.type = type;
  os.frequency.setValueAtTime(f[0], t); f.slice(1).forEach((v, i) => os.frequency.exponentialRampToValueAtTime(v, t + (dur * (i + 1)) / (f.length - 1)));
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); os.connect(g).connect(o); os.start(t); os.stop(t + dur + 0.02);
}
function hiss(o: AudioNode | null, dur: number, f: number, vol = 0.4, at = 0, q = 1, f2 = f) {
  if (!ctx || !o) return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b).connect(g).connect(o); s.start(t); s.stop(t + dur);
}
const SQUEAKS: ((o: AudioNode | null) => void)[] = [
  o => { tone(o, [700, 1500, 900], 0.18, 'triangle', 0.6); tone(o, [900, 1700, 800], 0.2, 'triangle', 0.6, 0.2); },          // pouet-pouet
  o => { tone(o, [520, 380], 0.14, 'sawtooth', 0.35); tone(o, [540, 360], 0.2, 'sawtooth', 0.35, 0.17); },                     // coin-coin
  o => tone(o, [160, 110, 190, 70], 0.55, 'sawtooth', 0.4),                                                                    // prout
  o => [0, 0.11, 0.22].forEach((a, i) => tone(o, [600 + i * 220, 900 + i * 260], 0.1, 'square', 0.22, a)),                     // hihihi
  o => tone(o, [400, 1300, 500, 1500, 420], 0.6, 'sine', 0.6),                                                                 // youhou
  o => { tone(o, [300, 240], 0.2, 'square', 0.25); tone(o, [380, 160], 0.5, 'square', 0.25, 0.22); },                          // ta-daaa raté
  o => { tone(o, [1200, 2100], 0.08, 'sine', 0.5); tone(o, [1200, 2100], 0.08, 'sine', 0.5, 0.14); hiss(o, 0.1, 3000, 0.2, 0.3); }, // sifflet
  o => tone(o, [90, 220, 80], 0.45, 'sawtooth', 0.5),                                                                          // rot
];
export const sfx = {
  click: () => tone(out(), [520, 760], 0.07, 'triangle', 0.3),
  nope: () => tone(out(), [220, 150], 0.16, 'square', 0.15),
  form: (p?: Pos) => { const o = out(p, 0.6); tone(o, [280, 900], 0.14, 'sine', 0.6); hiss(o, 0.2, 800, 0.3, 0.04, 1, 2600); },
  squeak: (n: number, p?: Pos) => SQUEAKS[n % SQUEAKS.length](out(p, 1.1)),
  shot: (p?: Pos) => { const o = out(p); tone(o, [420, 110], 0.12, 'sine', 0.8); hiss(o, 0.06, 1800, 0.4); },
  stick: (p?: Pos) => { const o = out(p, 0.7); tone(o, [180, 320], 0.07, 'sine', 0.6, 0.05); },
  hurt: (p?: Pos) => tone(out(p), [900, 1400, 500], 0.2, 'triangle', 0.6),
  hitmark: () => { tone(out(), [1100], 0.06, 'square', 0.15); tone(out(), [1500], 0.08, 'square', 0.15, 0.06); },
  found: (p?: Pos) => { const o = out(p, 1.6); tone(o, [1000, 140], 0.5, 'triangle', 0.6); hiss(o, 0.35, 900, 0.6, 0, 0.6, 3500); [523, 659, 784].forEach((f, i) => tone(o, [f], 0.18, 'square', 0.16, 0.3 + i * 0.09)); },
  dash: (p?: Pos) => { const o = out(p); tone(o, [130, 90, 150, 80, 120, 60], 0.8, 'sawtooth', 0.5); hiss(o, 0.7, 300, 0.4); },
  honk: (p?: Pos) => { const o = out(p, 2); for (const a of [0, 0.22]) { tone(o, [310, 300], a ? 0.6 : 0.16, 'sawtooth', 0.35, a); tone(o, [392, 380], a ? 0.6 : 0.16, 'sawtooth', 0.35, a); } },
  sonar: (h: number) => [0, 1, 2, 3].slice(0, h + 1).forEach(i => tone(out(), [500 + i * 190], 0.16, 'sine', 0.5, i * 0.11)),
  jump: () => tone(out(), [260, 520], 0.1, 'sine', 0.18), boing: () => tone(out(), [160, 620, 300], 0.28, 'sine', 0.5), step: () => hiss(out(), 0.04, 700, 0.09),
  ko: (p?: Pos) => { const o = out(p); tone(o, [700, 90], 0.8, 'triangle', 0.6); tone(o, [60], 0.2, 'sine', 0.9, 0.8); },
  tick: () => tone(out(), [1000], 0.04, 'square', 0.1), go: () => [392, 523, 784].forEach((f, i) => tone(out(), [f], 0.2, 'square', 0.2, i * 0.1)),
  event: () => [0, 1, 2, 3].forEach(i => tone(out(), [i % 2 ? 620 : 460], 0.13, 'square', 0.2, i * 0.13)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(out(), [f], i === 5 ? 0.6 : 0.16, 'square', 0.22, i * 0.14)),
  lose: () => [392, 370, 349, 330].forEach((f, i) => tone(out(), i === 3 ? [f, f * 0.94, f, f * 0.94, f * 0.9] : [f], i === 3 ? 0.9 : 0.24, 'sawtooth', 0.2, i * 0.26)),
  toggle: (k: string, on: boolean, p?: Pos) => {
    const o = out(p, 1.4);
    if (!on) return tone(o, [300, 120], 0.12, 'square', 0.2);
    if (k === 'flush') { hiss(o, 2.2, 1400, 0.7, 0, 0.7, 260); tone(o, [220, 90], 1.4, 'sine', 0.3, 0.8); }
    else if (k === 'blender') { tone(o, [90, 240, 250, 240, 60], 2.6, 'sawtooth', 0.35); hiss(o, 2.6, 1200, 0.35); }
    else { const N = k === 'tv' ? [659, 659, 784, 659, 523, 587] : [392, 494, 587, 494, 392, 494, 587, 740, 587, 494, 440, 523, 659, 523, 440, 392]; N.forEach((f, i) => { tone(o, [f], 0.17, 'triangle', 0.35, i * 0.18); if (i % 2 === 0) tone(o, [f / 2], 0.14, 'square', 0.1, i * 0.18); }); }
  },
};
