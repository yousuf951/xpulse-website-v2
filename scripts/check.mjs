// Checks the built site in dist/ before it ships (run by `npm run check` and on every push):
//  - every internal link, image, script and stylesheet points at a file that exists
//  - every #anchor link lands on an element with that id, on the page it points to
//  - no page repeats an id; every <img> has alt text, width and height
//  - every page has one <h1>, a title, a description and a canonical link
//  - the inline boot script's hash matches the one allowed by the Content-Security-Policy in render.yaml
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOOT_HASH } from './lib/boot.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const problems = [];
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const pages = walk(dist).filter((f) => f.endsWith('.html'));
const urlOf = (file) => '/' + relative(dist, file).replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
const fileFor = (path) => {
  const p = join(dist, decodeURIComponent(path));
  return [p, join(p, 'index.html'), `${p}.html`].find((f) => existsSync(f) && statSync(f).isFile());
};
const idsOf = new Map(pages.map((f) => [urlOf(f), new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));

for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  const here = urlOf(file) || '/';
  const say = (msg) => problems.push(`${here}: ${msg}`);

  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) say(`id "${id}" is used more than once`);

  if ((html.match(/<h1[\s>]/g) || []).length !== 1) say('needs exactly one <h1>');
  for (const re of [/<title>[^<]+<\/title>/, /<meta name="description" content="[^"]+">/, /<link rel="canonical" href="[^"]+">/]) if (!re.test(html)) say(`missing ${re.source.slice(0, 30)}…`);

  for (const m of html.matchAll(/<img\s[^>]*>/g)) {
    const tag = m[0];
    if (!/\salt="/.test(tag)) say(`image without alt: ${tag.slice(0, 80)}`);
    if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) say(`image without width/height: ${tag.slice(0, 80)}`);
  }

  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g), ...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) => (m[0].includes('srcset') ? m[1].split(',').map((s) => s.trim().split(' ')[0]) : [m[1]]));
  for (const css of html.matchAll(/url\((\/[^)]+)\)/g)) refs.push(css[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:)/.test(ref)) continue;
    const [pathq, hash] = ref.split('#');
    const path = pathq.split('?')[0];
    const target = path === '' ? here : path;
    if (path && !fileFor(path.replace(/#.*$/, ''))) { say(`broken link ${ref}`); continue; }
    if (hash && path.endsWith('.svg')) {
      if (!readFileSync(fileFor(path), 'utf8').includes(`id="${hash}"`)) say(`icon ${ref} is not in the sprite`);
    } else if (hash) {
      const page = path === '' ? here : path.replace(/\/$/, '') || '/';
      const set = idsOf.get(page === '/' ? '/' : page) || idsOf.get(target);
      if (hash !== 'top' && !(set && set.has(hash))) say(`anchor ${ref} has no matching id`);
    }
  }
}

const render = readFileSync(join(root, 'render.yaml'), 'utf8');
if (!render.includes(`'${BOOT_HASH}'`)) problems.push(`render.yaml: the Content-Security-Policy must allow '${BOOT_HASH}' (the inline boot script changed)`);

if (problems.length) {
  console.error(`${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} pages: links, anchors, ids, images, headings and the security policy are all in order.`);
