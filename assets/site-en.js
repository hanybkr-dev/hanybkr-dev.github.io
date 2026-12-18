/* English layer: per-page dictionary, text-node swap, RTL<->LTR */
(function () {
  var p = location.pathname.replace(/index\.html$/, '');
  if (p.charAt(p.length - 1) !== '/') p += '/';
  var base = '/assets/site-en/';
  var dict = null, on = false, map = new Map(), attrs = [];
  var ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|CODE|PRE)$/;
  var AR = /[\u0600-\u06FF]/;

  var ARD = /[\u0660-\u0669\u06F0-\u06F9]/g;
  function digits(s) { return s.replace(ARD, function (c) { var b = c.charCodeAt(0); return String(b >= 0x06F0 ? b - 0x06F0 : b - 0x0660); }); }
  function norm(s) {
    return digits(s).replace(/[\u064B-\u0652\u0670\u0640\u200c-\u200f\uFEFF]/g, '')
      .replace(/\s+/g, ' ').trim()
      .replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
  }
  var idx2 = null, patch = null;
  function rule(k) {
    var m0 = /^\u0643\u062a\u0627\u0628\s*\u00b7\s*(\d+)\s*\u0635\u0641\u062d\u0647$/.exec(k);
    if (m0) return 'Book \u00b7 ' + m0[1] + ' pages';
    if (/^\u062c\u0646\u064a\u0647\s*\u00b7\s*\u0646\u0633\u062e\u0647 PDF$/.test(k)) return 'EGP \u00b7 PDF copy';
    var mv = /^\u0646\u0633\u062e\u0647 \u0627\u0644\u0645\u0648\u0642\u0639 v(\d+)$/.exec(k);
    if (mv) return 'Site version v' + mv[1];
    var m = /^([\d,]+)\s*\u062C\u0646\u064A\u0647$/.exec(k);
    if (m) return m[1] + ' EGP';
    m = /^([\d,]+)\s*\u062C\u0646\u064A\u0647\s*[\u00B7\/]\s*(.+)$/.exec(k);
    if (m) { var t = dict ? dict[m[2]] : null; return m[1] + ' EGP · ' + (typeof t === 'string' ? t : m[2]); }
    return null;
  }
  function lookup(s) {
    var k = norm(s); if (!k || !dict) return null;
    if (patch && typeof patch[k] === 'string') return patch[k];
    if (typeof dict[k] === 'string') return dict[k];
    if (patch) { for (var pk in patch) { if (norm(pk) === k) return patch[pk]; } }
    if (idx2 === null) {
      idx2 = Object.create(null);
      for (var key in dict) { var nk = norm(key); if (!(nk in idx2)) idx2[nk] = dict[key]; }
    }
    var v = idx2[k];
    if (typeof v === 'string') return v;
    return rule(k);
  }
  function skipEl(el) { return !el || SKIP.test(el.nodeName) || (el.closest && el.closest('[data-en-skip],.en-note-ar')); }

  function eachText(root, fn) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n; while ((n = w.nextNode())) { if (!skipEl(n.parentElement)) fn(n); }
  }
  function eachAttr(root, fn) {
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label],img[alt]') : [];
    for (var i = 0; i < els.length; i++) {
      if (skipEl(els[i])) continue;
      for (var j = 0; j < ATTR.length; j++) {
        var v = els[i].getAttribute(ATTR[j]);
        if (v && AR.test(v)) fn(els[i], ATTR[j], v);
      }
    }
  }

  function apply(root) {
    eachText(root, function (n) {
      var t = lookup(n.nodeValue); if (t === null) return;
      if (!map.has(n)) map.set(n, n.nodeValue);
      var lead = /^\s*/.exec(n.nodeValue)[0], trail = /\s*$/.exec(n.nodeValue)[0];
      var prev = n.previousSibling, pt = '';
      if (prev) pt = (prev.nodeType === 3 ? prev.nodeValue : (prev.textContent || '')).replace(/\s+$/, '');
      if (!lead && pt && /[A-Za-z0-9]$/.test(pt) && /^[A-Za-z0-9]/.test(t)) lead = ' ';
      n.nodeValue = lead + t + trail;
    });
    eachAttr(root, function (el, a, v) {
      var t = lookup(v); if (t === null) return;
      if (!el.dataset.enOrig) el.dataset.enOrig = '1', attrs.push([el, a, v]);
      el.setAttribute(a, t);
    });
  }
  function restore() {
    map.forEach(function (v, n) { n.nodeValue = v; });
    map.clear();
    attrs.forEach(function (r) { r[0].setAttribute(r[1], r[2]); });
    attrs = [];
  }

  function missing() {
    var out = [];
    eachText(document.body, function (n) {
      var v = norm(n.nodeValue);
      if (v.length > 1 && AR.test(v) && lookup(v) === null) out.push(v);
    });
    return out;
  }


  var CSS = 'html.en-mode .nav .in{justify-content:flex-start;gap:10px;max-width:none;width:100%;padding-inline:20px}' +
    'html.en-mode .nav .brand{margin:0}' +
    'html.en-mode .nav nav{margin-inline-start:20px;gap:0}' +
    'html.en-mode .nav nav a{white-space:nowrap;padding:10px 11px;font-size:15.4px}' +
    'html.en-mode .nav .cta{margin-inline-start:auto;white-space:nowrap;font-size:15.4px}' +
    'html.en-mode .navdd{gap:6px}' +
    'html.en-mode .navdd .dd-btn{white-space:nowrap;font-size:14.4px;padding:11px 13px}' +
    'html.en-mode .navdd .dd{flex:0 0 auto}' +
    'html.en-mode .float{white-space:nowrap;font-size:13.6px;padding:8px 13px}' +
    'html.en-mode .float.f1{inset-inline-start:0}' +
    'html.en-mode .float.f2{inset-inline-end:0}' +
    'html.en-mode h1,h2,h3{letter-spacing:0}' +
    'html.en-mode .en-note-ar{display:none}' +
    'html.en-mode .phero:not(:has(figure)){grid-template-columns:1fr}' +
    'html.en-mode .phero{padding-inline:0}' +
    'html.en-mode .ticker{overflow:hidden}' +
    'html.en-mode .ticker .ticker-track{white-space:nowrap!important;overflow:hidden}' +
    'html.en-mode .ticker .ticker-track > span{white-space:nowrap!important;display:inline-block!important;font-size:15.5px!important;line-height:1.6!important}' +
    'html.en-mode .ticker .wa-pair a{font-size:15.5px!important}' +
    'html.en-mode #siteEnBtn{font-size:14px!important;padding:0 12px!important;min-height:38px!important}';
  function css() {
    if (document.getElementById('siteEnCss')) return;
    var st = document.createElement('style'); st.id = 'siteEnCss'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  function ticker(en) {
    var tt = document.querySelector('.ticker-track');
    if (!tt) return;
    if (!en) return;
    if (tt.dataset.enDone) return;
    tt.dataset.enDone = '1';
    var unit = 'Build It Yourself \u2014 ready-made programs for your shop and factory \u2014 WhatsApp 01008219417 \u00b7 01222903071 \u25c6 ';
    var half = unit + unit;
    tt.innerHTML = '<span>' + half + '</span><span>' + half + '</span>';
  }

  function setDir(en) {
    var h = document.documentElement;
    h.setAttribute('lang', en ? 'en' : 'ar');
    h.setAttribute('dir', en ? 'ltr' : 'rtl');
    h.classList.toggle('en-mode', en);
    if (en) { css(); try { ticker(true); } catch (e) {} }
  }

  function toggle() {
    var want = document.documentElement.classList.contains('en-mode') ? 'ar' : 'en';
    try { localStorage.setItem('abni-lang', want); } catch (e) {}
    location.reload();
  }

  function headerSlot() {
    var t = document.getElementById('themeToggle') || document.querySelector('header .tgl');
    if (t && t.parentNode) return { mode: 'before', el: t, like: t, auto: false };
    var cta = document.querySelector('header.nav .cta') || document.querySelector('header.nav .menu-btn');
    if (cta && cta.parentNode) return { mode: 'before', el: cta, like: null, auto: false };
    var h = document.querySelector('header.top .wrap') || document.querySelector('header');
    if (h) return { mode: 'append', el: h, like: null, auto: true };
    return null;
  }
  function styleFor(b, like, auto) {
    if (like) {
      b.className = like.className || 'tgl';
      b.setAttribute('style', like.getAttribute('style') || '');
      return;
    }
    b.className = '';
    b.setAttribute('style', 'display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:0 14px;' +
      (auto ? 'margin-inline-start:auto;' : 'margin-inline-start:8px;') +
      'border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.07);color:inherit;' +
      'font:800 15px/1 system-ui,-apple-system,sans-serif;cursor:pointer;white-space:nowrap;text-decoration:none');
  }
  function btn(show, miss) {
    var b = document.getElementById('siteEnBtn');
    if (!show) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button');
      b.id = 'siteEnBtn';
      b.type = 'button';
      b.setAttribute('aria-label', 'English');
    }
    if (!b.isConnected) {
      var slot = headerSlot();
      if (slot) {
        styleFor(b, slot.like, slot.auto);
        if (slot.mode === 'before') slot.el.parentNode.insertBefore(b, slot.el);
        else slot.el.appendChild(b);
      } else {
        b.className = '';
        b.setAttribute('style', 'position:fixed!important;right:18px!important;left:auto!important;bottom:18px!important;top:auto!important;z-index:2147483000!important;padding:11px 20px!important;border-radius:999px!important;border:1px solid rgba(212,175,55,.65)!important;background:#0a0e16!important;color:#F5D67B!important;font:800 14px/1 system-ui,-apple-system,sans-serif!important;cursor:pointer!important;display:inline-block!important;width:auto!important;height:auto!important;white-space:nowrap!important');
        document.body.appendChild(b);
      }
    }
    b.textContent = label();
  }
  function label() {
    var small = window.innerWidth <= 560;
    if (on) return small ? '\u0639' : '\u0627\u0644\u0639\u0631\u0628\u064A\u0629';
    return small ? 'EN' : 'English';
  }

  function start() {
    setTimeout(function () {
      var miss = missing();
      window.SITE_EN_READY = miss.length === 0;
      window.SITE_EN_MISSING = miss;
      btn(miss.length === 0);
      var want = null;
      try { want = localStorage.getItem('abni-lang'); } catch (e) {}
      if (want === 'en' && window.SITE_EN_READY) {
        on = true; apply(document.body); setDir(true);
        var b = document.getElementById('siteEnBtn'); if (b) b.textContent = '\u0627\u0644\u0639\u0631\u0628\u064A\u0629';
      }
      if (window.SITE_EN_READY) {
        setInterval(function () {
          if (!document.getElementById('siteEnBtn')) { btn(true); }
          else { var lb = document.getElementById('siteEnBtn'); if (lb && lb.textContent !== label()) lb.textContent = label(); }
          if (on) {
            var b2 = document.getElementById('siteEnBtn'); if (b2) b2.textContent = '\u0627\u0644\u0639\u0631\u0628\u064A\u0629';
            if (document.documentElement.dir !== 'ltr') setDir(true);
          }
        }, 1500);
        new MutationObserver(function (muts) {
          if (!on) return;
          for (var i = 0; i < muts.length; i++) {
            var t = muts[i].target;
            if (t && t.nodeType === 1 && !t.closest('#siteEnBtn')) apply(t);
          }
        }).observe(document.body, { childList: true, subtree: true });
      }
    }, 900);
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#siteEnBtn') : null;
    if (t) { e.preventDefault(); e.stopPropagation(); toggle(); }
  }, true);

  function boot() {
    fetch(base + '_index.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (idx) {
        var f = idx && idx[p];
        if (!f) return;
        return fetch(base + f, { cache: 'no-store' })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) { dict = d || {}; })
          .then(function () { return fetch(base + '_patch.json', { cache: 'no-store' }).catch(function () { return null; }); })
          .then(function (r) { return r && r.ok ? r.json() : null; })
          .then(function (pp) { patch = pp || {}; idx2 = null; start(); });
      })
      .catch(function (e) { window.__enErr = String(e); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
