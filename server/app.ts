// Serveur HTTP + Socket.IO. Sert aussi le jeu compilé (dist/client) s'il est présent : un seul lien suffit alors pour tout.
import { createServer, type Server as HttpServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { Server, type Socket } from 'socket.io';
import { Room, type RoomTimings } from './room.ts';
import { PROTOCOL, TICK_HZ } from '../shared/rules.ts';
import type { Ack } from '../shared/protocol.ts';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O, trop faciles à confondre

export function createGameServer(opts: { origins?: string[]; timings?: Partial<RoomTimings> } = {}): HttpServer {
  const rooms = new Map<string, Room>();
  const root = resolve('dist/client');

  const http = createServer((req, res) => {
    const path = decodeURIComponentSafe((req.url ?? '/').split('?')[0]);
    if (path === '/health') {
      res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
      return res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: [...rooms.values()].reduce((n, r) => n + r.onlineCount, 0) }));
    }
    let file = normalize(join(root, path === '/' ? 'index.html' : path));
    if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Serveur PLANQUOI ?! en marche. Le jeu lui-même est sur GitHub Pages.');
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
    createReadStream(file).pipe(res);
  });

  const io = new Server(http, {
    cors: { origin: opts.origins?.length ? opts.origins : '*' },
    maxHttpBufferSize: 16_000, pingInterval: 10_000, pingTimeout: 12_000,
  });

  const newCode = () => { let c; do c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); while (rooms.has(c)); return c; };

  io.on('connection', (sock: Socket) => {
    let room: Room | null = null;
    let budget = 80, last = Date.now();

    // Limiteur de débit : 80 messages d'avance puis 60 par seconde.
    sock.use((_, next) => { const n = Date.now(); budget = Math.min(80, budget + (n - last) * 0.06); last = n; if (budget >= 1) { budget--; next(); } });
    const on = (ev: string, fn: (...a: any[]) => void) => sock.on(ev, (...a) => { try { fn(...a); } catch (e) { console.error(`[${ev}]`, e); } });
    const enter = (r: Room, hello: any): Ack => {
      if (room && room !== r) { room.leave(sock, true); room = null; }
      const error = r.join(sock, hello);
      if (error) return { ok: false, error };
      room = r;
      return { ok: true, code: r.code };
    };
    const checked = (hello: any, ack: unknown, fn: () => Ack) => {
      if (typeof ack !== 'function') return;
      if (hello?.v !== PROTOCOL) return ack({ ok: false, error: 'Le jeu a été mis à jour : recharge la page.' });
      ack(fn());
    };
    const create = (hello: any, pub: boolean) => {
      if (rooms.size >= 200) return { ok: false, error: 'Le serveur est plein. Réessaie dans quelques minutes.' };
      const r = new Room(newCode(), io, opts.timings); r.settings.public = pub; rooms.set(r.code, r);
      return enter(r, hello);
    };

    on('create', (hello, ack) => checked(hello, ack, () => create(hello, false)));
    on('join', (hello, ack) => checked(hello, ack, () => {
      const r = rooms.get(String(hello?.code ?? '').toUpperCase().trim());
      return r ? enter(r, hello) : { ok: false, error: 'Aucun salon avec ce code. Vérifie les 4 lettres.' };
    }));
    on('quick', (hello, ack) => checked(hello, ack, () => {
      const open = [...rooms.values()].filter(r => r.settings.public && r.onlineCount > 0 && r.onlineCount < r.settings.max)
        .sort((a, b) => Number(b.phase === 'lobby') - Number(a.phase === 'lobby') || b.onlineCount - a.onlineCount)[0];
      return open ? enter(open, hello) : create(hello, true);
    }));
    on('leave', () => { room?.leave(sock, true); room = null; });
    on('time', (ack) => { if (typeof ack === 'function') ack(Date.now()); });
    for (const ev of ['look', 'settings', 'start', 'chat', 'move', 'shoot', 'transform', 'ability', 'emote', 'taunt', 'interact', 'swap', 'kick', 'stop', 'push', 'dive', 'touch'] as const)
      on(ev, (data) => room?.handle(sock, ev, data));
    sock.on('disconnect', () => { room?.leave(sock, false); room = null; });
  });

  const loop = setInterval(() => {
    for (const [code, r] of rooms) {
      try { r.tick(Date.now()); } catch (e) { console.error(`[salon ${code}]`, e); }
      if (r.dead) rooms.delete(code);
    }
  }, 1000 / TICK_HZ);
  http.on('close', () => { clearInterval(loop); });
  return http;
}

function decodeURIComponentSafe(s: string) { try { return decodeURIComponent(s); } catch { return '/'; } }
