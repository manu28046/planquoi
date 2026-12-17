// Tous les réglages d'équilibrage au même endroit.
export const PROTOCOL = 1;
export const TICK_HZ = 20;
export const MAX_PLAYERS = 12;

export const GRAVITY = 22;
export const JUMP_V = 9.3; // ~1,95 unité de haut
export const SPEED = { prop: 5.6, hunter: 6.1 };
export const BLOB = { r: 0.42, h: 1.15, hp: 60 };
export const HUNTER = { r: 0.42, h: 1.3, eye: 1.05 };

export const SHOT = { cooldown: 0.38, damage: 22, range: 70, missCost: 7, hitRefund: 12 };
export const KO_TIME = 7;

export const TRANSFORM = { range: 4.5, /** portée pour les meubles géants */ bigRange: 8, cooldown: 4 };
export const ABILITIES = {
  decoy: { cd: 32, name: 'Leurre' },
  dash: { cd: 15, dur: 2.2, mult: 1.75, name: 'Prout-turbo' },
  sonar: { cd: 16, dur: 3, name: 'Flair' },
  honk: { cd: 28, radius: 11, unlock: 30, reveal: 1.4, name: 'Klaxon' },
  taunt: { cd: 4 },
  /** mode Double Agent : leurres plus fréquents, plusieurs à la fois */ agentDecoy: { cd: 13, max: 3 },
};
/** Les Bidules couinent tout seuls de plus en plus souvent : personne ne reste introuvable. */
export const SQUEAK = { start: 21, end: 8, /** distance à laquelle les Fouineurs voient la flèche */ range: 20, /** dernières secondes : bulles visibles à travers les murs */ final: 20 };
/** Ce que chaque bruit affiche à l'écran : le jeu doit se jouer sans le son. */
export const SQUEAK_WORDS = ['POUET !', 'COIN COIN !', 'PROUT !', 'HIHIHI !', 'YOUHOU !', 'TADAAA !', 'PFUIIIT !', 'BURP !'];

export const DURATIONS = [120, 180, 240, 300];
/** Nombre de courses d'un tournoi de la Culbute. */
export const RACE_ROUNDS = [3, 5, 9];
export const HIDE_TIMES = [15, 25, 40];
export const RECONNECT_GRACE = 45; // secondes

export function autoHunters(n: number): number { return n <= 1 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : n <= 11 ? 3 : 4; }

export function xpForLevel(l: number) { return 100 + (l - 1) * 45; }
export function levelOf(xp: number) { let l = 1; while (xp >= xpForLevel(l)) { xp -= xpForLevel(l); l++; } return { level: l, into: xp, need: xpForLevel(l) }; }

/** Cosmétique uniquement. `lvl` = niveau qui débloque. */
export const COLORS = ['#ff5a3c', '#ffc531', '#3ecfa4', '#4aa8ff', '#b07cff', '#ff8fc0', '#9ad14b', '#fff1d6', '#ff9a3d', '#5c6b8a'];
export const HATS = [
  { id: 'none', name: 'Tête nue', lvl: 1 }, { id: 'cap', name: 'Casquette', lvl: 1 }, { id: 'cone', name: 'Cône de chantier', lvl: 1 },
  { id: 'chef', name: 'Toque', lvl: 2 }, { id: 'egg', name: 'Œuf au plat', lvl: 3 }, { id: 'top', name: 'Haut-de-forme', lvl: 4 },
  { id: 'prop', name: 'Hélice', lvl: 6 }, { id: 'crown', name: 'Couronne', lvl: 8 },
];
export const FACES = [{ id: 'happy', name: 'Ravi' }, { id: 'wide', name: 'Ahuri' }, { id: 'sleepy', name: 'Blasé' }, { id: 'cyclops', name: 'Cyclope' }];
export const EMOTES = ['Danse', 'Coucou', 'Toupie', 'Fou rire'];
