/* Theme + language switcher for the public site.
   - Theme is applied before first paint by the inline snippet in <head> (no white flash).
   - Language uses a hand-written dictionary from /assets/site-en.json; Arabic stays the source text. */
(function () {
  var TK = 'abni-theme', TK2 = 'abni_theme', LK = 'abni_lang';
  var html = document.documentElement;
  var lang = 'ar';
  try { lang = localStorage.getItem(LK) || 'ar'; } catch (e) {}

  function setTheme(t) {
    html.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    try { localStorage.setItem(TK, t); localStorage.setItem(TK2, t); } catch (e) {}
    var b = document.getElementById('btnTheme');
    if (b) b.innerHTML = t === 'light' ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="display:block"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.6 8.6 0 1 0 10.2 10.2z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="display:block"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M19.4 4.6l-1.7 1.7M6.3 17.7l-1.7 1.7"/></g></svg>';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', t === 'light' ? '#f4f7fc' : '#060a13');
  }

  var DICT = null, applied = [];
  function tr(s) {
    if (!DICT) return null;
    var k = s.trim();
    if (!k) return null;
    return DICT[k] != null ? DICT[k] : null;
  }
  function walk(node) {
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(p.nodeName)) return;
      if (node.__en != null) return;
      var o = tr(node.nodeValue);
      if (o != null) { node.__ar = node.nodeValue; node.__en = o; node.nodeValue = o; applied.push(node); }
      return;
    }
    if (node.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE)$/.test(node.nodeName)) return;
    ['placeholder', 'title', 'aria-label', 'alt', 'content'].forEach(function (a) {
      var v = node.getAttribute && node.getAttribute(a);
      if (v && node['__en_' + a] == null) {
        var o = tr(v);
        if (o != null) { node['__ar_' + a] = v; node['__en_' + a] = o; node.setAttribute(a, o); applied.push(node); }
      }
    });
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  function restore() {
    applied.forEach(function (n) {
      if (n.nodeType === 3) { if (n.__ar != null) n.nodeValue = n.__ar; return; }
      ['placeholder', 'title', 'aria-label', 'alt', 'content'].forEach(function (a) {
        if (n['__ar_' + a] != null) n.setAttribute(a, n['__ar_' + a]);
      });
    });
    applied = [];
  }

  function applyLang() {
    html.setAttribute('lang', lang === 'en' ? 'en' : 'ar');
    html.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl');
    var b = document.getElementById('btnLang');
    if (b) b.textContent = lang === 'en' ? 'ع' : 'EN';
    if (lang === 'en') {
      if (DICT) { walk(document.body); return; }
      fetch('/assets/site-en.json', { cache: 'force-cache' })
        .then(function (r) { return r.json(); })
        .then(function (d) { DICT = d; if (lang === 'en') walk(document.body); })
        .catch(function () {});
    } else {
      restore();
    }
  }

  function mount() {
    if (document.querySelector('.ui-switch') || !document.body) return;
    /* program pages ship their own theme button (#themeToggle): never add a second one */
    if (document.getElementById('themeToggle')) return;
    var w = document.createElement('div');
    w.className = 'ui-switch';
    var EN_READY = window.SITE_EN_READY === true;
    w.innerHTML = (EN_READY ? '<button type="button" id="btnLang" aria-label="Switch language">' + (lang === 'en' ? 'ع' : 'EN') + '</button>' : '') +
      '<button type="button" id="btnTheme" aria-label="Switch theme">' + (html.getAttribute('data-theme') === 'light' ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" style="display:block"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.6 8.6 0 1 0 10.2 10.2z" fill="currentColor"/></svg>' : '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="display:block"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.6 4.6l1.7 1.7M17.7 17.7l1.7 1.7M19.4 4.6l-1.7 1.7M6.3 17.7l-1.7 1.7"/></g></svg>') + '</button>';
    document.body.appendChild(w);
    if (EN_READY) w.querySelector('#btnLang').onclick = function () {
      lang = lang === 'en' ? 'ar' : 'en';
      try { localStorage.setItem(LK, lang); } catch (e) {}
      applyLang();
    };
    w.querySelector('#btnTheme').onclick = function () {
      setTheme(html.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
    };
  }

  function boot() {
    setTheme((function () { try { return localStorage.getItem(TK) || localStorage.getItem(TK2) || 'dark'; } catch (e) { return 'dark'; } })());
    mount();
    applyLang();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
