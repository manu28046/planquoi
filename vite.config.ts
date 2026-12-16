import { defineConfig } from 'vite';

// base relative : le jeu fonctionne aussi bien sur https://pseudo.github.io/mon-depot/ qu'à la racine.
export default defineConfig({
  root: 'client',
  base: './',
  build: { outDir: '../dist/client', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { port: 5173, host: true, proxy: { '/socket.io': { target: 'http://localhost:3000', ws: true }, '/health': 'http://localhost:3000' } },
});
