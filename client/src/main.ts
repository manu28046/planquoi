import '@fontsource/bagel-fat-one/400.css';
import '@fontsource-variable/nunito';
import './style.css';
import * as R from '../../shared/rules.ts';
import { EVENTS, eventById, modeById, MODES } from '../../shared/modes.ts';
import { MAPS } from '../../shared/maps/index.ts';
import { PROPS } from '../../shared/props.ts';
import type { PlayerView, Results, RoomView, Settings } from '../../shared/protocol.ts';
import { fill, h, keyed } from './dom.ts';
import { Net } from './net.ts';
import { Game } from './game.ts';
import { RaceGame } from './race.ts';
import { LEVELS, levelById } from '../../shared/race/levels.ts';
import * as engine from '../../shared/race/engine.ts';
import { fallbackMouse, grab, keyName, keys, moveKeys, setupInput } from './input.ts';
import { sfx, unlock } from './audio.ts';
import { btn, closePanel, controls, raceControls, customPanel, helpPanel, panel, panelOpen, settingsPanel, statsPanel } from './panels.ts';
import { profile, record, save, session, type Gain } from './profile.ts';
import { levelOf } from '../../shared/rules.ts';

const canvas = document.getElementById('view') as HTMLCanvasElement, ui = document.getElementById('ui')!;
const params = new URLSearchParams(location.search);
let invite = (params.get('salon') ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let st: RoomView | null = null, status: 'wake' | 'on' | 'off' = 'wake', results: { r: Results; gain: Gain | null; seen: boolean; seen2?: boolean } | null = null, busy = false, pause = false, chatOpen = false;

try { if (!document.createElement('canvas').getContext('webgl2')) throw 0; } catch {
  ui.append(h('div.modal', null, h('section.card', null, h('h2', null, 'La 3D est désactivée'), h('p', null, 'Ton navigateur ne peut pas afficher le jeu. Active l’accélération matérielle dans ses paramètres, ou essaie avec Chrome, Edge ou Firefox à jour.'))));
}
const game = new Game(canvas, () => net, { hint: (t, k) => hint(t, k), hit: () => flash(els.cross, 'hit', 160), hurtMe: () => flash(els.hurt, 'on', 350) });
const race = new RaceGame(game.stage, () => net, { hint: (t, k, ms) => hint(t, k, ms), banner: (a, b, ms) => banner(a, b, ms) }), racing = () => !!st?.race;
game.stage.setQuality(profile.opt.low);
const net: Net = new Net({
  status(s) { status = s; drawStatus(); },
  state(v) { const was = st?.phase, first = !st; st = v; if (v.race) { if (!game.st?.race) game.suspend(); game.st = v; race.state(v); } else { race.leave(); game.state(v); } onState(was, first); },
  snap: s => { if (racing()) race.snap(s); else game.snap(s); }, pos: p => { game.pos(p); race.pos(p); }, // aux deux jeux : la position peut arriver juste avant l'annonce de la partie
  fx(f) {
    if (racing()) race.fx(f); else game.fx(f);
    if (f.k === 'info') feed(f.text);
    if (f.k === 'found') { feed(f.text, 'found'); if (f.id === st?.you) hint(modeById(st!.settings.mode).infect ? 'Trouvé ! Tu rejoins les Fouineurs…' : 'Trouvé ! Clique pour suivre un autre joueur.', 'bad', 4500); }
    if (f.k === 'event') { const e = EVENTS.find(q => q.id === f.id)!; banner(e.name, e.text); sfx.event(); }
  },
  results(r) { const gain = record(r, st?.you ?? -1), me = r.rows.find(x => x.id === st?.you); results = { r, gain, seen: false }; banner(r.title, r.winner === 'race' ? 'La Grande Culbute est terminée.' : r.winner === 'props' ? 'Les Bidules gagnent la manche.' : 'Les Fouineurs gagnent la manche.', 3600); me && !me.won ? sfx.lose() : sfx.win(); if (r.winner !== 'race') setTimeout(() => game.celebrate(r.rows.filter(x => x.won).map(x => x.id)), 150); },
  chat(m) { addChat(m); },
  out(reason) { race.leave(); st = null; game.st = null; results = null; leaveLock(); screen(); toast(reason); },
});

// ───────── Structure ─────────
const els = {
  screen: h('main.screen'), hud: h('div.hud'), toast: h('div.toast', { role: 'status' }), status: h('div.status'), cross: h('div.cross', null, h('i')), hurt: h('div.hurt'), blind: h('div.blind', { hidden: true }), pause: h('div.pausebox', { hidden: true }),
  time: h('div.time'), team: h('div.team'), feed: h('div.feed'), prompt: h('div.prompt'), abil: h('div.abil'), hp: h('div.hp'), hint: h('div.hint'), arrows: h('div.arrows'), banner: h('div.banner'), board: h('div.board'), chat: h('div.chat'), log: h('div.log', { 'aria-live': 'polite' }),
  say: h('input.say', { placeholder: 'Écris un message, puis Entrée', maxLength: 160, 'aria-label': 'Message' }) as HTMLInputElement,
};
els.chat.append(els.log, els.say); els.hud.append(els.hurt, els.arrows, els.cross, els.time, els.team, els.feed, els.prompt, els.hp, els.abil, els.hint, els.banner, els.board);
ui.append(els.blind, els.hud, els.screen, els.chat, els.pause, els.toast, els.status);
addEventListener('pointerdown', unlock); addEventListener('keydown', unlock);

let tt = 0; function toast(t: string) { els.toast.textContent = t; els.toast.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => els.toast.classList.remove('on'), 4200); }
function flash(e: HTMLElement, c: string, ms: number) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); setTimeout(() => e.classList.remove(c), ms); }
let ht = 0; function hint(t: string, k: 'good' | 'bad' | 'info', ms = 2600) { els.hint.textContent = t; els.hint.className = 'hint on ' + k; clearTimeout(ht); ht = window.setTimeout(() => els.hint.classList.remove('on'), ms); if (k === 'info' && t.startsWith('Pas la place')) sfx.nope(); }
let bt = 0; function banner(a: string, b: string, ms = 3200) { fill(els.banner, h('b', null, a), h('span', null, b)); els.banner.classList.remove('on'); void els.banner.offsetWidth; els.banner.classList.add('on'); clearTimeout(bt); bt = window.setTimeout(() => els.banner.classList.remove('on'), ms); }
function feed(t: string, cls = '') {
  if (st && st.phase !== 'lobby') { if (t.startsWith('Pas la place')) return hint(t, 'info'); const e = h('p' + (cls ? '.' + cls : ''), null, t); els.feed.prepend(e); while (els.feed.children.length > 5) els.feed.lastChild!.remove(); setTimeout(() => e.remove(), 7500); }
  else line(h('p.sys', null, t));
}
function line(e: HTMLElement) { els.log.append(e); while (els.log.children.length > 60) els.log.firstChild!.remove(); els.log.scrollTop = 1e6; setTimeout(() => e.classList.add('old'), 9000); }
function addChat(m: { from: string; color: number; text: string; chan: string }) { line(h('p', null, m.chan !== 'tous' && h('small', null, `[${m.chan}] `), h('b', { style: `color:${R.COLORS[m.color]}` }, m.from), ' ', m.text)); }
function drawStatus() {
  const slow = status === 'wake'; els.status.className = 'status ' + status;
  fill(els.status, h('i'), status === 'on' ? (st ? '' : 'Serveur prêt') : slow ? 'Le serveur se réveille (jusqu’à une minute)…' : st ? 'Connexion perdue, reprise en cours…' : 'Connexion au serveur…');
  document.querySelectorAll<HTMLButtonElement>('[data-net]').forEach(b => { b.disabled = status !== 'on'; });
}

