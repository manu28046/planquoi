// Registre des modes : pour en créer un, ajouter une entrée ici. Le serveur lit ces réglages, rien d'autre à câbler.
export interface ModeDef {
  id: string; name: string; tagline: string; desc: string;
  /** les Bidules trouvés rejoignent les Fouineurs */ infect?: boolean;
  /** un seul Fouineur au départ, quel que soit le nombre de joueurs */ oneHunter?: boolean;
  /** événements aléatoires toujours actifs */ events?: boolean;
  /** alternance recherche / yeux bandés, en secondes */ waves?: { seek: number; blind: number };
  /** contre-la-montre : durée de départ et secondes gagnées par Bidule trouvé */ rush?: { start: number; bonus: number };
  /** toutes les N secondes, chaque Bidule devient un objet au hasard (il ne choisit pas) */ roulette?: number;
  /** nombre de types d'objets dans toute la carte */ kinds?: number;
  /** un Bidule sur trois est agent double */ agents?: boolean;
}
export const MODES: ModeDef[] = [
  { id: 'classic', name: 'Classique', tagline: 'Survivre ou tout fouiller', desc: 'Les Bidules tiennent jusqu’au bout du chrono. Les Fouineurs doivent tous les trouver.' },
  { id: 'infection', name: 'Infection', tagline: 'Trouvé ? Tu changes de camp', desc: 'Un seul Fouineur au départ. Chaque Bidule trouvé le rejoint. Le dernier caché gagne.', infect: true, oneHunter: true },
  { id: 'waves', name: 'Cache-cache', tagline: '1, 2, 3… on bouge !', desc: 'Les Fouineurs cherchent 35 s, puis se bandent les yeux 9 s : tout le monde change de cachette.', waves: { seek: 35, blind: 9 } },
  { id: 'chaos', name: 'Chaos', tagline: 'La maison devient folle', desc: 'Les règles du Classique, avec un événement absurde toutes les 20 secondes environ.', events: true },
  { id: 'agent', name: 'Double agent', tagline: 'Trouvé ? Pas si sûr', desc: 'Un Bidule sur trois est agent double, en secret : il pose jusqu’à 3 leurres et, la première fois qu’on le trouve, il s’éclipse à l’autre bout de la carte.', agents: true },
  { id: 'roulette', name: 'Roulette', tagline: 'Tu ne choisis pas ta forme', desc: 'Toutes les 18 secondes, chaque Bidule devient un objet au hasard. Pastèque dans la salle de bain ? Débrouille-toi.', roulette: 18 },
  { id: 'clones', name: 'Clones', tagline: 'Trois objets, partout', desc: 'La carte ne contient que trois sortes d’objets. Tout le monde se ressemble, les Fouineurs deviennent fous.', kinds: 3 },
  { id: 'rush', name: 'Contre-la-montre', tagline: '75 secondes, et ça presse', desc: 'Les Fouineurs n’ont que 75 secondes, mais chaque Bidule trouvé leur en rend 20.', rush: { start: 75, bonus: 20 } },
];
export const modeById = (id: string) => MODES.find(m => m.id === id) ?? MODES[0];

/** Événements aléatoires. Les multiplicateurs sont appliqués par le serveur ET le client. */
export interface EventDef { id: string; name: string; text: string; dur: number; gravity?: number; propSpeed?: number; hunterSpeed?: number; hunterScale?: number }
export const EVENTS: EventDef[] = [
  { id: 'moon', name: 'Gravité lunaire', text: 'Quelqu’un a oublié de payer la gravité.', dur: 14, gravity: 0.32 },
  { id: 'fog', name: 'Brouillard', text: 'La bouilloire a explosé. On n’y voit plus rien.', dur: 15 },
  { id: 'fast', name: 'Bidules sous caféine', text: 'Tous les Bidules courent comme des dératés.', dur: 12, propSpeed: 1.6 },
  { id: 'dark', name: 'Panne de courant', text: 'Qui a encore branché le grille-pain et la bouilloire ?', dur: 15 },
  { id: 'bounce', name: 'Meubles à ressort', text: 'Tous les objets sautillent. Même les vrais.', dur: 13 },
  { id: 'tiny', name: 'Mini-Fouineurs', text: 'Les Fouineurs sont passés à 60 °C au lave-linge.', dur: 14, hunterScale: 0.5 },
  { id: 'ducks', name: 'Averse de canards', text: 'Prévisions météo : coin-coin.', dur: 12 },
  { id: 'disco', name: 'Disco', text: 'La maison a trouvé la boule à facettes.', dur: 14 },
  { id: 'alarm', name: 'Alarme', text: 'Tous les Bidules couinent en même temps !', dur: 5 },
];
export const eventById = (id?: string | null) => EVENTS.find(e => e.id === id);
