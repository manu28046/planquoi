// Tests de bout en bout : un vrai serveur et de vrais clients Socket.IO, un par joueur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { io, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';
import { createGameServer } from '../server/app.ts';
import { buildWorld, type World } from '../shared/world.ts';
import { modeById } from '../shared/modes.ts';
import { mapById, MAPS } from '../shared/maps/index.ts';
import { PROPS } from '../shared/props.ts';
import { HUNTER, PROTOCOL } from '../shared/rules.ts';
import type { Ack, Fx, Results, RoomView, Snap } from '../shared/protocol.ts';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
async function until(f: () => unknown, what: string, ms = 4000) { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('délai dépassé : ' + what); await sleep(15); } }

class Bot {
  s!: Socket; st!: RoomView; snap?: Snap; fx: Fx[] = []; chat: any[] = []; res?: Results; pos = [0, 0, 0]; n = 0; corrections = 0;
  constructor(readonly url: string, readonly name: string, readonly token = 'jeton-' + Math.random().toString(36).slice(2)) { this.open(); }
  open() {
    this.s = io(this.url, { transports: ['websocket'], forceNew: true, reconnection: false });
    this.s.on('state', v => this.st = v); this.s.on('snap', v => this.snap = v); this.s.on('fx', v => this.fx.push(v)); this.s.on('chat', v => this.chat.push(v)); this.s.on('results', v => this.res = v);
    this.s.on('pos', ([x, y, z, n]) => { this.pos = [x, y, z]; this.n = n; this.corrections++; });
  }
  call(ev: string, extra = {}): Promise<Ack> { return new Promise(r => this.s.emit(ev, { v: PROTOCOL, token: this.token, name: this.name, look: { color: 1, hat: 0, face: 0 }, level: 1, ...extra }, r)); }
  get me() { return this.st.players.find(p => p.id === this.st.you)!; }
  move(x: number, y: number, z: number) { this.pos = [x, y, z]; this.s.emit('move', [x, y, z, 0, 0, this.n]); }
  shootAt(x: number, y: number, z: number) { this.s.emit('shoot', [x - this.pos[0], y - this.pos[1] - HUNTER.eye, z - this.pos[2], Date.now()]); }
}
async function setup(t: any, n: number, timings = {}, settings = {}) {
  const srv = createGameServer({ timings: { hide: 0.5, duration: 30, end: 0.3, grace: 2, ...timings } });
  await new Promise<void>(r => srv.listen(0, r));
  const url = `http://localhost:${(srv.address() as AddressInfo).port}`;
  const bots = Array.from({ length: n }, (_, i) => new Bot(url, 'Joueur ' + (i + 1)));
  t.after(() => { bots.forEach(b => b.s.close()); srv.closeAllConnections(); srv.close(); });
  const code = (await bots[0].call('create')).code!;
  for (const b of bots.slice(1)) assert.ok((await b.call('join', { code: code.toLowerCase() })).ok);
  bots[0].s.emit('settings', { hunters: 1, ...settings });
  await until(() => bots.every(b => b.st?.players.length === n), 'tous dans le salon');
  return { url, bots, code };
}
async function begin(bots: Bot[]) {
  bots.forEach(b => { b.fx = []; b.res = undefined; });
  bots[0].s.emit('start');
  await until(() => bots.every(b => b.st.phase === 'hide' && b.n > 0), 'phase de cachette');
  return { hunters: bots.filter(b => b.me.role === 'hunter'), props: bots.filter(b => b.me.role === 'prop') };
}
const hunting = (b: Bot[]) => until(() => b.every(x => x.st.phase === 'hunt'), 'chasse');
/** Amène un bot près d'un point en lignes droites, sans collision à gérer : on téléporte par petits pas valides. */
const world = (b: Bot): World => buildWorld(mapById(b.st.settings.map), b.st.seed, modeById(b.st.settings.mode).kinds);

