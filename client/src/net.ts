// Connexion au serveur : adresse, réveil, reprise automatique après une coupure, horloge commune.
import { io, type Socket } from 'socket.io-client';
import { PROTOCOL } from '../../shared/rules.ts';
import type { Ack, Fx, Results, RoomView, Snap } from '../../shared/protocol.ts';
import { myLevel, profile, session } from './profile.ts';

/** VITE_SERVER_URL est défini au moment du build (GitHub Pages). Sans lui, on parle au serveur qui a servi la page. */
export const SERVER = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim().replace(/\/$/, '') || location.origin;

export interface Handlers { status(s: 'wake' | 'on' | 'off'): void; state(v: RoomView): void; snap(s: Snap): void; fx(f: Fx): void; pos(p: [number, number, number, number, boolean]): void; results(r: Results): void; chat(m: { from: string; color: number; text: string; chan: string }): void; out(reason: string): void }

export class Net {
  s: Socket; online = false; ping = 0; private off = 0; private best = Infinity; private tries = 0;
  constructor(private h: Handlers) {
    this.s = io(SERVER, { transports: ['websocket', 'polling'], reconnectionDelay: 600, reconnectionDelayMax: 3000, timeout: 70_000 });
    this.s.on('connect', () => { this.online = true; this.best = Infinity; this.tries = 0; this.sync(); h.status('on'); void this.resume(); });
    this.s.on('disconnect', () => { this.online = false; h.status('off'); if (this.s.active === false) this.s.connect(); });
    this.s.on('connect_error', () => h.status(++this.tries > 0 && !this.online ? 'wake' : 'off'));
    for (const k of ['state', 'snap', 'fx', 'pos', 'results', 'chat'] as const) this.s.on(k, (v: any) => (h[k] as (a: any) => void)(v));
    this.s.on('kicked', () => this.lost('L’hôte t’a retiré du salon.')); this.s.on('replaced', () => this.lost('Ce salon est ouvert dans un autre onglet.'));
    setInterval(() => this.sync(), 4000);
  }
  private lost(r: string) { session.room = null; this.h.out(r); }
  private sync() { if (!this.online) return; const t = performance.now(); this.s.emit('time', (srv: number) => { const rtt = performance.now() - t; this.ping = Math.round(rtt); this.best += 3; if (rtt <= this.best) { this.best = rtt; this.off = srv + rtt / 2 - performance.now(); } }); }
  /** Heure du serveur, estimée. */
  now() { return performance.now() + this.off; }
  hello(extra: object = {}) { return { v: PROTOCOL, token: session.token, name: profile.name, look: profile.look, level: myLevel(), ...extra }; }
  async enter(ev: 'create' | 'join' | 'quick', code?: string, back = false): Promise<Ack> {
    if (!this.online) return { ok: false, error: 'Le serveur se réveille encore. Réessaie dans un instant.' };
    try { const a: Ack = await this.s.timeout(8000).emitWithAck(ev, this.hello({ code, back })); if (a.ok) session.room = a.code!; return a; } catch { return { ok: false, error: 'Le serveur ne répond pas. Réessaie.' }; }
  }
  private async resume() { const c = session.room; if (!c) return; const a = await this.enter('join', c, true); if (!a.ok) this.lost(a.error === 'Aucun salon avec ce code. Vérifie les 4 lettres.' ? 'Le salon n’existe plus.' : a.error!); }
  leave() { this.s.emit('leave'); session.room = null; }
  send(ev: string, d?: unknown) { if (this.online) this.s.emit(ev, d); }
}
