// LA GRANDE CULBUTE côté serveur : enchaîne les épreuves, valide positions, chutes, arrivées et qualifications.
import { levelById, LEVELS } from '../shared/race/levels.ts';
import { qualifies, realDoors, RUN, waterAt, type Level } from '../shared/race/engine.ts';
import { fits, hits } from '../shared/physics.ts';
import type { Fx, Look, RaceView, ResultRow, Results, Settings } from '../shared/protocol.ts';

/** Ce que la course lit et modifie sur un joueur du salon. */
export interface Runner { id: number; name: string; look: Look; sock: { emit(ev: string, d: unknown): unknown } | null; role: string; firstRole: string; alive: boolean; wins: number; x: number; y: number; z: number; yaw: number; pitch: number; hist: unknown[]; budget: number; lastMove: number; corr: number; cds: Record<string, number> }
interface Info { state: 'run' | 'done' | 'out' | 'wait'; cp: number; order: number; falls: number; pushes: number; dives: number; points: number; qualified: number; first: number; fellAt: number; grounded: number }
export interface RaceHost { players(): Runner[]; correct(p: Runner): void; fx(f: Fx): void; say(t: string): void; changed(): void; /** envoie tout de suite l'état à tous */ flush(): void; finish(r: Results): void }
export interface RaceTimings { intro: number; outro: number; time: number | null }

