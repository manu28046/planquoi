// Cœur du client : simulation locale, interpolation des autres joueurs, caméra, effets.
import * as THREE from 'three';
import * as R from '../../shared/rules.ts';
import { eventById, modeById } from '../../shared/modes.ts';
import { mapById } from '../../shared/maps/index.ts';
import { PROPS } from '../../shared/props.ts';
import { fits, overflow, rayBox, rayForm, stepBody, unstick, type Body } from '../../shared/physics.ts';
import { buildWorld, castWorld, type World } from '../../shared/world.ts';
import type { Fx, PlayerView, RoomView, Snap } from '../../shared/protocol.ts';
import { Stage } from './gfx/stage.ts';
import { Avatar, propGeo, type Pose } from './gfx/avatar.ts';
import { inkWorld, toonMesh } from './gfx/build.ts';
import { keys } from './input.ts';
import { listen, sfx } from './audio.ts';
import { profile } from './profile.ts';
import type { Net } from './net.ts';

const DELAY = 110, FIX = 1 / 60; // on affiche les autres 110 ms dans le passé pour un mouvement toujours fluide
interface Ent { av: Avatar; buf: number[][]; pose: Pose; x: number; y: number; z: number; yaw: number; pitch: number; label: THREE.Sprite | null; labelKey: string; seen: number; /** secondes de silhouette visible à travers les murs */ reveal: number; ghost: THREE.Mesh | null; dust: number }
export interface Ping { x: number; z: number; c: string; t: number; max: number; id?: number }
export interface Target { kind: 'decor' | 'use'; index: number | string; name: string }
const s0 = (v: RoomView, id: number) => v.players.find(p => p.id === id)?.form ?? '';
export interface GameHooks { hint(text: string, kind: 'good' | 'bad' | 'info'): void; hit(): void; hurtMe(): void }

