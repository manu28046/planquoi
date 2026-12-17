// Un salon = une partie. Le serveur arbitre : rôles, chrono, transformations, tirs, capacités, victoire.
// Les clients n'envoient que des intentions et leur position, que le serveur vérifie.
import type { Server, Socket } from 'socket.io';
import * as R from '../shared/rules.ts';
import { EVENTS, eventById, modeById, MODES, type ModeDef } from '../shared/modes.ts';
import { MAPS, mapById } from '../shared/maps/index.ts';
import { PROPS } from '../shared/props.ts';
import { fits, hits, overflow, placeBig, rayForm, unstick } from '../shared/physics.ts';
import { buildWorld, castWorld, type World } from '../shared/world.ts';
import type { Fx, Look, Phase, Results, Role, RoomView, Settings, SnapRow } from '../shared/protocol.ts';
import { LEVELS } from '../shared/race/levels.ts';
import { RaceRun, type RaceTimings } from './race.ts';
import { awards, emptyStats, foundText, type Stats } from './jokes.ts';

export interface RoomTimings { hide: number | null; duration: number | null; end: number; grace: number; emptyTtl: number; /** accélère les vagues, événements et déblocages (tests) */ speed: number; race: RaceTimings }
const DEFAULTS: RoomTimings = { hide: null, duration: null, end: 4, grace: R.RECONNECT_GRACE, emptyTtl: 60, speed: 1, race: { intro: 6, outro: 6, time: null } };

interface Player {
  id: number; token: string; sock: Socket | null; name: string; look: Look; level: number; offAt: number; joinedAt: number;
  role: Role; firstRole: Role; alive: boolean; form: string; hp: number; wins: number; hunts: number; lastHunt: number;
  x: number; y: number; z: number; yaw: number; pitch: number; hist: [number, number, number, number][];
  groundY: number; budget: number; lastMove: number; corr: number; // anti-triche déplacement
  cds: Record<string, number>; koUntil: number; dashUntil: number; nextSqueak: number; reviveAt: number; foundAt: number; st: Stats; lastChat: number; lastEmote: number; agent: boolean; spare: boolean; nextForm: number;
}
interface Decoy { id: number; owner: number; type: string; x: number; y: number; z: number; yaw: number }

const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const clampInt = (v: unknown, lo: number, hi: number) => num(v) ? Math.min(hi, Math.max(lo, Math.round(v as number))) : lo;
const clean = (v: unknown, n: number) => [...String(v ?? '').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, n).join('');

export class Room {
  phase: Phase = 'lobby'; host = 0; dead = false;
  settings: Settings = { mode: 'classic', map: MAPS[0].id, duration: 180, hide: 25, hunters: 0, max: R.MAX_PLAYERS, events: false, public: false, game: 'hunt', level: 'tour', rounds: 5, survival: false };
  private recent: string[] = []; // épreuves jouées récemment, évitées au tournoi suivant
  private race: RaceRun | null = null;
  private players: Player[] = []; private nextId = 1; private banned = new Set<string>();
  private seed = 1; private world: World; private mode: ModeDef = MODES[0];
  private endsAt = 0; private huntStart = 0; private blindUntil = 0; private nextWave = 0; private nextEvent = 0;
  private event: { id: string; until: number } | null = null; private lastEvents: string[] = [];
  private decoys: Decoy[] = []; private decoyId = 1; private toggles = new Map<number, number>();
  private honkOpen = false; private solo = false; private dirty = true; private emptySince = 0; private tm: RoomTimings;

  constructor(readonly code: string, private io: Server, tm: Partial<RoomTimings> = {}) {
    this.tm = { ...DEFAULTS, ...tm };
    this.seed = Math.floor(Math.random() * 2 ** 31);
    this.world = buildWorld(MAPS[0], this.seed);
  }
  get onlineCount() { return this.players.filter(p => p.sock).length; }

  // ───────── Arrivées, départs, reconnexion ─────────
  join(sock: Socket, hello: any): string | null {
    const token = clean(hello?.token, 64), now = Date.now();
    if (token.length < 8) return 'Identifiant invalide : recharge la page.';
    if (this.banned.has(token)) return 'L’hôte t’a retiré de ce salon.';
    let p = this.players.find(q => q.token === token);
    if (p) {
      if (p.sock && p.sock.id !== sock.id) { p.sock.emit('replaced'); p.sock.leave(this.code); }
      p.sock = sock; p.offAt = 0; p.lastMove = now; p.corr++;
    } else {
      if (this.players.length >= this.settings.max) return 'Ce salon est complet.';
      p = { id: this.nextId++, token, sock, name: '', look: { color: 0, hat: 0, face: 0 }, level: 1, offAt: 0, joinedAt: now, role: 'none', firstRole: 'none', alive: false, form: 'blob', hp: 0, wins: 0, hunts: 0, lastHunt: 0,
        x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hist: [], groundY: 0, budget: 1, lastMove: now, corr: 0, cds: {}, koUntil: 0, dashUntil: 0, nextSqueak: 0, reviveAt: 0, foundAt: 0, st: emptyStats(), lastChat: 0, lastEmote: 0, agent: false, spare: false, nextForm: 0 };
      this.players.push(p);
    }
    this.setLook(p, hello);
    if (!this.players.some(q => q.id === this.host)) this.host = p.id;
    sock.join(this.code);
    this.say(`${p.name} ${hello?.back ? 'est de retour' : 'débarque'}.`);
    this.dirty = true;
    sock.emit('state', this.view(p, now));
    if (p.alive && this.phase !== 'lobby') this.correct(p);
    return null;
  }

