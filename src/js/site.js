/* Behaviour shared by every page: the menu (open, close, hide on scroll down), the phone action bar,
   reveal-on-scroll, the question lists and copy buttons. */
(function () {
  'use strict';
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* menu */
  var wrap = document.getElementById('navwrap'), nav = document.getElementById('nav'), ham = document.getElementById('ham'), bar = document.getElementById('mbar');
  if (wrap && nav && ham) {
    var set = function (open) { nav.classList.toggle('open', open); ham.setAttribute('aria-expanded', open); ham.setAttribute('aria-label', open ? 'Close menu' : 'Menu'); };
    ham.addEventListener('click', function () { set(!nav.classList.contains('open')); });
    $$('.mnav a', nav).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); ham.focus(); } });
    document.addEventListener('click', function (e) { if (nav.classList.contains('open') && !nav.contains(e.target)) set(false); });

    var last = 0, formSeen = false, forms = $$('form.xf');
    if (bar && forms.length && 'IntersectionObserver' in window) {
      var seen = new Set();
      var fo = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); }); formSeen = seen.size > 0; tick(); });
      forms.forEach(function (f) { fo.observe(f); });
    }
    var ticking = false;
    var tick = function () {
      ticking = false;
      var y = scrollY;
      wrap.classList.toggle('hide', y > last && y > 160 && !nav.classList.contains('open'));
      /* the bar appears after the first screen and steps aside while a form is on screen */
      if (bar) bar.classList.toggle('on', y > innerHeight * 0.6 && !formSeen);
      last = y;
    };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
    tick();
  }

  /* reveal on scroll */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('.rv').forEach(function (e) { io.observe(e); });
  }

  /* steps: number each step, light them in turn when the list arrives, then cycle the current one */
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.steps').forEach(function (list) {
    var items = $$('li', list), CYCLE = 3600, cur = -1, timer = 0, paused = false, visible = false;
    items.forEach(function (li, k) { li.style.setProperty('--k', k); var t = document.createElement('i'); t.className = 'tm'; t.setAttribute('aria-hidden', 'true'); li.appendChild(t); });
    list.style.setProperty('--cycle', CYCLE + 'ms');
    function show(i) { items.forEach(function (li, k) { li.classList.toggle('cur', k === i); }); cur = i; }
    function next() { clearTimeout(timer); if (paused || !visible) return; show((cur + 1) % items.length); timer = setTimeout(next, CYCLE); }
    list.addEventListener('mouseenter', function () { paused = true; clearTimeout(timer); });
    list.addEventListener('mouseleave', function () { paused = false; timer = setTimeout(next, 900); });
    if (!('IntersectionObserver' in window)) { list.classList.add('in'); return; }
    var started = false;
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !started) {
        started = true; list.classList.add('in');
        if (!still) timer = setTimeout(next, items.length * 900 + 700);
      } else if (visible && started && !still && cur >= 0) { timer = setTimeout(next, 600); }
      else clearTimeout(timer);
    }, { threshold: 0.35 }).observe(list);
  });

  /* animated pictures (services page) run only while they are on screen */
  if ('IntersectionObserver' in window) {
    var po = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('play', e.isIntersecting); }); }, { threshold: 0.2 });
    $$('[data-play]').forEach(function (e) { po.observe(e); });
  } else {
    $$('.rv').forEach(function (e) { e.classList.add('in'); });
    $$('[data-play]').forEach(function (e) { e.classList.add('play'); });
  }

  /* questions: one open at a time per list */
  $$('.faq').forEach(function (list) {
    var qs = $$('.q', list);
    qs.forEach(function (q) {
      var b = q.querySelector('button');
      b.addEventListener('click', function () {
        var open = q.classList.contains('open');
        qs.forEach(function (x) { x.classList.remove('open'); x.querySelector('button').setAttribute('aria-expanded', 'false'); });
        if (!open) { q.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      });
    });
    /* a link to #terms-… opens that question */
    if (location.hash) { var t = list.querySelector(location.hash.replace(/[^#\w-]/g, '')); if (t && t.classList.contains('q')) t.querySelector('button').click(); }
  });

  /* copy buttons (contact page) */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), was = b.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Press Ctrl+C'; }).then(function () { setTimeout(function () { b.textContent = was; }, 1600); });
    });
  });
})();
