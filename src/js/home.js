/* Homepage motion. The page is complete without it; this adds the counting, panning, typing and the ticker. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;

  function fmt(el, n) { return (el.getAttribute('data-prefix') || '') + n.toLocaleString('en-US') + (el.getAttribute('data-suffix') || ''); }
  function count(el, ms) {
    var to = +el.getAttribute('data-to');
    if (reduce) { el.textContent = fmt(el, to); return; }
    var t0 = performance.now();
    (function step(t) { var k = Math.min(1, Math.max(0, (t - t0) / ms)); el.textContent = fmt(el, Math.round(to * (1 - Math.pow(1 - k, 4)))); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function seen(el, fn, th) { if (!el) return; new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { o.disconnect(); fn(); } }, { threshold: th || 0.3 }).observe(el); }

  /* hero: the wall rests when off screen; the ticker rotates */
  var wall = $('.wall'), hero = $('.hero');
  if (wall && hero) new IntersectionObserver(function (e) { wall.classList.toggle('off', !e[0].isIntersecting); }).observe(hero);
  var msgs = $$('#ticker li').map(function (li) { return li.textContent; }), live = $('#livemsg'), i = 0;
  if (live && msgs.length > 1 && !reduce) setInterval(function () { if (document.hidden) return; i = (i + 1) % msgs.length; live.style.animation = 'none'; void live.offsetHeight; live.style.animation = ''; live.textContent = msgs[i]; }, 3800);

  /* manifesto: words come up to full strength as the paragraph crosses the screen */
  (function () {
    var p = $('#manifesto'); if (!p || reduce) return;
    var text = p.textContent.trim(), words = text.split(/\s+/);
    p.setAttribute('aria-label', text);
    p.innerHTML = words.map(function (w) { return '<span aria-hidden="true">' + w.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</span>'; }).join(' ');
    var sp = $$('span', p), ticking = false; p.classList.add('split');
    function upd() {
      ticking = false;
      var b = p.getBoundingClientRect(), vh = innerHeight, k = Math.max(0, Math.min(1, (vh * 0.86 - b.top) / (b.height + vh * 0.42))), n = k * sp.length;
      for (var j = 0; j < sp.length; j++) sp[j].style.opacity = j < n - 1 ? 1 : j < n ? 0.18 + 0.82 * (n - j) : 0.18;
    }
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    addEventListener('resize', upd); upd();
  })();

  /* numbers count up when they arrive */
  seen($('.facts'), function () { $$('.facts dt[data-to]').forEach(function (el) { count(el, 1500); }); }, 0.4);
  seen($('#stat'), function () { $('#stat').classList.add('in'); $$('#stat [data-to]').forEach(function (el) { count(el, 2200); }); }, 0.35);

  /* what we do: each photo pans down its frame while the case is on screen */
  $$('.case').forEach(function (c) {
    var img = $('.shot img', c), box = $('.shot', c); if (!img || !box) return;
    function fit() { var d = img.offsetHeight - box.offsetHeight; c.style.setProperty('--pan', (d > 40 ? -d : 0) + 'px'); c.style.setProperty('--dur', Math.max(10, Math.round(d / 50)) + 's'); }
    if (img.complete) fit(); img.addEventListener('load', fit); addEventListener('resize', fit);
    new IntersectionObserver(function (e) { c.classList.toggle('play', e[0].isIntersecting); }, { threshold: 0.35 }).observe(c);
  });

  /* start here: each log line types in, in turn, while its card is on screen */
  $$('.tool').forEach(function (t) { new IntersectionObserver(function (e) { if (e[0].isIntersecting) t.classList.add('play'); }, { threshold: 0.4 }).observe(t); });
})();
