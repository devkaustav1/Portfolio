import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { production } from './tools/production.mjs';

export default defineConfig({
  plugins: [react(), production()],
  server: { port: 5173, host: true },
  base: './',
  build: {
    // Vite's own files carry a fingerprint in their names and may be kept for ever; what is in public/assets may not (public/_headers, public/.htaccess, vercel.json).
    assetsDir: 'static',
    chunkSizeWarningLimit: 600,
    // Hosts of static sites show 404.html by themselves for addresses that do not exist.
    rollupOptions: { input: ['index.html', '404.html'] }
  }
});
