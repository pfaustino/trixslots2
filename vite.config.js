import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/trixslots2/' : '/',
  server: {
    host: true,
    port: 5173,
  },
}));