test('salon : 12 joueurs entrent, le 13e est refusé, codes invalides refusés', async t => {
  const { url, bots, code } = await setup(t, 12, {}, { hunters: 0 });
  const extra = new Bot(url, 'Trop tard'); bots.push(extra);
  assert.deepEqual(await extra.call('join', { code }), { ok: false, error: 'Ce salon est complet.' });
  assert.equal((await extra.call('join', { code: 'ZZZZ' })).ok, false);
  assert.equal((await extra.call('create', { v: -1 })).ok, false);
  const { hunters, props } = await begin(bots.slice(0, 12));
  assert.equal(hunters.length, 4); assert.equal(props.length, 8);
});

test('cachette : les Fouineurs ne reçoivent aucune position ni forme de Bidule', async t => {
  const { bots } = await setup(t, 5, { hide: 1.2 });
  const { hunters: [h], props } = await begin(bots);
  const w = world(props[0]);
  // un Bidule se transforme pendant la cachette
  const p = props.find(b => w.decor.some(d => near(b, d)));
  if (p) { p.s.emit('transform', w.decor.findIndex(d => near(p, d))); await until(() => p.me.form !== 'blob', 'transformation'); }
  await sleep(200);
  assert.equal(h.snap!.p.length, 1);
  assert.equal(props[0].snap!.p.length, 5);
  assert.ok(h.st.players.every(x => x.form === 'blob'));
  assert.ok(!h.fx.some(f => f.k === 'form'));
  await hunting(bots); await sleep(120);
  assert.equal(h.snap!.p.length, 5);
});
const near = (b: Bot, d: { type: string; x: number; y: number; z: number }) => Math.hypot(d.x - b.pos[0], d.y - b.pos[1], d.z - b.pos[2]) < 3.5;

test('déplacement : mouvement normal accepté et diffusé, téléportation et traversée de mur refusées', async t => {
  const { bots } = await setup(t, 5);
  const { props } = await begin(bots); const p = props[0], other = props[1];
  const c0 = p.corrections, [x, y, z] = p.pos;
  const { fits } = await import('../shared/physics.ts'), W = world(p); // direction libre : un objet peut se trouver à côté du départ
  const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => Array.from({ length: 11 }, (_, i) => i * 0.1).every(k => fits(W.boxes, x + a * k, y + 0.05, z + b * k, 0.44, 1.1)))!;
  for (let i = 1; i <= 8; i++) { p.move(x + dir[0] * 0.12 * i, y, z + dir[1] * 0.12 * i); await sleep(45); }
  await sleep(120);
  const row = other.snap!.p.find(r => r[0] === p.st.you)!;
  assert.equal(p.corrections, c0);
  assert.ok(Math.hypot(row[1] - (x + dir[0] * 0.96), row[3] - (z + dir[1] * 0.96)) < 0.01);
  p.move(x + 15, y, z); await until(() => p.corrections === c0 + 1, 'correction téléportation');
  assert.ok(Math.hypot(p.pos[0] - (x + dir[0] * 0.96), p.pos[2] - (z + dir[1] * 0.96)) < 0.01);
  p.move(p.pos[0], -0.8, p.pos[2]); await until(() => p.corrections === c0 + 2, 'correction sous le sol');
  p.move(p.pos[0], 9, p.pos[2]); await until(() => p.corrections === c0 + 3, 'correction vol');
});

test('hors carte : impossible de passer au-dessus des murs ou au-delà de la clôture', async t => {
  const { bots } = await setup(t, 2); const { props: [p] } = await begin(bots);
  for (const [x, y, z] of [[p.pos[0], 12, 10], [-40.5, 0, 0], [0, 0, 37]]) { const c = p.corrections; p.move(x, y, z); await until(() => p.corrections > c, 'refusé'); }
});

