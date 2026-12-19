import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import pkg from './package.json' with { type: 'json' };

const src = fileURLToPath(new URL('./src', import.meta.url));

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react()],

  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
    coverage: { provider: 'v8', reporter: ['text', 'html'], exclude: ['src/setupTests.ts', 'src/mocks/**'] },
  },

  build: {
    // minified by Vite's default minifier; no separate terser plugin needed
    rolldownOptions: {
      external: ['react', 'react/jsx-runtime', 'react-dom', /^zod(\/.*)?$/],
      input: {
        form: fileURLToPath(new URL('./src/components/Form.tsx', import.meta.url)),
        loader: fileURLToPath(new URL('./src/lib/loader.tsx', import.meta.url)),
      },
      output: { format: 'esm', dir: 'dist', entryFileNames: 'entry-[name].js' },
    },
  },

  resolve: { alias: { '@': src } },
});
