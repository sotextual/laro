import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
// Website-only files that would add size to the app without being used.
const UNUSED = ['/sw.js', '/offline.html', '/manifest.webmanifest'];

export default defineConfig({
  base: './',
  publicDir: `${root}public`,
  resolve: { alias: { '@': root.replace(/\/$/, '') } },
  plugins: [react(), {
    name: 'leave-out-website-files',
    async closeBundle() {
      const { rm } = await import('node:fs/promises');
      for (const file of [...UNUSED, '/family', '/icons']) await rm(new URL(`./dist${file}`, import.meta.url), { recursive: true, force: true });
    },
  }],
  build: { outDir: 'dist', emptyOutDir: true, target: 'safari16' },
});
