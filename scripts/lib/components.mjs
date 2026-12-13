// Shared pieces of every page: menu, footer, phone bar, forms, photos and the lists drawn from src/site.json.
// Pages call them as {{ name key="value" }}; each returns HTML.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { webpSize } from './webp.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function makeComponents({ site, root }) {
  const imgDir = join(root, 'src/assets/img');
  const files = readdirSync(imgDir);

  // Every size made for a photo, smallest first: food-480.webp, food-960.webp, ...
  function variants(name) {
    const re = new RegExp(`^${name}-(\\d+)\\.webp$`);
    const list = files.map((f) => f.match(re)).filter(Boolean).map((m) => ({ w: +m[1], file: m[0] })).sort((a, b) => a.w - b.w);
    if (!list.length) throw new Error(`No image named "${name}" in src/assets/img`);
    return list;
  }

  // A responsive photo. `max` caps the size used (the hero wall only ever needs the small one).
  function img({ name, alt = '', sizes = '100vw', cls = '', loading = 'lazy', max = '', priority = '' }) {
    let list = variants(name);
    if (max) list = list.filter((v) => v.w <= +max).length ? list.filter((v) => v.w <= +max) : list.slice(0, 1);
    const big = list[list.length - 1];
    const { w, h } = webpSize(join(imgDir, big.file));
    const srcset = list.length > 1 ? ` srcset="${list.map((v) => `/assets/img/${v.file} ${v.w}w`).join(', ')}" sizes="${esc(sizes)}"` : '';
    return `<img${cls ? ` class="${cls}"` : ''} src="/assets/img/${big.file}"${srcset} width="${w}" height="${h}" alt="${esc(alt)}" loading="${loading}" decoding="async"${priority ? ` fetchpriority="${priority}"` : ''}>`;
  }

  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="/assets/brand/social-icons.svg#${id}"/></svg>`;

  const ext = (s) => `href="${esc(s.href)}" target="_blank" rel="noopener noreferrer"`;

  function socials({ cls = 'socials' } = {}) {
    return `<ul class="${cls}" aria-label="X Pulse on social media">${site.social
      .map((s) => `<li><a ${ext(s)} aria-label="${esc(s.label)} (opens in a new tab)" title="${esc(s.label)}">${icon(s.id)}</a></li>`)
      .join('')}</ul>`;
  }

  // The social channels as a list of large rows (homepage "Follow along").
  function socialrows() {
    return `<ul class="posts social">${site.social
      .map((s, i) => `<li class="rv" style="--d:${(i * 0.04).toFixed(2)}s"><a ${ext(s)}><span class="plat">${icon(s.id, 16)}${esc(s.label)}</span><h3>${esc(s.handle)}</h3><p>${esc(s.what)}</p><span class="go" aria-hidden="true">↗</span></a></li>`)
      .join('')}</ul>`;
  }

  const logo = (href = '/') => `<a class="logo" href="${href}" aria-label="X Pulse home"><i></i>X Pulse</a>`;

  function nav({ page }) {
    const link = (n) => `<a href="${n.href}"${page.nav === n.id ? ' class="cur" aria-current="page"' : ''}>${esc(n.label)}</a>`;
    return `<div class="navwrap" id="navwrap"><div class="nav" id="nav">
${logo()}
<nav aria-label="Main">${site.nav.map(link).join('')}</nav>
<div class="right"><a class="tel" href="${site.phoneHref}">${esc(site.phone)}</a><a class="btn btn-primary" href="${page.cta || '/contact#audit'}">Free online audit</a><button class="ham" id="ham" type="button" aria-label="Menu" aria-expanded="false" aria-controls="mnav"><i></i></button></div>
<div class="mnav" id="mnav">
${site.nav.map(link).join('')}<a href="/contact"${page.nav === 'contact' ? ' class="cur" aria-current="page"' : ''}>Contact</a>
<a class="btn btn-primary" href="${page.cta || '/contact#audit'}">Free online audit</a>
<div class="mtel"><a href="${site.phoneHref}">Call us</a><a href="mailto:${site.email}">Email us</a></div>
${socials({ cls: 'socials msoc' })}
</div>
</div></div>`;
  }

  function footer({ page }) {
    return `<footer><div class="container">
