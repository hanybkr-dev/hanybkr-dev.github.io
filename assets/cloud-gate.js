/* ===== بوابة التجربة من السيرفر =====
   - بصمة جهاز من خصائص ثابتة في المتصفح (مش من التخزين) عشان مسح بيانات المتصفح ما يرجّعش التجربة.
   - بتسأل السيرفر قبل ما تسمح بالتشغيل؛ السيرفر هو اللي بيحدد فاضل كام يوم أو مقفول.
   - لو السيرفر مش متاح: بتسمح بالشغل لحد graceHours بعد آخر تحقق ناجح، وبعدها تقفل برسالة اتصال.
   - لو الإعدادات مطفية (enabled=false) مبتعملش أي حاجة خالص. */
(function () {
  'use strict';
  var G = window.CLOUDGATE = window.CLOUDGATE || {};
  var K_LAST = 'cg_last_ok', K_DAYS = 'cg_days_left', K_LOCK = 'cg_locked';

  function cfg() { return window.CLOUD_CONFIG || {}; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* بصمة من خصائص المتصفح — مش بتتأثر بمسح التخزين */
  G.fingerprint = function () {
    try {
      var p = [
        navigator.userAgent, navigator.language, (navigator.languages || []).join(','),
        screen.width + 'x' + screen.height + 'x' + (screen.colorDepth || 0),
        new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0,
        (navigator.deviceMemory || 0), (navigator.maxTouchPoints || 0), navigator.platform || ''
      ].join('|');
      var h = 0;
      for (var i = 0; i < p.length; i++) { h = ((h << 5) - h + p.charCodeAt(i)) | 0; }
      return 'fp-' + (h >>> 0).toString(36) + '-' + p.length.toString(36);
    } catch (e) { return 'fp-unknown'; }
  };

  function overlay(html) {
    var id = 'cgLock';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1220;color:#f8fafc;display:flex;' +
        'flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:26px;gap:14px;' +
        'font-family:Cairo,Tahoma,Arial,sans-serif';
      document.documentElement.appendChild(el);
    }
    el.innerHTML = html;
    return el;
  }
  function lockHtml(msg, extra) {
    return '<h2 style="font-size:25px;margin:0;font-weight:900">' + msg + '</h2>' +
      '<p style="margin:0;color:#cbd5e1;line-height:1.9;font-size:16px;max-width:330px">' + (extra || '') + '</p>' +
      '<div style="font-size:23px;font-weight:900;direction:ltr;color:#fbbf24">01008219417</div>' +
      '<a href="https://wa.me/201008219417" target="_blank" rel="noopener" style="background:#22c55e;color:#04120a;' +
      'text-decoration:none;font-weight:900;padding:12px 20px;border-radius:14px;font-size:17px">كلّم على واتساب</a>';
  }

  /* يرجّع {ok:true, days_left} أو {ok:false, reason} */
  G.check = async function (app) {
    var c = cfg();
    if (!c.enabled || !c.api) return { ok: true, skipped: true };
    var base = String(c.api).replace(/\/+$/, '');
    var fp = G.fingerprint();
    try {
      var r = await fetch(base + '/api/' + app + '/gate', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fp: fp, ua: navigator.userAgent, tz: new Date().getTimezoneOffset() })
      });
      var j = await r.json().catch(function () { return null; });
      if (r.status === 402 || (j && j.locked)) { lsSet(K_LOCK, '1'); return { ok: false, reason: 'locked', days_left: 0 }; }
      if (!r.ok || !j || !j.ok) throw new Error('bad');
      lsSet(K_LAST, String(Date.now())); lsSet(K_DAYS, String(j.days_left || 0));
      return { ok: true, days_left: j.days_left || 0 };
    } catch (e) {
      var last = +lsGet(K_LAST) || 0;
      var grace = (+cfg().graceHours || 24) * 3600000;
      if (last && Date.now() - last < grace) return { ok: true, offline: true, days_left: +lsGet(K_DAYS) || 0 };
      return { ok: false, reason: 'offline' };
    }
  };

  G.init = async function (app) {
    var c = cfg();
    if (!c.enabled || !c.api) { G.state = 'off'; return true; }
    var el = overlay('<p style="color:#cbd5e1;font-size:16px">بيتحقق من التجربة…</p>');
    var res = await G.check(app);
    if (res.ok) { if (el && el.parentNode) el.parentNode.removeChild(el); G.state = 'ok'; return true; }
    if (res.reason === 'locked') {
      G.state = 'locked';
      overlay(lockHtml('التجربة المجانية خلصت', 'فترة التجربة (7 أيام) خلصت على الجهاز ده. لو حابب تكمّل وتشتري الترخيص كلّم م. هاني بكر.'));
    } else {
      G.state = 'offline';
      overlay(lockHtml('محتاج نت للتأكد من التجربة', 'افتح النت مرة واحدة وشغّل البرنامج عشان نتأكد إن التجربة لسه شغالة.'));
    }
    return false;
  };
})();
