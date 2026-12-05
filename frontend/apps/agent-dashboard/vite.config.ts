import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Anything outside your own feature is imported as '@/...', which is what makes
  // the boundary rule in @tourpass/config/eslint/boundaries enforceable.
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5174 },
  preview: { port: 5174 },
});
