import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// CustomerIQ is a static, client-only SPA (ADD §11). A relative base keeps
// asset URLs correct when served from a GitHub Pages project sub-path.
export default defineConfig({
  base: './',
  plugins: [react()],
});