<div class="ft-top">
<div class="ft-brand">
${logo()}
<p>${esc(site.summary)}</p>
<div class="bn">Get found. Get <em>chosen.</em></div>
${socials({ cls: 'socials ft-soc' })}
</div>
<div><h4>Services</h4><ul>${site.services.map((s) => `<li><a href="/services#${s.id}">${esc(s.label)}</a></li>`).join('')}</ul></div>
<div><h4>Company</h4><ul><li><a href="/about">About</a></li><li><a href="/pricing">Pricing</a></li><li><a href="/owner-assistant">Owner Assistant</a></li><li><a href="/referrals">Referrals</a></li><li><a href="/contact">Contact</a></li></ul></div>
<div><h4>Contact</h4><ul>
<li><a href="${site.phoneHref}">${esc(site.phone)}</a></li>
<li><a href="mailto:${site.email}">${esc(site.email)}</a></li>
<li><a href="/contact#visit">${esc(site.street)}<br>${esc(site.city)}</a></li>
</ul></div>
</div>
<div class="ft-bot"><span>© ${new Date().getFullYear()} ${esc(site.legal)} · ${esc(site.locality)}, Massachusetts</span><span class="ft-links"><a href="/referrals#terms">Referral terms</a><a href="#top">Back to top ↑</a></span></div>
</div></footer>
<div class="mbar" id="mbar"><a class="btn call" href="${site.phoneHref}">Call us</a><a class="btn btn-primary" href="${page.cta || '/contact#audit'}">Free audit</a></div>`;
  }

  // The service lines, set large (homepage and services page).
  function svclist() {
    return `<ol class="svclist">${site.services
      .map((s, i) => `<li class="rv" style="--d:${(i * 0.05).toFixed(2)}s"><a href="/services#${s.id}"><span class="no">${String(i + 1).padStart(2, '0')}</span><h3>${esc(s.label)}</h3><span class="pts">${esc(s.pts)}</span><span class="go" aria-hidden="true">↗</span></a></li>`)
      .join('')}</ol>`;
  }

  // The three monthly packages.
  function packs() {
    return `<div class="packs">${site.packages
      .map((p, i) => `<article class="pack rv${p.pop ? ' pop' : ''}" id="${p.id}" style="--d:${(i * 0.08).toFixed(2)}s">
<p class="k">${esc(p.kicker)}</p>
<h3>${esc(p.name)}</h3>
<p class="price"><b>$${p.price}</b><span>/ month</span></p>
<p class="for">${esc(p.for)}</p>
<ul>${p.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<a class="btn ${p.pop ? 'btn-primary' : 'btn-ghost'}" href="/contact?package=${p.id}#audit">Ask about ${esc(p.name)}</a>
</article>`)
      .join('')}</div>`;
  }

  // ---- forms: the fields the Owner Assistant inquiry endpoint accepts, per kind ----
  const field = (name, label, { type = 'text', req = false, max = 160, auto = '', ph = '', full = false } = {}) =>
    `<label class="f${full ? ' full' : ''}">${esc(label)}${req ? '' : ' <span class="opt-l">(optional)</span>'}<input name="${name}" type="${type}" maxlength="${max}"${req ? ' required' : ''}${auto ? ` autocomplete="${auto}"` : ''}${ph ? ` placeholder="${esc(ph)}"` : ''}></label>`;
  const area = (label, ph, req = false) => `<label class="f full">${esc(label)}${req ? '' : ' <span class="opt-l">(optional)</span>'}<textarea name="message" maxlength="2600" placeholder="${esc(ph)}"></textarea></label>`;
  const honey = `<div class="hp" aria-hidden="true"><label>Leave this field empty<input name="nickname" tabindex="-1" autocomplete="off"></label></div>`;
  const submit = (label) => `<noscript><p class="reply full">This form needs JavaScript to send. Email <a href="mailto:${site.email}">${site.email}</a> or call ${site.phone} instead.</p></noscript><div class="full send"><button class="btn btn-primary" type="submit">${esc(label)}</button><p class="reply" role="status" aria-live="polite"></p></div>`;

  const forms = {
    audit: () => `<form class="xf" data-form="audit" data-chips="opts" novalidate>
${field('name', 'Name', { req: true, max: 120, auto: 'name' })}
${field('email', 'Work email', { type: 'email', req: true, max: 200, auto: 'email' })}
${field('business', 'Business name', { auto: 'organization' })}
${field('website', 'Website or public profile', { req: true, max: 300, ph: 'yourbusiness.com or a social link', auto: 'url' })}
<label class="f full">Package<select name="package" data-into-message><option value="">Not sure yet</option>${site.packages.map((p) => `<option value="${p.id}">${esc(p.name)} package</option>`).join('')}<option value="project">A single project</option></select></label>
${area('What would you like to improve?', 'More bookings? A newer website? Tell us where customers drop off.')}
${honey}
${submit('Send my audit request')}
</form>`,
    demo: () => `<form class="xf" data-form="demo" novalidate>
