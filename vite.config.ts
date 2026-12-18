/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

const externals = [
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
];
const isExternal = (id: string) =>
  externals.some((name) => id === name || id.startsWith(`${name}/`));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    dts({
      tsconfigPath: './tsconfig.build.json',
      entryRoot: 'src',
      include: ['src'],
      exclude: ['src/**/*.stories.tsx', 'src/**/*.test.tsx', 'src/test', 'src/showcase'],
    }),
  ],
  build: {
    lib: {
      // Entries: the components, the decorative effects (agent-ui/effects) and the charts (agent-ui/charts).
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        'effects/index': resolve(import.meta.dirname, 'src/effects/index.ts'),
        'effects/strokes/index': resolve(import.meta.dirname, 'src/effects/strokes/index.ts'),
        'charts/index': resolve(import.meta.dirname, 'src/charts/index.ts'),
        'charts/map/index': resolve(import.meta.dirname, 'src/charts/map/index.ts'),
        'charts/map/china': resolve(import.meta.dirname, 'src/charts/map/china.ts'),
        'charts/map/world': resolve(import.meta.dirname, 'src/charts/map/world.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
      cssFileName: 'agent-ui',
    },
    cssCodeSplit: false,
    sourcemap: true,
    rollupOptions: {
      external: isExternal,
      output: {
        // InkText's stroke data: one file per chunk next to its loader, named by first code point
        chunkFileNames: (chunk) =>
          chunk.facadeModuleId?.includes('/effects/strokes/data/')
            ? 'effects/strokes/data/[name]-[hash].js'
            : '[name]-[hash].js',
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.tsx'],
    css: false,
  },
});
