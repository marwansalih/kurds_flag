// Vite (issue #15): dev server and a static production build in dist/.
// The build keeps every file at the same path as in the repository root, without hashes, because
// sw.js precaches files by name and GitHub Pages serves the site under /kurds_flag/ (relative base).
// Vendored code (gifenc, face-api) and the GIF worker are copied as they are, not re-bundled.
import { cpSync, existsSync } from 'node:fs';
import { defineConfig } from 'vite';

// Files the page doesn't reference directly in HTML or CSS, copied into dist/ unchanged.
const STATIC = [
  'sw.js',
  'gif-worker.js',
  'gifenc.esm.js',
  'gifenc-LICENSE.md',
  'lib',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'og.png',
  'screenshot-narrow.png',
  'screenshot-wide.png',
  'manifest.webmanifest',
  'fonts',
  'i18n',
  'src', // bundled into app.js too; sw.js precaches the source files by name, so they must exist
];
const VENDOR = /(^|\/)(gifenc\.esm\.js|lib\/face-api\.esm\.js)$/;

export default defineConfig({
  base: './',
  publicDir: false,
  server: { port: 5173 },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsDir: '',
    assetsInlineLimit: 0,
    modulePreload: false,
    rollupOptions: {
      external: (id) => VENDOR.test(id),
      output: {
        entryFileNames: 'app.js',
        chunkFileNames: '[name].js',
        assetFileNames: (a) => {
          const name = a.names?.[0] || a.name || '';
          if (name.endsWith('.css')) return 'app.css';
          if (name.endsWith('.woff2')) return 'fonts/[name][extname]';
          return '[name][extname]';
        },
      },
    },
  },
  plugins: [
    {
      // In the build, src/ is bundled into app.js: drop the hints that preload the separate modules.
      name: 'drop-module-preloads',
      transformIndexHtml: (html) => html.replace(/<link rel="modulepreload" href="src\/[^"]+"[^>]*>\n?/g, ''),
    },
    {
      name: 'copy-static',
      apply: 'build',
      closeBundle() {
        for (const f of STATIC) if (existsSync(f)) cpSync(f, `dist/${f}`, { recursive: true });
      },
    },
  ],
});
