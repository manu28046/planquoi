// Fenêtres : personnalisation, statistiques, réglages, règles.
import { h, fill } from './dom.ts';
import { COLORS, FACES, HATS, levelOf } from '../../shared/rules.ts';
import { profile, save, myLevel } from './profile.ts';
import { keyName, moveKeys } from './input.ts';
import { setVolume, sfx } from './audio.ts';

export const btn = (label: string, cls: string, onclick: () => void, extra: Record<string, unknown> = {}) => h('button.b.' + cls, { type: 'button', onclick: () => { sfx.click(); onclick(); }, ...extra }, label);
let current: HTMLElement | null = null;
export function closePanel() { current?.remove(); current = null; }
export const panelOpen = () => !!current;
export function panel(title: string, body: HTMLElement, side = false, onclose?: () => void) {
  closePanel(); const close = () => { closePanel(); onclose?.(); };
  const w = h('div.modal' + (side ? '.side' : ''), { onmousedown: (e: MouseEvent) => { if (e.target === w && !side) close(); } }, h('section.card', { role: 'dialog', 'aria-label': title }, h('header', null, h('h2', null, title), h('button.x', { type: 'button', 'aria-label': 'Fermer', onclick: close }, '✕')), body));
  document.getElementById('ui')!.append(w); current = w; (w.querySelector('input,button') as HTMLElement)?.focus({ preventScroll: true });
}
addEventListener('keydown', e => { if (e.key === 'Escape' && current) (current.querySelector('.x') as HTMLElement).click(); });

export function customPanel(changed: () => void) {
  const body = h('div.custom'), L = profile.look, set = (k: 'color' | 'hat' | 'face', v: number) => { L[k] = v; save(); changed(); draw(); };
  const draw = () => fill(body,
    h('h3', null, 'Couleur'), h('div.swatches', null, COLORS.map((c, i) => h('button.sw' + (L.color === i ? '.on' : ''), { type: 'button', style: `--c:${c}`, 'aria-label': 'Couleur ' + (i + 1), onclick: () => set('color', i) }))),
    h('h3', null, 'Tête'), h('div.chips', null, FACES.map((f, i) => h('button.chip' + (L.face === i ? '.on' : ''), { type: 'button', onclick: () => set('face', i) }, f.name))),
    h('h3', null, 'Chapeau'), h('div.chips', null, HATS.map((f, i) => { const ok = myLevel() >= f.lvl; return h('button.chip' + (L.hat === i ? '.on' : ''), { type: 'button', disabled: !ok, title: ok ? '' : `Débloqué au niveau ${f.lvl}`, onclick: () => set('hat', i) }, f.name, !ok && h('small', null, ` niv. ${f.lvl}`)); })),
    h('p.note', null, 'Purement décoratif : aucun chapeau ne rend meilleur.'));
  draw(); panel('Personnalisation', body, true);
}

export function statsPanel() {
  const s = profile.stats, l = levelOf(profile.xp), pct = (a: number, b: number) => b ? Math.round((100 * a) / b) + ' %' : '–', t = s.survived >= 60 ? `${Math.floor(s.survived / 60)} min` : `${s.survived} s`;
  const cell = (v: string | number, k: string) => h('div.stat', null, h('b', null, v), h('span', null, k));
  panel('Statistiques', h('div', null,
    h('div.lvl', null, h('b', null, `Niveau ${l.level}`), h('div.bar', null, h('i', { style: `width:${(100 * l.into) / l.need}%` })), h('span', null, `${l.into} / ${l.need} XP`)),
    h('div.stats', null, cell(s.games, 'parties'), cell(pct(s.wins, s.games), 'victoires'), cell(s.winsProp, 'gagnées en Bidule'), cell(s.winsHunter, 'gagnées en Fouineur'), cell(s.winsRace, 'Culbutes gagnées'), cell(s.finds, 'Bidules trouvés'), cell(s.missed, 'meubles agressés'), cell(s.transforms, 'transformations'), cell(t, 'caché au total')),
    h('h3', null, 'Dernières parties'),
    profile.history.length ? h('ul.hist', null, profile.history.slice(0, 8).map(g => h('li', null, h('b.' + (g.won ? 'w' : 'l'), null, g.won ? 'Gagné' : 'Perdu'), h('span', null, `${g.mode}, ${g.role === 'prop' ? 'Bidule' : g.role === 'runner' ? 'coureur' : 'Fouineur'}`), h('em', null, g.award), h('span.xp', null, `+${g.xp}`)))) : h('p.note', null, 'Rien pour l’instant. Ta première partie s’affichera ici.')));
}