// ───────── Accueil ─────────
const asPlayer = (): PlayerView => ({ id: -1, name: profile.name, look: profile.look, level: 1, role: 'none', alive: true, ko: false, form: 'blob', online: true, wins: 0 });
const logo = (cls = '') => h('h1.logo' + cls, { 'aria-label': 'PLANQUOI ?!' }, [...'PLANQUOI'].map((c, i) => h('span', { 'aria-hidden': 'true', style: `--i:${i}` }, c)), h('span.q', { 'aria-hidden': 'true' }, '?!'));
const nameField = () => h('label.name', null, h('span', null, 'Ton nom'), h('input', { value: profile.name, maxLength: 14, autocomplete: 'off', spellcheck: false, oninput: (e: Event) => { profile.name = (e.target as HTMLInputElement).value.trim() || 'Bidule'; save(); } }));
async function go(ev: 'create' | 'join' | 'quick', code?: string, err?: HTMLElement) {
  if (busy) return; busy = true; const a = await net.enter(ev, code); busy = false;
  if (!a.ok) { if (err) err.textContent = a.error!; else toast(a.error!); sfx.nope(); } else { closePanel(); invite = ''; history.replaceState(null, '', location.pathname); }
}
function joinPanel() {
  const err = h('p.err', { role: 'alert' }), inp = h('input.code', { maxLength: 4, placeholder: 'ABCD', autocomplete: 'off', 'aria-label': 'Code du salon', oninput: () => { inp.value = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); err.textContent = ''; } }) as HTMLInputElement;
  panel('Rejoindre une partie', h('form', { onsubmit: (e: Event) => { e.preventDefault(); if (inp.value.length < 4) err.textContent = 'Le code fait 4 lettres.'; else void go('join', inp.value, err); } }, h('p', null, 'Demande le code à 4 lettres à la personne qui a créé le salon.'), inp, err, h('button.b.red', { 'data-net': true, disabled: status !== 'on' }, 'Rejoindre'))); inp.focus();
}
function home() {
  game.setMenu([asPlayer()]); const l = levelOf(profile.xp), net1 = { 'data-net': true, disabled: status !== 'on' };
  fill(els.screen, h('div.home', null, logo(), h('p.tag', null, 'Deux jeux, une maison géante, zéro dignité.'), nameField(),
    invite ? [btn(`Rejoindre le salon ${invite}`, 'red.big', () => go('join', invite), net1), btn('Non, aller à l’accueil', 'plain', () => { invite = ''; history.replaceState(null, '', location.pathname); home(); })]
      : [btn('Jouer', 'red.big', () => go('quick'), { ...net1, title: 'Rejoint une partie publique, ou en ouvre une' }), h('div.pair', null, btn('Créer une partie', 'yellow', () => go('create'), net1), btn('Rejoindre', 'mint', joinPanel, net1))],
    h('nav', null, btn('Personnalisation', 'plain', () => customPanel(() => { game.setMenu([asPlayer()]); game.menuEmote(0); })), btn('Statistiques', 'plain', statsPanel), btn('Paramètres', 'plain', () => settingsPanel(() => game.stage.setQuality(profile.opt.low))), btn('Comment jouer', 'plain', helpPanel)),
    h('p.lv', null, `Niveau ${l.level}`), matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches ? h('p.err', null, 'Il faut un clavier et une souris pour jouer. Ouvre ce lien sur un ordinateur.') : null));
}

