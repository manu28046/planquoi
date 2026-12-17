// Profil local (navigateur) : nom, apparence, XP, statistiques, réglages.
import { HATS, levelOf } from '../../shared/rules.ts';
import type { Look, Results } from '../../shared/protocol.ts';

export interface Profile {
  name: string; look: Look; xp: number;
  stats: { games: number; wins: number; winsProp: number; winsHunter: number; winsRace: number; finds: number; missed: number; transforms: number; taunts: number; survived: number; dist: number };
  history: { at: number; mode: string; role: string; won: boolean; xp: number; award: string }[];
  opt: { sens: number; vol: number; low: boolean };
}
const KEY = 'planquoi.profil', NAMES = ['Biscotte', 'Moustache', 'Patapouf', 'Grille-Pain', 'Zigoto', 'Cornichon', 'Pantoufle', 'Guimauve'];
const fresh = (): Profile => ({
  name: NAMES[Math.floor(Math.random() * NAMES.length)], look: { color: Math.floor(Math.random() * 7), hat: Math.floor(Math.random() * 3), face: Math.floor(Math.random() * 4) }, xp: 0,
  stats: { games: 0, wins: 0, winsProp: 0, winsHunter: 0, winsRace: 0, finds: 0, missed: 0, transforms: 0, taunts: 0, survived: 0, dist: 0 }, history: [], opt: { sens: 1, vol: 0.7, low: false },
});
function load(): Profile { const d = fresh(); try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s) return { ...d, ...s, look: { ...d.look, ...s.look }, stats: { ...d.stats, ...s.stats }, opt: { ...d.opt, ...s.opt } }; } catch { /* stockage indisponible */ } return d; }
export const profile = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* navigation privée : on joue sans sauvegarde */ } }
export const myLevel = () => levelOf(profile.xp).level;

/** Jeton de session : propre à l'onglet, survit à un rechargement → c'est lui qui permet de reprendre sa place. */
export const session = {
  token: (() => { const mk = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); try { let t = sessionStorage.getItem('planquoi.jeton'); if (!t) sessionStorage.setItem('planquoi.jeton', t = mk()); return t; } catch { return mk(); } })(),
  get room() { try { return sessionStorage.getItem('planquoi.salon'); } catch { return null; } },
  set room(v: string | null) { try { v ? sessionStorage.setItem('planquoi.salon', v) : sessionStorage.removeItem('planquoi.salon'); } catch { /* rien */ } },
};

export interface Gain { xp: number; from: number; to: number; unlocked: string[] }
export function record(r: Results, id: number): Gain | null {
  const row = r.rows.find(x => x.id === id); if (!row) return null;
  const s = profile.stats, from = myLevel();
  s.games++; s.finds += row.finds; s.missed += row.missed; s.transforms += row.transforms; s.taunts += row.taunts; s.survived += row.survived; s.dist += row.dist;
  if (row.won) { s.wins++; if (row.role === 'runner') s.winsRace++; else if (row.role === 'prop') s.winsProp++; else s.winsHunter++; }
  profile.xp += row.xp;
  profile.history = [{ at: Date.now(), mode: r.mode, role: row.role, won: row.won, xp: row.xp, award: row.award }, ...profile.history].slice(0, 20);
  save();
  const to = myLevel();
  return { xp: row.xp, from, to, unlocked: HATS.filter(h => h.lvl > from && h.lvl <= to).map(h => h.name) };
}
