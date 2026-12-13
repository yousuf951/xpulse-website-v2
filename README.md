# X Pulse website (redesign draft)

Draft of xpulsecreative.com: X Pulse content in a studio-style design (ink and paper, Geist, Instrument Serif italic, Geist Mono, one orange accent).

Live preview: https://yousuf951.github.io/xpulse-website-v2/ (rebuilt on every push to main; marked noindex).

Static site, no dependencies, Node 20+.

```
npm run dev     # build, then preview on http://localhost:4321
npm run build   # writes dist/
npm run check   # build, then check links, anchors, ids, images, headings and the security policy
```

- `src/pages/` one file per page (front matter, then the page body)
- `src/css/` base.css on every page, plus home.css or pages.css (inlined at build)
- `src/js/` menu and reveal (site.js), homepage motion (home.js), forms (forms.js)
- `src/site.json` phone, email, address, social links, services and packages
- `scripts/lib/components.mjs` shared menu, footer, forms, photos and lists

Forms post to the Owner Assistant inquiry endpoint, which only accepts xpulsecreative.com, so on a preview they show the email fallback.

Hosting: `render.yaml` (Render static site, publishes `dist/`, sends security headers).