  leave(sock: Socket, quit: boolean) {
    const p = this.by(sock); if (!p) return;
    sock.leave(this.code);
    p.sock = null; p.offAt = Date.now(); this.dirty = true;
    if (quit || this.phase === 'lobby' && this.tm.grace === 0) this.drop(p);
    else this.say(`${p.name} a perdu la connexion. Sa place est gardée ${this.tm.grace} s.`);
    if (p.id === this.host) this.newHost();
  }
  private drop(p: Player) {
    if (!this.players.includes(p)) return;
    this.players = this.players.filter(q => q !== p);
    this.say(`${p.name} est parti.`); this.dirty = true;
    if (p.id === this.host) this.newHost();
    this.race?.gone(p);
    if (this.phase === 'hide' || this.phase === 'hunt') this.checkEnd(Date.now());
  }
  private newHost() {
    const n = this.players.filter(p => p.sock).sort((a, b) => a.joinedAt - b.joinedAt)[0];
    if (n && n.id !== this.host) { this.host = n.id; this.say(`${n.name} devient l’hôte du salon.`); }
  }
  private by(sock: Socket) { return this.players.find(p => p.sock?.id === sock.id); }
  private setLook(p: Player, d: any) {
    p.name = clean(d?.name, 14) || `Bidule ${p.id}`;
    const base = p.name; for (let n = 2; this.players.some(q => q !== p && q.name === p.name); n++) p.name = `${[...base].slice(0, 12).join('')} ${n}`;
    p.look = { color: clampInt(d?.look?.color, 0, R.COLORS.length - 1), hat: clampInt(d?.look?.hat, 0, R.HATS.length - 1), face: clampInt(d?.look?.face, 0, R.FACES.length - 1) };
    p.level = clampInt(d?.level, 1, 999);
  }

  // ───────── Messages des joueurs ─────────
  handle(sock: Socket, ev: string, d: any) {
    const p = this.by(sock); if (!p) return;
    const now = Date.now(), isHost = p.id === this.host, playing = this.phase === 'hide' || this.phase === 'hunt', race = this.phase === 'race' ? this.race : null;
    switch (ev) {
      case 'look': if (this.phase === 'lobby') { this.setLook(p, d); this.dirty = true; } break;
      case 'settings': if (isHost && this.phase === 'lobby' && d) this.setSettings(d); break;
      case 'start': if (isHost && this.phase === 'lobby') this.start(now); break;
      case 'stop': if (isHost && (playing || race)) { this.say('L’hôte a arrêté la manche.'); this.toLobby(); } break;
      case 'swap': if (this.solo && playing) { this.setRole(p, p.role === 'prop' ? 'hunter' : 'prop', now); this.dirty = true; } break;
      case 'kick': { const t = this.players.find(q => q.id === d); if (isHost && t && t !== p) { this.banned.add(t.token); t.sock?.emit('kicked'); t.sock?.leave(this.code); this.drop(t); } break; }
      case 'chat': this.chat(p, d, now); break;
      case 'emote': if (num(d) && now - p.lastEmote > 900 && (this.phase === 'lobby' || p.alive)) { p.lastEmote = now; this.fxSeen(p, { k: 'emote', id: p.id, n: clampInt(d, 0, R.EMOTES.length - 1) }); } break;
      case 'push': race?.push(p, now); break;
      case 'dive': race?.dive(p); break;
      case 'touch': race?.touch(p, d); break;
      case 'move': if (race) race.move(p, d, now); else if (playing && p.alive) this.move(p, d, now); break;
      case 'shoot': if (this.phase === 'hunt') this.shoot(p, d, now); break;
      case 'transform': if (playing) this.transform(p, d, now); break;
      case 'ability': if (playing) this.ability(p, d, now); break;
      case 'taunt': if (playing && p.role === 'prop' && p.alive && this.ready(p, 'taunt', R.ABILITIES.taunt.cd, now)) { p.st.taunts++; this.squeak(p, now, false); } break;
      case 'interact': this.interact(p, d, now); break;
    }
  }
  private setSettings(d: any) {
    const s = this.settings;
    if (MODES.some(m => m.id === d.mode)) s.mode = d.mode;
    if (MAPS.some(m => m.id === d.map)) s.map = d.map;
    if (R.DURATIONS.includes(d.duration)) s.duration = d.duration;
    if (R.HIDE_TIMES.includes(d.hide)) s.hide = d.hide;
    if (num(d.hunters)) s.hunters = clampInt(d.hunters, 0, 4);
    if (num(d.max)) s.max = Math.max(this.players.length, clampInt(d.max, 2, R.MAX_PLAYERS));
    if (d.game === 'hunt' || d.game === 'race') s.game = d.game;
    if (d.level === 'tour' || LEVELS.some(l => l.id === d.level)) s.level = d.level;
    if (R.RACE_ROUNDS.includes(d.rounds)) s.rounds = d.rounds;
    if (typeof d.survival === 'boolean') s.survival = d.survival;
    if (typeof d.events === 'boolean') s.events = d.events;
    if (typeof d.public === 'boolean') s.public = d.public;
    this.dirty = true;
  }
  private chat(p: Player, d: any, now: number) {
    const text = clean(d, 160);
    if (!text || now - p.lastChat < 400) return;
    p.lastChat = now;
    // En manche, on parle à son camp ; les éliminés n'entendent et ne parlent qu'entre eux (pas de triche).
    const chan = (q: Player) => this.phase === 'lobby' || this.phase === 'end' || this.phase === 'race' ? 'tous' : !q.alive && !q.reviveAt ? 'fantômes' : q.role === 'hunter' ? 'fouineurs' : 'bidules';
    const c = chan(p);
    for (const q of this.players) if (chan(q) === c) q.sock?.emit('chat', { from: p.name, color: p.look.color, text, chan: c });
  }

