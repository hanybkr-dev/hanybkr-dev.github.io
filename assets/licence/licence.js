/* ===== نظام الترخيص المشترك — النسخة اللي بتتحقق من السيرفر — م. هاني بكر =====
   قبل تحميله:  <script>window.LIC={program:'kasir', name:'كاشير ومخزن'};</script>
   التفعيل بيحصل على السيرفر (/api/lic/activate)، وبعد كده البرنامج بيشتغل أوفلاين،
   وبيراجع السيرفر كل ٢٤ ساعة، ولو مفيش نت بيشتغل ٣ أيام كحد أقصى، وبعدها يقفل.
   لو السيرفر قال إن الكود ملغي أو الاشتراك خلص → يقفل فورًا. */
(function () {
  'use strict';
  var CFG = window.LIC || {};
  var PROG = CFG.program || 'app';
  var NAME = CFG.name || 'البرنامج';
  var API = 'https://abni-bi-edak.pages.dev/api/lic';
  var K = 'lic.v2.' + PROG, KOLD = 'lic.v1.' + PROG, KFP = 'lic.fp.' + PROG;
  var RECHECK_MS = 24 * 3600 * 1000, GRACE_MS = 3 * 24 * 3600 * 1000;
  var PLAN_LABEL = { trial: 'نسخة تجريبية', m: 'اشتراك شهري', y: 'اشتراك سنوي', life: 'مدى الحياة' };
  var WA1 = 'https://wa.me/201008219417', WA2 = 'https://wa.me/201222903071';
  var ERR = {
    invalid: 'الكود غير صحيح — راجع الحروف والأرقام أو كلّمنا على واتساب.',
    used: 'الكود ده مستخدم على جهاز تاني. كل كود بيشتغل على جهاز واحد.',
    expired: 'الكود أو الاشتراك منتهي. كلّمنا على واتساب للتجديد.',
    trial_used: 'التجربة استُخدمت على الجهاز ده قبل كده — كود التجربة بيفتح على جهاز تاني.',
    revoked: 'الكود ده ملغي. كلّمنا على واتساب.',
    not_activated: 'محتاج كود تفعيل جديد.',
    bad_request: 'الكود مش مظبوط — راجع الحروف والأرقام.',
    unknown_program: 'البرنامج مش متسجل على السيرفر.',
    offline: 'محتاج نت مرة واحدة عشان نفعّل الكود.',
    server: 'سيرفر الترخيص مش متاح دلوقتي — جرّب تاني بعد شوية.',
    upstream: 'سيرفر الترخيص مشغول دلوقتي — جرّب تاني بعد دقيقة.',
    no_kv: 'سيرفر الترخيص مش متاح دلوقتي — جرّب تاني بعد شوية.'
  };
  function msg(e) { return ERR[e] || 'تعذر تفعيل الكود. جرّب تاني أو كلّمنا على واتساب.'; }

  /* ---------- تخزين ---------- */
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  function load() {
    var raw = lsGet(K);
    if (raw) { try { return JSON.parse(raw); } catch (e) {} }
    var old = lsGet(KOLD);
    if (old) {
      try {
        var o = JSON.parse(old);
        if (o && o.h) return { h: o.h, t: o.t || 'trial', until: o.until || 0, plan: o.t || 'trial', last: 0, legacy: 1 };
      } catch (e) {}
    }
    return null;
  }
  function save(o) { lsSet(K, JSON.stringify(o)); }
  /* بصمة الجهاز: بتتحفظ في المتصفح وفي كوكي، عشان مسح بيانات المتصفح ما يصفّرش التجربة */
  function ckGet(n) { try { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; } }
  function ckSet(n, v) { try { document.cookie = n + '=' + encodeURIComponent(v) + '; path=/; max-age=' + (3600 * 24 * 730) + '; SameSite=Lax'; } catch (e) {} }
  function fp() {
    var CK = 'licfp_' + PROG;
    var v = lsGet(KFP);
    if (!v) v = ckGet(CK);
    if (!v) v = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    lsSet(KFP, v); ckSet(CK, v);
    return v;
  }

  /* بداية التجربة المحلية: بتتحفظ في المتصفح وفي كوكي، فمسح بيانات المتصفح ما يرجّعش التجربة من الأول */
  function localStart() {
    var KL = 'lic.t0.' + PROG, CK = 'lict0_' + PROG;
    var v = lsGet(KL) || ckGet(CK);
    var t = parseInt(v, 10);
    if (!t || !isFinite(t) || t > Date.now()) t = Date.now();
    lsSet(KL, String(t)); ckSet(CK, String(t));
    return t;
  }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function arDate(ts) { var d = new Date(ts); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function planLeft(ms) {
    if (ms <= 0) return '0 يوم';
    var d = Math.ceil(ms / 86400000);
    if (d >= 1) return d + ' يوم';
    var h = Math.ceil(ms / 3600000);
    return (h > 0 ? h + ' ساعة' : Math.ceil(ms / 60000) + ' دقيقة');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function state() {
    var L = load(), now = Date.now();
    if (!L) return { mode: 'none' };
    if (L.t === 'life') return { mode: 'life', rec: L };
    if (L.until > now) return { mode: 'plan', rec: L };
    return { mode: 'expired', rec: L };
  }

  /* ---------- نداء السيرفر ---------- */
  function post(path, body) {
    return fetch(API + '/' + path, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, error: 'server' }; });
    }).catch(function () { return { ok: false, error: 'offline' }; });
  }

  /* ---------- ستايل ---------- */
  function style() {
    if (document.getElementById('licStyle')) return;
    var st = document.createElement('style'); st.id = 'licStyle';
    st.textContent =
      '#licLock{position:fixed;inset:0;z-index:2147483000;background:linear-gradient(160deg,#0b3b34 0%,#0d6b5f 45%,#14a08c 100%);' +
      'display:flex;align-items:center;justify-content:center;padding:18px;overflow:auto;font-family:Cairo,"Segoe UI",Tahoma,Arial,sans-serif;direction:rtl}' +
      '#licLock .lc{background:#fff;border-radius:22px;padding:20px;max-width:430px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.3);text-align:center;color:#0f2b26}' +
      '#licLock .ic{width:56px;height:56px;border-radius:16px;background:#eef4f2;color:#0d6b5f;display:grid;place-items:center;margin:0 auto 10px}' +
      '#licLock h2{font-size:22px;margin:4px 0 8px;font-weight:900}' +
      '#licLock p{font-size:14.5px;color:#5b6b66;line-height:1.8;margin:6px 0}' +
      '#licLock label{display:block;text-align:right;font-size:13px;font-weight:800;color:#5b6b66;margin:14px 0 6px}' +
      '#licLock input{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:1.5px solid #d7e0dd;background:#f8fbfa;font-size:17px;text-align:center;direction:ltr;font-family:ui-monospace,monospace;letter-spacing:.1em;color:#0f2b26}' +
      '#licLock input:focus{outline:none;border-color:#14a08c;background:#fff}' +
      '#licLock .go{width:100%;margin-top:14px;padding:15px;border:0;border-radius:999px;color:#fff;font:inherit;font-size:17px;font-weight:900;cursor:pointer;background:linear-gradient(135deg,#0d6b5f,#14a08c)}' +
      '#licLock .go:disabled{opacity:.6}' +
      '#licLock .err{color:#b3261e;font-size:13.5px;font-weight:800;margin-top:10px;min-height:18px}' +
      '#licLock .sep{margin-top:16px;padding-top:14px;border-top:1px solid #eae9ea;font-size:13.5px;font-weight:800;color:#0f2b26}' +
      '#licLock .wa{display:flex;align-items:center;justify-content:center;gap:9px;min-height:52px;margin-top:8px;border-radius:12px;background:#25d366;color:#0b3d18;font-weight:800;font-size:16px;text-decoration:none}' +
      '#licLock .hint{font-size:12px;color:#7a8a86;margin-top:10px;line-height:1.7}' +
      '#licChip{position:fixed;bottom:10px;inset-inline-start:10px;z-index:2147482000;display:flex;align-items:center;gap:7px;' +
      'background:#0f2b26;color:#fff;border-radius:999px;padding:8px 14px;font-family:Cairo,"Segoe UI",Tahoma,Arial,sans-serif;font-size:12.5px;font-weight:800;' +
      'box-shadow:0 6px 18px rgba(0,0,0,.28);direction:rtl;max-width:calc(100% - 20px)}' +
      '#licChip .dot{width:8px;height:8px;border-radius:50%;background:#22c55e;flex:0 0 auto}' +
      '#licChip.trial .dot{background:#fbbf24}' +
      '@media(max-width:420px){#licChip{font-size:11.8px;padding:7px 12px}}';
    document.head.appendChild(st);
  }

  function waBtn(href, num) {
    var label = 'واتساب <bdi dir="ltr">' + num + '</bdi>';
    return '<a class="wa" href="' + href + '" target="_blank" rel="noopener">' +
      '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><path fill="#0b3d18" d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99zm5.48-7.48c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.68-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"/></svg>' +
      '<span>' + label + '</span></a>';
  }

  /* ---------- شاشة القفل ---------- */
  function openLock(notice) {
    if (document.getElementById('licLock')) return;
    style();
    var s = state();
    var expired = s.mode === 'expired';
    var title = expired
      ? (s.rec && s.rec.t === 'm' ? 'انتهى الاشتراك الشهري' : s.rec && s.rec.t === 'y' ? 'انتهى الاشتراك السنوي' : 'انتهت فترة التجربة')
      : 'تنشيط ' + esc(NAME);
    var m = notice || (expired
      ? 'انتهت المدة على هذا الجهاز. فعّل بكود جديد عشان تكمّل — بياناتك كلها موجودة زي ما هي.'
      : 'البرنامج محمي بكود تفعيل. اكتب الكود اللي وصلك عشان تبدأ.');
    var w = document.createElement('div'); w.id = 'licLock';
    w.innerHTML =
      '<div class="lc">' +
        '<div class="ic"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4.5" y="10.5" width="15" height="9.5" rx="2.5"></rect><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"></path><circle cx="12" cy="15.3" r="1.2" fill="currentColor" stroke="none"></circle></svg></div>' +
        '<h2>' + title + '</h2>' +
        '<p>' + m + '</p>' +
        '<label for="licCode">كود التفعيل</label>' +
        '<input id="licCode" dir="ltr" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX">' +
        '<div class="err" id="licErr"></div>' +
        '<button class="go" id="licGo" type="button">تفعيل وفتح البرنامج</button>' +
        '<div class="sep">للتفعيل أو كود جديد</div>' +
        waBtn(WA1, '0100 821 9417') +
        waBtn(WA2, '0122 290 3071') +
        '<div class="hint">الكود بيتفعّل مرة واحدة على الجهاز. التجربة المجانية ' + (CFG.trialDays || 7) + ' أيام، والاشتراك بيتجدد بكود جديد. التفعيل محتاج نت.</div>' +
      '</div>';
    document.body.appendChild(w);
    document.documentElement.style.overflow = 'hidden';
    var input = document.getElementById('licCode'), err = document.getElementById('licErr'), go = document.getElementById('licGo');
    function submit() {
      var code = String(input.value || '').trim().toUpperCase();
      err.textContent = '';
      if (!code) { err.textContent = 'اكتب كود التفعيل الأول.'; return; }
      go.disabled = true; go.textContent = 'بيتحقق من السيرفر…';
      post('activate', { program: PROG, code: code, fp: fp() }).then(function (r) {
        go.disabled = false; go.textContent = 'تفعيل وفتح البرنامج';
        if (r && r.ok) {
          save({ h: '', t: r.type, plan: r.plan, until: r.until || 0, token: r.token || '', last: Date.now(), act: Date.now() });
          closeLock();
          paintChip();
          if (typeof window.onLicenceChange === 'function') { try { window.onLicenceChange(state()); } catch (e) {} }
          return;
        }
        err.textContent = msg(r && r.error);
      });
    }
    go.addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 150);
  }

  function closeLock() {
    var w = document.getElementById('licLock');
    if (w) w.remove();
    document.documentElement.style.overflow = '';
  }

  /* ---------- الشريط ---------- */
  function chipText(s) {
    if (s.mode === 'life') return 'مدى الحياة — مش بيتقفل';
    if (s.mode === 'plan') {
      if (CFG.autoTrial && s.rec.t === 'trial') {
        var d = Math.max(1, Math.ceil((s.rec.until - Date.now()) / 86400000));
        return 'باقي ' + d + ' أيام من التجربة';
      }
      var label = PLAN_LABEL[s.rec.t] || 'اشتراك';
      return label + ' — باقي ' + planLeft(s.rec.until - Date.now()) + ' · ينتهي ' + arDate(s.rec.until);
    }
    return '';
  }
  function paintChip() {
    style();
    var s = state();
    var el = document.getElementById('licChip');
    if (s.mode === 'none' || s.mode === 'expired') { if (el) el.remove(); if (s.mode === 'expired') openLock(); return; }
    if (CFG.noChip) return;
    if (!el) {
      el = document.createElement('div'); el.id = 'licChip';
      el.innerHTML = '<span class="dot"></span><span id="licChipTxt"></span>';
      document.body.appendChild(el);
    }
    el.className = s.rec.t === 'trial' ? 'trial' : '';
    placeChip(el);
    var txt = document.getElementById('licChipTxt');
    if (txt) txt.textContent = chipText(s);
  }
  /* الشريحة بتقعد فوق زرار الواتساب العايم، ما يغطّيهاش */
  var chipPlaced = false;
  function placeChip(el) {
    try {
      var fab = document.querySelector('.hb-chat-btn');
      if (fab) {
        var r = fab.getBoundingClientRect();
        if (r.height > 4) el.style.bottom = Math.round(window.innerHeight - r.top + 8) + 'px';
      }
    } catch (e) {}
    if (!chipPlaced) {
      chipPlaced = true;
      var re = function () { var c = document.getElementById('licChip'); if (c) placeChip(c); };
      window.addEventListener('resize', re);
      setTimeout(re, 800); setTimeout(re, 2500);
    }
  }

  /* ---------- مراجعة السيرفر ---------- */
  function lockNow(notice) {
    var L = load();
    if (L) { L.until = 0; L.revoked = 1; save(L); }
    var c = document.getElementById('licChip'); if (c) c.remove();
    openLock(notice);
  }
  function recheck(L) {
    return post('check', { program: PROG, fp: fp() }).then(function (r) {
      if (r && r.ok) {
        L.last = Date.now();
        L.until = r.until || 0;
        L.t = r.type || L.t;
        L.plan = r.plan || L.plan;
        save(L);
        paintChip();
        return true;
      }
      if (r && r.error === 'offline') {
        if (Date.now() - (L.last || 0) > GRACE_MS) {
          lockNow('محتاج نت مرة واحدة عشان نأكد الاشتراك. وصّل النت وافتح البرنامج تاني.');
        }
        return false;
      }
      /* فشل مؤقت (سيرفر أو نت أو سجل الأكواد) مايقفلش برنامج مفعّل — بنعيد المحاولة بعدين */
      if (!r) return false;
      if (r.error === 'server' || r.error === 'no_kv' || r.error === 'upstream' || r.error === 'bad_gateway') return false;
      lockNow(r.error === 'revoked' ? ERR.revoked : (r.error === 'expired' ? ERR.expired : ''));
      return false;
    });
  }
  function migrate(L) {
    if (!L.h) { lockNow(''); return; }
    post('import', { program: PROG, fp: fp(), h: L.h }).then(function (r) {
      if (r && r.ok) {
        L.token = r.token || ''; L.last = Date.now(); L.until = r.until || L.until;
        L.t = r.type || L.t; L.plan = r.plan || L.plan; L.legacy = 0;
        save(L); paintChip();
        return;
      }
      if (r && r.error === 'offline') return;
      if (r && r.error === 'used') { lockNow(ERR.used); return; }
      if (r && r.error === 'revoked') { lockNow(ERR.revoked); return; }
      lockNow('');
    });
  }


  /* ---------- تجربة مجانية تلقائية من السيرفر (٧ أيام) ---------- */
  var TRIAL_DONE = 'انتهت التجربة المجانية (٧ أيام) على الجهاز ده. فعّل بكود جديد عشان تكمّل — بياناتك كلها موجودة زي ما هي.';
  function startTrial() {
    post('trial', { program: PROG, fp: fp() }).then(function (r) {
      if (r && r.ok) {
        save({ h: '', t: 'trial', plan: 'trial', until: r.until || 0, token: '', last: Date.now(), act: Date.now(), auto: 1 });
        closeLock(); paintChip();
        if (typeof window.onLicenceChange === 'function') { try { window.onLicenceChange(state()); } catch (e) {} }
        return;
      }
      if (r && r.error === 'expired') {
        save({ h: '', t: 'trial', plan: 'trial', until: r.until || 0, token: '', last: Date.now(), act: Date.now(), auto: 1, done: 1 });
        openLock(TRIAL_DONE);
        return;
      }
      /* السيرفر مش متاح (نت مقطوع أو خطأ): بنثبّت تجربة محلية ثابتة مرة واحدة، بتنتهي وتقفل.
         مفيش إعادة محاولة كل شوية — الجهاز مايفضلش مفتوح من غير سيرفر. */
      var L0 = load();
      if (L0 && L0.until) { return; }
      var days = CFG.trialDays || 7;
      var start = localStart();
      var until = start + days * 86400000;
      save({ h: '', t: 'trial', plan: 'trial', until: until, token: '', last: Date.now(), act: start, auto: 1, local: 1 });
      if (until <= Date.now()) { openLock(TRIAL_DONE); return; }
      paintChip();
      if (typeof window.onLicenceChange === 'function') { try { window.onLicenceChange(state()); } catch (e) {} }
    });
  }
  /* مراجعة التجربة من السيرفر — السيرفر هو اللي بيقول باقي كام، فمسح المتصفح ما يرجّعش التجربة من الأول */
  function recheckTrial(L) {
    return post('trial', { program: PROG, fp: fp() }).then(function (r) {
      if (r && r.ok) { L.last = Date.now(); L.until = r.until || L.until; save(L); paintChip(); return true; }
      if (r && r.error === 'expired') {
        L.until = r.until || 0; L.done = 1; L.last = Date.now(); save(L);
        var c = document.getElementById('licChip'); if (c) c.remove();
        openLock(TRIAL_DONE);
        return false;
      }
      return false;
    });
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    style();
    var s = state();
    if (s.mode === 'none') { startTrial(); return; }   /* جهاز جديد = تجربة ٧ أيام من السيرفر */
    if (s.mode === 'expired') {
      openLock(s.rec && s.rec.t === 'trial' ? TRIAL_DONE : '');
      return;
    }
    paintChip();
    var L = s.rec;
    if (L.auto && L.t === 'trial') {
      /* تجربة مسجّلة على السيرفر: بنراجعها كل ٢٤ ساعة، ومن غير توكن مش محتاجة migrate */
      if (Date.now() - (L.last || 0) > RECHECK_MS) recheckTrial(L);
      setInterval(function () {
        var st = state();
        if (st.mode === 'expired') { var c = document.getElementById('licChip'); if (c) c.remove(); openLock(TRIAL_DONE); return; }
        var cur = st.rec;
        if (cur && cur.auto && Date.now() - (cur.last || 0) > RECHECK_MS) recheckTrial(cur); else paintChip();
      }, 15 * 60000);
      return;
    }
    if (L.legacy || !L.token) { migrate(L); return; }
    if (Date.now() - (L.last || 0) > RECHECK_MS) recheck(L);
    setInterval(function () {
      var st = state();
      if (st.mode === 'expired') { var c = document.getElementById('licChip'); if (c) c.remove(); openLock(); return; }
      var cur = st.rec;
      if (cur && Date.now() - (cur.last || 0) > RECHECK_MS) recheck(cur);
      else paintChip();
    }, 15 * 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.LICENCE = {
    state: state,
    fp: fp,
    recheck: function () { var s = state(); if (s.rec) return recheck(s.rec); return Promise.resolve(false); },
    activateCode: function (code) {
      return post('activate', { program: PROG, code: String(code || '').trim().toUpperCase(), fp: fp() }).then(function (r) {
        if (r && r.ok) {
          save({ h: '', t: r.type, plan: r.plan, until: r.until || 0, token: r.token || '', last: Date.now(), act: Date.now() });
          closeLock(); paintChip();
          return { ok: true, type: r.type, until: r.until };
        }
        return { ok: false, message: msg(r && r.error), error: r && r.error };
      });
    },
    open: openLock,
    close: closeLock,
    chip: paintChip,
    reset: function () { lsDel(K); lsDel(KOLD); lsDel(KFP); location.reload(); }
  };
})();
