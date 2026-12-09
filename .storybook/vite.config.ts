import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Storybook gets its own Vite config so the library build (lib mode, d.ts) stays out of it.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
