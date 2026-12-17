import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { port: 5173, strictPort: true },
  build: {
    target: 'es2020',
    // Phaser is one large, separately cached chunk; the shell loads before it.
    chunkSizeWarningLimit: 1600,
  },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
});