  // ───────── Déroulé d'une manche ─────────
  private start(now: number) {
    for (const p of [...this.players]) if (!p.sock) this.drop(p);
    if (!this.players.length) return;
    if (this.settings.game === 'race') return this.startRace(now);
    this.mode = modeById(this.settings.mode); this.seed = Math.floor(Math.random() * 2 ** 31);
    this.world = buildWorld(mapById(this.settings.map), this.seed, this.mode.kinds);
    this.decoys = []; this.toggles.clear(); this.event = null; this.lastEvents = []; this.blindUntil = 0;
    this.solo = this.players.length === 1;
    const n = this.players.length;
    const nh = this.solo ? 0 : Math.min(n - 1, this.mode.oneHunter ? 1 : this.settings.hunters || R.autoHunters(n));
    // Rotation équitable : passent Fouineurs ceux qui l'ont été le moins, puis le moins récemment.
    const order = this.players.map(p => ({ p, k: Math.random() })).sort((a, b) => a.p.hunts - b.p.hunts || a.p.lastHunt - b.p.lastHunt || a.k - b.k).map(o => o.p);
    const spawns = [...this.world.map.propSpawns].sort(() => Math.random() - 0.5);
    this.phase = 'hide';
    order.forEach((p, i) => {
      p.st = emptyStats(); p.reviveAt = 0; p.foundAt = 0; p.cds = {}; p.agent = p.spare = false; p.nextForm = now + 3000;
      const role: Role = i < nh ? 'hunter' : 'prop';
      if (role === 'hunter') { p.hunts++; p.lastHunt = now; }
      p.firstRole = role;
      const s = role === 'hunter' ? this.hunterSpot(i) : spawns[i % spawns.length];
      [p.x, p.y, p.z] = s; p.yaw = Math.random() * 6.28;
      this.setRole(p, role, now);
    });
    if (this.mode.agents) { const ps = order.slice(nh).sort(() => Math.random() - 0.5); ps.slice(0, Math.max(1, Math.round(ps.length / 3))).forEach(p => { p.agent = p.spare = true; }); }
    this.endsAt = now + (this.solo ? 0 : this.tm.hide ?? this.settings.hide) * 1000;
    this.dirty = true;
  }
  private startRace(now: number) {
    this.decoys = []; this.toggles.clear(); this.event = null; this.blindUntil = 0; this.solo = this.players.length === 1; this.phase = 'race';
    for (const p of this.players) { p.st = emptyStats(); p.reviveAt = 0; p.koUntil = 0; p.form = 'blob'; p.hp = 0; p.agent = p.spare = false; p.alive = false; }
    this.race = new RaceRun({ players: () => this.players, correct: p => this.correct(p as Player), fx: f => this.fx(f), say: t => this.say(t), changed: () => { this.dirty = true; }, flush: () => { if (this.race) { const n = Date.now(); for (const p of this.players) p.sock?.emit('state', this.view(p, n)); } }, finish: r => { this.io.to(this.code).emit('results', r); this.toLobby(); } }, { ...this.settings }, this.tm.race, this.recent);
    this.race.begin(now); this.dirty = true;
  }
  private hunterSpot(i: number): [number, number, number] { const [x, y, z] = this.world.map.hunterSpawn; return [x + ((i % 4) - 1.5) * 1.3, y, z + Math.floor(i / 4) * 1.3]; }
  private setRole(p: Player, role: Role, now: number) {
    p.role = role; p.form = 'blob'; p.alive = true; p.hp = this.maxHp(p); p.koUntil = 0; p.dashUntil = 0; p.reviveAt = 0; p.hist = []; p.groundY = p.y;
    this.correct(p);
    p.nextSqueak = now + (R.SQUEAK.start + Math.random() * 8) * 1000;
  }
  private maxHp(p: Player) { return p.role === 'hunter' ? 100 : PROPS[p.form]?.hp ?? R.BLOB.hp; }

