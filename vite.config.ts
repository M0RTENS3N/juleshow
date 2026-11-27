import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const PORT = Number(process.env.PORT || 3000);

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': `http://127.0.0.1:${PORT}`,
      '/uploads': `http://127.0.0.1:${PORT}`,
      '/music': `http://127.0.0.1:${PORT}`,
      '/socket.io': { target: `http://127.0.0.1:${PORT}`, ws: true },
    },
  },
  test: { include: ['server/**/*.test.ts'] },
} as any);