export function settingsPanel(quality: () => void, onclose?: () => void) {
  const o = profile.opt, range = (label: string, k: 'sens' | 'vol', min: number, max: number, step: number, f: (v: number) => string) => { const out = h('output', null, f(o[k])); return h('label.row', null, h('span', null, label), h('input', { type: 'range', min, max, step, value: o[k], oninput: (e: Event) => { o[k] = Number((e.target as HTMLInputElement).value); out.textContent = f(o[k]); save(); setVolume(); }, onchange: () => sfx.click() }), out); };
  panel('Paramètres', h('div', null,
    range('Sensibilité de la souris', 'sens', 0.2, 3, 0.1, v => v.toFixed(1)), range('Volume', 'vol', 0, 1, 0.05, v => Math.round(v * 100) + ' %'),
    h('label.row', null, h('span', null, 'Graphismes allégés', h('small', null, 'Sans ombres, pour les ordinateurs modestes')), h('input', { type: 'checkbox', checked: o.low, onchange: (e: Event) => { o.low = (e.target as HTMLInputElement).checked; save(); quality(); } }))), false, onclose);
}

export const controls = (role?: string) => {
  const r = (k: string, t: string) => h('li', null, h('kbd', null, k), h('span', null, t));
  const both = [r(moveKeys(), 'Se déplacer'), r('Espace', 'Sauter'), r('Souris', 'Regarder')];
  const prop = [r(keyName('KeyE') + ' ou clic', 'Devenir l’objet visé'), r('Molette', 'Pivoter sur place (quart de tour pour un meuble)'), r(keyName('KeyF'), 'Poser un leurre'), r(keyName('KeyR'), 'Prout-turbo'), r(keyName('KeyT'), 'Provoquer (bonus d’XP)')];
  const hunt = [r('Clic', 'Tirer une ventouse'), r(keyName('KeyF'), 'Flair : flèche vers le plus proche'), r(keyName('KeyR'), 'Klaxon : révèle les Bidules proches à travers les murs'), r(keyName('KeyE'), 'Allumer la télé, la radio…')];
  const misc = [r('1 à 4', 'Emotes'), r('Entrée', 'Discuter'), r('Tab', 'Voir les joueurs'), r('Échap', 'Menu')];
  return h('div.controls', null, h('ul', null, both, misc), role !== 'hunter' && h('div', null, h('h3', null, 'Bidule'), h('ul', null, prop)), role !== 'prop' && h('div', null, h('h3', null, 'Fouineur'), h('ul', null, hunt)));
};
export const raceControls = () => { const r = (k: string, t: string) => h('li', null, h('kbd', null, k), h('span', null, t)); return h('div.controls', null, h('ul', null, r(moveKeys(), 'Courir'), r('Espace', 'Sauter'), r('Souris', 'Regarder'), r(keyName('KeyE') + ' ou Maj', 'Plonger : un bond en avant, même en l’air')), h('ul', null, r('Clic', 'Pousser le coureur devant toi'), r('1 à 4', 'Emotes'), r('Entrée', 'Discuter'), r('Tab', 'Classement'))); };
export function helpPanel() {
  panel('Comment jouer', h('div', null, h('h3', null, 'La Grande Culbute'), h('p', null, 'Des épreuves à la suite : des courses d’obstacles et des arènes de survie. En élimination, seuls les meilleurs passent à l’épreuve suivante. Aux points, tout le monde joue jusqu’au bout.'), raceControls(), h('h3', null, 'Prop Hunt'),
    h('p', null, h('b.prop', null, 'Les Bidules'), ' se changent en n’importe quel objet, même un frigo ou un lit, et tentent de passer pour du mobilier. Un gros objet encaisse mieux, un petit se cache mieux. Attention : ils couinent tout seuls, de plus en plus souvent, et une bulle s’affiche au-dessus d’eux.'),
    h('p', null, h('b.hunter', null, 'Les Fouineurs'), ' ont un lance-ventouse. Chaque vrai meuble touché leur coûte de l’énergie ; à zéro, ils s’évanouissent 7 secondes. Des flèches leur montrent d’où viennent les couinements.'), controls()));
}