export class Game {
  stage: Stage; st: RoomView | null = null; target: Target | null = null; useTarget: Target | null = null; locked = false; spectId = 0; alpha = 1;
  private ents = new Map<number, Ent>(); private decoys = new Map<number, THREE.Group>(); private world: World; private worldKey = '';
  private b: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.42, h: 1.15, ground: true }; private prev = { x: 0, y: 0, z: 0 };
  private yaw = 0; private pitch = -0.15; private model = 0; private corr = -1; private srv = { x: 0, y: 0, z: 0 }; private acc = 0; private sendT = 0; private lastShot = 0; private stepT = 0; private coyote = 0; private jumpBuf = 0;
  private camD = 4; private shake = 0; private t = 0; private last = performance.now(); private form = ''; private role = ''; private menuPlayers: PlayerView[] = []; private dashT = 0;

  constructor(canvas: HTMLCanvasElement, private net: () => Net, private h: GameHooks) { this.stage = new Stage(canvas); this.world = this.menuWorld(); this.stage.load(this.world); this.worldKey = 'menu'; }
  private menuWorld(): World { const m = mapById('maison'), w = buildWorld(m, 7), s = m.stage!; return { ...w, decor: w.decor.filter(d => !(d.y === s.y && Math.hypot(d.x - s.x, d.z - s.z) < 6)) }; }

  /** Laisse la scène à la Culbute ; tout est rechargé au retour. */
  suspend() { for (const e of this.ents.values()) this.drop(e); this.ents.clear(); for (const g of this.decoys.values()) this.stage.scene.remove(g); this.decoys.clear(); this.pings = []; this.target = this.useTarget = null; this.worldKey = ''; this.stage.highlight(-1); this.last = performance.now(); }
  get playing() { return !!this.st && this.st.phase !== 'lobby'; }
  get me() { return this.st?.players.find(p => p.id === this.st!.you) ?? null; }
  get frozen() { const s = this.st, m = this.me; return !!s && !!m && m.role === 'hunter' && (s.phase === 'hide' || this.net().now() < s.blindUntil || m.ko); }
  get blind() { const s = this.st, m = this.me; return !!s && !!m && m.role === 'hunter' && m.alive && (s.phase === 'hide' || this.net().now() < s.blindUntil); }

  // ───────── Messages réseau ─────────
  setMenu(players: PlayerView[]) { this.menuPlayers = players; }
  state(v: RoomView) {
    this.st = v;
    const key = v.phase === 'lobby' ? 'menu' : v.settings.map + v.seed;
    if (key !== this.worldKey) {
      this.worldKey = key; this.world = v.phase === 'lobby' ? this.menuWorld() : buildWorld(mapById(v.settings.map), v.seed, modeById(v.settings.mode).kinds); this.stage.load(this.world);
      for (const e of this.ents.values()) this.drop(e); this.ents.clear(); this.pings = []; this.form = ''; this.role = ''; this.target = null; this.stage.highlight(-1);
    }
    for (const [id, g] of this.decoys) if (!v.decoys.some(d => d.id === id)) { this.stage.scene.remove(g); this.decoys.delete(id); }
    for (const d of v.decoys) if (!this.decoys.has(d.id)) { const g = toonMesh(propGeo(d.type), PROPS[d.type].hit ? inkWorld : undefined); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw; this.stage.scene.add(g); this.decoys.set(d.id, g); }
    const m = this.me;
    if (m && this.playing && (m.form !== this.form || m.role !== this.role)) {
      if (m.role !== this.role && m.role === 'hunter') this.pitch = -0.1;
      if (this.big(m.form) && !this.big(this.form)) this.model = 0; // un meuble garde l'orientation des vrais
      this.form = m.form; this.role = m.role; this.resize();
    }
  }
  private big(f = this.form) { return !!PROPS[f]?.hit; }
  private resize() {
    const d = PROPS[this.form], s = this.role === 'hunter' ? eventById(this.st?.event?.id)?.hunterScale ?? 1 : 1, b = this.b;
    const r = this.role === 'hunter' ? R.HUNTER.r * s : d?.r ?? R.BLOB.r, h = this.role === 'hunter' ? R.HUNTER.h * s : d?.h ?? R.BLOB.h;
    if (r === b.r && h === b.h) return;
    b.r = r; b.h = h;
    if (!fits(this.world.boxes, b.x, b.y + 1e-3, b.z, r, h)) Object.assign(b, unstick(this.world.boxes, b.x, b.y, b.z, r, h) ?? this.srv);
  }
  pos([x, y, z, n, soft]: [number, number, number, number, boolean]) {
    this.corr = n; this.srv = { x, y, z };
    if (soft && Math.hypot(x - this.b.x, y - this.b.y, z - this.b.z) < 3.5) return; // transformation en mouvement : pas d'à-coup
    const far = Math.hypot(x - this.b.x, z - this.b.z) > 6; Object.assign(this.b, { x, y, z, vx: 0, vy: 0, vz: 0 }); this.prev = { x, y, z };
    if (far) { this.yaw = Math.atan2(x - 2, z - 2); this.pitch = -0.2; }
  }
  snap(s: Snap) {
    const here = new Set<number>();
    for (const [id, ...r] of s.p) { here.add(id); const e = this.ent(id); e.buf.push([s.t, ...r]); if (e.buf.length > 30) e.buf.shift(); e.seen = s.t; }
    for (const [id, e] of this.ents) if (!here.has(id) && this.playing && s.t - e.seen > 100) { this.drop(e); this.ents.delete(id); }
  }
  private ent(id: number): Ent { let e = this.ents.get(id); if (!e) { e = { av: new Avatar(), buf: [], pose: { speed: 0, ground: true, vy: 0, emote: 0, emoteT: 0, ko: false, pitch: 0, t: 0, dash: false }, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, label: null, labelKey: '', seen: 0, reveal: 0, ghost: null, dust: 0 }; this.ents.set(id, e); this.stage.scene.add(e.av.root); } return e; }
  private drop(e: Ent) { this.stage.scene.remove(e.av.root); if (e.label) this.stage.scene.remove(e.label); if (e.ghost) this.stage.scene.remove(e.ghost); }
  /** Flèches autour du viseur du Fouineur : direction d'un bruit, du flair ou d'un Bidule révélé. */
  pings: Ping[] = [];
  private ping(x: number, z: number, c: string, t: number, id?: number) { if (id) this.pings = this.pings.filter(p => p.id !== id); this.pings.push({ x, z, c, t, max: t, id }); if (this.pings.length > 8) this.pings.shift(); }
  /** Angle (0 = devant, sens horaire) et distance d'une flèche. */
  bearing(p: Ping) { const e = p.id ? this.ents.get(p.id) : null, dx = (e?.x ?? p.x) - this.b.x, dz = (e?.z ?? p.z) - this.b.z, s = Math.sin(this.yaw), c = Math.cos(this.yaw); return { a: Math.atan2(dx * c - dz * s, -dx * s - dz * c), d: Math.hypot(dx, dz) }; }

  fx(f: Fx) {
    const F = this.stage.fx, at = (id: number) => { const e = this.ents.get(id); return e ? { x: e.x, y: e.y, z: e.z } : undefined; }, mine = (id: number) => id === this.st?.you;
    switch (f.k) {
      case 'form': { const p = at(f.id); if (p) { F.poof(p.x, p.y, p.z); sfx.form(mine(f.id) ? undefined : p); } break; }
      case 'squeak': {
        sfx.squeak(f.n, mine(f.id) ? undefined : f);
        const c = '#ffc531'; F.text(R.SQUEAK_WORDS[f.n % R.SQUEAK_WORDS.length], f.x, f.y + 1.7, f.z, c, 1, !(f.show || mine(f.id))); F.ring(f.x, f.y, f.z, 3.2, c);
        if (mine(f.id)) this.h.hint('Tu as couiné ! Les Fouineurs proches l’ont vu.', 'bad');
        else if (this.me?.role === 'hunter' && Math.hypot(f.x - this.b.x, f.z - this.b.z) < R.SQUEAK.range) this.ping(f.x, f.z, c, 2.5);
        break;
      }
      case 'emote': { const e = this.ents.get(f.id); if (e) { e.pose.emote = f.n; e.pose.emoteT = 2.4; } break; }
      case 'dash': { const p = at(f.id); sfx.dash(mine(f.id) ? undefined : p); const e = this.ents.get(f.id); if (e) e.pose.dash = true; setTimeout(() => { if (e) e.pose.dash = false; }, R.ABILITIES.dash.dur * 1000); break; }
      case 'shot': { if (mine(f.id)) { if (f.hit === 'player') { sfx.hitmark(); this.h.hit(); } if (f.hit !== 'none' && f.hit !== 'player') F.text(`-${R.SHOT.missCost * (f.hit === 'decoy' ? 2 : 1)}`, f.to[0], f.to[1] + 0.6, f.to[2], '#ff5a3c', 0.7); }
        const e = this.ents.get(f.id); if (!e) break; const a = new THREE.Vector3(e.x + Math.sin(e.yaw) * 0.7, e.y + 0.75, e.z + Math.cos(e.yaw) * 0.7), b = new THREE.Vector3(...f.to);
        F.shot(a, b, f.hit !== 'player'); sfx.shot(mine(f.id) ? undefined : a); sfx.stick(b); e.av.recoil(); break; }
      case 'hurt': { const p = at(f.id); this.ents.get(f.id)?.av.hurt(); sfx.hurt(p); if (p) F.poof(p.x, p.y, p.z, '#ffc531', 8, 0.3); if (mine(f.id)) { this.shake = 0.5; this.h.hurtMe(); } break; }
      case 'found': F.confetti(f.x, f.y, f.z); F.poof(f.x, f.y, f.z, '#ffffff', 18, 0.7); F.text('TROUVÉ !', f.x, f.y + 1.8, f.z, '#ff5a3c', 1.3, false); sfx.found(f); if (mine(f.id)) this.shake = 1; break;
      case 'honk': F.ring(f.x, f.y, f.z, R.ABILITIES.honk.radius, '#ffc531'); F.text('POUÊÊÊT !', f.x, f.y + 2, f.z, '#ffc531', 1.1); sfx.honk(f); break;
      case 'hop': if (this.b.ground) { this.b.vy = 6; this.b.ground = false; } this.shake = 0.3; this.h.hint('Le klaxon t’a fait sursauter !', 'bad'); break;
      case 'sonar': {
        const c = ['#4aa8ff', '#ffc531', '#ff8a3c', '#ff5a3c'][f.heat]; sfx.sonar(f.heat); F.ring(this.b.x, this.b.y, this.b.z, 8, c);
        this.h.hint(['Glacial. Personne dans les parages.', 'Tiède. Il est par là.', 'Chaud ! Il est tout près.', 'BRÛLANT ! Tu as le nez dessus.'][f.heat], f.heat > 1 ? 'good' : 'info');
        const e = this.ents.get(f.id); if (e) this.ping(e.x, e.z, c, R.ABILITIES.sonar.dur); break;
      }
      case 'reveal': for (const id of f.ids) { const e = this.ents.get(id); if (e) { e.reveal = R.ABILITIES.honk.reveal; this.ping(e.x, e.z, '#ff5a3c', R.ABILITIES.honk.reveal, id); } } this.h.hint(f.ids.length > 1 ? `${f.ids.length} Bidules repérés !` : 'Un Bidule repéré !', 'good'); break;
      case 'vanish': F.poof(f.x, f.y, f.z, '#b07cff', 26, 0.9); F.ring(f.x, f.y, f.z, 6, '#b07cff'); F.text('AGENT DOUBLE !', f.x, f.y + 1.8, f.z, '#c9a6ff', 1.2); sfx.squeak(5, f); if (mine(f.id)) { this.shake = 0.6; this.h.hint('Fausse mort réussie ! Vite, redeviens un objet. C’était ta seule chance.', 'good'); } break;
      case 'bonus': this.h.hint(`+${f.s} secondes pour les Fouineurs`, this.me?.role === 'hunter' ? 'good' : 'bad'); break;
      case 'decoy': F.confetti(f.x, f.y, f.z, 30, 0.7); F.text('FAUX !', f.x, f.y + 1.4, f.z, '#b07cff', 1.1); sfx.squeak(5, f); break;
      case 'ko': sfx.ko(at(f.id)); if (mine(f.id)) this.shake = 1; break;
      case 'toggle': { const i = this.world.map.interacts[f.i]; if (i) sfx.toggle(i.kind, f.on, i); break; }
    }
  }
  celebrate(ids: number[]) { for (const id of ids) { const e = this.ents.get(id); if (e) { e.pose.emote = 0; e.pose.emoteT = 5; this.stage.fx.confetti(e.x, e.y, e.z, 40, 1); } } }

  // ───────── Actions ─────────
  look(dx: number, dy: number) { const k = 0.0023 * profile.opt.sens; this.yaw -= dx * k; this.pitch = Math.max(-1.35, Math.min(1.2, this.pitch - dy * k)); }
  /** Dépassement du meuble géant hors de la carte (0 pour un petit objet). */
  private over(x: number, z: number, yaw = this.model) { return this.big() ? overflow(PROPS[this.form], yaw, this.world.map.bounds, x, z) : 0; }
  wheel(d: number) {
    if (this.me?.role !== 'prop' || !this.me.alive) return; const n = this.model + d * (this.big() ? Math.PI / 2 : Math.PI / 12);
    if (this.over(this.b.x, this.b.z, n) > Math.max(0.2, this.over(this.b.x, this.b.z))) return this.h.hint('Pas la place de pivoter ici.', 'info'); this.model = n;
  }
  fire() {
    const m = this.me; if (!this.playing || !m) return;
    if (!m.alive) { const l = this.watchable(), i = l.findIndex(p => p.id === this.spectId); this.spectId = l[(i + 1) % Math.max(1, l.length)]?.id ?? 0; return; }
    if (m.role === 'prop') { if (this.target) this.net().send('transform', this.target.index); return; }
    const now = performance.now(); if (this.frozen || this.st!.phase !== 'hunt' || now - this.lastShot < R.SHOT.cooldown * 1000) return; this.lastShot = now;
    const p = this.aimPoint(), s = eventById(this.st!.event?.id)?.hunterScale ?? 1;
    this.sendMove(); this.net().send('shoot', [p.x - this.b.x, p.y - (this.b.y + R.HUNTER.eye * s), p.z - this.b.z, this.net().now() - DELAY]); this.shake = Math.max(this.shake, 0.12);
  }
  /** E : utiliser (télé, radio...) si on en vise un, sinon se transformer. Le clic se transforme toujours. */
  use() { if (this.useTarget) this.net().send('interact', this.useTarget.index); else if (this.target) this.net().send('transform', this.target.index); }
  private watchable() { return this.st!.players.filter(p => p.alive && this.ents.has(p.id)); }
  private camRay() { const c = this.stage.camera, d = new THREE.Vector3(); c.getWorldDirection(d); return { o: c.position, d }; }
  /** Le viseur part de la caméra, mais le tir part des yeux : on vise le point exact sous le réticule. */
  private aimPoint() {
    const { o, d } = this.camRay(), skip = o.distanceTo(new THREE.Vector3(this.b.x, this.b.y + 1, this.b.z)) * 0.85, a = o.clone().addScaledVector(d, skip);
    let t = castWorld(this.world, a.x, a.y, a.z, d.x, d.y, d.z, 60).t;
    for (const p of this.st!.players) { const e = this.ents.get(p.id); if (!e || p.role !== 'prop' || !p.alive) continue; const q = PROPS[p.form] ?? R.BLOB; t = Math.min(t, rayForm(q, e.x, e.y, e.z, e.yaw, a.x, a.y, a.z, d.x, d.y, d.z)); }
    for (const q of this.st!.decoys) t = Math.min(t, rayForm(PROPS[q.type], q.x, q.y, q.z, q.yaw, a.x, a.y, a.z, d.x, d.y, d.z));
    return a.addScaledVector(d, Math.max(t + 0.02, 0.5));
  }
  private findTarget() {
    const m = this.me, S = this.stage; this.target = this.useTarget = null; if (!m?.alive || !this.playing || this.frozen || this.st!.phase === 'end') return S.highlight(-1);
    const { o, d } = this.camRay(), b = this.b, mode = modeById(this.st!.settings.mode);
    const test = (x: number, y: number, z: number, size: number, reach: number) => { if (Math.hypot(x - b.x, y - b.y - Math.min(b.h, 2) / 2, z - b.z) > reach) return 9; const v = new THREE.Vector3(x - o.x, y - o.y, z - o.z), L = v.length(); return Math.max(0, Math.acos(Math.min(1, v.dot(d) / L)) - Math.atan(size / L)); };
    let ub = 0.12; this.world.map.interacts.forEach((q, i) => { const a = test(q.x, q.y, q.z, 0.5, 5); if (a < ub) { ub = a; this.useTarget = { kind: 'use', index: i, name: q.name }; } });
    if (m.role !== 'prop' || mode.roulette) return S.highlight(-1);
    let best = 0.36, di = -1;
    this.world.decor.forEach((q, i) => { if (q.type === m.form) return; const p = PROPS[q.type], a = test(q.x, q.y + p.h / 2, q.z, p.r * 0.8, R.TRANSFORM.range + p.r + (this.big() ? b.r : 0)) + 0.001 * Math.hypot(q.x - b.x, q.z - b.z); if (a < best) { best = a; di = i; } });
    // petit objet sous le viseur, sinon meuble visé, sinon petit objet le plus proche du viseur
    if (best > 0.03 && !mode.kinds) {
      const skip = o.distanceTo(new THREE.Vector3(b.x, b.y + 1, b.z)) * 0.8, a = o.clone().addScaledVector(d, skip), hit = castWorld(this.world, a.x, a.y, a.z, d.x, d.y, d.z, 12), it = hit.kind === 'solid' ? this.world.map.items[this.world.map.itemOf[hit.index]] : undefined;
      if (it && it.id !== m.form) { const p = a.addScaledVector(d, hit.t); if (Math.hypot(p.x - b.x, p.y - b.y - Math.min(b.h, 2) / 2, p.z - b.z) < R.TRANSFORM.bigRange + b.r) { this.target = { kind: 'decor', index: it.id, name: it.name }; return S.highlightItem(it.id); } }
    }
    if (di >= 0) this.target = { kind: 'decor', index: di, name: PROPS[this.world.decor[di].type].name };
    S.highlight(di);
  }

  // ───────── Boucle ─────────
  private step(dt: number) {
    const s = this.st!, m = this.me!, b = this.b, ev = eventById(s.event?.id), now = this.net().now();
    const act = this.locked && !this.frozen && s.phase !== 'end'; let ix = 0, iz = 0;
    if (act) { ix = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft')); iz = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp')); }
    const L = Math.hypot(ix, iz) || 1, sp = m.role === 'hunter' ? R.SPEED.hunter * (ev?.hunterSpeed ?? 1) : R.SPEED.prop * (ev?.propSpeed ?? 1) * (now < s.me.dashUntil ? R.ABILITIES.dash.mult : 1) * (this.big() ? 0.8 : 1);
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), tx = ((ix * cs + iz * sn) / L) * sp, tz = ((-ix * sn + iz * cs) / L) * sp, k = Math.min(1, dt * (b.ground ? 14 : 5));
    b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k; if (Math.abs(b.vx) + Math.abs(b.vz) < 0.05) b.vx = b.vz = 0;
    this.coyote = b.ground ? 0.1 : this.coyote - dt; this.jumpBuf = act && keys.has('Space') ? 0.1 : this.jumpBuf - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) { b.vy = R.JUMP_V; b.ground = false; this.coyote = this.jumpBuf = 0; sfx.jump(); }
    this.prev = { x: b.x, y: b.y, z: b.z }; const g0 = b.ground;
    stepBody(b, this.world.boxes, dt, R.GRAVITY * (ev?.gravity ?? 1));
    // un meuble géant ne dépasse jamais de la carte
    if (this.big()) { const P = this.prev, o0 = this.over(P.x, P.z) + 0.001; if (this.over(b.x, b.z) > o0) { if (this.over(b.x, P.z) <= o0) { b.z = P.z; b.vz = 0; } else if (this.over(P.x, b.z) <= o0) { b.x = P.x; b.vx = 0; } else { b.x = P.x; b.z = P.z; b.vx = b.vz = 0; } } }
    if (b.bounced) sfx.boing(); else if (!g0 && b.ground) sfx.step();
    if (m.role === 'hunter') this.model = this.yaw + Math.PI;
    else if ((ix || iz) && !this.big()) { let d = Math.atan2(b.vx, b.vz) - this.model; d = Math.atan2(Math.sin(d), Math.cos(d)); this.model += d * Math.min(1, dt * 12); }
    const v = Math.hypot(b.vx, b.vz); if (b.ground && v > 1 && (this.stepT += dt * v) > 2.6) { this.stepT = 0; sfx.step(); }
    if (now < s.me.dashUntil && (this.dashT += dt) > 0.04) { this.dashT = 0; this.stage.fx.trail(b.x, b.y, b.z); }
  }
  private sendMove() { const b = this.b, r = (v: number) => Math.round(v * 1000) / 1000; this.sendT = 0; this.net().send('move', [r(b.x), r(b.y), r(b.z), r(this.model), r(this.pitch), this.corr]); }

  frame() {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.t += dt;
    const s = this.st, m = this.me, cam = this.stage.camera;
    this.pings = this.pings.filter(p => (p.t -= dt) > 0);
    if (!this.playing || !s) this.menuFrame(dt);
    else {
      this.resize();
      if (m?.alive) { this.acc += dt; while (this.acc >= FIX) { this.step(FIX); this.acc -= FIX; } this.sendT += dt; if (this.sendT > 0.048) this.sendMove(); }
      const a = this.acc / FIX, b = this.b, rt = this.net().now() - DELAY, P = { x: this.prev.x + (b.x - this.prev.x) * a, y: this.prev.y + (b.y - this.prev.y) * a, z: this.prev.z + (b.z - this.prev.z) * a };
      for (const [id, e] of this.ents) {
        const p = s.players.find(q => q.id === id); if (!p) { e.av.root.visible = false; continue; }
        const ox = e.x, oy = e.y, oz = e.z;
        if (id === s.you && p.alive) { e.x = P.x; e.y = P.y; e.z = P.z; e.yaw = this.model; e.pitch = this.pitch; e.pose.speed = Math.hypot(b.vx, b.vz); e.pose.ground = b.ground; e.pose.vy = b.vy; }
        else { this.interp(e, rt); const v = Math.hypot(e.x - ox, e.z - oz) / Math.max(dt, 0.001); e.pose.speed = v > 30 ? 0 : e.pose.speed + (v - e.pose.speed) * 0.35; const vy = (e.y - oy) / Math.max(dt, 0.001); e.pose.vy = vy; e.pose.ground = Math.abs(vy) < 0.8; if (e.pose.dash) this.stage.fx.trail(e.x, e.y, e.z); }
        this.show(e, p, dt);
      }
      this.cameraFrame(dt, P); this.findTarget();
    }
    const f = this.playing ? this.focus() : new THREE.Vector3(this.world.map.stage!.x, 0, this.world.map.stage!.z);
    const tv = !!s && this.playing && s.toggles.some(i => this.world.map.interacts[i]?.kind === 'tv');
    this.stage.ambience(dt, this.t, f, this.playing ? s!.event?.id ?? null : null, tv); listen(cam.position.x, cam.position.y, cam.position.z, this.yaw);
    this.stage.render();
  }
  private focus() { const m = this.me; if (m?.alive) return new THREE.Vector3(this.b.x, this.b.y, this.b.z); const e = this.ents.get(this.spectId); return e ? new THREE.Vector3(e.x, e.y, e.z) : new THREE.Vector3(...this.world.map.hunterSpawn); }
  private interp(e: Ent, t: number) {
    const B = e.buf; if (!B.length) return; let i = B.length - 1; while (i > 0 && B[i][0] > t) i--;
    const a = B[i], c = B[i + 1] ?? a, k = c === a ? 0 : Math.min(1, Math.max(0, (t - a[0]) / (c[0] - a[0]))), jump = Math.hypot(c[1] - a[1], c[3] - a[3]) > 4, L = (j: number) => a[j] + (c[j] - a[j]) * (jump ? Math.round(k) : k);
    e.x = L(1); e.y = L(2); e.z = L(3); const d = Math.atan2(Math.sin(c[4] - a[4]), Math.cos(c[4] - a[4])); e.yaw = a[4] + d * k; e.pitch = L(5);
  }
  private show(e: Ent, p: PlayerView, dt: number) {
    const s = this.st!, m = this.me, r = e.av.root; e.av.set(p.look, p.role, p.form); r.visible = p.alive && !(p.id === s.you && this.camD < 0.8);
    r.position.set(e.x, e.y, e.z); r.rotation.y = e.yaw; r.scale.setScalar(p.role === 'hunter' ? eventById(s.event?.id)?.hunterScale ?? 1 : 1);
    if (s.event?.id === 'bounce' && PROPS[p.form] && !this.big(p.form)) r.position.y += Math.abs(Math.sin(this.t * 7 + p.id)) * 0.9; // camouflés parmi les vrais objets qui sautillent
    e.pose.t = this.t; e.pose.ko = p.ko; e.pose.pitch = e.pitch; e.pose.emoteT = Math.max(0, e.pose.emoteT - dt); e.av.animate(dt, e.pose);
    // un objet qui se promène soulève de la poussière : un indice visible de loin
    if (PROPS[p.form] && p.alive && e.pose.speed > 0.8 && (e.dust += dt) > 0.4) { e.dust = 0; this.stage.fx.poof(e.x, e.y - 0.3, e.z, '#e9dcc3', 3, 0.3); }
    e.reveal = Math.max(0, e.reveal - dt); const gh = e.reveal > 0 && p.alive;
    if (gh && !e.ghost) { e.ghost = new THREE.Mesh(propGeo('ball'), new THREE.MeshBasicMaterial({ color: '#ff3d1f', transparent: true, depthTest: false, depthWrite: false })); e.ghost.renderOrder = 5; this.stage.scene.add(e.ghost); }
    if (e.ghost) { e.ghost.visible = gh; if (gh) { e.ghost.geometry = propGeo(PROPS[p.form] ? p.form : 'ball'); e.ghost.position.copy(r.position); e.ghost.rotation.y = e.yaw; e.ghost.scale.setScalar(this.big(p.form) ? 1.01 : 1.06); (e.ghost.material as THREE.MeshBasicMaterial).opacity = 0.45 + Math.sin(this.t * 14) * 0.2; } }
    const friend = !m || m.role === 'prop' || !m.alive || s.phase === 'end', named = p.alive && p.id !== s.you && (p.role === 'hunter' || friend); this.label(e, named ? p.name : '', p.role === 'hunter' ? '#ffb29f' : '#b8f5df', p.role !== 'hunter');
    if (e.label) e.label.position.set(e.x, e.y + (PROPS[p.form]?.vh ?? PROPS[p.form]?.h ?? 1.35) + 0.65, e.z);
  }
  private label(e: Ent, name: string, c: string, through: boolean) {
    const key = name + c; if (key === e.labelKey) return; e.labelKey = key; if (e.label) { this.stage.scene.remove(e.label); e.label.material.map?.dispose(); e.label.material.dispose(); e.label = null; } if (!name) return;
    const cv = document.createElement('canvas'), g = cv.getContext('2d')!, F = '900 40px "Nunito Variable", sans-serif'; g.font = F; cv.width = g.measureText(name).width + 28; cv.height = 56; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#2a2140'; g.strokeText(name, cv.width / 2, 29); g.fillStyle = c; g.fillText(name, cv.width / 2, 29);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; e.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: !through, fog: true })); e.label.scale.set((cv.width / 56) * 0.5, 0.5, 1); this.stage.scene.add(e.label);
  }
  private cameraFrame(dt: number, P: { x: number; y: number; z: number }) {
    const cam = this.stage.camera, m = this.me!; let o = P, h = this.b.h, hunter = m.role === 'hunter';
    if (!m.alive) { const l = this.watchable(); if (!l.some(p => p.id === this.spectId)) this.spectId = l[0]?.id ?? 0; const e = this.ents.get(this.spectId); hunter = false; h = 1.3; if (e) o = e; else { const q = this.world.map.hunterSpawn; o = { x: q[0], y: q[1] + 2, z: q[2] }; } }
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), d = { x: -sn * cp, y: sp, z: -cs * cp };
    const sc = hunter ? h / R.HUNTER.h : 1, D = PROPS[m.alive ? this.form : s0(this.st!, this.spectId)], giant = !hunter && !!D?.hit, want = giant ? Math.min(15, 5 + Math.max(D.vh!, D.vw!) * 0.95) : (hunter ? 3.1 : 3.4 + h * 0.9) * sc, side = hunter ? 0.62 * sc : 0; let ty = o.y + (hunter ? 1.25 * sc : giant ? Math.min(D.vh! * 0.6 + 1.2, 6) : h + 0.5), tx = o.x, tz = o.z;
    const cast = (x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) => { let t = max; for (const q of this.world.map.solids) t = Math.min(t, rayBox(q, x, y, z, dx, dy, dz)); return t; };
    const up = cast(o.x, o.y + h * 0.5, o.z, 0, 1, 0, 4); ty = Math.min(ty, o.y + h * 0.5 + up - 0.2);
    if (side) { const s = Math.max(0, cast(tx, ty, tz, cs, 0, -sn, side + 0.25) - 0.25); tx += cs * s; tz -= sn * s; }
    const free = Math.max(0.3, cast(tx, ty, tz, -d.x, -d.y, -d.z, want + 0.3) - 0.3); this.camD += (free - this.camD) * (free < this.camD ? 1 : Math.min(1, dt * 6));
    if (giant && m.alive) this.ents.get(m.id)?.av.fade(this.camD < Math.max(D.vh!, D.vw!) * 0.75 + 1.5);
    this.shake = Math.max(0, this.shake - dt * 2); const j = this.shake * 0.12; cam.position.set(tx - d.x * this.camD + (Math.random() - 0.5) * j, ty - d.y * this.camD + (Math.random() - 0.5) * j, tz - d.z * this.camD + (Math.random() - 0.5) * j); cam.lookAt(cam.position.x + d.x, cam.position.y + d.y, cam.position.z + d.z);
  }
  /** Accueil et salon : les personnages posent sur la table basse du salon. */
  private menuFrame(dt: number) {
    const S = this.world.map.stage!, cam = this.stage.camera, n = this.menuPlayers.length, ids = new Set(this.menuPlayers.map(p => p.id)), per = n > 6 ? Math.ceil(n / 2) : n;
    for (const [id, e] of this.ents) if (!ids.has(id)) { this.drop(e); this.ents.delete(id); }
    this.menuPlayers.forEach((p, i) => { const e = this.ent(p.id), row = Math.floor(i / per), c = row ? n - per : per; e.av.set(p.look, 'none', 'blob'); e.x = S.x + ((i % per) - (c - 1) / 2) * 1.2; e.y = S.y; e.z = S.z + 1 - row * 1.5; e.av.root.visible = true; e.av.root.position.set(e.x, e.y, e.z); e.av.root.rotation.y = -0.12 + Math.sin(this.t * 0.7 + i) * 0.12; e.pose.speed = 0; e.pose.t = this.t; e.pose.ko = !p.online; e.pose.ground = true; e.pose.emoteT = Math.max(0, e.pose.emoteT - dt); e.av.animate(dt, e.pose); this.label(e, n > 1 || this.st ? p.name : '', '#fff6e3', true); if (e.label) { const im = e.label.material.map!.image as HTMLCanvasElement, k = n > 1 ? 0.28 : 0.42; e.label.scale.set((im.width / 56) * k, k, 1); e.label.position.set(e.x, e.y + 1.95, e.z); } });
    const wide = innerWidth > 860, dist = n <= 1 ? 5.2 : 6.2 + per * 0.75, off = wide ? dist * 0.42 * Math.min(1.25, cam.aspect / 1.7) : 0, tx = S.x - off, sway = Math.sin(this.t * 0.25) * 0.25;
    cam.position.lerp(new THREE.Vector3(tx + 0.5 + sway, S.y + 1.7, S.z + 1 + dist), this.camD === 0 ? 1 : Math.min(1, dt * 4)); if (cam.position.distanceTo(new THREE.Vector3(tx, S.y, S.z)) > 25) cam.position.set(tx, S.y + 1.7, S.z + 1 + dist); cam.lookAt(tx, S.y + (wide ? 0.85 : 0.2), S.z); this.camD = 4; this.stage.highlight(-1);
  }
  menuEmote(n: number) { const e = this.ents.get(this.menuPlayers[0]?.id); if (e) { e.pose.emote = n; e.pose.emoteT = 2; } }
}
