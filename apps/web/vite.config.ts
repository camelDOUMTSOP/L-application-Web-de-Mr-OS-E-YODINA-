import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: false } },
  },
  build: { sourcemap: false, target: 'es2022' },
  // Le paquet partagé est publié en TypeScript : il doit être compilé avec le bundle SSR.
  ssr: { noExternal: ['@yodina/shared'] },
});