test('tirs : un Bidule trouvé est éliminé, la manche se termine, l’XP et les résultats arrivent', async t => {
  const { bots } = await setup(t, 5, { duration: 60, hide: 0.2 });
  // mini-salle d'essai : on place le Fouineur en vue d'un Bidule grâce à un long trajet dans le jardin
  const { hunters: [h], props } = await begin(bots);
  await hunting(bots);
  for (const p of props) await walk(p, [[3, 17 + props.indexOf(p) * 0.5]]);
  for (const p of props) {
    for (let i = 0; i < 12 && p.me.alive; i++) { h.shootAt(p.pos[0], p.pos[1] + 0.5, p.pos[2]); await sleep(400); }
    assert.equal(p.me.alive, false, 'Bidule trouvé');
  }
  await until(() => bots.every(b => b.res), 'résultats');
  assert.equal(h.res!.winner, 'hunters');
  const row = h.res!.rows.find(r => r.id === h.st.you)!;
  assert.equal(row.finds, 4); assert.ok(row.won && row.xp > 100 && row.award.length > 3);
  assert.equal(h.fx.filter(f => f.k === 'found').length, 4);
  await until(() => bots.every(b => b.st.phase === 'lobby'), 'retour au salon');
  const again = await begin(bots); // rejouer + rotation des rôles
  assert.notEqual(again.hunters[0], h);
});

test('taper sur le décor coûte de l’énergie puis assomme', async t => {
  const { bots } = await setup(t, 2, { hide: 0.2 });
  const { hunters: [h] } = await begin(bots); await hunting(bots);
  const w = world(h), eye = [h.pos[0], h.pos[1] + HUNTER.eye, h.pos[2]];
  const { castWorld } = await import('../shared/world.ts');
  const tgt = w.decor.find((d, i) => { const v = [d.x - eye[0], d.y + PROPS[d.type].h / 2 - eye[1], d.z - eye[2]], L = Math.hypot(...v); const c = castWorld(w, eye[0], eye[1], eye[2], v[0] / L, v[1] / L, v[2] / L, 70); return c.kind === 'decor' && c.index === i; })!;
  for (let i = 0; i < 24 && !h.me.ko; i++) { h.shootAt(tgt.x, tgt.y + PROPS[tgt.type].h / 2, tgt.z); await sleep(400); }
  assert.ok(h.me.ko && h.fx.some(f => f.k === 'ko'));
});

test('fin du chrono : les Bidules gagnent', async t => {
  const { bots } = await setup(t, 5, { duration: 0.6, hide: 0.2 });
  await begin(bots); await until(() => bots.every(b => b.res), 'résultats');
  assert.equal(bots[0].res!.winner, 'props');
});

test('infection : le Bidule trouvé devient Fouineur, le dernier gagne', async t => {
  const { bots } = await setup(t, 3, { hide: 0.2, duration: 60 }, { mode: 'infection' });
  const { hunters: [h], props } = await begin(bots); await hunting(bots);
  await until(() => props[0].st.phase === 'hunt', 'chasse');
  await walk(props[0], [[3, 17]]);
  for (let i = 0; i < 6 && props[0].me.alive; i++) { h.shootAt(props[0].pos[0], 0.5, props[0].pos[2]); await sleep(400); }
  await until(() => bots.every(b => b.res), 'résultats');
  assert.equal(h.res!.winner, 'props');
  assert.deepEqual(h.res!.rows.filter(r => r.won).map(r => r.id), [props[1].st.you]);
});

test('reconnexion : on retrouve sa place, son rôle et sa position ; sinon on est retiré', async t => {
  const { bots, code } = await setup(t, 5, { duration: 60, hide: 0.2, grace: 1.2 });
  const { props } = await begin(bots); await hunting(bots);
  const p = props[0], id = p.st.you, pos = [...p.pos];
  p.s.disconnect();
  await until(() => props[1].st.players.find(q => q.id === id)?.online === false, 'déconnexion vue');
  p.open(); assert.ok((await p.call('join', { code, back: true })).ok);
  await until(() => p.st.you === id && p.st.phase === 'hunt', 'retour');
  assert.equal(p.me.role, 'prop'); assert.ok(p.me.alive); assert.deepEqual(p.pos, pos);
  p.s.disconnect();
  await until(() => !props[1].st.players.some(q => q.id === id), 'retiré après le délai', 3000);
});

