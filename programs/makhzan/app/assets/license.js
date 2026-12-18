/* ===== محوّل الترخيص للبرامج — بيوصّل واجهة LIC القديمة بموديول الترخيص المشترك =====
   البرنامج بيتحدد من window.LIC قبل تحميل الملف ده: {program:'makhzan', name:'...'} */
(function () {
  'use strict';
  var CFG = window.LIC || {};
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function M() { return window.LICENCE; }
  function S() { var m = M(); return m ? m.state() : { mode: 'none' }; }
  function dstr(ms) { if (!ms) return '—'; var d = new Date(ms); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function left(ms) { if (ms <= 0) return '0 يوم'; var d = Math.ceil(ms / 86400000); return d >= 1 ? d + ' يوم' : Math.ceil(ms / 3600000) + ' ساعة'; }
  var LABEL = { trial: 'نسخة تجريبية', m: 'اشتراك شهري', y: 'اشتراك سنوي', life: 'مدى الحياة' };

  function info() {
    var s = S();
    if (s.mode === 'life') return { mode: 'lic', perp: true, exp: 0, days: 0, expired: false, warn: false };
    if (s.mode === 'plan') {
      var days = Math.ceil((s.rec.until - Date.now()) / 86400000);
      return { mode: s.rec.t === 'trial' ? 'trial' : 'lic', perp: false, exp: s.rec.until, days: Math.max(0, days), expired: days <= 0, warn: days <= 3, type: s.rec.t };
    }
    return { mode: 'trial', perp: false, exp: 0, days: 0, expired: s.mode === 'expired', warn: false, type: 'trial' };
  }
  function locked() { var s = S(); return s.mode === 'none' || s.mode === 'expired'; }

  function deviceFp() {
    var k = 'lic.dev.' + (CFG.program || 'app');
    try {
      var v = localStorage.getItem(k);
      if (!v) { v = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(k, v); }
      return v;
    } catch (e) { return 'd0'; }
  }

  window.LIC = {
    TRIAL_DAYS: 2,
    TRIAL: 2,
    boot: function () { var m = M(); if (m) m.chip(); },
    chipHtml: function () { return ''; },   /* الشريط بقى في موديول الترخيص نفسه */
    lockHtml: function () { return ''; },   /* القفل بقى شاشة كاملة من الموديول */
    info: info,
    locked: locked,
    dstr: dstr,
    left: left,
    label: LABEL,
    activate: function () { var m = M(); if (m) m.open(); },
    deviceFp: deviceFp,
    reset: function () { var m = M(); if (m) m.reset(); }
  };

  /* ---- واجهة License القديمة (lab / hospital) ---- */
  var PLABEL = { monthly: 'اشتراك شهري', yearly: 'ترخيص سنة', permanent: 'ترخيص دائم' };
  function stMap() {
    var s = S();
    if (s.mode === 'life') return { mode: 'active', daysLeft: 9999, plan: 'permanent', exp: '', message: '' };
    if (s.mode === 'plan') {
      var days = Math.max(0, Math.ceil((s.rec.until - Date.now()) / 86400000));
      return {
        mode: s.rec.t === 'trial' ? 'trial' : 'active',
        daysLeft: days,
        plan: s.rec.t === 'm' ? 'monthly' : (s.rec.t === 'y' ? 'yearly' : (s.rec.t === 'life' ? 'permanent' : '')),
        exp: new Date(s.rec.until).toISOString(),
        message: ''
      };
    }
    return { mode: s.mode === 'expired' ? 'expired' : 'none', daysLeft: 0, plan: '', exp: '', message: '' };
  }
  window.License = {
    init: function () { return Promise.resolve(stMap()); },
    state: stMap,
    canUse: function () { var m = stMap().mode; return m === 'active' || m === 'trial'; },
    locked: function () { var m = stMap().mode; return !(m === 'active' || m === 'trial'); },
    trialDaysLeft: function () { var st = stMap(); return st.mode === 'active' ? 9999 : (st.daysLeft || 0); },
    planLabel: function () { var st = stMap(); return st.mode === 'active' ? (PLABEL[st.plan] || 'مفعّل') : ''; },
    expLabel: function () { var st = stMap(); return st.exp ? dstr(new Date(st.exp).getTime()) : '—'; },
    fingerprint: function () { var m = M(); return (m && m.fp) ? m.fp() : deviceFp(); },
    activate: function (code) {
      var m = M();
      if (!m || !m.activateCode) return Promise.resolve({ ok: false, message: 'شاشة التفعيل مش متاحة دلوقتي.' });
      return m.activateCode(code).then(function (r) {
        return r.ok ? { ok: true, state: stMap() } : { ok: false, message: r.message };
      });
    },
    setDB: function () {},
    refresh: function () { return Promise.resolve(stMap()); },
    trialDays: 2,
    apiBase: '',
    sha256: function () { return Promise.resolve(''); }
  };
  window.onLicenceChange = function () { try { location.reload(); } catch (e) {} };
})();
