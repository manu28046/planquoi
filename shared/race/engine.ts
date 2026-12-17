// LA GRANDE CULBUTE — moteur partagé des épreuves.
// Les obstacles sont des fonctions pures du temps : chaque machine les calcule seule et voit exactement la même chose.
import type { Box, Body } from '../physics.ts';
import type { Prim } from '../prims.ts';
import type { MapDef } from '../maps/types.ts';
import { rng } from '../world.ts';

export const RUN = { speed: 7, jump: 9.3, gravity: 22, r: 0.42, h: 1.15, dive: 11.5, diveUp: 4.2, diveTime: 0.75, pushRange: 2.4, pushCd: 1.4, stun: 0.7, tileLife: 0.6 };

export type Mover =
  /** plateforme qui va et vient */ | { k: 'plat'; box: Box; dx: number; dy: number; dz: number; period: number; phase: number; c: string }
  /** barre tournante ; acc = accélération */ | { k: 'spin'; x: number; y: number; z: number; L: number; w: number; acc?: number; arms: number; th: number; phase: number; c: string }
  /** marteau suspendu */ | { k: 'ham'; x: number; y: number; z: number; len: number; axis: 'x' | 'z'; amp: number; period: number; phase: number; R: number; c: string }
  /** balle qui dévale */ | { k: 'ball'; from: [number, number, number]; to: [number, number, number]; period: number; phase: number; R: number; c: string }
  /** piston latéral */ | { k: 'pist'; box: Box; dx: number; period: number; phase: number; c: string };

export interface Level {
  id: string; name: string; tagline: string; /** course jusqu'à l'arrivée, ou dernier debout */ kind: 'race' | 'last';
  /** durée maximale en secondes */ time: number;
  solids: Box[]; visuals: Prim[]; movers: Mover[];
  /** rangées de portes : `real` portes s'ouvrent dans chaque rangée */ doors: { box: Box; row: number }[]; real: number[];
  tiles: Box[]; /** murs à trous qui avancent */ walls?: { x0: number; x1: number; z0: number; z1: number; speed: number };
  checkpoints: { z: number; y: number; at: [number, number, number]; w: number }[]; finish: Box | null;
  start: (i: number) => [number, number, number]; killY: number; /** la marée monte : hauteur de départ et vitesse */ rise?: { y: number; speed: number; delay: number; max: number }; /** marches où l'on réapparaît quand l'eau monte */ ledges?: Box[];
  /** ligne à suivre, utilisée par le test qui vérifie que l'épreuve est faisable */ route: [number, number][];
  sky: MapDef['sky']; pool: string; /** caméra de présentation */ view: { from: [number, number, number]; to: [number, number, number] };
}

const TAU = Math.PI * 2;
export const shift = (b: Box, x: number, y: number, z: number): Box => ({ ...b, x0: b.x0 + x, x1: b.x1 + x, y0: b.y0 + y, y1: b.y1 + y, z0: b.z0 + z, z1: b.z1 + z });
export const platOff = (m: Extract<Mover, { k: 'plat' }>, t: number) => { const s = Math.sin(TAU * (t / m.period + m.phase)); return [m.dx * s, m.dy * s, m.dz * s] as const; };
export function pistOff(m: Extract<Mover, { k: 'pist' }>, t: number) { const u = (((t / m.period + m.phase) % 1) + 1) % 1; return m.dx * (u < 0.1 ? u / 0.1 : u < 0.42 ? 1 : u < 0.66 ? 1 - (u - 0.42) / 0.24 : 0); }
export const spinAngle = (m: Extract<Mover, { k: 'spin' }>, t: number) => { const T = Math.max(0, t); return m.phase + m.w * T + ((m.acc ?? 0) * T * T) / 2; };
export function hamPos(m: Extract<Mover, { k: 'ham' }>, t: number) { const a = m.amp * Math.sin(TAU * (t / m.period + m.phase)), s = Math.sin(a) * m.len; return { a, x: m.x + (m.axis === 'x' ? s : 0), y: m.y - Math.cos(a) * m.len, z: m.z + (m.axis === 'z' ? s : 0) }; }
export function ballPos(m: Extract<Mover, { k: 'ball' }>, t: number) { const u = (((t / m.period + m.phase) % 1) + 1) % 1; return { u, x: m.from[0] + (m.to[0] - m.from[0]) * u, y: m.from[1] + (m.to[1] - m.from[1]) * u + Math.abs(Math.sin(u * 22)) * 0.35, z: m.from[2] + (m.to[2] - m.from[2]) * u }; }

/** Murs à trous : le n-ième mur part à un instant donné, avec un trou tiré au sort (identique partout grâce à la graine). */
export interface Wall { n: number; at: number; speed: number; low: boolean; holes: number[] }
export function makeWalls(l: Level, seed: number): Wall[] {
  if (!l.walls) return [];
  const rnd = rng(seed), out: Wall[] = []; let at = 2, gap = 5.6, speed = l.walls.speed;
  for (let n = 0; n < 40; n++) { const low = n > 1 && rnd() < 0.28, k = n < 4 ? 2 : 1, holes: number[] = []; if (!low) while (holes.length < k) { const h = Math.floor(rnd() * 6); if (!holes.includes(h)) holes.push(h); } out.push({ n, at, speed, low, holes }); at += gap; gap = Math.max(2.5, gap * 0.94); speed = Math.min(13, speed * 1.035); }
  return out;
}
export function wallBoxes(l: Level, w: Wall, t: number): Box[] {
  const W = l.walls!, z = W.z0 + (t - w.at) * w.speed; if (t < w.at || z > W.z1) return [];
  const S = (W.x1 - W.x0) / 6, out: Box[] = [];
  for (let i = 0; i < 6; i++) if (!w.holes.includes(i)) out.push({ x0: W.x0 + i * S, x1: W.x0 + (i + 1) * S, y0: 0, y1: w.low ? 1 : 4.6, z0: z - 0.45, z1: z + 0.45 });
  return out;
}