test('cache-cache : pendant les vagues, les Fouineurs sont aveuglés et figés', async t => {
  const { bots } = await setup(t, 3, { hide: 0.2, duration: 60, speed: 35 }, { mode: 'waves' });
  const { hunters: [h], props } = await begin(bots); await hunting(bots);
  await until(() => h.st.blindUntil > Date.now(), 'yeux bandés'); await sleep(150);
  assert.equal(h.snap!.p.length, 1); assert.equal(props[0].snap!.p.length, 3);
  h.move(h.pos[0] + 0.3, 0, h.pos[2]); await sleep(60); const c = h.corrections; h.move(h.pos[0] + 1, 0, h.pos[2]); await until(() => h.corrections > c, 'Fouineur figé');
  await until(() => h.snap!.p.length === 3, 'recherche reprend', 12000);
});

test('chaos : un événement se déclenche chez tout le monde puis s’arrête', async t => {
  const { bots } = await setup(t, 5, { hide: 0.2, duration: 60, speed: 20 }, { mode: 'chaos' });
  await begin(bots); await until(() => bots.every(b => b.st.event), 'événement');
  assert.equal(new Set(bots.map(b => b.st.event!.id)).size, 1);
  await until(() => bots.every(b => !b.st.event), 'fin de l’événement', 18000);
});

test('capacités : leurre, turbo, provocation, flair, klaxon et temps de recharge', async t => {
  const { bots } = await setup(t, 3, { hide: 0.2, duration: 60, speed: 40 });
  const { hunters: [h], props } = await begin(bots); await hunting(bots); const p = props[0], w = world(p);
  p.s.emit('ability', 'decoy'); await sleep(100); assert.equal(p.st.decoys.length, 0, 'pas de leurre sans déguisement');
  const c = w.decor.map((d, i) => ({ d, i })).sort((a, b) => Math.hypot(a.d.x - p.pos[0], a.d.z - p.pos[2]) + a.d.y * 9 - Math.hypot(b.d.x - p.pos[0], b.d.z - p.pos[2]) - b.d.y * 9)[0];
  if (!near(p, c.d)) { const a = Math.atan2(p.pos[2] - c.d.z, p.pos[0] - c.d.x); for (const o of [0, 0.5, -0.5, 1, -1, 2, -2, 3]) { try { await walk(p, [[c.d.x + Math.cos(a + o) * 2.2, c.d.z + Math.sin(a + o) * 2.2]]); break; } catch { /* angle suivant */ } } }
  p.s.emit('transform', c.i); await until(() => p.me.form === c.d.type, 'transformation');
  p.s.emit('ability', 'decoy'); await until(() => h.st.decoys.length === 1, 'leurre visible'); assert.equal(h.st.decoys[0].type, c.d.type);
  p.s.emit('ability', 'dash'); p.s.emit('ability', 'dash'); p.s.emit('taunt'); h.s.emit('ability', 'sonar'); await sleep(250); h.s.emit('ability', 'honk'); await sleep(1100); h.s.emit('ability', 'honk'); await sleep(200);
  assert.equal(h.fx.filter(f => f.k === 'dash').length, 1); assert.equal(h.fx.filter(f => f.k === 'sonar').length, 1); assert.equal(p.fx.filter(f => f.k === 'sonar').length, 0); { const s = h.fx.find(f => f.k === 'sonar')! as Extract<Fx, { k: 'sonar' }>; assert.ok(s.heat === 0 ? s.id === 0 : props.some(q => q.st.you === s.id), 'flèche seulement si un Bidule est à portée'); } assert.ok(!p.fx.some(f => f.k === 'reveal'));
  assert.equal(h.fx.filter(f => f.k === 'honk').length, 1); assert.ok(h.fx.some(f => f.k === 'squeak'));
});

