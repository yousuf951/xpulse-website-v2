// Builds the site into dist/: no dependencies, Node 20+.
//
//   src/pages/*.html   one file per page: a front-matter block, then the page's <main>
//   src/css/*.css      base.css on every page, plus the page's own sheet (front matter `css`), inlined
//   src/js/*.js        copied, and linked with a content hash so browsers never keep a stale copy
//   src/assets/        copied as is (fonts, photos, brand marks)
//   src/site.json      business details used by the shared pieces in scripts/lib/components.mjs
//
// Pages use {{ site.key }} for a detail and {{ name key="value" }} for a shared piece.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeComponents, esc } from './lib/components.mjs';
import { BOOT } from './lib/boot.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => join(root, 'src', ...p);
const out = (...p) => join(root, 'dist', ...p);
const site = JSON.parse(readFileSync(src('site.json'), 'utf8'));
const C = makeComponents({ site, root });


// BASE serves the site from a sub-folder, for a preview such as GitHub Pages (BASE=/xpulse-website-v2).
// Every root link is prefixed, and the preview is kept out of search results so it never competes with the live site.
const BASE = (process.env.BASE || '').replace(/\/+$/, '');
const withBase = (html) => !BASE ? html : html
  .replace(/(\s(?:href|src|action)=")\/(?!\/)/g, `$1${BASE}/`)
  .replace(/url\(\/(?!\/)/g, `url(${BASE}/`)
  .replace(/(\ssrcset=")([^"]+)"/g, (m, a, list) => `${a}${list.replace(/(^|,\s*)\//g, `$1${BASE}/`)}"`)
  .replace('<meta name="robots" content="noindex">\n', '')
  .replace('</title>', '</title>\n<meta name="robots" content="noindex, nofollow">');

const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);
const minCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n+/g, '\n').trim();

function frontMatter(text, file) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { data, body: text.slice(m[0].length) };
}

function render(body, page) {
  return body.replace(/\{\{\s*([\w.-]+)((?:\s+[\w-]+="[^"]*")*)\s*\}\}/g, (all, name, args) => {
    if (name.startsWith('site.')) {
      const v = name.slice(5).split('.').reduce((o, k) => o?.[k], site);
      if (v === undefined) throw new Error(`${page.file}: unknown ${name}`);
      return esc(v);
    }
    if (!C[name]) throw new Error(`${page.file}: unknown piece {{ ${name} }}`);
    const attrs = { page };
    for (const a of args.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
    return C[name](attrs);
  });
}

const jsonLd = () => JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${site.url}/#org`,
  name: site.name,
  legalName: site.legal,
  url: `${site.url}/`,
  logo: `${site.url}/assets/brand/apple-touch-icon.png`,
  image: `${site.url}/assets/brand/og-image.jpg`,
  description: site.summary,
  telephone: '+1-508-475-7997',
  email: site.email,
  address: { '@type': 'PostalAddress', streetAddress: site.street, addressLocality: site.locality, addressRegion: site.region, postalCode: site.postal, addressCountry: 'US' },
  areaServed: { '@type': 'Country', name: 'United States' },
  sameAs: site.social.filter((s) => s.id !== 'whatsapp').map((s) => s.href)
}).replace(/</g, '\\u003c');

function layout(page, main, css, scripts) {
  const url = `${site.url}${page.path === '/' ? '/' : page.path}`;
  const title = page.title;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="X Pulse">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${site.url}/assets/brand/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The X Pulse office in Needham Heights, Massachusetts">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0a0a0b">
<link rel="icon" href="/assets/brand/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/geist-latin-var.woff2" as="font" type="font/woff2" crossorigin>
${page.path === '/' ? `<link rel="preload" href="/assets/fonts/instrument-serif-latin-400-italic.woff2" as="font" type="font/woff2" crossorigin>\n<script type="application/ld+json">${jsonLd()}</script>\n` : ''}${page.noindex ? '<meta name="robots" content="noindex">\n' : ''}<script>${BOOT}</script>
<style>${css}</style>
</head>
<body class="pg-${page.id}">
<a class="skip" href="#top">Skip to content</a>
${C.nav({ page })}
<main id="top">
${main}
</main>
${C.footer({ page })}
${scripts}
</body>
</html>
`;
}

// ---------------------------------------------------------------------------------------------
rmSync(out(), { recursive: true, force: true });
mkdirSync(out(), { recursive: true });
cpSync(src('assets'), out('assets'), { recursive: true });
cpSync(src('js'), out('js'), { recursive: true });

const jsHash = Object.fromEntries(readdirSync(src('js')).map((f) => [f, hash(readFileSync(src('js', f)))]));
const script = (f) => {
  if (!jsHash[`${f}.js`]) throw new Error(`No script src/js/${f}.js`);
  return `<script src="/js/${f}.js?v=${jsHash[`${f}.js`]}" defer></script>`;
};
const base = readFileSync(src('css', 'base.css'), 'utf8');

const pages = readdirSync(src('pages')).filter((f) => f.endsWith('.html'));
const built = [];
for (const file of pages) {
  const { data, body } = frontMatter(readFileSync(src('pages', file), 'utf8'), file);
  const id = file.replace(/\.html$/, '');
  const page = { id, file, path: id === 'index' ? '/' : `/${id}`, ...data };
  for (const k of ['title', 'description']) if (!page[k]) throw new Error(`${file}: front matter needs ${k}`);

  const sheets = [base, ...(page.css ? page.css.split(/\s*,\s*/).map((c) => readFileSync(src('css', `${c}.css`), 'utf8')) : [])];
  const scripts = ['site', ...(page.js ? page.js.split(/\s*,\s*/) : [])].map(script).join('\n');
  const html = layout(page, render(body, page).trim(), minCss(sheets.join('\n')), scripts);

  const dest = id === 'index' ? out('index.html') : id === '404' ? out('404.html') : out(id, 'index.html');
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, withBase(html));
  built.push(page);
}

const listed = built.filter((p) => !p.noindex).sort((a, b) => (a.path === '/' ? -1 : b.path === '/' ? 1 : a.path.localeCompare(b.path)));
writeFileSync(out('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map((p) => `  <url><loc>${site.url}${p.path}</loc></url>`).join('\n')}
</urlset>
`);
writeFileSync(out('robots.txt'), BASE ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);

if (!existsSync(out('404.html'))) throw new Error('src/pages/404.html is missing');
console.log(`Built ${built.length} pages into dist/: ${built.map((p) => p.path).join('  ')}`);
