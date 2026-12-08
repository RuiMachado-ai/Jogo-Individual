import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        nivel1: resolve(__dirname, 'nivel1.html'),
        nivel2: resolve(__dirname, 'nivel2.html'),
        gameover: resolve(__dirname, 'gameover.html'),
        vitoria: resolve(__dirname, 'vitoria.html'),
      },
    },
  },
});