test('double agent : la première élimination est une fausse mort, la seconde est la bonne', async t => {
  const { bots } = await setup(t, 2, { hide: 0.2, duration: 60 }, { mode: 'agent' });
  const { hunters: [h], props: [p] } = await begin(bots); await hunting(bots);
  assert.ok(p.st.me.agent && p.st.me.spare && !h.st.me.agent);
  const down = async () => { await walk(p, [[3, 16]]); for (let i = 0; i < 8; i++) { h.shootAt(p.pos[0], 0.5, p.pos[2]); await sleep(400); if (h.fx.some(f => f.k === 'vanish') !== !p.st.me.spare || !p.st.me.spare && p.pos[2] < 12 || !p.me.alive) break; } };
  await down(); assert.ok(h.fx.some(f => f.k === 'vanish')); assert.ok(p.me.alive && !p.st.me.spare); assert.ok(p.pos[2] < 12, 'réapparu dans la maison');
  h.fx = []; await walk(p, [[3, 16]]); for (let i = 0; i < 8 && p.me.alive; i++) { h.shootAt(p.pos[0], 0.5, p.pos[2]); await sleep(400); }
  assert.ok(!p.me.alive && h.fx.some(f => f.k === 'found'));
});

test('roulette : forme imposée, transformation manuelle refusée', async t => {
  const { bots } = await setup(t, 3, { hide: 6, duration: 60 }, { mode: 'roulette' }); const { props } = await begin(bots);
  await until(() => props.every(p => PROPS[p.me.form]), 'formes imposées'); const p = props[0], f = p.me.form;
  const w = world(p), i = w.decor.findIndex(d => near(p, d) && d.type !== f); if (i >= 0) p.s.emit('transform', i); await sleep(200); assert.equal(p.me.form, f);
});

test('contre-la-montre : trouver un Bidule rend du temps ; clones : trois types d’objets', async t => {
  const { bots } = await setup(t, 3, { hide: 0.2 }, { mode: 'rush' }); const { hunters: [h], props } = await begin(bots); await hunting(bots); await sleep(80);
  const end = h.st.endsAt; assert.ok(end - Date.now() < 75_500); await walk(props[0], [[3, 16]]);
  for (let i = 0; i < 8 && props[0].me.alive; i++) { h.shootAt(props[0].pos[0], 0.5, props[0].pos[2]); await sleep(400); } assert.equal(h.st.endsAt, end + 20_000);
  for (const m of MAPS) assert.ok(new Set(buildWorld(m, 5, 3).decor.map(d => d.type)).size <= 3);
});

test('chaque carte se joue : manche lancée, départs valides, décor présent', async t => {
  const { bots } = await setup(t, 5, { hide: 0.3, duration: 0.6 });
  for (const m of MAPS) {
    bots[0].s.emit('settings', { map: m.id }); await until(() => bots.every(b => b.st.settings.map === m.id), 'carte choisie'); await begin(bots);
    const p = bots.find(b => b.me.role === 'prop')!, c = p.corrections; p.move(p.pos[0] + 0.1, p.pos[1], p.pos[2]); await sleep(120); assert.equal(p.corrections, c);
    await until(() => bots.every(b => b.st.phase === 'lobby'), 'fin de manche', 8000);
  }
});