${field('name', 'Name', { req: true, max: 120, auto: 'name' })}
${field('email', 'Work email', { type: 'email', req: true, max: 200, auto: 'email' })}
${field('business', 'Business to track', { req: true, auto: 'organization' })}
${field('website', 'Website or public profile', { max: 300, auto: 'url' })}
${area('What would you like to see in one place?', 'Reviews, profile views, posts, a weekly summary…')}
${honey}
${submit('Request a demo')}
</form>`,
    referral: () => `<form class="xf" data-form="referral" data-thanks="Thank you. Your referral is on its way to X Pulse, and we’ll be in touch." novalidate>
${field('name', 'Your name', { req: true, max: 120, auto: 'name' })}
${field('email', 'Your email', { type: 'email', req: true, max: 200, auto: 'email' })}
${field('business', 'Business name', { req: true })}
${field('website', 'Website or public profile', { max: 300 })}
${area('Anything we should know?', 'How you know them, who to talk to, what they need…')}
<label class="check full"><input type="checkbox" name="agree" required> <span>I have read and agree to the <a href="#terms">referral program terms</a>.</span></label>
${honey}
${submit('Send referral')}
</form>`
  };

  // The closing section of every page: headline, ways to reach us, and a form.
  function cta({ form = 'audit', eyebrow = 'Free online audit', title = 'Find out what to <em>improve first.</em>', sub = 'Send us your website or public profile and tell us what you’d like to improve. We look at how customers find you and reply with what to fix first.', chips = 'yes', id = 'contact' }) {
    const opts = form === 'audit' && chips === 'yes'
      ? `<p class="k chips-l">Pick what you need</p><div class="opts" id="opts">${['Website', 'Local SEO', 'Photo & video', 'Social media', 'Advertising', 'Retention', 'Brand & print', 'Owner Assistant'].map((t) => `<button type="button" aria-pressed="false">${t}</button>`).join('')}</div>`
      : '';
    return `<section id="${id}" class="cta"><div class="container">
<div class="rv">
<p class="eyebrow">${eyebrow}</p>
<h2>${title}</h2>
<p class="sub">${sub}</p>
${opts}
<div class="reach"><a href="${site.phoneHref}"><small>Call</small>${esc(site.phone)}</a><a href="mailto:${site.email}"><small>Email</small>${esc(site.email)}</a><a ${ext(site.social.find((s) => s.id === 'whatsapp'))}><small>WhatsApp</small>Message us</a><span><small>Office</small>${esc(site.street)}, ${esc(site.city)}</span></div>
${socials({ cls: 'socials cta-soc' })}
</div>
<div class="rv" style="--d:.1s" id="${form === 'audit' ? 'audit' : form}">${forms[form]()}</div>
</div></section>`;
  }

  // The homepage hero: four columns of photos drifting up and down behind the headline. Each column holds its
  // list twice so the loop is seamless; decorative only, so hidden from assistive tech.
  function wall() {
    const cols = [
      ['food', 'office', 'drink', 'lounge', 'kitchen'],
      ['hibachi', 'planning', 'dining', 'workspace', 'food'],
      ['drink', 'kitchen', 'office', 'hibachi', 'lounge'],
      ['lounge', 'dining', 'food', 'planning', 'drink']
    ];
    const pic = (n) => img({ name: n, max: '480', loading: 'eager', priority: 'low' });
    return `<div class="wall" aria-hidden="true"><div class="wall-in">${cols
      .map((c, i) => `<div class="wcol" style="--t:${46 + i * 9}s">${[...c, ...c].map(pic).join('')}</div>`)
      .join('')}</div></div>`;
  }

  // ---- miniature websites, drawn in HTML and CSS (services page) ----
  // Each kind of site gets a small, looping screen; win() puts one in a browser window, cycle() rotates several.
  const pic = (name) => img({ name, max: '480', alt: '' });
  const sk = (w, cls = '') => `<span class="sk${cls ? ` ${cls}` : ''}" style="--w:${w}"></span>`;
  const screens = {
    biz: () => `<div class="nv"><i class="dot"></i>${sk('18%', 'hi')}<i class="sp"></i>${sk('9%')}${sk('9%')}<b class="pb">Contact</b></div>
<div class="hero"><div class="ht">${sk('92%', 'hi big')}${sk('70%', 'hi big')}${sk('84%')}${sk('60%')}<b class="pb">Get a quote</b></div><div class="ph">${pic('office')}</div></div>
<div class="row3"><i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i></div>`,
    menu: () => `<div class="ban">${pic('food')}<b>Menu</b></div>
