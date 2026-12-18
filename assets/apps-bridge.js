/* ===== جسر المزامنة مع apps-api =====
   بياخد مفاتيح تخزين البرنامج كوحدة واحدة (المستند "main") ويزامنها مع السيرفر.
   - أوفلاين أول: الحفظ المحلي شغال دايمًا، والرفع بيستنى النت.
   - كتابة بنسخة (base_version) + معالجة 409.
   - 402 = التجربة خلصت → شاشة قفل + خانة كود الترخيص.
   - moved = عميل دافع دخل من جهاز جديد → نمسح كاش التجربة ونحمّل بياناته من السيرفر.
   - مفيش تغيير في كود البرنامج: بيتعلّق على Storage.setItem. */
(function () {
  'use strict';
  var B = window.APPSBRIDGE = window.APPSBRIDGE || {};
  var DOC = 'main';
  var MIRROR = 'appsapi_doc_' + DOC;   // آخر نسخة معروفة من السيرفر — بترجع للبرنامج قبل ما يشتغل
  var cfg = { program: '', keys: [], base: '' };
  var st = { state: 'off', version: 0, busy: false, reloaded: false, lastErr: '' };
  var timer = null;
  var pulled = false;              // مفيش رفع قبل ما نسحب نسخة السيرفر الأول
  // «فريش» = مفيش ولا سجل واحد في التخزين المحلي (برنامج لسه ما اتعملش عليه شغل).
  // بنبص على أي مصفوفة فيها عناصر أو setup:true — مش على شكل الكائن، عشان كل برنامج شكله مختلف.
  function hasRecords(o, d) {
    if (!o || typeof o !== 'object' || d > 4) return false;
    if (Object.prototype.toString.call(o) === '[object Array]') {
      if (o.length) return true;
      for (var i = 0; i < o.length; i++) if (hasRecords(o[i], d + 1)) return true;
      return false;
    }
    if (o.setup === true) return true;
    for (var k in o) if (o.hasOwnProperty(k) && hasRecords(o[k], d + 1)) return true;
    return false;
  }
  function isFresh() {
    var doc = snapshot();
    var keys = Object.keys(doc);
    if (!keys.length) return true;
    for (var i = 0; i < keys.length; i++) {
      var raw = doc[keys[i]];
      if (!raw) continue;
      try { if (hasRecords(JSON.parse(raw), 0)) return false; } catch (e) { if (String(raw).length > 40) return false; }
    }
    return true;
  }

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var origSet = null;   // setItem الأصلي — بنستخدمه في الاسترجاع عشان مايتلخبطش مع حارس الكتابة
  function lsSet(k, v) { try { (origSet || localStorage.setItem).call(localStorage, k, v); } catch (e) {} }
  function snapshot() {
    var doc = {};
    for (var i = 0; i < cfg.keys.length; i++) { var v = lsGet(cfg.keys[i]); if (v !== null) doc[cfg.keys[i]] = v; }
    return doc;
  }
  function isEmpty(doc) { return !doc || !Object.keys(doc).length; }
  function apply(doc) {
    var changed = false;
    for (var k in doc) if (doc.hasOwnProperty(k)) { if (lsGet(k) !== doc[k]) { lsSet(k, doc[k]); changed = true; } }
    return changed;
  }
  function paint() {
    var el = document.getElementById('cloud-dot'); if (!el) return;
    var m = { online: 'متزامن', syncing: 'بيزامن…', offline: 'أوفلاين', locked: 'التجربة خلصت', error: 'مشكلة', off: '' };
    el.textContent = m[st.state] || ''; el.setAttribute('data-s', st.state);
  }
  function setState(s) { st.state = s; paint(); }
  function ensureDot() {
    if (document.getElementById('cloud-dot')) return;
    var host = document.querySelector('.topbar,.bar,header,.hd,.appbar,.navbar');
    if (!host || !host.appendChild) return;
    var s = document.createElement('span');
    s.id = 'cloud-dot';
    s.style.cssText = 'font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.12);color:#e2e8f0;margin-inline-start:6px;white-space:nowrap';
    host.appendChild(s); paint();
  }

  function normCode(v) {
    return String(v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }

  function lockScreen() {
    setState('locked');
    var id = 'cgLock';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div'); el.id = id;
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0b1220;color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:26px;gap:14px;font-family:Cairo,Tahoma,Arial,sans-serif';
      document.documentElement.appendChild(el);
    }
    el.innerHTML = '<h2 style="font-size:25px;margin:0;font-weight:900">التجربة المجانية خلصت</h2>' +
      '<p style="margin:0;color:#cbd5e1;line-height:1.9;font-size:16px;max-width:330px">فترة التجربة (7 أيام) خلصت. لو حابب تكمّل وتشتري الترخيص كلّم م. هاني بكر.</p>' +
      '<div style="font-size:23px;font-weight:900;direction:ltr;color:#fbbf24">01008219417</div>' +
      '<a href="https://wa.me/201008219417" target="_blank" rel="noopener" style="background:#22c55e;color:#04120a;text-decoration:none;font-weight:900;padding:12px 20px;border-radius:14px;font-size:17px">كلّم على واتساب</a>' +
      '<div style="width:100%;max-width:330px;margin-top:6px;padding-top:14px;border-top:1px solid rgba(255,255,255,.14)">' +
      '<div style="font-size:15px;font-weight:800;margin-bottom:8px">عندك كود ترخيص؟</div>' +
      '<div style="display:flex;gap:8px">' +
      '<input id="cgCode" placeholder="XXXX-XXXX-XXXX-XXXX" dir="ltr" autocomplete="off" style="flex:1;min-width:0;padding:12px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:16px;font-weight:800;letter-spacing:1px;text-align:center;font-family:inherit">' +
      '<button id="cgGo" style="padding:12px 18px;border:0;border-radius:12px;background:#38bdf8;color:#04121c;font-weight:900;font-size:16px;font-family:inherit">تفعيل</button>' +
      '</div>' +
      '<div id="cgMsg" style="font-size:13px;color:#fca5a5;margin-top:8px;min-height:18px"></div>' +
      '</div>';
    wireCode();
    var app = document.getElementById('app'); if (app) app.style.display = 'none';
  }

  function wireCode() {
    var inp = document.getElementById('cgCode'), btn = document.getElementById('cgGo'), msg = document.getElementById('cgMsg');
    if (!inp || !btn || btn.getAttribute('data-w') === '1') return;
    btn.setAttribute('data-w', '1');
    function go() {
      var code = normCode(inp.value);
      if (code.length < 8) { msg.textContent = 'اكتب الكود كامل'; return; }
      btn.disabled = true; msg.style.color = '#93c5fd'; msg.textContent = 'بيتحقق…';
      AppsApi.activate(code).then(function (r) {
        msg.style.color = '#4ade80';
        msg.textContent = r.moved ? 'تمام — بنجيب بياناتك…' : 'تم التفعيل، لحظة…';
        setTimeout(function () { location.reload(); }, 700);
      }).catch(function (e) {
        btn.disabled = false;
        var c = (e && (e.error || e.message)) || 'failed';
        msg.style.color = '#fca5a5';
        msg.textContent = c === 'code_not_found' ? 'الكود مش موجود — راجع الحروف والأرقام' :
          (c === 'code_used' || c === 'device_limit') ? 'الكود ده اتفعّل على أقصى عدد أجهزة. كلّم م. هاني بيك نفكّهالك.' :
          c === 'code_expired' ? 'الكود ده انتهت صلاحيته' :
          c === 'offline' ? 'محتاج نت عشان التفعيل' : 'مش عارف أفعّل: ' + c;
      });
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  // عميل دافع دخل من جهاز جديد: السيرفر رجّعه لبياناته القديمة، فكاش التجربة لازم يتمسح
  function moved() {
    setState('syncing');
    try { for (var i = 0; i < cfg.keys.length; i++) localStorage.removeItem(cfg.keys[i]); } catch (e) {}
    pulled = false; st.version = 0;
    setTimeout(function () { location.reload(); }, 500);
  }


  // العميل الدافع مش المفروض يشوف شريط «نسخة تجربة — فاضل N يوم» ولا شاشة قفل محلية
  function licensedUI() {
    if (!AppsApi.state.licensed) return;
    var s = document.getElementById('abLicCss');
    if (!s) { s = document.createElement('style'); s.id = 'abLicCss'; (document.head || document.documentElement).appendChild(s); }
    s.textContent = '#demoBar,#demoLock,.licbar{display:none!important}';
    var dl = document.getElementById('demoLock'); if (dl && dl.parentNode) dl.parentNode.removeChild(dl);
    try { document.documentElement.removeAttribute('data-demo-locked'); if (document.body) document.body.style.overflow = ''; } catch (e) {}
  }

  var retryTimer = null;
  function stopRetry() { if (retryTimer) { clearInterval(retryTimer); retryTimer = null; } }
  function startRetry() { if (!retryTimer) retryTimer = setInterval(reconnect, 20000); }
  // لو فتحنا والسيرفر مش متاح: الشغل بيكمل محلي، وأول ما النت يرجع بنسحب نسخة السيرفر وبنرفع اللي اتعمل
  function reconnect() {
    if (pulled) { stopRetry(); AppsApi.flush(); return; }
    if (!navigator.onLine) return;
    AppsApi.init({ base: cfg.base, program: cfg.program }).then(function (s) {
      stopRetry();
      if (s.locked) { lockScreen(); return; }
      setState('online'); licensedUI();
      return pull().then(function () { AppsApi.flush(); });
    }).catch(function () { setState('offline'); });
  }

  function schedule(ms) { if (timer) clearTimeout(timer); timer = setTimeout(push, ms); }

  function push() {
    if (!pulled) {
      // لسه ما وصلناش للسيرفر (فتح أوفلاين) — بنحفظ نسخة الشغل في الطابور عشان ترفع أول ما النت يرجع
      var d0 = snapshot();
      if (!isEmpty(d0) && !AppsApi.state.online) { AppsApi.queue(DOC, d0); setState('offline'); }
      return;
    }
    if (st.busy || st.state === 'locked') return;
    if (st.restoring) return;
    var doc = snapshot(); if (isEmpty(doc)) return;
    // حماية من ضياع بيانات: مفيش رفع لنسخة فاضية فوق نسخة السيرفر
    if (st.version > 0 && isFresh()) { pulled = false; pull(); return; }
    if (!AppsApi.state.online) { AppsApi.queue(DOC, doc); setState('offline'); return; }
    st.busy = true; setState('syncing');
    AppsApi.write(DOC, doc, st.version).then(function (r) {
      if (r.ok) { st.version = r.version; mirrorSet(doc); setState('online'); }
      else if (r.conflict) {
        if (apply(r.doc || {})) { st.version = r.version; setState('online'); if (!st.reloaded) { st.reloaded = true; location.reload(); } }
        else { st.version = r.version; st.busy = false; schedule(600); return; }
      }
      st.busy = false;
    }).catch(function (e) {
      st.busy = false;
      if (e && e.offline) { AppsApi.queue(DOC, doc); setState('offline'); return; }
      if (AppsApi.state.locked) { lockScreen(); return; }
      st.lastErr = String(e && e.message || e); setState('error');
    });
  }

  function mirrorGet() { try { var raw = localStorage.getItem(MIRROR); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
  function mirrorSet(doc) { try { if (doc && !isEmpty(doc)) localStorage.setItem(MIRROR, JSON.stringify(doc)); } catch (e) {} }

  function pull() {
    return AppsApi.read(DOC).then(function (r) {
      st.version = r.version || 0;
      var local = snapshot();
      if (r.doc && !isEmpty(r.doc)) {
        mirrorSet(r.doc);
        if (isEmpty(local) || isFresh() || JSON.stringify(r.doc) !== JSON.stringify(local)) {
          st.restoring = true;            // بنوقف أي كتابة من البرنامج لحد ما الصفحة تعيد التحميل
          var changed = apply(r.doc);
          pulled = true;
          if (changed) { st.reloaded = true; location.reload(); return; }
          st.restoring = false;
        }
        else if (JSON.stringify(r.doc) !== JSON.stringify(local)) {
          schedule(800);
        }
        setState('online');
      } else if (!isEmpty(local)) {
        pulled = true; schedule(500);
      } else { setState('online'); }
      pulled = true;   // مهم: من غير كده أي شغل اتعمل بعد كده ما كانش بيترفع خالص
    }).catch(function (e) {
      if (e && e.offline) { setState('offline'); startRetry(); }
      else if (AppsApi.state.locked) lockScreen();
      else { st.lastErr = String(e && e.message || e); setState('error'); }
    });
  }

  B.init = function (opts) {
    cfg.program = opts.program; cfg.keys = opts.keys || []; cfg.base = opts.base || (window.CLOUD_CONFIG && CLOUD_CONFIG.api) || '';
    if (!cfg.base) { setState('off'); return Promise.resolve(false); }
    AppsApi.on(function (ev) {
      if (ev === 'locked') lockScreen();
      if (ev === 'synced') setState('online');
      if (ev === 'moved') moved();
      if (ev === 'activated') { setState('online'); licensedUI(); }
      if (ev === 'online') reconnect();
    });
    var SP = window.Storage.prototype, orig = SP.setItem;
    origSet = orig;
    SP.setItem = function (k, v) {
      if (st.restoring && cfg.keys.indexOf(k) >= 0) return;   // البرنامج بيكتب نسخته الفاضية وقت الاسترجاع
      var out = orig.call(this, k, v);
      try { if (cfg.keys.indexOf(k) >= 0 && !st.busy) { setState(AppsApi.state.online ? 'syncing' : 'offline'); schedule(1500); } } catch (e) {}
      return out;
    };
    // ⬅️ أهم خطوة: نرجّع آخر نسخة معروفة من السيرفر قبل ما كود البرنامج يشتغل
    var mir = mirrorGet();
    if (mir && !isEmpty(mir)) {
      var loc = snapshot();
      if (isEmpty(loc) || isFresh()) { st.restoring = true; apply(mir); st.restoring = false; }
    }
    return AppsApi.init({ base: cfg.base, program: cfg.program }).then(function (s) {
      ensureDot();
      if (s.locked) { lockScreen(); return false; }
      setState('online');
      licensedUI();
      return pull().then(function () { AppsApi.flush(); return true; });
    }).catch(function (e) {
      if (e && e.offline) setState('offline'); else { st.lastErr = String(e && e.message || e); setState('error'); }
      startRetry();
      return false;
    });
  };
  // أدوات ظاهرة للبرامج: نسخة على السيرفر دلوقتي / استرجاع من السيرفر
  B.pushNow = function () { if (!pulled) { pulled = true; } st.busy = false; push(); return true; };
  B.pullNow = function () { pulled = false; return pull(); };
  B.syncInfo = function () {
    return { state: st.state, version: st.version, pending: (window.AppsApi ? AppsApi.pending() : 0),
             tenant: (window.AppsApi ? AppsApi.state.tenant_id : ''), days: (window.AppsApi ? AppsApi.state.days_left : 0),
             licensed: (window.AppsApi ? !!AppsApi.state.licensed : false) };
  };

  B.debug = function () { return { program: cfg.program, keys: cfg.keys, state: st.state, version: st.version, tenant: AppsApi.state.tenant_id, days: AppsApi.state.days_left, licensed: AppsApi.state.licensed, locked: AppsApi.state.locked, pending: AppsApi.pending(), err: st.lastErr }; };
})();
