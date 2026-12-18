/* ============================================================
   lic.js — الترخيص والتجربة (نفس نظام باقي برامج م. هاني بكر)
   التجربة 7 أيام من أول تشغيل بدون كود، وبعدها البرنامج يقفل
   لحد ما يتفعّل بكود من السيرفر.
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
var Lic = (function () {
  'use strict';

  /* ====== إعدادات السيرفر (بيظبطها اللي بينشر البرنامج) ====== */
  // بنجرب نفس دومين الموقع الأول (زي باقي البرامج)، وبعده سيرفر الترخيص، وبعده موقع هاني
  var BASES = ['', 'https://lic-api.pages.dev', 'https://abni-bi-edak.pages.dev'];
  var PROG = 'taqsit';                          // مفتاح البرنامج في كتالوج الأكواد (/api/programs)
  var PREFIX = 'TQ';                            // بادئة أكواد البرنامج في مولّد الأكواد (للعرض فقط — التحقق عند السيرفر)
  var TRIAL_DAYS = 7;                           // أيام التجربة
  var PUB = null;                               // مفتاح التوقيع العام (JWK) — لو اتحط، التحقق بيحصل محليًا كمان

  var W1 = '01008219417', W2 = '01222903071';
  var busy = false;

  function s() { return Store.state(); }
  function daysTxt(n) {
    if (n === 0) return '0 يوم';
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومين';
    return n + ' أيام';
  }
  function save() { Store.save(); }

  /* ---------- بصمة الجهاز ---------- */
  function sha256hex(str) {
    return Logic.sha256Hex ? Logic.sha256Hex(str) : simpleHash(str);
  }
  function simpleHash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return ('00000000' + h.toString(16)).slice(-8) + ('00000000' + str.length.toString(16)).slice(-8);
  }
  function fingerprint() {
    var st = s();
    if (st.fp) return st.fp;
    var parts = [navigator.userAgent, navigator.language, screen.width + 'x' + screen.height,
      screen.colorDepth, new Date().getTimezoneOffset(), navigator.hardwareConcurrency || 0].join('|');
    st.fp = (sha256hex('mtq|' + parts) + sha256hex(parts + '|mtq')).slice(0, 32);
    save();
    return st.fp;
  }

  /* ---------- اتصال بالسيرفر ---------- */
  function req(base, path, body, timeout, isGet) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var t = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e) {} }, timeout || 9000);
    var opt = isGet
      ? { cache: 'no-store', signal: ctl ? ctl.signal : undefined }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}), signal: ctl ? ctl.signal : undefined };
    return fetch(base + path, opt).then(function (r) {
      return r.json().then(function (j) { clearTimeout(t); return j || { ok: false, error: 'bad_response' }; },
        function () { clearTimeout(t); return { ok: false, error: 'bad_response' }; });
    }).catch(function () { clearTimeout(t); return { ok: false, error: 'offline' }; });
  }
  function usable(j) {
    if (!j) return false;
    if (j.ok) return true;
    // خطأ حقيقي من السيرفر (كود غلط مثلًا) مش محتاج نجرب سيرفر تاني
    return !!j.error && j.error !== 'offline' && j.error !== 'bad_response' && j.error !== 'not_found';
  }
  function call(path, body, timeout, isGet) {
    var i = 0;
    function next() {
      if (i >= BASES.length) return Promise.resolve({ ok: false, error: 'offline' });
      var base = BASES[i++];
      return req(base, path, body, timeout, isGet).then(function (j) {
        return usable(j) ? j : next();
      });
    }
    return next();
  }
  function api(path, body, timeout) { return call(path, body, timeout, false); }
  function apiGet(path, timeout) { return call(path, null, timeout, true); }

  /* ---------- حالة الترخيص ---------- */
  function ensure() {
    var st = s();
    if (!st.trialStart) { st.trialStart = Date.now(); save(); }
    if (!st.fp) fingerprint();
    return st;
  }

  function info() {
    var st = s();
    var L = st.lic;
    if (L && L.token) {
      if (L.revoked) return { mode: 'lic', expired: true, revoked: true, days: 0, code: L.code, exp: +L.exp || 0 };
      if (L.perp) return { mode: 'lic', expired: false, perp: true, days: 0, warn: false, code: L.code, exp: 0 };
      var left = Math.ceil(((+L.exp || 0) - Date.now()) / 86400000);
      return { mode: 'lic', expired: left <= 0, days: Math.max(0, left), warn: left > 0 && left <= 7, exp: +L.exp || 0, code: L.code };
    }
    var start = +st.trialStart || Date.now();
    var d = Math.ceil((start + TRIAL_DAYS * 86400000 - Date.now()) / 86400000);
    return { mode: 'trial', expired: d <= 0, days: Math.max(0, d), warn: d > 0 && d <= 2, start: start };
  }
  function locked() { return info().expired; }

  /* ---------- تحقق من التوكن ---------- */
  function b64uDec(str) {
    var t = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    var bin = atob(t), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return a;
  }
  function verifyLocal(tok) {
    return new Promise(function (res) {
      try {
        if (!PUB || !tok || String(tok).indexOf('.') < 0) return res(null);
        var parts = String(tok).split('.');
        var data = new TextEncoder().encode(parts[0]);
        var sig = b64uDec(parts[1]);
        crypto.subtle.importKey('jwk', PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
          .then(function (key) { return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig, data); })
          .then(function (ok) {
            if (!ok) return res(null);
            try { res(JSON.parse(new TextDecoder().decode(b64uDec(parts[0])))); } catch (e) { res(null); }
          }).catch(function () { res(null); });
      } catch (e) { res(null); }
    });
  }
  function verifyServer(tok) {
    return apiGet('https://abni-bi-edak.pages.dev/api/verify-token?t=' + encodeURIComponent(tok), 9000).then(function (j) {
      if (j && j.ok) return { exp: j.perp ? 0 : (+j.exp || 0), perp: j.perp ? 1 : 0, code: j.code || '', revoked: !!j.revoked };
      return null;
    });
  }
  function refreshToken() {
    var st = s(), L = st.lic;
    if (!L || !L.token) return Promise.resolve(null);
    return verifyLocal(L.token).then(function (pay) {
      if (pay && (pay.exp || pay.perp)) return pay;
      return verifyServer(L.token);
    }).then(function (pay) {
      if (!pay) return null;                       // أوفلاين: نسيب القيم المحفوظة زي ما هي
      L.perp = pay.perp ? 1 : 0;
      L.exp = pay.exp ? +pay.exp : 0;
      L.revoked = !!pay.revoked;
      if (pay.code) L.code = pay.code;
      L.checkedAt = Date.now();
      save();
      return pay;
    });
  }

  /* ---------- التفعيل ---------- */
  function errMsg(r) {
    var map = {
      not_found: 'الكود مش موجود — راجع الحروف أو كلّم هاني بكر',
      invalid: 'الكود مش صح — راجع الحروف أو كلّم هاني بكر',
      revoked: 'الكود ده ملغي — كلّم هاني بكر',
      bad_code: 'الكود ناقص',
      expired: 'الكود منتهي',
      wrong_program: 'الكود ده لبرنامج تاني',
      offline: 'التفعيل محتاج نت. وصّل النت وجرب تاني'
    };
    return (r && map[r.error]) || 'حصلت مشكلة — جرب تاني';
  }
  function activate(rawCode) {
    var code = String(rawCode || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (code.length < 6) return Promise.reject(new Error('اكتب الكود كامل'));
    var st = s();
    return api('https://abni-bi-edak.pages.dev/api/activate', { code: code, shop: (st.shop && st.shop.name) || '', device: fingerprint(), ua: navigator.userAgent, prog: PROG }, 15000)
      .then(function (r) {
        if (!r || !r.ok) throw new Error(errMsg(r));
        st.lic = {
          token: r.token, code: r.code || code, shop: r.shop || (st.shop && st.shop.name) || '',
          exp: r.perpetual ? 0 : (+r.expires_at || 0), perp: r.perpetual ? 1 : 0,
          revoked: false, activatedAt: Date.now()
        };
        save();
        apply();
        return { perp: !!r.perpetual, exp: +r.expires_at || 0 };
      });
  }

  /* ---------- الشريط العلوي ---------- */
  function barHTML() {
    var i = info();
    if (i.mode === 'lic' && !i.expired && !i.warn) return '';
    if (i.mode === 'lic' && i.warn) {
      return '<div class="licbar warn"><span>الترخيص بينتهي بعد <b>' + daysTxt(i.days) + '</b> — كلّم هاني لتجديد الكود.</span>' +
        '<button class="btn sm" data-action="lic-open">تجديد</button></div>';
    }
    if (i.mode === 'trial' && !i.expired) {
      return '<div class="licbar"><span>نسخة تجربة — فاضل <b>' + daysTxt(i.days) + '</b> من ' + TRIAL_DAYS + '.</span>' +
        '<button class="btn sm" data-action="lic-open">تفعيل</button></div>';
    }
    return '';
  }

  /* ---------- شاشة القفل ---------- */
  function lockHTML() {
    var i = info();
    var title, why;
    if (i.mode === 'lic' && i.revoked) {
      title = 'الكود اتلغى';
      why = 'كود التفعيل ده اتلغى من عند هاني. بياناتك كلها موجودة زي ما هي، ومحتاج كود جديد عشان تكمّل.';
    } else if (i.mode === 'lic') {
      title = 'انتهت صلاحية الترخيص';
      why = 'الترخيص خلص. بياناتك كلها (العملاء والعقود والدفعات) موجودة زي ما هي، ومحتاج كود تجديد عشان تكمّل.';
    } else {
      title = 'انتهت فترة التجربة';
      why = 'التجربة ' + TRIAL_DAYS + ' أيام خلصت. بياناتك كلها موجودة زي ما هي، ومحتاج كود تفعيل عشان تكمّل.';
    }
    return '<div class="liclock-card">' +
      '<img src="assets/icon.svg" alt="" width="64" height="64" style="border-radius:16px">' +
      '<h2>' + title + '</h2>' +
      '<p class="muted small">' + why + '</p>' +
      '<div class="lic-lines">' +
        '<div class="lic-line"><b>للتفعيل اتصل على</b>' +
          '<a class="num" href="tel:' + W1 + '">' + W1 + '</a>' +
          '<a class="num" href="tel:' + W2 + '">' + W2 + '</a></div>' +
      '</div>' +
      '<div class="lic-wa">' +
        '<a class="btn wa" href="https://wa.me/20' + W1.slice(1) + '?text=' + encodeURIComponent('عايز أفعّل برنامج تقسيط الموبايلات — ' + ((s().shop && s().shop.name) || '')) + '" target="_blank" rel="noopener">واتساب ' + W1 + '</a>' +
        '<a class="btn wa" href="https://wa.me/20' + W2.slice(1) + '?text=' + encodeURIComponent('عايز أفعّل برنامج تقسيط الموبايلات — ' + ((s().shop && s().shop.name) || '')) + '" target="_blank" rel="noopener">واتساب ' + W2 + '</a>' +
      '</div>' +
      '<div class="lic-form">' +
        '<input id="licLockIn" inputmode="text" autocapitalize="characters" autocomplete="off" placeholder="اكتب كود التفعيل (8 حروف/أرقام)">' +
        '<button class="btn" data-action="lic-activate">تفعيل</button>' +
      '</div>' +
      '<div id="licLockMsg" class="small" style="color:var(--danger);font-weight:700;min-height:16px"></div>' +
      '<div class="tiny muted">التفعيل محتاج نت مرة واحدة بس. بعدها البرنامج بيشتغل بدون إنترنت، وكل بياناتك زي ما هي.</div>' +
      '<div class="tiny muted" style="margin-top:10px">إعداد وبرمجة هاني بكر — ' + W1 + '</div>' +
    '</div>';
  }

  function apply() {
    var st = s();
    var bar = document.getElementById('licbar');
    if (bar) { bar.innerHTML = barHTML(); bar.hidden = !bar.innerHTML; }
    var lock = document.getElementById('licLock');
    if (!lock) return;
    if (locked()) {
      lock.innerHTML = lockHTML();
      lock.hidden = false;
      document.body.classList.add('lic-locked');
    } else {
      lock.hidden = true;
      lock.innerHTML = '';
      document.body.classList.remove('lic-locked');
    }
  }

  /* ---------- نوافذ التفعيل ---------- */
  function openActivate() {
    var shop = (s().shop && s().shop.name) || '';
    UI.openModal({
      title: 'تفعيل النسخة',
      body: '<div class="note" style="margin-bottom:10px">اكتب كود التفعيل اللي وصلك من هاني بكر. ' +
        'لو معندكش كود، ابعت اسم المحل زي ما هو مكتوب عندك: <b>' + UI.esc(shop || '—') + '</b></div>' +
        '<div class="lic-wa" style="margin-bottom:10px">' +
          '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/201008219417">واتساب 01008219417</a>' +
          '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/201222903071">واتساب 01222903071</a>' +
        '</div>' +
        '<div class="field"><label for="licIn">كود التفعيل</label>' +
        '<input id="licIn" inputmode="text" autocapitalize="characters" autocomplete="off" placeholder="XXXXXXXX" style="letter-spacing:2px;font-weight:700"></div>' +
        '<div id="licMsg" class="small" style="color:var(--danger);font-weight:700;min-height:16px"></div>',
      footer: '<button class="btn ghost" data-action="close-modal">بعدين</button>' +
        '<button class="btn" data-action="lic-activate">تفعيل</button>'
    });
  }

  function doActivate(inputId, msgId, btn) {
    var inp = document.getElementById(inputId);
    var msg = document.getElementById(msgId);
    var code = inp ? inp.value : '';
    if (msg) msg.textContent = '';
    if (busy) return;
    if (String(code).replace(/[^0-9A-Za-z]/g, '').length < 6) {
      if (msg) msg.textContent = 'اكتب الكود كامل';
      return;
    }
    busy = true;
    if (btn) { btn.disabled = true; btn.textContent = 'بيتفعّل...'; }
    activate(code).then(function (r) {
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = 'تفعيل'; }
      UI.closeModal();
      apply();
      UI.toast(r.perp ? 'اتفعّل — نسخة دائمة' : 'اتفعّل لحد ' + Logic.fmtShort(new Date(r.exp).toISOString().slice(0, 10)), 'ok', 3500);
      if (window.__app && window.__app.render) window.__app.render();
    }).catch(function (e) {
      busy = false;
      if (btn) { btn.disabled = false; btn.textContent = 'تفعيل'; }
      if (msg) msg.textContent = e.message || 'حصلت مشكلة';
      else UI.toast(e.message || 'حصلت مشكلة', 'bad', 3200);
    });
  }

  /* ---------- كارت الترخيص في الإعدادات ---------- */
  function cardHTML() {
    var i = info(), body;
    if (i.mode === 'lic' && !i.expired) {
      var expTxt = i.perp ? 'دائم' : Logic.fmtShort(new Date(i.exp).toISOString().slice(0, 10));
      body = '<div class="row between"><b>النسخة مفعّلة</b><span class="badge ' + (i.warn ? 'warn' : 'ok') + '">' +
        (i.perp ? 'دائم' : (i.warn ? 'فاضل ' + daysTxt(i.days) : 'مفعّلة')) + '</span></div>' +
        '<div class="small muted" style="margin-top:6px">' + (i.perp ? 'نسخة دائمة بدون تاريخ انتهاء.' : 'مفعّلة لحد <b>' + expTxt + '</b>.') +
        ' الكود: <span class="mono">' + UI.esc(i.code || '') + '</span></div>' +
        (i.perp ? '' : '<button class="btn sm ghost" style="margin-top:10px" data-action="lic-open">تجديد بدري</button>');
    } else if (i.mode === 'lic') {
      body = '<div class="row between"><b>' + (i.revoked ? 'الكود اتلغى' : 'انتهت الصلاحية') + '</b><span class="badge bad">موقوف</span></div>' +
        '<div class="small muted" style="margin-top:6px">البيانات كلها موجودة. فعّل بكود جديد وترجع تكمّل على طول.</div>' +
        '<button class="btn sm" style="margin-top:10px" data-action="lic-open">تفعيل بكود</button>';
    } else if (i.expired) {
      body = '<div class="row between"><b>انتهت التجربة</b><span class="badge bad">موقوف</span></div>' +
        '<div class="small muted" style="margin-top:6px">البيانات كلها موجودة. فعّل بكود وترجع تكمّل على طول.</div>' +
        '<button class="btn sm" style="margin-top:10px" data-action="lic-open">تفعيل بكود</button>';
    } else {
      body = '<div class="row between"><b>نسخة تجربة</b><span class="badge warn">فاضل ' + i.days + ' يوم</span></div>' +
        '<div class="small muted" style="margin-top:6px">التجربة ' + TRIAL_DAYS + ' أيام من أول تشغيل، وبعدها البرنامج يقفل لحد التفعيل. البيانات بتفضل زي ما هي.</div>' +
        '<button class="btn sm" style="margin-top:10px" data-action="lic-open">تفعيل بكود</button>';
    }
    return '<div class="card"><div class="card-h"><h2>' + UI.icon('lock', 17) + ' الترخيص</h2></div>' + body +
      '<div class="sep"></div><div class="tiny muted">بصمة الجهاز: <span class="mono">' + UI.esc((s().fp || '').slice(0, 12)) + '</span></div></div>';
  }

  /* ---------- بدء التشغيل ---------- */
  function boot() {
    ensure();
    apply();
    if (s().lic && s().lic.token) {
      refreshToken().then(function () { apply(); });
    }
    // تسجيل بداية التجربة على السيرفر (لو النت متاح) — أول تاريخ هو اللي بيتحسب
    api('https://abni-bi-edak.pages.dev/api/trial', { fp: fingerprint(), shop: (s().shop && s().shop.name) || '', prog: PROG }, 6000).then(function (r) {
      if (r && r.ok && r.started_at) {
        var st = s();
        if (!st.trialStart || +r.started_at < +st.trialStart) { st.trialStart = +r.started_at; save(); apply(); }
      }
    }).catch(function () {});
  }

  return {
    boot: boot, apply: apply, info: info, locked: locked, activate: activate,
    openActivate: openActivate, doActivate: doActivate, cardHTML: cardHTML,
    TRIAL_DAYS: TRIAL_DAYS, PROG: PROG, PREFIX: PREFIX
  };
})();