  tick(now: number) {
    for (const p of [...this.players]) if (!p.sock && now - p.offAt > this.tm.grace * 1000) this.drop(p);
    if (!this.onlineCount) { this.emptySince ||= now; if (now - this.emptySince > this.tm.emptyTtl * 1000) this.dead = true; } else this.emptySince = 0;

    if (this.phase === 'hide' && now >= this.endsAt) {
      this.phase = 'hunt'; this.huntStart = now; this.dirty = true;
      this.endsAt = now + (this.tm.duration ?? (this.solo ? 600 : this.mode.rush?.start ?? this.settings.duration)) * 1000;
      this.nextEvent = now + 14_000 / this.tm.speed; this.nextWave = now + ((this.mode.waves?.seek ?? 0) * 1000) / this.tm.speed;
      for (const p of this.players) p.nextSqueak = now + (R.SQUEAK.start * (0.7 + Math.random() * 0.5)) * 1000;
      if (!this.solo) this.say('Les Fouineurs sont lâchés !');
    } else if (this.phase === 'hunt') this.hunt(now);
    else if (this.phase === 'race') this.race?.tick(now);
    else if (this.phase === 'end' && now >= this.endsAt) this.toLobby();
    if (this.mode.roulette && (this.phase === 'hide' || this.phase === 'hunt')) for (const p of this.players) if (p.role === 'prop' && p.alive && now >= p.nextForm) this.spin(p, now);
    if (this.event && now >= this.event.until) this.endEvent();

    if (this.phase !== 'lobby') this.snapshots(now);
    if (this.dirty) { this.dirty = false; for (const p of this.players) p.sock?.emit('state', this.view(p, now)); }
  }

  private hunt(now: number) {
    const un = this.unlocked(now); if (un !== this.honkOpen) { this.honkOpen = un; this.dirty = true; }
    const left = (this.endsAt - now) / 1000;
    for (const p of this.players) {
      if (p.role === 'prop' && p.alive) {
        p.st.survived = (now - this.huntStart) / 1000;
        if (!this.solo && now >= p.nextSqueak) this.squeak(p, now, left < R.SQUEAK.final);
      }
      if (p.koUntil && now >= p.koUntil) { p.koUntil = 0; p.hp = 100; this.dirty = true; }
      if (p.reviveAt && now >= p.reviveAt) { this.setRole(p, 'hunter', now); p.cds.shoot = now + 1000; this.say(`${p.name} a rejoint les Fouineurs.`); this.dirty = true; }
    }
    if (this.mode.waves && !this.solo && now >= this.nextWave && left > 12) {
      this.blindUntil = now + this.mode.waves.blind * 1000; this.nextWave = this.blindUntil + this.mode.waves.seek * 1000; this.dirty = true;
      this.say('Les Fouineurs ferment les yeux. On bouge !');
    }
    if (this.blindUntil && now >= this.blindUntil) { this.blindUntil = 0; this.dirty = true; }
    if ((this.mode.events || this.settings.events) && now >= this.nextEvent && left > 8) this.startEvent(now);
    this.checkEnd(now);
  }
  private squeak(p: Player, now: number, show: boolean) {
    const k = Math.min(1, Math.max(0, (now - this.huntStart) / Math.max(1, this.endsAt - this.huntStart)));
    p.nextSqueak = now + (R.SQUEAK.start + (R.SQUEAK.end - R.SQUEAK.start) * k) * (0.85 + Math.random() * 0.3) * 1000;
    this.fxSeen(p, { k: 'squeak', id: p.id, n: Math.floor(Math.random() * 8), x: r3(p.x), y: r3(p.y), z: r3(p.z), show });
  }
  private startEvent(now: number) {
    const pool = EVENTS.filter(e => !this.lastEvents.includes(e.id)), e = pool[Math.floor(Math.random() * pool.length)];
    this.lastEvents = [e.id, ...this.lastEvents].slice(0, 4);
    this.event = { id: e.id, until: now + e.dur * 1000 }; this.nextEvent = this.event.until + 8000 + Math.random() * 5000; this.dirty = true;
    this.fx({ k: 'event', id: e.id });
    if (e.id === 'alarm') for (const p of this.players) if (p.role === 'prop' && p.alive) this.squeak(p, now, true);
  }
  private endEvent() {
    const tiny = eventById(this.event?.id)?.hunterScale; this.event = null; this.dirty = true;
    if (tiny) for (const p of this.players) if (p.role === 'hunter' && p.alive) this.refit(p); // ne pas regrandir dans un mur
  }
  private checkEnd(now: number) {
    if (this.solo) { if (this.phase === 'hunt' && now >= this.endsAt) this.toLobby(); return; }
    const props = this.players.filter(p => p.role === 'prop' && p.alive), hunters = this.players.filter(p => p.role === 'hunter' || p.reviveAt);
    if (!props.length) return this.finish('hunters', now);
    if (!hunters.length) return this.finish('props', now);
    if (this.phase !== 'hunt') return;
    if (this.mode.infect && props.length === 1 && this.players.filter(p => p.firstRole === 'prop').length > 1) return this.finish('props', now);
    if (now >= this.endsAt) this.finish('props', now);
  }
  private finish(w: 'props' | 'hunters', now: number) {
    if (this.phase === 'end') return;
    this.phase = 'end'; this.endsAt = now + this.tm.end * 1000; this.event = null; this.blindUntil = 0; this.dirty = true;
    const rows = this.players.filter(p => p.firstRole !== 'none'), aw = awards(rows.map(p => ({ id: p.id, role: p.firstRole, st: p.st })));
    const last = rows.filter(p => p.role === 'prop' && p.alive);
    const res: Results = {
      winner: w, mode: this.mode.name,
      title: w === 'hunters' ? 'Maison rangée !' : this.mode.infect && last.length === 1 ? `${last[0].name}, dernier Bidule debout !` : 'Introuvables !',
      rows: rows.map(p => {
        // En Infection, les Bidules trouvés ont perdu : seuls les survivants (ou le premier Fouineur) gagnent.
        const won = this.mode.infect ? (w === 'props' ? p.role === 'prop' && p.alive : p.firstRole === 'hunter') : (p.firstRole === 'prop') === (w === 'props');
        if (won) p.wins++;
        const xp = Math.round(20 + (won ? 50 : 0) + p.st.finds * 25 + Math.min(90, p.st.survived * 0.35) + Math.min(40, p.st.taunts * 8) + Math.min(30, p.st.dmg * 0.1));
        return { id: p.id, name: p.name, look: p.look, role: p.firstRole, won, survived: Math.round(p.st.survived), finds: p.st.finds, shots: p.st.shots, missed: p.st.missed, transforms: p.st.transforms, taunts: p.st.taunts, dist: Math.round(p.st.dist), xp, award: aw.get(p.id) ?? '' };
      }).sort((a, b) => Number(b.won) - Number(a.won) || b.xp - a.xp),
    };
    this.io.to(this.code).emit('results', res);
  }
  private toLobby() {
    this.phase = 'lobby'; this.race = null; this.event = null; this.decoys = []; this.blindUntil = 0; this.solo = false; this.dirty = true;
    for (const p of this.players) { p.role = p.firstRole = 'none'; p.alive = false; p.reviveAt = 0; p.koUntil = 0; }
  }

