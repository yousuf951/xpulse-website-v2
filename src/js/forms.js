/* The audit, demo and referral forms. Each posts to the Owner Assistant server, which emails it to
   info@xpulsecreative.com with Reply-To set to the visitor. The server accepts only its own fields
   (name, email, business, website, message, agree), so the picked services and package are written
   into the message. It answers only xpulsecreative.com, so a preview copy shows the email fallback. */
(function () {
  'use strict';
  var ENDPOINT = 'https://owner-assistant.com/api/site/inquiry';
  var EMAIL = 'info@xpulsecreative.com';
  var FALLBACK = 'Sorry, that didn’t go through. Please email us at ' + EMAIL + ' or call (508) 475-7997.';
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var check = '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="30" stroke="#ff501a" stroke-width="2"/><path d="M20 33l8 8 16-18" stroke="#ff501a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* service chips beside a form (homepage and contact) */
  var chips = $$('#opts button');
  chips.forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }); });
  var picked = function () { return chips.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.textContent.trim(); }); };

  /* /contact?package=growth#audit preselects the package */
  var pkg = new URLSearchParams(location.search).get('package');
  if (pkg) $$('select[name="package"]').forEach(function (s) { if (s.querySelector('option[value="' + pkg.replace(/[^\w-]/g, '') + '"]')) s.value = pkg; });

  function panel(form, html) {
    var s = document.createElement('div');
    s.className = 'sent';
    s.innerHTML = '<div>' + html + '<button type="button" class="btn btn-ghost" style="margin-top:18px">Back to form</button></div>';
    form.appendChild(s);
    s.querySelector('button').addEventListener('click', function () { s.remove(); });
    s.querySelector('button').focus();
  }

  $$('form.xf').forEach(function (form) {
    var status = form.querySelector('.reply'), button = form.querySelector('button[type="submit"]');
    $$('input,textarea', form).forEach(function (el) { el.addEventListener('input', function () { el.removeAttribute('aria-invalid'); }); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'reply'; status.textContent = '';
      var bad = $$('input,textarea,select', form).filter(function (el) { return !el.checkValidity(); });
      if (bad.length) {
        bad.forEach(function (el) { el.setAttribute('aria-invalid', 'true'); });
        status.className = 'reply error';
        status.textContent = bad[0].type === 'checkbox' ? 'Please agree to the referral program terms.' : bad[0].validity.typeMismatch ? 'Please check the email address.' : 'Please fill in the highlighted fields.';
        bad[0].focus();
        return;
      }

      var data = {};
      $$('input[name],textarea[name],select[name]', form).forEach(function (el) { if (el.type === 'checkbox') data[el.name] = el.checked; else data[el.name] = el.value.trim(); });
      var extra = [];
      var p = picked(); if (p.length && form.dataset.chips) extra.push('Interested in: ' + p.join(', '));
      var sel = form.querySelector('select[data-into-message]');
      if (sel && sel.value) extra.push('Package: ' + sel.options[sel.selectedIndex].text);
      delete data.package;
      if (extra.length) data.message = extra.join('\n') + (data.message ? '\n\n' + data.message : '');
      data.form = form.dataset.form;
      data.page = location.pathname;

      button.disabled = true; var label = button.textContent; button.textContent = 'Sending…';
      fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok) {
            var f = res.j.field && form.elements[res.j.field];
            if (f && f.focus) { f.setAttribute('aria-invalid', 'true'); f.focus(); }
            throw new Error(res.j.error || FALLBACK);
          }
          form.reset(); chips.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
          var first = (data.name || '').split(' ')[0];
          panel(form, check + '<b>Thanks' + (first ? ', ' + esc(first) : '') + '. We have it.</b><p>' + esc(form.dataset.thanks || 'Your request is on its way to X Pulse, and we’ll be in touch soon.') + '</p>');
        })
        .catch(function (err) {
          status.className = 'reply error';
          status.textContent = err instanceof TypeError ? FALLBACK : (err.message || FALLBACK);
        })
        .then(function () { button.disabled = false; button.textContent = label; });
    });
  });
})();