test('meuble géant : on devient un pouf ou un canapé, on se déplace, et les tirs le touchent', async t => {
  const { bots } = await setup(t, 2, { hide: 0.3, duration: 60 }); const { hunters: [h], props: [p] } = await begin(bots); await hunting(bots);
  const m = mapById('maison'), frigo = m.items.find(i => i.name === 'Frigo')!; p.s.emit('transform', frigo.id); await sleep(150);
  if (Math.hypot(p.pos[0] - frigo.x, p.pos[2] - frigo.z) > 12) assert.equal(p.me.form, 'blob', 'trop loin');
  const pool = m.items.find(i => i.name === 'Piscine gonflable')!; await walk(p, [[3, 17.5]]);
  p.s.emit('transform', pool.id); await until(() => p.me.form === pool.id, 'devient une piscine'); await sleep(100);
  const c = p.corrections; p.move(p.pos[0] - 0.15, p.pos[1], p.pos[2]); await sleep(120); assert.equal(p.corrections, c); assert.equal(h.me.role, 'hunter');
  const hp = p.st.me.hp; h.shootAt(p.pos[0] - 4.5, p.pos[1] + 0.9, p.pos[2]); await sleep(200); assert.ok(p.st.me.hp < hp || h.fx.some(f => f.k === 'shot' && f.hit === 'player'), 'touché sur le bord, loin du centre');
});

test('hôte parti : un autre prend le relais ; chat séparé par camp en manche', async t => {
  const { bots } = await setup(t, 5, { hide: 0.2, duration: 60 });
  bots[1].s.emit('chat', 'coucou   <b>tout le monde</b>');
  await until(() => bots.every(b => b.chat.length === 1), 'chat salon');
  const { hunters: [h], props } = await begin(bots); await hunting(bots);
  bots.forEach(b => b.chat = []); await sleep(450); // anti-spam du chat
  props[0].s.emit('chat', 'je suis la tasse'); await sleep(150);
  assert.equal(h.chat.length, 0); assert.equal(props[1].chat.length, 1);
  const old = bots[0].st.host; bots[0].s.emit('leave');
  await until(() => bots[1].st.host !== old, 'nouvel hôte');
});

test('partie rapide : deux inconnus se retrouvent dans le même salon public', async t => {
  const { bots, url } = await setup(t, 2); const a = new Bot(url, 'A'), b = new Bot(url, 'B'); bots.push(a, b);
  const ra = await a.call('quick'), rb = await b.call('quick');
  assert.equal(ra.code, rb.code); assert.notEqual(ra.code, bots[0].st.code);
});

// Marche réelle : recherche de chemin sur grille puis pas de 0,25 unité à vitesse autorisée.
async function walk(b: Bot, pts: [number, number][]) {
  const { fits } = await import('../shared/physics.ts');
  const w = world(b), S = 0.5, ok = (x: number, z: number) => fits(w.boxes, x, 0.1, z, 0.46, 1.1);
  for (const [tx, tz] of pts) {
    const sx = b.pos[0], sz = b.pos[2], goal = [Math.round((tx - sx) / S), Math.round((tz - sz) / S)], prev = new Map<string, string>(), q: [number, number][] = [[0, 0]]; prev.set('0,0', '');
    for (let i = 0; i < q.length && !prev.has(goal + ''); i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n: [number, number] = [q[i][0] + dx, q[i][1] + dz]; if (!prev.has(n + '') && Math.abs(n[0]) < 200 && Math.abs(n[1]) < 200 && ok(sx + n[0] * S, sz + n[1] * S)) { prev.set(n + '', q[i] + ''); q.push(n); } }
    assert.ok(prev.has(goal + ''), 'chemin trouvé'); const path: string[] = []; for (let k = goal + ''; k; k = prev.get(k)!) path.unshift(k);
    const c0 = b.corrections;
    for (const k of path.slice(1)) { const [gx, gz] = k.split(',').map(Number); b.move(sx + gx * S, 0, sz + gz * S); await sleep(90); }
    await sleep(80); assert.equal(b.corrections, c0, 'marche sans correction');
  }
}