/** Blocs mobiles solides à l'instant t. */
export function dynBoxes(l: Level, t: number, walls: Wall[], near?: number): { b: Box; m?: Mover }[] {
  const out: { b: Box; m?: Mover }[] = [];
  for (const m of l.movers) {
    if (m.k === 'plat') { if (near !== undefined && Math.abs((m.box.z0 + m.box.z1) / 2 - near) > 14) continue; const [x, y, z] = platOff(m, t); out.push({ b: shift(m.box, x, y, z), m }); }
    else if (m.k === 'pist') out.push({ b: shift(m.box, pistOff(m, t), 0, 0), m });
  }
  for (const w of walls) for (const b of wallBoxes(l, w, t)) out.push({ b });
  return out;
}

/** Choc avec un obstacle : vitesse donnée au joueur, ou null. */
export function hazard(l: Level, t: number, p: Body): { vx: number; vy: number; vz: number } | null {
  for (const m of l.movers) {
    if (m.k === 'spin') {
      if (p.y + p.h < m.y || p.y > m.y + m.th * 2) continue;
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d > m.L + p.r + m.th) continue;
      const a0 = spinAngle(m, t), w = m.w + (m.acc ?? 0) * Math.max(0, t), s = Math.sign(w);
      for (let i = 0; i < m.arms; i++) {
        const a = a0 + (i * TAU) / m.arms, c = Math.cos(a), n = Math.sin(a), k = Math.max(0.6, Math.min(m.L, dx * c + dz * n)), ex = dx - c * k, ez = dz - n * k;
        if (dx * c + dz * n > 0 && Math.hypot(ex, ez) < p.r + m.th) { const v = Math.min(13, 6.5 + Math.abs(w) * k * 0.55); return { vx: -n * s * v + c * 2, vz: c * s * v + n * 2, vy: 6.2 }; }
      }
    } else if (m.k === 'ham') {
      const q = hamPos(m, t), cy = Math.max(p.y, Math.min(p.y + p.h, q.y)); if (Math.hypot(p.x - q.x, cy - q.y, p.z - q.z) > m.R + p.r) continue;
      const v = Math.cos(TAU * (t / m.period + m.phase)) >= 0 ? 1 : -1; return m.axis === 'x' ? { vx: v * 11, vy: 5.5, vz: 1.5 } : { vx: 0, vy: 5.5, vz: v * 11 };
    } else if (m.k === 'ball') {
      const q = ballPos(m, t), cy = Math.max(p.y, Math.min(p.y + p.h, q.y)); if (Math.hypot(p.x - q.x, cy - q.y, p.z - q.z) > m.R + p.r) continue;
      const dx = m.to[0] - m.from[0], dz = m.to[2] - m.from[2], L = Math.hypot(dx, dz) || 1, side = Math.sign(p.x - q.x) || 1; return { vx: (dx / L) * 8 + side * 4, vy: 5.5, vz: (dz / L) * 8 };
    } else if (m.k === 'pist') {
      const o = pistOff(m, t), u = (((t / m.period + m.phase) % 1) + 1) % 1; if (u > 0.13) continue; const b = shift(m.box, o, 0, 0);
      if (p.x + p.r + 0.2 > b.x0 && p.x - p.r - 0.2 < b.x1 && p.z + p.r > b.z0 && p.z - p.r < b.z1 && p.y + p.h > b.y0 && p.y < b.y1 - 0.05) return { vx: Math.sign(m.dx) * 12, vy: 5, vz: 0 };
    }
  }
  return null;
}
export const waterAt = (l: Level, t: number) => (l.rise ? Math.min(l.rise.max, l.rise.y + Math.max(0, t - l.rise.delay) * l.rise.speed) : l.killY);

/** Répartition secrète des vraies portes (seul le serveur l'utilise). */
export function realDoors(l: Level, seed: number): Set<number> {
  const rnd = rng(seed ^ 0x5bd1e995), out = new Set<number>();
  l.real.forEach((n, row) => { const ids = l.doors.map((d, i) => ({ d, i })).filter(q => q.d.row === row).map(q => q.i); while (n-- > 0 && ids.length) out.add(ids.splice(Math.floor(rnd() * ids.length), 1)[0]); });
  return out;
}

/** Après une chute dans l'eau qui monte : la plus haute marche atteinte (moins une), ou la première encore au sec. */
export function dryLedge(l: Level, reached: number, water: number): [number, number, number] {
  const L = l.ledges!, dry = L.findIndex(b => b.y1 > water + 2.6), i = Math.min(L.length - 1, Math.max(dry < 0 ? L.length - 1 : dry, reached - 1, 0)), b = L[i];
  return [(b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2];
}