  // ───────── Déplacements (vérifiés) ─────────
  private dims(p: Player) {
    if (p.role === 'hunter') { const s = eventById(this.event?.id)?.hunterScale ?? 1; return { r: R.HUNTER.r * s, h: R.HUNTER.h * s }; }
    const d = PROPS[p.form]; return d ? { r: d.r, h: d.h } : { r: R.BLOB.r, h: R.BLOB.h };
  }
  private frozen(p: Player, now: number) { return p.role === 'hunter' && (this.phase === 'hide' || now < this.blindUntil || now < p.koUntil); }

  private move(p: Player, d: any, now: number) {
    // d = [x, y, z, yaw, pitch, n] ; n = numéro de correction acquitté
    if (!Array.isArray(d) || d.length < 6 || !d.every(num) || d[5] !== p.corr) return;
    const oy = p.yaw, [x, y, z, yaw, pitch] = d as number[], dt = Math.min(0.5, (now - p.lastMove) / 1000), ev = eventById(this.event?.id);
    p.lastMove = now; p.yaw = yaw % (Math.PI * 2); p.pitch = Math.max(-1.6, Math.min(1.6, pitch));
    const base = p.role === 'hunter' ? R.SPEED.hunter * (ev?.hunterSpeed ?? 1) : R.SPEED.prop * 1.6 * (now < p.dashUntil + 400 ? R.ABILITIES.dash.mult : 1);
    p.budget = Math.min(base * 0.7, p.budget + base * 1.15 * dt);
    const dist = Math.hypot(x - p.x, z - p.z), dm = this.dims(p), h = dm.h, r = p.role === 'hunter' ? Math.min(dm.r, 0.28) : dm.r, b = this.world.map.bounds; // Fouineur : marge, il peut changer de taille en route
    const grav = ev?.gravity ?? (this.event ? 1 : 0.6); // tolérance juste après la gravité lunaire
    const bad = dist > p.budget || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || y < -0.2
      || y > p.groundY + (12.5 ** 2) / (2 * R.GRAVITY * grav) + 1 // 12,5 = vitesse maximale d'un rebond (lit, trampoline)
      || (this.frozen(p, now) && dist > 0.6)
      || !fits(this.world.boxes, x, y + 0.06, z, Math.max(0.05, r - 0.07), h - 0.12);
    const big = PROPS[p.form], over = p.role === 'prop' && big?.hit ? overflow(big, p.yaw, b, x, z) : 0;
    if (bad || over > 0.3 && over > overflow(big, oy, b, p.x, p.z) + 0.01) return this.correct(p);
    p.budget -= dist; p.st.dist += dist;
    if (dist < 0.02 && this.phase === 'hunt') p.st.still += dt;
    p.x = x; p.y = y; p.z = z;
    if (this.world.boxes.some(q => hits(q, x, y - 0.12, z, r, 0.2))) p.groundY = y;
  }
  /** Remet le joueur à la position connue du serveur (soft : le client peut garder la sienne si elle est toute proche). */
  private correct(p: Player, soft = false) { p.corr++; p.budget = soft ? 4 : 1; p.lastMove = Date.now(); p.sock?.emit('pos', [r3(p.x), r3(p.y), r3(p.z), p.corr, soft]); }
  private refit(p: Player) { const { r, h } = this.dims(p), s = unstick(this.world.boxes, p.x, p.y, p.z, r, h); if (s && (s.x !== p.x || s.z !== p.z || s.y !== p.y)) { Object.assign(p, s); this.correct(p); } }