// ───────── La Grande Culbute ─────────
const RACE = { intro: 0.2, outro: 0.2, time: null };
test('culbute : course à 5, portes vérifiées par le serveur, arrivée, classement', async t => {
  const { bots } = await setup(t, 5, { race: { ...RACE, time: 170 } }, { game: 'race', level: 'portes' });
  bots[0].s.emit('start'); await until(() => bots.every(b => b.st.race?.stage === 'play'), 'départ');
  assert.equal(bots[0].st.race!.target, 5); assert.ok(bots.every(b => b.me.role === 'runner' && b.me.alive));
  const { levelById } = await import('../shared/race/levels.ts'), L = levelById('portes'), b = bots[2], c0 = b.corrections;
  const go = async (x: number, z: number) => { for (let n = 0; n < 400; n++) { const dx = x - b.pos[0], dz = z - b.pos[2], d = Math.hypot(dx, dz), k = Math.min(1, 0.45 / d); b.move(b.pos[0] + dx * k, 0, b.pos[2] + dz * k); await sleep(48); if (d < 0.46) return; } };
  for (let row = 0; row < 6; row++) {
    const ds = L.doors.map((d, i) => ({ ...d, i })).filter(d => d.row === row); let open = false;
    for (const d of ds) { const x = (d.box.x0 + d.box.x1) / 2; await go(x, d.box.z1 + 0.9); b.s.emit('touch', d.i); await sleep(70); if (b.st.race!.doors.includes(d.i)) { await go(x, d.box.z0 - 1.4); open = true; break; } }
    assert.ok(open, 'une porte s’ouvre dans la rangée ' + row);
  }
  assert.equal(b.corrections, c0, 'aucune correction'); await go(0, -92); await until(() => b.st.race?.done[0] === b.st.you, 'arrivée');
  assert.equal(b.st.race!.stage, 'play', 'les autres continuent de courir'); for (const q of bots) if (q !== b) q.s.emit('leave');
  await until(() => b.res, 'résultats'); assert.equal(b.res!.winner, 'race'); assert.ok(b.res!.rows[0].won && b.res!.rows[0].xp > 60 && b.res!.rows[0].detail === 'Arrivé');
});

test('culbute : l’épreuve est annoncée avant la position de départ, sur toutes les épreuves', async t => {
  const { LEVELS } = await import('../shared/race/levels.ts'), { bots } = await setup(t, 2, { race: RACE }, { game: 'race' }), b = bots[1];
  for (const l of LEVELS) {
    const log: string[] = [], S = (v: RoomView) => log.push(v.race?.level === l.id ? 'épreuve' : 'autre'), Q = () => log.push('position'); bots[0].s.emit('settings', { level: l.id }); await until(() => b.st.settings.level === l.id, 'choix'); b.s.on('state', S); b.s.on('pos', Q);
    bots[0].s.emit('start'); await until(() => log.includes('position') && b.st.race?.stage === 'play', 'départ'); assert.ok(log.indexOf('épreuve') >= 0 && log.indexOf('épreuve') < log.indexOf('position'), log.join()); assert.ok([...Array(12).keys()].some(i => { const s = l.start(i); return Math.hypot(s[0] - b.pos[0], s[1] - b.pos[1], s[2] - b.pos[2]) < 0.01; }));
    const c = b.corrections; b.move(b.pos[0] + 0.05, b.pos[1], b.pos[2]); await sleep(120); assert.equal(b.corrections, c); assert.ok(Math.abs(bots[0].snap!.p.find(r => r[0] === b.st.you)![1] - b.pos[0]) < 0.01, 'mouvement pris en compte');
    b.s.off('state', S); b.s.off('pos', Q); bots[0].s.emit('stop'); await until(() => b.st.phase === 'lobby', 'salon');
  }
});

