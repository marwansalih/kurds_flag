// Minimal static server for tests: serves the repository root, like GitHub Pages does,
// or the Vite build with ROOT=dist.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(repo, process.env.ROOT || '.');
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.bin': 'application/octet-stream',
  '.webmanifest': 'application/manifest+json',
  '.md': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
};

// Service worker tests: /h/<name>/... serves the same files as if on GitHub Pages (so the app registers
// its service worker), each <name> being its own scope. GET /__bump/<name> simulates a new deploy of sw.js;
// GET /__app/<name> simulates a new deploy of the page and app.js only.
const versions = new Map(),
  apps = new Map();

http
  .createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const bump = p.match(/^\/__bump\/([\w-]+)$/);
    if (bump) {
      versions.set(bump[1], (versions.get(bump[1]) || 0) + 1);
      res.writeHead(204).end();
      return;
    }
    const app = p.match(/^\/__app\/([\w-]+)$/);
    if (app) {
      apps.set(app[1], (apps.get(app[1]) || 0) + 1);
      res.writeHead(204).end();
      return;
    }
    const hosted = p.match(/^\/h\/([\w-]+)(\/.*)$/);
    if (hosted) p = hosted[2];
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(root, p);
    if (!file.startsWith(root + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    try {
      let body = await readFile(file);
      // Hosted mode: the app's "is this GitHub Pages?" check (same text in the source and the minified build) is true.
      if (hosted && p === '/app.js')
        body = Buffer.from(
          body.toString().replaceAll('/github\\.io$/.test(location.hostname)', 'true') + `\nwindow.__appDeploy = ${apps.get(hosted[1]) || 0};\n`,
        );
      if (hosted && p === '/index.html') body = Buffer.from(body.toString().replace('</body>', `<!-- app deploy ${apps.get(hosted[1]) || 0} -->\n</body>`));
      if (hosted && p === '/sw.js') body = Buffer.concat([body, Buffer.from(`\n// test deploy ${versions.get(hosted[1]) || 0}\n`)]);
      res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
    }
  })
  .listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
