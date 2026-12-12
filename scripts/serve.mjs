// Local preview of dist/ with the same clean URLs as the host (/pricing → dist/pricing/index.html).
// Usage: npm run dev  (builds first, then serves on http://localhost:4321, or PORT).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = +(process.env.PORT || 4321);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

// The same Content-Security-Policy the host sends (render.yaml), so a blocked script shows up here too.
const yaml = await readFile(join(dist, '..', 'render.yaml'), 'utf8');
const csp = (yaml.match(/name: Content-Security-Policy\s+value: "([^"]+)"/) || [])[1];

async function file(p) { try { const s = await stat(p); return s.isFile() ? p : null; } catch { return null; } }

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const safe = normalize(join(dist, path));
  if (!safe.startsWith(dist)) { res.writeHead(400).end(); return; }
  const hit = (await file(safe)) || (await file(join(safe, 'index.html'))) || (await file(`${safe}.html`));
  const target = hit || join(dist, '404.html');
  res.writeHead(hit ? 200 : 404, { 'Content-Type': types[extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...(csp ? { 'Content-Security-Policy': csp.replace(' upgrade-insecure-requests', '') } : {}) });
  res.end(await readFile(target));
}).listen(port, () => console.log(`X Pulse preview on http://localhost:${port}`));
