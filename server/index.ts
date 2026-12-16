import { createGameServer } from './app.ts';

const port = Number(process.env.PORT) || 3000;
const origins = process.env.ALLOWED_ORIGINS?.split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
createGameServer({ origins }).listen(port, '0.0.0.0', () => console.log(`PLANQUOI ?! — serveur prêt sur http://localhost:${port}`));