<div class="tabs"><i></i><i></i><i></i><b></b></div>
<ul>${[['62%', '1'], ['48%', '2'], ['56%', '3'], ['40%', '4']].map(([w, n]) => `<li style="--n:${n}">${sk(w, 'hi')}<em></em>${sk('2.6em')}</li>`).join('')}</ul>`,
    booking: () => `<div class="cal">${'<i class="h"></i>'.repeat(7)}${Array.from({ length: 28 }, (_, i) => `<i${i < 3 ? ' class="off"' : i === 17 ? ' class="pick"' : ''}></i>`).join('')}</div>
<div class="slots"><i></i><i></i><i class="go"></i><i></i><b class="pb">Book</b></div><b class="ok">Booked ✓</b>`,
    store: () => `<div class="nv"><i class="dot"></i>${sk('16%', 'hi')}<i class="sp"></i>${sk('8%')}<i class="cart"><b>1</b></i></div>
<div class="grid">${['drink', 'food', 'kitchen', 'hibachi', 'dining', 'lounge'].map((n, i) => `<div class="p${i === 1 ? ' add' : ''}"><div class="ph">${pic(n)}</div>${sk('70%')}</div>`).join('')}</div>`,
    landing: () => `<p class="kick">Limited offer</p>${sk('76%', 'hi big')}${sk('58%', 'hi big')}${sk('64%')}
<div class="form"><i><u></u></i><b class="pb">Claim it</b></div><div class="logos">${sk('3em')}${sk('3em')}${sk('3em')}${sk('3em')}</div>`,
    locations: () => `<div class="map"><i class="rd"></i><i class="rd v"></i><i class="pin" style="--x:22%;--y:30%;--n:0"></i><i class="pin" style="--x:60%;--y:52%;--n:1"></i><i class="pin" style="--x:38%;--y:70%;--n:2"></i></div>
<ul>${[0, 1, 2].map((n) => `<li style="--n:${n}"><i></i><div>${sk('80%', 'hi')}${sk('55%')}</div></li>`).join('')}</ul>`,
    gallery: () => `<div class="mas">${['food', 'lounge', 'drink', 'kitchen', 'hibachi', 'office', 'dining', 'planning', 'food'].map(pic).join('')}</div>`,
    portal: () => `<div class="side"><i class="on"></i><i></i><i></i><i></i><i></i></div>
<div class="main"><div class="nv">${sk('30%', 'hi')}<i class="sp"></i><i class="av"></i></div>
<div class="kpis">${[0, 1, 2].map(() => `<div>${sk('50%')}${sk('70%', 'hi big')}</div>`).join('')}</div>
<svg class="ch" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="M0 80 L40 70 L80 74 L120 52 L160 58 L200 36 L240 42 L300 18 L300 100 L0 100Z"/><path class="ln" d="M0 80 L40 70 L80 74 L120 52 L160 58 L200 36 L240 42 L300 18" vector-effect="non-scaling-stroke"/></svg></div>`
  };
  const SCREEN_URL = { biz: 'yourbusiness.com', menu: 'yourrestaurant.com/menu', booking: 'yourstudio.com/book', store: 'yourshop.com', landing: 'yourbrand.com/offer', locations: 'yourbrand.com/locations', gallery: 'yourstudio.com/work', portal: 'app.yourbusiness.com' };
  const screen = (type, n = '') => `<div class="scr s-${type}"${n !== '' ? ` style="--n:${n}"` : ''}>${screens[type]()}</div>`;
  const bar = (url) => `<div class="wb"><i></i><i></i><i></i><span>${esc(url)}</span></div>`;

  // One kind of site in a browser window.
  function win({ type }) {
    if (!screens[type]) throw new Error(`No screen "${type}"`);
    return `<div class="win" aria-hidden="true">${bar(SCREEN_URL[type])}${screen(type)}</div>`;
  }
  // Several kinds of site taking turns in one window (the Websites tile).
  function cycle({ types }) {
    const list = types.split(/\s*,\s*/);
    return `<div class="win cyc" aria-hidden="true" style="--count:${list.length}"><div class="wb"><i></i><i></i><i></i><span class="urls">${list.map((t, n) => `<em style="--n:${n}">${esc(SCREEN_URL[t])}</em>`).join('')}</span></div><div class="stack">${list.map((t, n) => screen(t, n)).join('')}</div></div>`;
  }

  // Jump links to each service tile (services page header).
  const jumps = () => site.services.map((x, i) => `<a href="#${x.id}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(x.label)}</a>`).join('');
  // Six loyalty stamps that fill in turn.
  const stamps = () => Array.from({ length: 6 }, (_, n) => `<i style="--n:${n}"></i>`).join('');

  return { jumps, stamps, win, cycle, img, icon: (a) => icon(a.id || 'whatsapp', +(a.size || 18)), socials, socialrows, nav, footer, svclist, packs, cta, wall, form: ({ kind }) => forms[kind]() };
}
