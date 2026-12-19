import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

/**
 * Self-contained script-tag bundle: React, react-dom, zod/mini and the Tailwind CSS in ONE file.
 * No bundler, import map or <link> needed:
 *   <script src=".../dist/standalone/dynamic-forms.js" defer></script>
 * Exposes `window.DynamicForms.mountForms(root?)` and auto-mounts every [data-form-id] on the page.
 */

/** Move the extracted CSS into the JS bundle: it is injected as one <style> tag when the script runs. */
const inlineCss = () => ({
  name: 'inline-css-into-js',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const cssKeys = Object.keys(bundle).filter((k) => k.endsWith('.css'));
    const css = cssKeys.map((k) => String(bundle[k].source)).join('\n');
    const entry = Object.values(bundle).find((c) => c.type === 'chunk' && c.isEntry);
    if (!css || !entry) throw new Error('inline-css-into-js: no CSS or entry chunk found');
    const inject = `(function(){if(typeof document==='undefined')return;var s=document.createElement('style');s.setAttribute('data-dynamic-forms','');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})();`;
    entry.code = inject + entry.code;
    cssKeys.forEach((k) => delete bundle[k]);
  },
});

export default defineConfig({
  plugins: [react(), inlineCss()],
  // lib mode does not replace this; React reads it at runtime
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: 'dist/standalone',
    emptyOutDir: true,
    cssCodeSplit: false,
    lib: {
      entry: fileURLToPath(new URL('./src/lib/loader.tsx', import.meta.url)),
      name: 'DynamicForms',
      formats: ['iife'],
      fileName: () => 'dynamic-forms.js',
    },
  },
});