// ───────── Salon ─────────
/** Choix de la carte, partagé par le salon et l'écran de résultats. */
function mapPicker(v: RoomView) {
  const s = v.settings, host = v.host === v.you, set = (map: string) => { sfx.click(); net.send('settings', { map }); };
  return h('div.maps', null, MAPS.map(m => h('button.map' + (m.id === s.map ? '.on' : ''), { type: 'button', disabled: !host, title: m.tagline, 'aria-pressed': String(m.id === s.map), onclick: () => set(m.id) }, h('b', null, m.name))),
    host && h('button.map.rnd', { type: 'button', onclick: () => { const o = MAPS.filter(m => m.id !== s.map); set(o[Math.floor(Math.random() * o.length)].id); } }, h('b', null, 'Au hasard')));
}
/** Choix de l'épreuve de la Culbute. */
function levelPicker(v: RoomView) {
  const s = v.settings, host = v.host === v.you, pick = (id: string, name: string, cls = '') => h('button.map' + cls + (s.level === id ? '.on' : ''), { type: 'button', disabled: !host, 'aria-pressed': String(s.level === id), onclick: () => { sfx.click(); net.send('settings', { level: id }); } }, h('b', null, name));
  return h('div.maps', null, pick('tour', 'Tournoi', '.rnd'), LEVELS.map(l => pick(l.id, l.name)));
}
const mapName = (v: RoomView) => MAPS.find(m => m.id === v.settings.map)?.name ?? '';
function lobby(v: RoomView) {
  game.setMenu(v.players); const s = v.settings, host = v.host === v.you, set = (d: Partial<Settings>) => { sfx.click(); net.send('settings', d); }, link = `${location.origin}${location.pathname}?salon=${v.code}`;
  const sel = (label: string, k: keyof Settings, opts: [number, string][]) => h('label.sel', null, h('span', null, label), h('select', { disabled: !host, onchange: (e: Event) => set({ [k]: Number((e.target as HTMLSelectElement).value) }) }, opts.map(([o, t]) => h('option', { value: String(o), selected: s[k] === o }, t))));
  const chk = (label: string, k: 'events' | 'public') => h('label.chk', null, h('input', { type: 'checkbox', disabled: !host, checked: s[k], onchange: (e: Event) => set({ [k]: (e.target as HTMLInputElement).checked }) }), label);
  const copy = async (t: string, b: string) => { try { await navigator.clipboard.writeText(t); toast(b); } catch { panel('Lien d’invitation', h('div', null, h('input.link', { value: t, readOnly: true, onfocus: (e: Event) => (e.target as HTMLInputElement).select() }))); } };
  const n = v.players.length, mode = modeById(s.mode), nh = Math.min(n - 1, mode.oneHunter ? 1 : s.hunters || R.autoHunters(n));
  const scroll = els.screen.querySelector('.lobby')?.scrollTop ?? 0, focused = (document.activeElement as HTMLElement)?.closest('.screen') ? [...els.screen.querySelectorAll('button,select,input')].indexOf(document.activeElement!) : -1;
  const isRace = s.game === 'race', lv = LEVELS.find(l => l.id === s.level), go = isRace ? lv?.name ?? 'Tournoi' : mapName(v), who = v.players.find(p => p.id === v.host)?.name ?? 'l’hôte', max = sel('Joueurs max', 'max', Array.from({ length: 11 }, (_, i) => [i + 2, String(i + 2)] as [number, string]).filter(([o]) => o >= n));
  fill(els.screen, h('div.lobby', null,
    h('header.room', null, h('div', null, h('span', null, 'Code du salon'), h('b.big', null, v.code)), btn('Copier le lien', 'yellow', () => copy(link, 'Lien copié. Envoie-le à tes amis !')), btn('Quitter', 'plain', quit)),
    h('div.games', null, ([['hunt', 'Prop Hunt', 'Cache-toi en objet'], ['race', 'La Grande Culbute', 'Cours, saute, tombe']] as const).map(([id, name, sub]) => h('button.game.g-' + id + (s.game === id ? '.on' : ''), { type: 'button', disabled: !host, 'aria-pressed': String(s.game === id), onclick: () => set({ game: id }) }, h('b', null, name), h('span', null, sub)))),
    !host && h('p.note', null, `C’est ${who}, l’hôte, qui choisit le jeu et la carte. Pour choisir toi-même, quitte et crée ta partie.`),
    isRace ? [h('h2', null, host ? 'Choisis l’épreuve' : 'Épreuve'), levelPicker(v), h('p.desc', null, lv ? `${lv.tagline} ${lv.kind === 'race' ? 'Course : le premier à l’arrivée gagne.' : 'Survie : le dernier debout gagne.'}` : 'Plusieurs épreuves tirées au hasard, avec une finale de survie.'),
      h('h2', null, 'Réglages'), h('div.opts', null, !lv && sel('Épreuves', 'rounds', [[1, '1'], [3, '3'], [5, '5']]), !lv && h('label.sel', null, h('span', null, 'Règle'), h('select', { disabled: !host, onchange: (e: Event) => set({ format: (e.target as HTMLSelectElement).value as Settings['format'] }) }, h('option', { value: 'elim', selected: s.format === 'elim' }, 'Élimination'), h('option', { value: 'points', selected: s.format === 'points' }, 'Points, sans éliminer'))), max, chk('Salon public', 'public'))] : [
    h('h2', null, host ? 'Choisis la carte' : 'Carte'), mapPicker(v),
    h('h2', null, 'Mode de jeu'), h('div.modes', null, MODES.map(m => h('button.mode.m-' + m.id + (m.id === s.mode ? '.on' : ''), { type: 'button', disabled: !host, title: m.tagline, 'aria-pressed': String(m.id === s.mode), onclick: () => set({ mode: m.id }) }, h('b', null, m.name)))), h('p.desc', null, mode.desc),
    h('h2', null, 'Réglages'), h('div.opts', null, !mode.rush && sel('Chasse', 'duration', R.DURATIONS.map(d => [d, `${d / 60} min`.replace('.', ',')])), sel('Cachette', 'hide', R.HIDE_TIMES.map(d => [d, `${d} s`])), !mode.oneHunter && sel('Fouineurs', 'hunters', [[0, 'Auto'], [1, '1'], [2, '2'], [3, '3'], [4, '4']]), max, !mode.events && chk('Événements aléatoires', 'events'), chk('Salon public', 'public'))],
    h('h2', null, `Joueurs ${n}/${s.max}`), h('ul.players', null, v.players.map(p => h('li' + (p.online ? '' : '.off'), null, h('i', { style: `--c:${R.COLORS[p.look.color]}` }), h('b', null, p.name), h('small', null, [p.id === v.host && 'hôte', p.id === v.you && 'toi', `niv. ${p.level}`, p.wins > 0 && `${p.wins} victoire${p.wins > 1 ? 's' : ''}`, !p.online && 'déconnecté'].filter(Boolean).join(' · ')), host && p.id !== v.you && h('button.x', { type: 'button', 'aria-label': `Retirer ${p.name}`, title: 'Retirer du salon', onclick: () => net.send('kick', p.id) }, '✕')))),
    h('footer', null, host ? btn(n === 1 ? `${isRace ? 'M’entraîner' : 'Visiter'} : ${go}` : `Lancer : ${go}`, 'red.big', () => { net.send('start'); grab(canvas); }) : h('p.wait', null, `${v.players.find(p => p.id === v.host)?.name ?? 'L’hôte'} va lancer la partie…`),
      h('p.note', null, isRace ? (n === 1 ? 'Seul, tu t’entraînes sans être éliminé. Dès 2 joueurs, il y a un gagnant.' : `${n} coureurs au départ.`) : n === 1 ? 'Seul, tu peux explorer et t’entraîner. Dès 2 joueurs la partie est une vraie manche ; à partir de 5, c’est là que ça devient drôle.' : `${nh} Fouineur${nh > 1 ? 's' : ''} contre ${n - nh} Bidule${n - nh > 1 ? 's' : ''}.`),
      h('div.pair', null, btn('Mon personnage', 'plain', () => customPanel(() => net.send('look', net.hello()))), btn('Paramètres', 'plain', () => settingsPanel(() => game.stage.setQuality(profile.opt.low))), btn('Comment jouer', 'plain', helpPanel)))));
  els.screen.querySelector('.lobby')!.scrollTop = scroll; if (focused >= 0) (els.screen.querySelectorAll('button,select,input')[focused] as HTMLElement)?.focus({ preventScroll: true });
}
function quit() { net.leave(); race.leave(); st = null; game.st = null; results = null; pause = false; leaveLock(); closePanel(); fill(els.log); screen(); }

