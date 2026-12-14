import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  root: __dirname,
  base: './',
  plugins: [react()],
  build: {
    outDir: path.resolve(__dirname, '../../node_modules/.cache/mac-gate'),
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(__dirname, 'gate.html') },
  },
  resolve: { alias: { '@': path.resolve(__dirname, '../../src/renderer') } },
});