const POINTS = [12, 10, 8, 7, 6, 5, 4, 3, 2, 1, 1, 1], r3 = (v: number) => Math.round(v * 1000) / 1000;
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export class RaceRun {
  private info = new Map<number, Info>(); private order: string[] = []; private round = -1; private level!: Level; private seed = 0; private stage: RaceView['stage'] = 'intro';
  private t0 = 0; private until = 0; private target = 1; private outs: number[] = []; private dones: number[] = []; private tiles = new Map<number, number>(); private real = new Set<number>(); private opened = new Set<number>(); private entrants: number; private solo: boolean; private hurried = false;

  constructor(private host: RaceHost, private s: Settings, private tm: RaceTimings, now: number) {
    const ps = host.players(); this.entrants = ps.length; this.solo = ps.length === 1;
    if (s.level !== 'tour') this.order = [s.level];
    else {
      const mix = <T>(a: T[]) => a.map(v => ({ v, k: Math.random() })).sort((a, b) => a.k - b.k).map(q => q.v);
      const races = mix(LEVELS.filter(l => l.kind === 'race').map(l => l.id)), last = mix(LEVELS.filter(l => l.kind === 'last').map(l => l.id));
      // alternance courses / survie, avec une épreuve de survie en finale
      for (let i = 0; i < s.rounds; i++) { const wantLast = i === s.rounds - 1 || i % 2 === 1 && s.rounds > 3; this.order.push((wantLast ? last.shift() ?? races.shift() : races.shift() ?? last.shift())!); }
    }
    for (const p of ps) this.add(p);
  }
  begin(now: number) { this.next(now); }
  private add(p: Runner) { this.info.set(p.id, { state: 'wait', cp: -1, order: 0, falls: 0, pushes: 0, dives: 0, points: 0, qualified: 0, first: 0, fellAt: 0, grounded: 0 }); p.role = p.firstRole = 'runner'; }
  private of(st: Info['state']) { return this.host.players().filter(p => this.info.get(p.id)?.state === st); }

  private next(now: number) {
    this.round++; this.level = levelById(this.order[this.round]); this.seed = Math.floor(Math.random() * 2 ** 31); this.stage = 'intro'; this.t0 = now + this.tm.intro * 1000; this.until = this.t0 + (this.tm.time ?? this.level.time) * 1000;
    this.outs = []; this.dones = []; this.tiles.clear(); this.opened.clear(); this.hurried = false; this.real = realDoors(this.level, this.seed);
    let i = 0; const starters: Runner[] = [];
    for (const p of this.host.players().map(p => ({ p, k: Math.random() })).sort((a, b) => a.k - b.k).map(q => q.p)) {
      let f = this.info.get(p.id); if (!f) { if (this.s.format === 'elim') continue; this.add(p); f = this.info.get(p.id)!; } // en mode points, les retardataires entrent à l'épreuve suivante
      if (f.state === 'out' && this.s.format === 'elim' && !this.solo) continue;
      f.state = 'run'; f.cp = -1; f.order = 0; f.grounded = now; p.alive = true; p.hist = []; p.cds = {}; [p.x, p.y, p.z] = this.level.start(i++ % 12); p.yaw = Math.PI; p.pitch = 0; starters.push(p);
    }
    const n = this.of('run').length; this.target = this.solo ? 1 : this.s.format === 'points' ? n : Math.min(n - (n > 1 ? 1 : 0), qualifies(this.entrants, this.round, this.order.length)); this.target = Math.max(1, this.target);
    // l'épreuve d'abord, les positions de départ ensuite : le client doit savoir où il est avant d'y être placé
    this.host.flush(); for (const p of starters) this.host.correct(p); this.host.changed();
  }

  tick(now: number) {
    if (this.stage === 'intro' && now >= this.t0) { this.stage = 'play'; for (const p of this.of('run')) this.info.get(p.id)!.grounded = now; this.host.changed(); }
    if (this.stage === 'play') {
      const t = (now - this.t0) / 1000, water = waterAt(this.level, t);
      for (const p of this.of('run')) {
        if (p.y < water - 0.2) this.fall(p, now);
        else if (this.level.tiles.length) for (const [i, b] of this.level.tiles.entries()) if (!this.tiles.has(i) && hits(b, p.x, p.y - 0.15, p.z, 0.3, 0.2)) { const at = now + RUN.tileLife * 1000; this.tiles.set(i, at); this.host.fx({ k: 'tile', i, at }); }
      }
      this.check(now);
    } else if (this.stage === 'outro' && now >= this.until) {
      const left = this.of('run').length + this.of('done').length;
      if (this.round >= this.order.length - 1 || (this.s.format === 'elim' && left <= 1 && !this.solo) || !this.host.players().some(p => this.info.has(p.id))) this.end(); else this.next(now);
    }
  }
  private fall(p: Runner, now: number) {
    const f = this.info.get(p.id)!, out = this.level.kind === 'last' || !!this.level.rise; f.falls++;
    this.host.fx({ k: 'splash', id: p.id, x: r3(p.x), y: r3(Math.max(p.y, waterAt(this.level, (now - this.t0) / 1000))), z: r3(p.z), out });
    if (out) { f.state = 'out'; p.alive = false; this.outs.push(p.id); this.host.changed(); return; }
    const at = f.cp >= 0 ? this.level.checkpoints[f.cp].at : this.level.start(p.id % 12); [p.x, p.y, p.z] = [at[0] + (f.cp >= 0 ? (Math.random() - 0.5) * 6 : 0), at[1], at[2]]; this.host.correct(p);
  }
  private check(now: number) {
    const run = this.of('run'), online = run.filter(p => p.sock), L = this.level;
    if (L.kind === 'race') {
      // quand la moitié est arrivée, on presse les autres
      if (!this.hurried && this.s.format === 'points' && this.dones.length && this.dones.length >= (this.dones.length + run.length) / 2 && run.length) { this.hurried = true; const u = now + 30_000; if (u < this.until) { this.until = u; this.host.say('Plus que 30 secondes pour les derniers !'); this.host.changed(); } }
      if (this.dones.length >= this.target || !online.length || now >= this.until) this.close(now);
    } else if (now >= this.until || !online.length || run.length <= (this.solo ? 0 : this.s.format === 'points' ? 1 : this.target)) this.close(now);
  }
  /** Fin d'épreuve : on complète les qualifiés, on distribue les points. */
  private close(now: number) {
    const L = this.level, prog = (p: Runner) => L.rise ? p.y : -p.z, rest = this.of('run').sort((a, b) => prog(b) - prog(a));
    // classement : arrivés, puis encore en course (les plus avancés), puis éliminés du dernier au premier
    const rank = [...this.dones, ...rest.map(p => p.id), ...[...this.outs].reverse()];
    const win = L.kind === 'last' && rest.length ? Math.max(this.s.format === 'elim' ? this.target : 1, this.s.format === 'elim' && this.round === this.order.length - 1 ? 1 : rest.length) : this.target;
    rank.forEach((id, i) => {
      const f = this.info.get(id); if (!f) return;
      const shared = L.kind === 'last' && rest.some(p => p.id === id) ? 0 : i; // survivants à la fin du temps : ex æquo
      if (this.s.format === 'points') { const finished = L.kind === 'last' || this.dones.includes(id); f.points += finished ? POINTS[Math.min(shared, 11)] : 0; f.state = 'done'; }
      else f.state = this.solo || i < win ? 'done' : 'out';
      if (f.state === 'done') f.qualified++; if (shared === 0) f.first++;
    });
    this.dones = rank.filter((id, i) => (this.s.format === 'points' || this.solo ? true : i < win) && this.info.has(id)); this.outs = rank.filter(id => !this.dones.includes(id));
    for (const p of this.host.players()) if (this.info.get(p.id)?.state === 'done') p.alive = true;
    this.stage = 'outro'; this.until = now + this.tm.outro * 1000; this.lastRank = rank; this.host.changed();
  }
  private lastRank: number[] = [];
  private end() {
    const ps = this.host.players().filter(p => this.info.has(p.id)), f = (p: Runner) => this.info.get(p.id)!, pts = this.s.format === 'points';
    const order = [...ps].sort((a, b) => pts ? f(b).points - f(a).points || f(b).first - f(a).first : f(b).qualified - f(a).qualified || this.lastRank.indexOf(a.id) - this.lastRank.indexOf(b.id));
    const best = order[0] ? f(order[0]) : null, won = (p: Runner) => this.solo ? this.level.kind === 'last' || this.arrived.has(p.id) : pts ? f(p).points === best?.points && best.points > 0 : p === order[0];
    const aw = (p: Runner) => { const q = f(p); return won(p) && !this.solo ? 'Intouchable. Enfin presque.' : q.pushes >= 4 ? `Bousculeur en chef : ${q.pushes} poussettes réussies` : q.falls >= 5 ? `Abonné à la piscine : ${q.falls} plongeons` : q.dives >= 12 ? `Homme-grenouille : ${q.dives} plongeons volontaires` : q.falls === 0 ? 'Pas une chute, et pourtant' : 'A fait de son mieux, sans doute'; };
    const rows: ResultRow[] = order.map((p, i) => { const q = f(p), w = won(p); if (w && !this.solo) p.wins++; return { id: p.id, name: p.name, look: p.look, role: 'runner', won: w, survived: 0, finds: 0, shots: 0, missed: 0, transforms: 0, taunts: 0, dist: 0, xp: this.solo ? 15 : Math.round(20 + q.qualified * 18 + q.first * 12 + (w ? 45 : 0) + Math.min(20, q.pushes * 4)), award: aw(p), label: this.solo ? 'Solo' : w ? '1er' : `${i + 1}e`, detail: pts && !this.solo ? `${q.points} pts` : `${q.qualified}/${this.order.length} épreuve${this.order.length > 1 ? 's' : ''}` }; });
    const ws = order.filter(won), w = ws[0]; this.host.finish({ winner: 'race', title: this.solo ? (w ? 'Épreuve terminée !' : 'Entraînement terminé') : w ? ws.length > 1 ? `${ws.slice(0, -1).map(p => p.name).join(', ')} et ${ws.at(-1)!.name} ex æquo !` : `${w.name} remporte la Culbute !` : 'Personne n’a gagné. Bravo à tous.', mode: 'Culbute', rows });
  }
  private arrived = new Set<number>();

  move(p: Runner, d: unknown, now: number) {
    const f = this.info.get(p.id); if (!f || f.state !== 'run' || !Array.isArray(d) || d.length < 6 || !d.every(num) || d[5] !== p.corr) return;
    const [x, y, z, yaw, pose] = d as number[], dt = Math.min(0.6, (now - p.lastMove) / 1000); p.lastMove = now; p.yaw = yaw % (Math.PI * 2); p.pitch = Math.max(0, Math.min(3, Math.round(pose)));
    if (this.stage !== 'play') { if (Math.hypot(x - p.x, z - p.z) > 0.8) this.host.correct(p); return; }
    const L = this.level, dist = Math.hypot(x - p.x, z - p.z); p.budget = Math.min(16, p.budget + 12 * dt);
    if (dist > p.budget || y > p.y + 12 || Math.abs(x) > 60 || L.doors.some((q, i) => !this.opened.has(i) && hits(q.box, x, y + 0.08, z, RUN.r - 0.15, RUN.h - 0.16)) || !fits(L.solids, x, y + 0.08, z, RUN.r - 0.1, RUN.h - 0.16)) return this.host.correct(p);
    p.budget -= dist; p.x = x; p.y = y; p.z = z;
    if (y > waterAt(L, (now - this.t0) / 1000)) { if (p.pitch === 0) f.grounded = now; }
    L.checkpoints.forEach((c, i) => { if (i === f.cp + 1 && z < c.z && z > c.z - 12 && y > c.y - 1.5) { f.cp = i; p.sock?.emit('fx', { k: 'check', n: i + 1 } satisfies Fx); } });
    if (L.finish && f.cp === L.checkpoints.length - 1 && hits(L.finish, x, y, z, RUN.r, RUN.h)) { f.state = 'done'; this.dones.push(p.id); this.arrived.add(p.id); p.alive = false; this.host.fx({ k: 'arrive', id: p.id, place: this.dones.length }); this.host.changed(); this.check(now); }
  }
  /** Porte touchée : elle s'ouvre si c'est une vraie. */
  touch(p: Runner, i: unknown) {
    const q = this.level.doors[i as number]; if (this.stage !== 'play' || !q || !p.alive || this.opened.has(i as number) || !hits({ ...q.box, x0: q.box.x0 - 0.6, x1: q.box.x1 + 0.6, z0: q.box.z0 - 0.9, z1: q.box.z1 + 0.9 }, p.x, p.y, p.z, RUN.r, RUN.h)) return;
    const open = this.real.has(i as number); if (open) { this.opened.add(i as number); this.host.changed(); }
    this.host.fx({ k: 'door', i: i as number, open, x: r3((q.box.x0 + q.box.x1) / 2), y: r3(q.box.y0), z: r3(q.box.z0) });
  }
  /** Poussette : propulse le joueur le plus proche devant soi. */
  push(p: Runner, now: number) {
    const f = this.info.get(p.id); if (this.stage !== 'play' || f?.state !== 'run' || (p.cds.push ?? 0) > now + 60) return; p.cds.push = now + RUN.pushCd * 1000;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const q = this.of('run').filter(o => o !== p && Math.abs(o.y - p.y) < 1.4 && (o.cds.safe ?? 0) < now).map(o => ({ o, dx: o.x - p.x, dz: o.z - p.z, d: Math.hypot(o.x - p.x, o.z - p.z) })).filter(q => q.d < RUN.pushRange && (q.d < 0.7 || (q.dx * fx + q.dz * fz) / q.d > 0.35)).sort((a, b) => a.d - b.d)[0];
    this.host.fx({ k: 'push', id: p.id, to: q?.o.id ?? 0 }); if (!q) return;
    f.pushes++; q.o.cds.safe = now + 1500; const k = q.d > 0.3 ? [q.dx / q.d, q.dz / q.d] : [fx, fz]; q.o.sock?.emit('fx', { k: 'knock', vx: r3(k[0] * 9), vy: 4.6, vz: r3(k[1] * 9), by: p.id } satisfies Fx);
  }
  dive(p: Runner) { const f = this.info.get(p.id); if (f?.state === 'run' && this.stage === 'play') f.dives++; }
  gone(p: { id: number }) { this.info.delete(p.id); this.dones = this.dones.filter(i => i !== p.id); this.outs = this.outs.filter(i => i !== p.id); this.host.changed(); }

  view(): RaceView {
    return { round: this.round + 1, rounds: this.order.length, level: this.level.id, seed: this.level.walls ? this.seed : 0, stage: this.stage, format: this.s.format, t0: this.t0, until: this.until, target: this.target, done: this.dones, out: this.outs, playing: this.of('run').map(p => p.id), points: [...this.info].map(([id, f]) => [id, f.points]), tiles: [...this.tiles], doors: [...this.opened] };
  }
}
