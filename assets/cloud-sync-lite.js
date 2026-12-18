/* ===== مزامنة عامة للبرامج الساكنة (كاشير/ألومنيوم/…) =====
   - بتشتغل على مفاتيح التخزين بتاعة البرنامج من غير ما نلمس كوده.
   - أوفلاين أول: أي كتابة محلية بتتحفظ في طابور وتترفع لما النت يرجع.
   - كتابة برقم نسخة (rev) + معالجة 409 (تعارض جهازين).
   - مطفية افتراضيًا: لو CLOUD_CONFIG.enabled=false مبتعملش أي حاجة. */
(function () {
  'use strict';
  var S = window.CLOUDSYNC = window.CLOUDSYNC || {};
  S.enabled = false; S.app = ''; S.keys = []; S.state = 'off';
  var K_REV = 'cs_rev_', K_Q = 'cs_q_', K_RELOADED = 'cs_reloaded_';
  var timer = null, retry = 3000, busy = false, installed = false;

  function cfg() { return window.CLOUD_CONFIG || {}; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function rev() { return +lsGet(K_REV + S.app) || 0; }
  function setRev(r) { lsSet(K_REV + S.app, String(r || 0)); }
  function q() { var r = lsGet(K_Q + S.app); try { return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function setQ(v) { if (v) lsSet(K_Q + S.app, JSON.stringify(v)); else lsDel(K_Q + S.app); }
  function device() { return (window.CLOUDGATE && CLOUDGATE.fingerprint) ? CLOUDGATE.fingerprint() : 'dev'; }
  function reachable() { return !!(S.enabled && cfg().api && navigator.onLine !== false); }
  function url(a) { return String(cfg().api).replace(/\/+$/, '') + '/api/' + S.app + '/' + a + '?device=' + encodeURIComponent(device()); }
  function headers() {
    var h = { 'content-type': 'application/json' };
    try {
      var raw = lsGet(S.app + '_lic_v1') || lsGet('einvoice_lic_v1') || lsGet('hr_lic_v1');
      if (raw) { var o = JSON.parse(raw); if (o && o.token) h.authorization = 'Bearer ' + o.token; }
    } catch (e) {}
    return h;
  }
  function snapshot() {
    var doc = {};
    for (var i = 0; i < S.keys.length; i++) { var v = lsGet(S.keys[i]); if (v !== null) doc[S.keys[i]] = v; }
    return doc;
  }
  function applyDoc(doc) {
    if (!doc) return false;
    var changed = false;
    for (var k in doc) if (doc.hasOwnProperty(k)) { if (lsGet(k) !== doc[k]) { lsSet(k, doc[k]); changed = true; } }
    return changed;
  }
  function paint() {
    var el = document.getElementById('cloud-dot'); if (!el) return;
    var m = { online: 'متزامن', syncing: 'بيزامن…', offline: 'أوفلاين — هيرفع لما النت يرجع', locked: 'التجربة خلصت', error: 'مشكلة في المزامنة', off: '' };
    el.textContent = m[S.state] || ''; el.setAttribute('data-s', S.state);
  }
  function setState(s) { S.state = s; paint(); }

  function schedule(ms) { if (timer) clearTimeout(timer); timer = setTimeout(push, ms); }

  async function push() {
    if (!reachable() || busy) return;
    var pending = q(); if (!pending) return;
    busy = true; setState('syncing');
    try {
      var r = await fetch(url('doc'), { method: 'PUT', headers: headers(), body: JSON.stringify({ doc: pending.doc, rev: pending.rev }) });
      if (r.status === 402) { setState('locked'); busy = false; if (window.CLOUDGATE) CLOUDGATE.init(S.app); return; }
      if (r.status === 409) {
        var j = await r.json().catch(function () { return null; });
        if (j && j.doc && (+j.updated_at || 0) >= pending.ts) {
          applyDoc(j.doc); setQ(null); setRev(j.rev); setState('online');
          if (!lsGet(K_RELOADED + S.app)) { lsSet(K_RELOADED + S.app, '1'); location.reload(); }
        } else {
          setQ({ doc: pending.doc, ts: pending.ts, rev: (j && typeof j.rev === 'number') ? j.rev : 0 });
          busy = false; schedule(800); return;
        }
        busy = false; return;
      }
      var jr = await r.json().catch(function () { return null; });
      if (!r.ok || !jr || !jr.ok) throw new Error('push');
      setRev(jr.rev); setQ(null); retry = 3000; setState('online');
    } catch (e) { setState('offline'); retry = Math.min(retry * 2, 60000); schedule(retry); }
    busy = false;
  }

  async function pull() {
    if (!reachable()) { setState('offline'); return; }
    setState('syncing');
    try {
      var r = await fetch(url('doc'), { method: 'GET', headers: headers() });
      if (r.status === 402) { setState('locked'); if (window.CLOUDGATE) CLOUDGATE.init(S.app); return; }
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.ok) throw new Error('pull');
      setRev(j.rev);
      var local = snapshot(), hasLocal = Object.keys(local).length > 0;
      if (j.doc && !q()) {
        var changed = applyDoc(j.doc);
        if (changed && !lsGet(K_RELOADED + S.app)) { lsSet(K_RELOADED + S.app, '1'); location.reload(); return; }
      } else if (!j.doc && hasLocal) {
        setQ({ doc: local, ts: Date.now(), rev: 0 }); schedule(500);
      }
      setState('online');
    } catch (e) { setState('offline'); schedule(retry); }
  }

  function installWriteHook() {
    if (installed) return; installed = true;
    var SP = window.Storage.prototype, orig = SP.setItem;
    SP.setItem = function (k, v) {
      var out = orig.call(this, k, v);
      try {
        if (S.enabled && S.keys.indexOf(k) >= 0) {
          setQ({ doc: snapshot(), ts: Date.now(), rev: rev() });
          setState(reachable() ? 'syncing' : 'offline');
          schedule(1500);
        }
      } catch (e) {}
      return out;
    };
  }

  function ensureDot() {
    if (document.getElementById('cloud-dot')) return;
    var host = document.querySelector('.topbar,.bar,header,.hd,.appbar');
    if (!host) return;
    var s = document.createElement('span');
    s.id = 'cloud-dot';
    s.style.cssText = 'font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(255,255,255,.10);color:#cbd5e1;margin-inline-start:6px';
    host.appendChild(s); paint();
  }

  S.init = function (app, keys) {
    S.app = app; S.keys = keys || S.keys;
    S.enabled = !!(cfg().enabled && cfg().api);
    if (!S.enabled) { setState('off'); return false; }
    installWriteHook(); ensureDot();
    window.addEventListener('online', function () { schedule(300); });
    window.addEventListener('offline', function () { setState('offline'); });
    pull();
    setInterval(function () { if (q() && !busy) push(); }, 30000);
    return true;
  };
  S.debug = function () { return { app: S.app, state: S.state, rev: rev(), pending: !!q(), keys: S.keys }; };
})();
