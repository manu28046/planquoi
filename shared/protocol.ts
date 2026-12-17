// Messages échangés entre client et serveur.
export interface Look { color: number; hat: number; face: number }
export type Role = 'prop' | 'hunter' | 'runner' | 'none';
export type Phase = 'lobby' | 'hide' | 'hunt' | 'end' | 'race';
export interface Settings { mode: string; map: string; duration: number; hide: number; hunters: number; max: number; events: boolean; public: boolean;
  /** jeu choisi */ game: 'hunt' | 'race'; /** Culbute : 'tour' (tournoi) ou une épreuve précise */ level: string; rounds: number; /** ajouter des épreuves de survie au tournoi */ survival: boolean }

export interface PlayerView { id: number; name: string; look: Look; level: number; role: Role; alive: boolean; ko: boolean; form: string; online: boolean; wins: number }
export interface DecoyView { id: number; type: string; x: number; y: number; z: number; yaw: number }
export interface MeView { hp: number; max: number; cds: Record<string, number>; koUntil: number; dashUntil: number; unlocked: boolean; /** agent double, et s'il lui reste sa fausse mort */ agent: boolean; spare: boolean; /** prochaine forme imposée (mode Roulette) */ nextForm: number }
export interface RoomView {
  code: string; host: number; you: number; phase: Phase; settings: Settings; seed: number;
  /** horodatages serveur (ms) */ now: number; endsAt: number; blindUntil: number; event: { id: string; until: number } | null;
  solo: boolean; players: PlayerView[]; decoys: DecoyView[]; me: MeView; toggles: number[]; race: RaceView | null;
}
export interface RaceView {
  round: number; rounds: number; level: string; seed: number; stage: 'intro' | 'play' | 'outro';
  /** départ de l'épreuve (ms serveur) : tous les obstacles bougent en fonction de ce temps */ t0: number; until: number;
  /** coureurs au départ */ target: number; done: number[]; out: number[]; playing: number[]; /** total de chacun, et points gagnés dans la dernière épreuve */ points: [number, number][]; gain: [number, number][];
  tiles: [number, number][]; doors: number[];
}
/** [id, x, y, z, yaw, pitch] */
export type SnapRow = [number, number, number, number, number, number];
export interface Snap { t: number; p: SnapRow[] }

export interface ResultRow { id: number; name: string; look: Look; role: Role; won: boolean; survived: number; finds: number; shots: number; missed: number; transforms: number; taunts: number; dist: number; xp: number; award: string; /** Culbute : textes affichés à la place du rôle et du score */ label?: string; detail?: string }
export interface Results { winner: 'props' | 'hunters' | 'race'; title: string; mode: string; rows: ResultRow[] }

/** Effets ponctuels diffusés à tous (son, particules, messages). */
export type Fx =
  | { k: 'shot'; id: number; to: [number, number, number]; hit: 'player' | 'decor' | 'decoy' | 'none' }
  | { k: 'hurt'; id: number } | { k: 'found'; id: number; by: number; text: string; x: number; y: number; z: number }
  | { k: 'form'; id: number; type: string } | { k: 'squeak'; id: number; n: number; x: number; y: number; z: number; show: boolean }
  | { k: 'emote'; id: number; n: number } | { k: 'dash'; id: number } | { k: 'honk'; id: number; x: number; y: number; z: number } | { k: 'hop' }
  | { k: 'sonar'; heat: number; id: number } | { k: 'reveal'; ids: number[] } | { k: 'vanish'; id: number; x: number; y: number; z: number } | { k: 'bonus'; s: number } | { k: 'decoy'; x: number; y: number; z: number } | { k: 'ko'; id: number }
  | { k: 'tile'; i: number; at: number } | { k: 'door'; i: number; open: boolean; x: number; y: number; z: number } | { k: 'push'; id: number; to: number } | { k: 'knock'; vx: number; vy: number; vz: number; by: number }
  | { k: 'splash'; id: number; x: number; y: number; z: number; out: boolean } | { k: 'arrive'; id: number; place: number } | { k: 'check'; n: number }
  | { k: 'toggle'; i: number; on: boolean } | { k: 'event'; id: string } | { k: 'info'; text: string };

export interface Ack { ok: boolean; error?: string; code?: string }