  // ───────── Bidules ─────────
  private ready(p: Player, key: string, cd: number, now: number) { if ((p.cds[key] ?? 0) > now + 60) return false; p.cds[key] = now + cd * 1000; this.dirty = true; return true; }

  private transform(p: Player, i: any, now: number) {
    const it = typeof i === 'string' ? this.world.map.items.find(q => q.id === i) : undefined, d = it ? { type: it.id, x: it.x, y: it.y, z: it.z } : this.world.decor[i as number];
    if (p.role !== 'prop' || !p.alive || !d || d.type === p.form || this.mode.roulette) return;
    const def = PROPS[d.type], me = this.dims(p);
    if (it) {
      if (this.mode.kinds) return;
      const b = it.box, gap = (v: number, lo: number, hi: number) => Math.max(lo - v, 0, v - hi); // distance au meuble, pas à son centre
      if (Math.hypot(gap(p.x, b.x0, b.x1), gap(p.y + me.h / 2, b.y0, b.y1), gap(p.z, b.z0, b.z1)) > R.TRANSFORM.bigRange + me.r + 1) return;
    } else if (Math.hypot(d.x - p.x, d.y + def.h / 2 - p.y - me.h / 2, d.z - p.z) > R.TRANSFORM.range + def.r + me.r + 1) return;
    if ((p.cds.transform ?? 0) > now + 60) return;
    const spot = this.spot(p, d.type);
    if (!spot) return void p.sock?.emit('fx', { k: 'info', text: 'Pas la place ici, recule un peu.' } satisfies Fx);
    this.ready(p, 'transform', R.TRANSFORM.cooldown, now);
    this.become(p, d.type, spot);
  }
  private spot(p: Player, type: string) {
    const d = PROPS[type], m = this.world.map;
    return d.hit ? placeBig(d, this.world.boxes, m.solids.filter((_, i) => m.itemOf[i] < 0), m.bounds, p.x, p.y, p.z) : unstick(this.world.boxes, p.x, p.y, p.z, d.r, d.h);
  }
  private become(p: Player, type: string, spot: { x: number; y: number; z: number }) {
    const ratio = p.hp / this.maxHp(p);
    if (PROPS[type].hit && !PROPS[p.form]?.hit) p.yaw = 0;
    p.form = type; p.hp = Math.max(1, Math.round(ratio * PROPS[type].hp)); p.st.transforms++; this.dirty = true;
    const still = Math.hypot(spot.x - p.x, spot.y - p.y, spot.z - p.z) < (PROPS[type].hit ? 0.05 : 1.5); // à peine décalé : le joueur garde sa course et se dégage lui-même, sans à-coup malgré la latence
    Object.assign(p, spot); this.correct(p, still);
    this.fxSeen(p, { k: 'form', id: p.id, type });
  }
  /** Mode Roulette : forme imposée, parmi les objets présents sur la carte et qui tiennent à cet endroit. */
  private spin(p: Player, now: number) {
    p.nextForm = now + this.mode.roulette! * 1000; this.dirty = true;
    const giant = Math.random() < 0.3 ? this.world.map.items.map(q => q.id) : [];
    const types = giant.length ? giant.sort(() => Math.random() - 0.5) : [...new Set(this.world.decor.map(d => d.type))].filter(t => t !== p.form).sort(() => Math.random() - 0.5);
    for (const t of types) { const spot = this.spot(p, t); if (spot) return this.become(p, t, spot); }
  }
  private ability(p: Player, name: any, now: number) {
    if (!p.alive || this.frozen(p, now)) return;
    const A = R.ABILITIES;
    if (p.role === 'prop') {
      if (name === 'dash' && this.ready(p, 'dash', A.dash.cd, now)) { p.dashUntil = now + A.dash.dur * 1000; this.fxSeen(p, { k: 'dash', id: p.id }); }
      if (name === 'decoy' && PROPS[p.form] && this.ready(p, 'decoy', p.agent ? A.agentDecoy.cd : A.decoy.cd, now)) {
        // on le traverse, seuls les tirs le touchent
        const mine = this.decoys.filter(d => d.owner === p.id), max = p.agent ? A.agentDecoy.max : 1;
        if (mine.length >= max) this.decoys = this.decoys.filter(d => d !== mine[0]);
        this.decoys.push({ id: this.decoyId++, owner: p.id, type: p.form, x: r3(p.x), y: r3(p.groundY), z: r3(p.z), yaw: r3(p.yaw) });
      }
    } else if (this.phase === 'hunt') {
      if (name === 'sonar' && this.ready(p, 'sonar', A.sonar.cd, now)) {
        const near = this.players.filter(q => q.role === 'prop' && q.alive).map(q => ({ id: q.id, d: Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) })).sort((a, b) => a.d - b.d)[0];
        if (near) p.sock?.emit('fx', { k: 'sonar', heat: near.d < 6 ? 3 : near.d < 12 ? 2 : near.d < 25 ? 1 : 0, id: near.d < 25 ? near.id : 0 } satisfies Fx);
      }
      if (name === 'honk' && this.unlocked(now) && this.ready(p, 'honk', A.honk.cd, now)) {
        this.fx({ k: 'honk', id: p.id, x: r3(p.x), y: r3(p.y), z: r3(p.z) });
        const near = this.players.filter(q => q.role === 'prop' && q.alive && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < A.honk.radius);
        if (near.length) for (const q of this.players) if (q.role === 'hunter') q.sock?.emit('fx', { k: 'reveal', ids: near.map(n => n.id) } satisfies Fx);
        for (const q of near) { this.squeak(q, now, false); q.sock?.emit('fx', { k: 'hop' } satisfies Fx); }
      }
    }
  }
  private unlocked(now: number) { return this.phase === 'hunt' && now - this.huntStart > (R.ABILITIES.honk.unlock * 1000) / this.tm.speed; }
  private interact(p: Player, i: any, now: number) {
    const it = this.world.map.interacts[i as number];
    if (!it || this.phase === 'lobby' || !p.alive || this.frozen(p, now) || Math.hypot(it.x - p.x, it.y - p.y - 0.8, it.z - p.z) > 5.5 || !this.ready(p, 'use', 0.6, now)) return;
    const on = !this.toggles.has(i);
    if (on) this.toggles.set(i, now + 20_000); else this.toggles.delete(i);
    this.fx({ k: 'toggle', i, on }); this.dirty = true;
  }

  // ───────── Tirs ─────────
  private shoot(p: Player, d: any, now: number) {
    // d = [dx, dy, dz, t] : direction depuis l'œil, t = instant serveur affiché chez le tireur (compensation de latence)
    if (p.role !== 'hunter' || !p.alive || this.frozen(p, now) || !Array.isArray(d) || d.length < 4 || !d.every(num)) return;
    if ((p.cds.shoot ?? 0) > now + 60) return;
    const L = Math.hypot(d[0], d[1], d[2]); if (L < 0.01) return;
    p.cds.shoot = now + R.SHOT.cooldown * 1000; p.st.shots++;
    const s = eventById(this.event?.id)?.hunterScale ?? 1, o = [p.x, p.y + R.HUNTER.eye * s, p.z], v = [d[0] / L, d[1] / L, d[2] / L];
    const at = Math.max(now - 450, Math.min(now, d[3]));
    const w = castWorld(this.world, o[0], o[1], o[2], v[0], v[1], v[2], R.SHOT.range);
    let t = w.t, who: Player | null = null, dec: Decoy | null = null;
    for (const q of this.players) {
      if (q.role !== 'prop' || !q.alive) continue;
      const h = this.rewind(q, at), dm = this.dims(q), k = rayForm(PROPS[q.form] ?? dm, h[0], h[1], h[2], q.yaw, o[0], o[1], o[2], v[0], v[1], v[2], 0.05);
      if (k < t + 0.05) { t = Math.min(t, k); who = q; }
    }
    for (const q of this.decoys) { const k = rayForm(PROPS[q.type], q.x, q.y, q.z, q.yaw, o[0], o[1], o[2], v[0], v[1], v[2]); if (k < t) { t = k; who = null; dec = q; } }
    const hit = who ? 'player' : dec ? 'decoy' : w.kind === 'decor' ? 'decor' : 'none';
    this.fx({ k: 'shot', id: p.id, to: [r3(o[0] + v[0] * t), r3(o[1] + v[1] * t), r3(o[2] + v[2] * t)], hit });
    if (who) {
      who.hp -= R.SHOT.damage; p.st.dmg += R.SHOT.damage; p.hp = Math.min(100, p.hp + R.SHOT.hitRefund);
      if (who.hp <= 0) this.found(who, p, now); else this.fx({ k: 'hurt', id: who.id });
    } else if (hit === 'decor' || hit === 'decoy') {
      p.st.missed++; p.hp -= R.SHOT.missCost * (dec ? 2 : 1);
      if (dec) { p.st.decoys++; this.decoys = this.decoys.filter(q => q !== dec); this.fx({ k: 'decoy', x: dec.x, y: dec.y, z: dec.z }); this.say(`${p.name} a ventousé un leurre. La honte.`); }
      if (p.hp <= 0) { p.hp = 0; p.koUntil = now + R.KO_TIME * 1000; p.st.ko++; this.fx({ k: 'ko', id: p.id }); this.say(`${p.name} s’est évanoui à force de taper sur les meubles.`); }
    }
    this.dirty = true;
  }
  private rewind(p: Player, at: number): [number, number, number] {
    const H = p.hist;
    for (let i = H.length - 1; i > 0; i--) if (H[i - 1][0] <= at) {
      const a = H[i - 1], b = H[i], k = Math.min(1, Math.max(0, (at - a[0]) / Math.max(1, b[0] - a[0])));
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
    return [p.x, p.y, p.z];
  }
  private found(q: Player, by: Player, now: number) {
    if (q.spare) { // fausse mort de l'agent double : il réapparaît loin des Fouineurs
      q.spare = false; this.fx({ k: 'vanish', id: q.id, x: r3(q.x), y: r3(q.y), z: r3(q.z) });
      const hs = this.players.filter(h => h.role === 'hunter'), far = (s: number[]) => Math.min(...hs.map(h => Math.hypot(h.x - s[0], h.z - s[2])));
      [q.x, q.y, q.z] = [...this.world.map.propSpawns].sort((a, b) => far(b) - far(a))[0];
      q.form = 'blob'; q.hp = this.maxHp(q); q.hist = []; q.groundY = q.y; q.cds.transform = 0; q.nextSqueak = now + 15_000; this.correct(q); this.dirty = true;
      return this.say('Raté ! C’était un agent double, il s’est éclipsé.');
    }
    q.hp = 0; q.alive = false; q.foundAt = now; by.st.finds++;
    this.fx({ k: 'found', id: q.id, by: by.id, text: foundText(q.name, by.name, q.form), x: r3(q.x), y: r3(q.y), z: r3(q.z) });
    if (this.mode.rush && this.players.some(p => p.role === 'prop' && p.alive)) { this.endsAt += this.mode.rush.bonus * 1000; this.fx({ k: 'bonus', s: this.mode.rush.bonus }); this.dirty = true; }
    if (this.mode.infect) q.reviveAt = now + 3000;
    this.checkEnd(now);
  }

  // ───────── Diffusion ─────────
  private fx(f: Fx) { this.io.to(this.code).emit('fx', f); }
  private say(text: string) { this.io.to(this.code).emit('fx', { k: 'info', text } satisfies Fx); }
  /** Les Fouineurs aveuglés ne reçoivent RIEN sur les Bidules : pas de triche possible en lisant le réseau pendant la cachette. */
  private blindTo(viewer: Player) { return viewer.role === 'hunter' && (this.phase === 'hide' || Date.now() < this.blindUntil); }
  private fxSeen(src: Player, f: Fx) { for (const q of this.players) if (!(src.role === 'prop' && this.blindTo(q))) q.sock?.emit('fx', f); }

  private snapshots(now: number) {
    const all: SnapRow[] = [], noProps: SnapRow[] = [];
    for (const p of this.players) {
      if (!p.alive) continue;
      p.hist.push([now, p.x, p.y, p.z]); if (p.hist.length > 24) p.hist.shift();
      const row: SnapRow = [p.id, r3(p.x), r3(p.y), r3(p.z), r3(p.yaw), r3(p.pitch)];
      all.push(row); if (p.role !== 'prop') noProps.push(row);
    }
    for (const p of this.players) p.sock?.volatile.emit('snap', { t: now, p: this.blindTo(p) ? noProps : all });
  }

  private view(p: Player, now: number): RoomView {
    const blind = this.blindTo(p);
    for (const [i, t] of this.toggles) if (now > t) this.toggles.delete(i);
    return {
      code: this.code, host: this.host, you: p.id, phase: this.phase, settings: this.settings, seed: this.seed, now, endsAt: this.endsAt, blindUntil: this.blindUntil, event: this.event, solo: this.solo,
      players: this.players.map(q => ({ id: q.id, name: q.name, look: q.look, level: q.level, role: q.reviveAt ? 'hunter' : q.role, alive: q.alive, ko: now < q.koUntil, form: blind && q.role === 'prop' ? 'blob' : q.form, online: !!q.sock, wins: q.wins })),
      decoys: blind ? [] : this.decoys.map(({ id, type, x, y, z, yaw }) => ({ id, type, x, y, z, yaw })),
      me: { hp: p.hp, max: this.maxHp(p), cds: p.cds, koUntil: p.koUntil, dashUntil: p.dashUntil, unlocked: this.unlocked(now), agent: p.agent, spare: p.spare, nextForm: this.mode.roulette ? p.nextForm : 0 },
      toggles: [...this.toggles.keys()], race: this.race?.view() ?? null,
    };
  }
}
