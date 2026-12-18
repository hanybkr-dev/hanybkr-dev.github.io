/* ===== طبقة المزامنة مع السيرفر — الفاتورة الإلكترونية =====
   مطفية افتراضيًا (window.CLOUD.enabled=false) فالبرنامج شغال زي ما هو بالظبط.
   لما تتفتح: البرنامج يفضل شغال أوفلاين من المتصفح، وأي حفظ بيتحط في طابور
   ويترفع للسيرفر لما النت يرجع، والكتابة بتروح برقم نسخة (rev) عشان تعديل
   جهازين ما يضيعش. القفل/الترخيص بيتأكد من السيرفر (402) لما يبقى متاح. */
(function (P) {
  'use strict';

  var APP = 'einvoice';
  var CLOUD = window.CLOUD = window.CLOUD || {};
  CLOUD.app = APP;
  CLOUD.enabled = false;                       // المفتاح
  CLOUD.api = '';                              // يتحدد لما عقد الـAPI يوصل
  CLOUD.state = 'off';                         // off | syncing | online | offline | locked | error
  CLOUD.lastSync = 0;

  var K_DEV = 'einvoice_device';
  var K_Q = 'einvoice_cloud_q';                // طابور: {doc, ts, rev}
  var K_REV = 'einvoice_cloud_rev';            // آخر rev معروف من السيرفر
  var K_ON = 'einvoice_cloud_on';              // تشغيل/إيقاف من غير نشر
  var K_LIC = 'einvoice_lic_v1';
  var K_FP = 'einvoice_fp_v1';

  var pushTimer = null, retryMs = 3000, maxRetry = 60000, busy = false;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function now() { return Date.now(); }

  function deviceId() {
    // بصمة الجهاز من خصائص المتصفح (مش من التخزين) — نفس اللي البوابة بتستخدمها
    if (window.CLOUDGATE && CLOUDGATE.fingerprint) return CLOUDGATE.fingerprint();
    var d = lsGet(K_DEV) || lsGet(K_FP);
    if (!d) { d = 'd-' + Math.random().toString(36).slice(2) + now().toString(36); lsSet(K_DEV, d); }
    return d;
  }
  function licToken() {
    var raw = lsGet(K_LIC); if (!raw) return '';
    try { var o = JSON.parse(raw); return (o && o.token) || ''; } catch (e) { return ''; }
  }
  function queue() {
    var raw = lsGet(K_Q); if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function setQueue(q) { if (q) lsSet(K_Q, JSON.stringify(q)); else lsDel(K_Q); }
  function rev() { return +lsGet(K_REV) || 0; }
  function setRev(r) { lsSet(K_REV, String(r || 0)); }

  function headers(extra) {
    var h = { 'content-type': 'application/json' };
    var t = licToken();
    if (t) h.authorization = 'Bearer ' + t;
    var x = extra || {};
    for (var k in x) if (x.hasOwnProperty(k)) h[k] = x[k];
    return h;
  }
  function url(action) {
    var base = String(CLOUD.api || '').replace(/\/+$/, '');
    return base + '/api/' + APP + '/' + action + '?device=' + encodeURIComponent(deviceId());
  }
  function reachable() { return !!(CLOUD.enabled && CLOUD.api && navigator.onLine !== false); }

  function paint() {
    var el = document.getElementById('cloud-dot');
    if (!el) return;
    var map = { online: 'متزامن', syncing: 'بيزامن…', offline: 'أوفلاين — هيرفع لما النت يرجع', locked: 'التجربة خلصت', error: 'مشكلة في المزامنة', off: '' };
    el.textContent = map[CLOUD.state] || '';
    el.setAttribute('data-s', CLOUD.state);
  }
  function setState(s) { CLOUD.state = s; paint(); }

  /* ---------- التراخيص: السيرفر هو الحكم ---------- */
  function applyServerStatus(st) {
    if (!st) return;
    if (st.locked || st.error === 'locked' || st.error === 'trial_expired') {
      setState('locked');
      var lr = document.getElementById('lock-root');
      var app = document.getElementById('app');
      if (app) app.style.display = 'none';
      if (lr && window.LIC && LIC.lockHtml) lr.innerHTML = LIC.lockHtml();
    }
  }

  /* ---------- رفع طابور ---------- */
  function enqueue(doc) {
    if (!CLOUD.enabled) return;
    setQueue({ doc: doc, ts: now(), rev: rev() });
    schedulePush(1200);
    setState(reachable() ? 'syncing' : 'offline');
  }

  function schedulePush(ms) {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(push, ms);
  }

  async function push() {
    if (!reachable() || busy) { if (CLOUD.enabled) setState(navigator.onLine === false ? 'offline' : CLOUD.state); return; }
    var q = queue(); if (!q) return;
    busy = true; setState('syncing');
    try {
      var r = await fetch(url('doc'), { method: 'PUT', headers: headers(), body: JSON.stringify({ doc: q.doc, rev: q.rev }) });
      if (r.status === 402) { applyServerStatus({ locked: true }); busy = false; return; }
      if (r.status === 409) {
        var j = await r.json().catch(function () { return null; });
        // السيرفر أحدث: لو مفيش تعديل محلي أحدث من وقت السيرفر، ناخد نسخة السيرفر
        if (j && j.doc && (+j.updated_at || 0) >= q.ts) {
          lsSet('einvoice_db_v1', JSON.stringify(j.doc));
          if (P && P.loadDB) { P.loadDB(); if (P.render) P.render(); }
          setQueue(null); setRev(j.rev);
          setState('online'); busy = false; return;
        }
        // تعديلنا أحدث: نرفع فوق نسخة السيرفر
        setQueue({ doc: q.doc, ts: q.ts, rev: j && typeof j.rev === 'number' ? j.rev : 0 });
        busy = false; schedulePush(800); return;
      }
      var jr = await r.json().catch(function () { return null; });
      if (!r.ok || !jr || !jr.ok) throw new Error('push_failed');
      setRev(jr.rev); setQueue(null); CLOUD.lastSync = now(); retryMs = 3000; setState('online');
    } catch (e) {
      setState('offline');
      retryMs = Math.min(retryMs * 2, maxRetry);
      schedulePush(retryMs);
    }
    busy = false;
  }

  /* ---------- سحب أول مرة ---------- */
  async function pull() {
    if (!reachable()) { setState('offline'); return; }
    setState('syncing');
    try {
      var r = await fetch(url('doc'), { method: 'GET', headers: headers() });
      if (r.status === 402) { applyServerStatus({ locked: true }); return; }
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.ok) throw new Error('pull_failed');
      setRev(j.rev);
      var q = queue();
      if (j.doc && !q) {
        // السيرفر عنده بيانات ومفيش تعديل محلي معلّق → ناخد نسخة السيرفر
        lsSet('einvoice_db_v1', JSON.stringify(j.doc));
        if (P && P.loadDB) { P.loadDB(); if (P.render) P.render(); }
      } else if (!j.doc && P && P.DB) {
        // السيرفر فاضي والجهاز عنده بيانات → نرفعها أول مرة
        setQueue({ doc: P.DB, ts: now(), rev: 0 });
        schedulePush(500);
      }
      CLOUD.lastSync = now(); setState('online');
    } catch (e) { setState('offline'); schedulePush(retryMs); }
  }

  /* ---------- تركيب الطبقة ---------- */
  function hook() {
    if (!P || !P.persist || P.persist.__cloud) return;
    var orig = P.persist;
    var wrapped = function () {
      var out = orig.apply(P, arguments);
      try { enqueue(P.DB); } catch (e) {}
      return out;
    };
    wrapped.__cloud = true;
    P.persist = wrapped;
  }

  function ensureDot() {
    if (document.getElementById('cloud-dot')) return;
    var host = document.querySelector('.topbar .actions, .topbar, header');
    if (!host) return;
    var s = document.createElement('span');
    s.id = 'cloud-dot';
    s.style.cssText = 'font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.08);color:#cbd5e1;margin-inline-start:6px';
    host.appendChild(s);
    paint();
  }

  CLOUD.start = function () {
    if (!CLOUD.enabled) { setState('off'); return; }
    hook(); ensureDot();
    window.addEventListener('online', function () { schedulePush(300); });
    window.addEventListener('offline', function () { setState('offline'); });
    pull();
    setInterval(function () { if (queue() && !busy) push(); }, 30000);
  };
  CLOUD.setEnabled = function (on, api) {
    CLOUD.enabled = !!on; if (api) CLOUD.api = api;
    lsSet(K_ON, on ? '1' : '0');
    if (on) CLOUD.start(); else setState('off');
  };
  CLOUD.pending = function () { return !!queue(); };
  CLOUD.debug = function () { return { state: CLOUD.state, rev: rev(), pending: !!queue(), device: deviceId(), hasToken: !!licToken() }; };

  // تشغيل تلقائي لو المفتاح متسجل (بعد ما عقد الـAPI يتحط)
  var on = lsGet(K_ON) === '1';
  var qs = (location.search.match(/[?&]cloud=1/) || [])[0];
  if (qs) on = true;
  if (on && CLOUD.api) CLOUD.enabled = true;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { CLOUD.start(); });
  else setTimeout(function () { CLOUD.start(); }, 0);
})(window.EINV);