// ───────── Résultats ─────────
function resultScreen(v: RoomView) {
  game.setMenu(v.players); const { r, gain } = results!, me = r.rows.find(x => x.id === v.you), host = v.host === v.you, l = levelOf(profile.xp);
  const again = results!.seen2; results!.seen2 = true; const top = els.screen.querySelector('.results')?.scrollTop ?? 0;
  fill(els.screen, h('div.results.' + (again ? 'still.' : '') + (me ? (me.won ? 'win' : 'loss') : 'win'), null, h('h1', null, me ? (me.won ? 'Victoire !' : r.winner === 'race' ? 'Pas cette fois !' : 'Défaite…') : 'Fin de manche'), h('p.tag', null, r.title),
    gain && h('div.lvl', null, h('b', null, `+${gain.xp} XP`), h('div.bar', null, h('i', { style: `width:${(100 * l.into) / l.need}%` })), h('span', null, gain.to > gain.from ? `Niveau ${gain.to} atteint !` : `Niveau ${l.level}`)), gain && gain.unlocked.length > 0 && h('p.unlock', null, `Débloqué : ${gain.unlocked.join(', ')}`),
    h('ol.rows', null, r.rows.map((x, i) => h('li' + (x.id === v.you ? '.me' : ''), { style: `--c:${R.COLORS[x.look.color]};--d:${i * 70}ms` }, h('i'), h('div', null, h('b', null, x.name), h('em', null, x.award)), h('span.' + x.role, null, x.label ?? (x.role === 'prop' ? 'Bidule' : 'Fouineur')), h('span.d', null, x.detail ?? (x.role === 'prop' ? `${x.survived} s cachés` : `${x.finds} trouvé${x.finds > 1 ? 's' : ''}`)), h('span.xp', null, `+${x.xp}`)))),
    host && h('h2', null, v.settings.game === 'race' ? 'Prochaine épreuve' : 'Prochaine carte'), host && (v.settings.game === 'race' ? levelPicker(v) : mapPicker(v)),
    h('div.pair', null, host ? btn(`Rejouer : ${v.settings.game === 'race' ? LEVELS.find(l => l.id === v.settings.level)?.name ?? 'Tournoi' : mapName(v)}`, 'red.big', () => { net.send('start'); grab(canvas); }) : h('p.wait', null, 'En attente de l’hôte pour rejouer…'), btn('Retour au salon', 'yellow', () => { results = null; screen(); }))));
  els.screen.querySelector('.results')!.scrollTop = top;
}

