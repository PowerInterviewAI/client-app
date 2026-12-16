import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// Served, not built: `import.meta.env.DEV` is what points the socket at the local backend.
export default defineConfig({
  root: __dirname,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, '../../../src/renderer') } },
  server: { port: 15998, strictPort: true },
});
