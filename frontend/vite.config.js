import { defineConfig, transformWithEsbuild } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    {
      name: 'treat-js-files-as-jsx',
      async transform(code, id) {
        if (!id.match(/src\/.*\.js$/)) return null;

        return transformWithEsbuild(code, id, {
          loader: 'jsx',
          jsx: 'automatic',
        });
      },
    },
    react(),
  ],
  server: {
    port: 3000,
    host: '127.0.0.1',
    proxy: {
      '/auth': 'http://127.0.0.1:5000',
      '/devices': 'http://127.0.0.1:5000',
      '/readings': 'http://127.0.0.1:5000',
      '/energy': 'http://127.0.0.1:5000',
      '^/dashboard($|/|\\?)': 'http://127.0.0.1:5000',
      '/alerts': 'http://127.0.0.1:5000',
      '/ingest': 'http://127.0.0.1:5000',
      '/settings': 'http://127.0.0.1:5000',
      '/power': 'http://127.0.0.1:5000',
    },
  },
  optimizeDeps: {
    force: true,
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
});