// ───────── Changement d'état ─────────
function screen() {
  const inGame = !!st && st.phase !== 'lobby'; document.body.classList.toggle('ingame', inGame); document.body.classList.toggle('inroom', !!st);
  els.screen.hidden = inGame; drawPause(); if (inGame) fill(els.screen); else if (!st) home(); else if (results) resultScreen(st); else lobby(st); drawStatus();
}
let lastTeam = '';
function onState(was: string | undefined, first: boolean) {
  const v = st!;
  if (v.phase === 'lobby') { if (was && was !== 'lobby') { leaveLock(); pause = false; lastTeam = ''; els.banner.classList.remove('on'); } if (results && !results.seen) results.seen = true; screen(); drawPause(); return; }
  if (was === 'lobby' || first) { results = null; closePanel(); fill(els.feed); screen(); pause = false; if (!document.pointerLockElement) grab(canvas); }
  if (v.race) { raceState(v); drawPause(); return; }
  const me = v.players.find(p => p.id === v.you), team = v.phase + (me?.role ?? '') + v.solo;
  if (team !== lastTeam && me) {
    if (v.phase === 'hide' && !v.solo) banner(me.role === 'hunter' ? 'Tu es Fouineur' : 'Tu es un Bidule', me.role === 'hunter' ? 'Ferme les yeux, ils se cachent.' : v.me.agent ? 'Et tu es AGENT DOUBLE : 3 leurres et une fausse mort.' : modeById(v.settings.mode).roulette ? 'Le hasard choisit ta forme. Trouve où la cacher !' : 'Trouve un objet, vise-le, deviens-le !', 4200);
    if (v.solo && !lastTeam) banner('Visite libre', 'Échap pour changer de camp ou quitter.');
    if (v.phase === 'hunt' && !v.solo && lastTeam.startsWith('hide')) { sfx.go(); banner(me.role === 'hunter' ? 'À la chasse !' : 'Ne bouge plus…', me.role === 'hunter' ? 'Tire sur ce qui te semble louche.' : 'Les Fouineurs arrivent.', 2400); }
    if (v.phase === 'hunt' && me.role === 'none') hint('Manche en cours : tu joueras la prochaine.', 'info', 6000);
    lastTeam = team;
  }
  drawPause();
}
/** Annonces de la Culbute : épreuve, qualification, élimination. */
let lastStage = '';
function raceState(v: RoomView) {
  const r = v.race!, key = `${r.t0}${r.stage}`, l = levelById(r.level); if (key === lastStage) return; lastStage = key;
  if (r.stage === 'intro') banner(l.name, l.tagline, 3600);
  if (r.stage === 'outro' && !v.solo) { const ok = r.done.includes(v.you), last = r.round >= r.rounds, joined = ok || r.out.includes(v.you); if (!joined) return; if (r.format === 'points') { const i = r.done.indexOf(v.you); banner(i === 0 ? 'PREMIER !' : `${i + 1}e place`, last ? 'Place au classement final.' : 'Épreuve suivante dans un instant.', 3800); } else banner(ok ? (last || r.done.length === 1 ? 'GAGNÉ !' : 'QUALIFIÉ !') : 'ÉLIMINÉ !', ok ? (last ? 'La couronne est à toi.' : 'Épreuve suivante dans un instant.') : 'Regarde les autres tomber, ça console.', 3800); ok ? sfx.go() : sfx.lose(); }
  else if (r.stage === 'outro') banner(r.done.length || l.kind === 'last' ? 'Terminé !' : 'Temps écoulé', '', 2600);
}
function leaveLock() { if (document.pointerLockElement) document.exitPointerLock(); game.locked = race.locked = false; keys.clear(); }
function drawPause() {
  const v = st, inGame = !!v && v.phase !== 'lobby', show = inGame && !chatOpen && (pause || !game.locked) && !panelOpen(); els.pause.hidden = !show; if (!show) return;
  const me = v!.players.find(p => p.id === v!.you);
  keyed(els.pause, [v!.solo, me?.role, v!.host === v!.you, pause, !!v!.race].join(), () => [h('section.card', null, h('h2', null, pause ? 'Pause' : 'Prêt ?'), h('p.note', null, pause ? 'La partie continue pendant ce temps.' : 'Clique pour prendre le contrôle de la souris.'), btn(pause ? 'Reprendre' : 'C’est parti', 'red.big', () => { pause = false; grab(canvas); if (fallbackMouse) setLock(true); }), v!.solo && !v!.race && btn(me?.role === 'prop' ? 'Passer Fouineur' : 'Passer Bidule', 'mint', () => { net.send('swap'); grab(canvas); }),
    h('div.pair', null, btn('Paramètres', 'plain', () => { settingsPanel(() => game.stage.setQuality(profile.opt.low), drawPause); drawPause(); }), v!.host === v!.you && btn(v!.solo ? 'Retour au salon' : 'Arrêter la manche', 'plain', () => net.send('stop')), btn('Quitter', 'plain', quit)), v!.race ? raceControls() : controls(me?.role === 'none' ? undefined : me?.role))]);
}
function setLock(on: boolean) { const was = game.locked; game.locked = race.locked = on; if (on) pause = false; else { keys.clear(); if (was && !chatOpen) pause = true; } drawPause(); }

