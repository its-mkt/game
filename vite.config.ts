/* 게임마다 주소가 따로 있다 (예: /game/ceo-talk/). 페이지마다 html 입구를 하나씩 둔다 */
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { GAMES } from './src/common/games';


export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 8000, strictPort: true },
  preview: { port: 8000, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, 'index.html'),
        ...Object.fromEntries(GAMES.map(({ id }) => [id, resolve(import.meta.dirname, `${id}/index.html`)]))
      }
    }
  },
  test: { environment: 'node' }
});