test('culbute : triche refusée (téléportation à l’arrivée), chute renvoyée au départ', async t => {
  const { bots } = await setup(t, 2, { race: RACE }, { game: 'race', level: 'petitdej' }); bots[0].s.emit('start'); await until(() => bots.every(b => b.st.race?.stage === 'play'), 'départ');
  const b = bots[0]; let c = b.corrections; b.move(0, 8, -138); await until(() => b.corrections > c, 'refusé'); c = b.corrections;
  for (let i = 0; i < 40 && b.corrections === c; i++) { b.move(Math.min(b.pos[0] + 0.5, 9.5), b.pos[0] > 9.2 ? b.pos[1] - 0.6 : 0, b.pos[2]); await sleep(50); }
  assert.ok(b.fx.some(f => f.k === 'splash' && !f.out)); assert.ok(Math.abs(b.pos[1]) < 0.01 && b.me.alive);
});

test('culbute : survie, le dernier debout gagne ; tournoi à points jusqu’au bout', async t => {
  const { bots } = await setup(t, 3, { race: { ...RACE, time: 5 } }, { game: 'race', level: 'balai' });
  bots[0].s.emit('start'); await until(() => bots.every(b => b.st.race?.stage === 'play'), 'départ');
  for (const b of bots.slice(0, 2)) { for (let i = 0; i < 70 && b.me.alive; i++) { const [x, y, z] = b.pos, d = Math.hypot(x, z) || 1; b.move(x + (x / d) * 0.5, d > 13.5 ? y - 0.6 : y, z + (z / d) * 0.5); await sleep(48); } assert.equal(b.me.alive && b.st.phase === 'race' && b.st.race?.stage === 'play', false); }
  await until(() => bots.every(b => b.res), 'résultats', 8000); assert.equal(bots[0].res!.rows[0].id, bots[2].st.you); assert.equal(bots[0].res!.rows[1].id, bots[1].st.you, 'le deuxième tombé est deuxième');
  await until(() => bots.every(b => b.st.phase === 'lobby'), 'salon'); bots.forEach(b => b.res = undefined);
  bots[0].s.emit('settings', { level: 'tour', rounds: 3 }); await sleep(80); bots[0].s.emit('start'); const seen = new Set<string>();
  await until(() => { const r = bots[0].st.race; if (r) { seen.add(r.level); if (r.stage === 'intro') assert.equal(r.playing.length, 3, 'personne n’est éliminé'); } return bots.every(b => b.res); }, 'tournoi', 40000); assert.equal(seen.size, 3); assert.ok(bots[0].res!.rows.every(r => r.detail!.includes('pts')));
});

test('culbute : poussette, déconnexion et reprise en pleine épreuve', async t => {
  const { bots, code } = await setup(t, 3, { race: RACE, grace: 1 }, { game: 'race', level: 'murs' }); bots[0].s.emit('start'); await until(() => bots.every(b => b.st.race?.stage === 'play'), 'départ');
  const [a, b] = bots; const tx = b.pos[0], tz = b.pos[2]; for (let i = 0; i < 40; i++) { const dx = tx - a.pos[0], dz = tz - a.pos[2], d = Math.hypot(dx, dz); if (d < 1.3) break; a.pos = [a.pos[0] + dx / d * 0.35, 0, a.pos[2] + dz / d * 0.35]; a.s.emit('move', [a.pos[0], 0, a.pos[2], Math.atan2(dx, dz), 0, a.n]); await sleep(48); }
  a.s.emit('push'); await until(() => b.fx.some(f => f.k === 'knock'), 'poussé'); assert.ok(!bots[2].fx.some(f => f.k === 'knock'));
  const id = b.st.you; b.s.disconnect(); await sleep(100); b.open(); assert.ok((await b.call('join', { code, back: true })).ok); await until(() => b.st.you === id && b.st.race && b.me.alive, 'reprise');
  b.s.disconnect(); bots[2].s.disconnect(); await until(() => a.res, 'seul en jeu : fin de partie', 6000); assert.equal(a.res!.rows[0].id, a.st.you);
});