// ───────── Commandes ─────────
const inGame = () => !!st && st.phase !== 'lobby';
setupInput(canvas, {
  active: () => inGame() && !chatOpen, look: (x, y) => { if (game.locked) racing() ? race.look(x, y) : game.look(x, y); }, fire: () => { if (game.locked) racing() ? race.fire() : game.fire(); }, wheel: d => { if (!racing()) game.wheel(d); }, lock: setLock,
  key(c) {
    if (!st || panelOpen()) return;
    if (c === 'Enter' && (inGame() || document.activeElement === document.body)) { openChat(); return; }
    if (/^Digit[1-4]$/.test(c)) { net.send('emote', Number(c[5]) - 1); return; }
    if (!inGame() || !game.locked) { if (c === 'Escape' && fallbackMouse && inGame()) setLock(false); return; }
    if (c === 'Escape' && fallbackMouse) return setLock(false);
    if (racing()) { if (c === 'KeyE' || c === 'ShiftLeft') race.doDive(); return; }
    const prop = game.me?.role === 'prop';
    if (c === 'KeyE') game.use();
    if (c === 'KeyF') { if (prop && game.me!.form === 'blob') hint('Transforme-toi d’abord : le leurre copie ta forme.', 'info'); else net.send('ability', prop ? 'decoy' : 'sonar'); }
    if (c === 'KeyR') net.send('ability', prop ? 'dash' : 'honk');
    if (c === 'KeyT' && prop) net.send('taunt');
  },
});
function openChat() { chatOpen = true; document.body.classList.add('chatting'); keys.clear(); els.say.focus(); }
function closeChat() { chatOpen = false; document.body.classList.remove('chatting'); els.say.blur(); drawPause(); }
els.say.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { const t = els.say.value.trim(); els.say.value = ''; if (t) net.send('chat', t); if (inGame()) closeChat(); } if (e.key === 'Escape') closeChat(); };
els.say.onfocus = () => { chatOpen = inGame(); if (chatOpen) document.body.classList.add('chatting'); }; els.say.onblur = () => { if (chatOpen) closeChat(); };

// ───────── HUD ─────────
let lastSec = -1;
const WAITS = ['On ne regarde pas entre ses doigts.', 'Quelqu’un vient de devenir une éponge. Tu ne sauras pas qui.', 'Compte jusqu’à… enfin, ça compte tout seul.', 'Prépare ta ventouse.', 'Tu entends ? Non ? C’est normal, ils se cachent.'];
function raceHud(v: RoomView) {
  const r = v.race!, now = net.now(), l = levelById(r.level), run = race.running, left = Math.max(0, Math.ceil((r.until - now) / 1000)), play = r.stage === 'play', all = r.playing.length;
  els.blind.hidden = els.hp.hidden = els.cross.hidden = true; els.arrows.replaceChildren();
  if (left !== lastSec) { lastSec = left; if (play && left <= 10 && left > 0) sfx.tick(); }
  const mmss = play ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : r.stage === 'outro' ? 'Fini !' : l.name;
  keyed(els.time, mmss + r.round + r.stage, () => [h('b' + (play && left <= 15 ? '.hot' : ''), null, mmss), h('span', null, r.rounds > 1 ? `Épreuve ${r.round}/${r.rounds}` : l.kind === 'race' ? 'Course' : 'Survie')]);
  const inf = v.solo ? '' : l.kind === 'race' ? `${r.done.length}/${r.target} ${r.format === 'points' ? 'arrivés' : r.target > 1 ? 'qualifiés' : 'à l’arrivée'}` : `${all} debout${r.format === 'elim' ? `, ${r.target} à garder` : ''}`;
  keyed(els.team, inf + run + r.stage + r.done.includes(v.you), () => [h('b.prop', null, run ? 'En course' : r.done.includes(v.you) ? 'Arrivé' : r.out.includes(v.you) ? 'Tombé' : 'Spectateur'), inf && h('span', null, inf)]);
  const sp = run ? '' : race.spectating ? `Tu suis ${race.spectating}. Clic : joueur suivant` : ''; if (els.prompt.textContent !== sp) els.prompt.textContent = sp; els.prompt.classList.toggle('on', !!sp);
  els.abil.hidden = !run; if (run) { keyed(els.abil, 'race' + v.solo, () => [h('div.ab', null, h('kbd', null, keyName('KeyE')), h('span', null, 'Plonger')), !v.solo && h('div.ab', { id: 'ab-push' }, h('kbd', null, 'Clic'), h('span', null, 'Pousser'), h('i'))]); const e = document.getElementById('ab-push'); if (e) { const c = Math.max(0, race.pushAt - performance.now()) / (engine.RUN.pushCd * 1000); e.classList.toggle('off', c > 0); (e.lastChild as HTMLElement).style.transform = `scaleX(${c})`; } }
  els.board.hidden = !keys.has('Tab'); if (!els.board.hidden) { const pt = new Map(r.points); keyed(els.board, JSON.stringify([r.points, r.done, r.out, v.players.length]) + net.ping, () => [h('h2', null, `Salon ${v.code}`), h('ul', null, [...v.players].sort((a, b) => (pt.get(b.id) ?? 0) - (pt.get(a.id) ?? 0)).map(p => h('li' + (r.out.includes(p.id) ? '.out' : ''), null, h('i', { style: `--c:${R.COLORS[p.look.color]}` }), h('b', null, p.name), h('span', null, r.format === 'points' ? `${pt.get(p.id) ?? 0} pts` : r.out.includes(p.id) ? 'Éliminé' : r.done.includes(p.id) ? 'Qualifié' : r.playing.includes(p.id) ? 'En course' : 'Spectateur')))), h('p.note', null, `Latence : ${net.ping} ms`)]); }
}
function hud() {
  const v = st; if (!v || v.phase === 'lobby') { els.blind.hidden = true; return; }
  if (v.race) return raceHud(v);
  const now = net.now(), me = game.me, role = me?.role ?? 'none', left = Math.max(0, Math.ceil((v.endsAt - now) / 1000)), alive = v.players.filter(p => p.role === 'prop' && p.alive).length, blind = game.blind, wait = Math.max(0, Math.ceil(((v.phase === 'hide' ? v.endsAt : v.blindUntil) - now) / 1000));
  if (left !== lastSec) { lastSec = left; if (left <= 10 && left > 0 && !v.solo && v.phase !== 'end') sfx.tick(); }
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, ev = eventById(v.event?.id), wave = v.phase === 'hunt' && now < v.blindUntil;
  keyed(els.time, mmss + v.phase + ev?.id + wave + v.solo, () => [h('b' + (left <= 30 && v.phase === 'hunt' && !v.solo ? '.hot' : ''), null, v.phase === 'end' ? 'Fini !' : v.solo ? 'Visite libre' : mmss), h('span', null, v.solo ? '' : v.phase === 'hide' ? 'Cachette' : wave ? 'On bouge !' : ev ? ev.name : v.phase === 'hunt' ? 'Chasse' : '')]);
  keyed(els.team, role + v.me.agent + v.me.spare + alive + me?.alive + v.solo, () => [h('b.' + role, null, role === 'prop' ? (v.me.agent ? 'Agent double' : 'Bidule') : role === 'hunter' ? 'Fouineur' : 'Spectateur'), role === 'prop' && v.me.agent && h('span', null, v.me.spare ? 'Fausse mort prête' : 'Fausse mort utilisée'), !v.solo && h('span', null, `${alive} Bidule${alive > 1 ? 's' : ''} en jeu`)]);
  els.blind.hidden = !blind; if (blind) keyed(els.blind, String(wait), () => [h('div', null, h('b', null, wait), h('p', null, v.phase === 'hide' ? 'Ils se cachent.' : 'Ils changent de cachette.'), h('span', null, WAITS[Math.floor(wait / 5) % WAITS.length]))]);
  const ko = !!me?.ko, act = !!me?.alive && v.phase !== 'end'; els.cross.hidden = !act || blind;
  els.hp.hidden = !act; if (act) keyed(els.hp, v.me.hp + '/' + v.me.max + role, () => [h('span', null, role === 'prop' ? PROPS[me!.form]?.name ?? 'Bidule' : 'Énergie'), h('div.bar.' + (v.me.hp / v.me.max < 0.35 ? 'low' : role), null, h('i', { style: `width:${(100 * v.me.hp) / v.me.max}%` })), h('b', null, v.me.hp)]);
  const pings = act && !blind && role === 'hunter' ? game.pings : [];
  while (els.arrows.children.length > pings.length) els.arrows.lastChild!.remove();
  while (els.arrows.children.length < pings.length) els.arrows.append(h('div.arrow', null, h('i'), h('b')));
  pings.forEach((p, i) => { const e = els.arrows.children[i] as HTMLElement, { a, d } = game.bearing(p), b = e.lastChild as HTMLElement, t = `${Math.round(d)} pas`; e.style.cssText = `--a:${a}rad;--c:${p.c};opacity:${Math.min(1, p.t * 2)}`; if (b.textContent !== t) b.textContent = t; });
  const T = game.target, U = game.useTarget, cdT = Math.ceil(((v.me.cds.transform ?? 0) - now) / 1000);
  const pr = ko ? `Évanoui… réveil dans ${Math.max(0, Math.ceil((v.me.koUntil - now) / 1000))} s` : !me?.alive && v.phase !== 'end' ? (game.spectId ? `Tu suis ${v.players.find(p => p.id === game.spectId)?.name ?? '…'}. Clic : joueur suivant` : '') : act && !T && !U && v.me.nextForm && role === 'prop' ? `Nouvelle forme dans ${Math.max(0, Math.ceil((v.me.nextForm - now) / 1000))} s` : blind || !T && !U ? '' : [T && (cdT > 0 ? `${T.name} dans ${cdT} s` : `${U ? 'Clic' : keyName('KeyE')}  Devenir : ${T.name}`), U && `${keyName('KeyE')}  Utiliser ${U.name}`].filter(Boolean).join('     ');
  if (els.prompt.textContent !== pr) els.prompt.textContent = pr; els.prompt.classList.toggle('on', !!pr);
  els.abil.hidden = !act || blind; const A = R.ABILITIES, list: [string, string, string, number, boolean][] = role === 'prop' ? [['decoy', keyName('KeyF'), A.decoy.name, v.me.agent ? A.agentDecoy.cd : A.decoy.cd, me!.form !== 'blob'], ['dash', keyName('KeyR'), A.dash.name, A.dash.cd, true], ['taunt', keyName('KeyT'), 'Provoquer', A.taunt.cd, true]] : [['sonar', keyName('KeyF'), A.sonar.name, A.sonar.cd, v.phase === 'hunt'], ['honk', keyName('KeyR'), A.honk.name, A.honk.cd, v.me.unlocked]];
  if (act) { keyed(els.abil, role, () => list.map(([id, k, n]) => h('div.ab', { id: 'ab-' + id }, h('kbd', null, k), h('span', null, n), h('i')))); for (const [id, , , cd, ok] of list) { const e = document.getElementById('ab-' + id); if (!e) continue; const r = Math.max(0, ((v.me.cds[id] ?? 0) - now) / 1000), off = !ok || r > 0; e.classList.toggle('off', off); (e.lastChild as HTMLElement).style.transform = `scaleX(${ok ? Math.min(1, r / cd) : 0})`; } }
  els.board.hidden = !keys.has('Tab'); if (!els.board.hidden) keyed(els.board, JSON.stringify(v.players) + net.ping, () => [h('h2', null, `Salon ${v.code}`), h('ul', null, v.players.map(p => h('li' + (p.alive ? '' : '.out'), null, h('i', { style: `--c:${R.COLORS[p.look.color]}` }), h('b', null, p.name), h('span.' + p.role, null, p.role === 'prop' ? (p.alive ? 'Bidule' : 'Trouvé') : p.role === 'hunter' ? 'Fouineur' : 'Spectateur')))), h('p.note', null, `Latence : ${net.ping} ms`)]);
}

function loop() { requestAnimationFrame(loop); if (racing()) race.frame(); else game.frame(); hud(); }
void document.fonts.load('40px "Bagel Fat One"').finally(() => { if (session.room) toast('Reprise de ta partie…'); screen(); loop(); });
if (import.meta.env.DEV || params.has('debug')) (window as any).__game = { game, race, engine, net, get st() { return st; }, setLock, moveKeys };
