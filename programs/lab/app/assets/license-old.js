/* ============================================================
   الترخيص والحماية — إعداد وبرمجة هاني بكر
   التحقق من الكود يتم على السيرفر (lic-api.pages.dev)
   ولا يوجد أي كود تفعيل أو مفتاح سري داخل هذا الملف.
   ============================================================ */
window.License = (function () {
  'use strict';

  const CFG = window.LICENSE_CONFIG || {};
  const API = String(CFG.api || 'https://lic-api.pages.dev').replace(/\/+$/, '');
  const APP = CFG.app || 'app';
  const TRIAL_DAYS = CFG.trialDays || 7;
  const OFFLINE_GRACE_DAYS = CFG.offlineGraceDays || 7;
  const RECHECK_HOURS = CFG.recheckHours || 24;
  const LS_KEY = APP + '_license_v1';
  const IDB_DB = 'lic_' + APP;
  const IDB_STORE = 'kv';

  let fp = null;
  let st = { mode: 'pending', daysLeft: TRIAL_DAYS, plan: '', exp: '', message: '' };
  let record = null;

  /* ---------- أدوات ---------- */
  async function sha256(text) {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      let h = 0;
      for (let i = 0; i < text.length; i++) { h = ((h << 5) - h + text.charCodeAt(i)) | 0; }
      return 'f' + (h >>> 0).toString(16);
    }
  }

  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('no-idb'));
      const r = indexedDB.open(IDB_DB, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(IDB_STORE)) r.result.createObjectStore(IDB_STORE); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error || new Error('idb'));
    });
  }
  async function idbGet(key) {
    try {
      const db = await idbOpen();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly').objectStore(IDB_STORE).get(key);
        tx.onsuccess = () => resolve(tx.result == null ? null : tx.result);
        tx.onerror = () => resolve(null);
      });
    } catch (e) { return null; }
  }
  async function idbSet(key, val) {
    try {
      const db = await idbOpen();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = resolve; tx.onerror = resolve;
      });
    } catch (e) { /* التخزين مش متاح */ }
  }

  async function fingerprint() {
    const parts = [
      navigator.userAgent || '',
      navigator.platform || '',
      navigator.language || '',
      (navigator.languages || []).join(','),
      screen.width + 'x' + screen.height + 'x' + (screen.colorDepth || 0),
      (screen.availWidth || 0) + 'x' + (screen.availHeight || 0),
      String(new Date().getTimezoneOffset()),
      Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      String(navigator.hardwareConcurrency || 0),
      String(navigator.deviceMemory || 0),
      String(navigator.maxTouchPoints || 0)
    ];
    try {
      const c = document.createElement('canvas');
      c.width = 200; c.height = 40;
      const x = c.getContext('2d');
      x.textBaseline = 'top'; x.font = '14px Cairo, Arial';
      x.fillStyle = '#0f766e'; x.fillRect(0, 0, 200, 40);
      x.fillStyle = '#ffffff'; x.fillText('Hany Bakr 01008219417', 4, 10);
      parts.push(c.toDataURL().slice(-120));
    } catch (e) { parts.push('nocanvas'); }
    return (await sha256(parts.join('||'))).slice(0, 40);
  }

  /* ---------- تخزين الترخيص ---------- */
  async function makeSig(r) {
    return sha256([r.token || '', r.exp || '', r.plan || '', r.codeHash || '', r.fp || '', r.app || '', r.lastCheck || ''].join('|'));
  }
  async function readLocal() {
    let raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    let rec = null;
    if (raw) { try { rec = JSON.parse(raw); } catch (e) { return { tamper: true, rec: null }; } }
    if (!rec) {
      const copy = await idbGet('record');
      if (copy) { rec = copy; try { localStorage.setItem(LS_KEY, JSON.stringify(copy)); } catch (e) {} }
    }
    if (!rec) return { tamper: false, rec: null };
    if (!rec.sig) return { tamper: true, rec: rec };
    const sig = await makeSig(rec);
    if (sig !== rec.sig) return { tamper: true, rec: rec };
    return { tamper: false, rec: rec };
  }
  async function writeLocal(rec) {
    rec.sig = await makeSig(rec);
    try { localStorage.setItem(LS_KEY, JSON.stringify(rec)); } catch (e) {}
    await idbSet('record', rec);
    record = rec;
  }

  /* ---------- نداءات السيرفر ---------- */
  async function api(path, body, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms || 6000);
    try {
      const res = await fetch(API + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ app: APP, fp: fp }, body || {})),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      if (!res.ok) return { ok: false, error: 'http-' + res.status, offline: false };
      const data = await res.json().catch(() => null);
      if (!data) return { ok: false, error: 'bad-json', offline: false };
      return Object.assign({ ok: true }, data);
    } catch (e) {
      clearTimeout(timer);
      return { ok: false, error: 'offline', offline: true };
    }
  }

  /* ---------- حساب الحالة ---------- */
  function daysLeftFrom(iso) {
    const t = new Date(iso).getTime();
    if (!t || isNaN(t)) return 0;
    return Math.max(0, Math.ceil((t - Date.now()) / 86400000));
  }
  async function clockGuard() {
    const high = await idbGet('high');
    const now = Date.now();
    if (high && now < high - 3600000) {
      await idbSet('high', Math.max(high, now));
      return false; // تم إرجاع تاريخ الجهاز
    }
    await idbSet('high', Math.max(high || 0, now));
    return true;
  }
  function coreDB() { return (window.Core && window.Core.DB) || null; }
  async function trialStart() {
    const C = coreDB();
    const local = C && C.data && C.data.meta && C.data.meta.trialStart ? new Date(C.data.meta.trialStart).getTime() : 0;
    const idb = await idbGet('trialStart');
    const candidates = [local, idb || 0].filter((x) => x > 0);
    const start = candidates.length ? Math.min.apply(null, candidates) : Date.now();
    await idbSet('trialStart', start);
    if (C && C.data && C.data.meta && !C.data.meta.trialStart) {
      C.data.meta.trialStart = new Date(start).toISOString();
      C.save();
    }
    return start;
  }
  function trialState(start) {
    const used = Math.floor((Date.now() - start) / 86400000);
    const left = Math.max(0, TRIAL_DAYS - used);
    return { mode: left > 0 ? 'trial' : 'expired', daysLeft: left };
  }

  /* ---------- الواجهة ---------- */
  async function init(dbRef) {
    DB_REF = dbRef || null;
    fp = await fingerprint();
    if (!(await clockGuard())) {
      st = { mode: 'tamper', daysLeft: 0, message: 'تم اكتشاف تغيير في تاريخ الجهاز. رجّع التاريخ الصحيح أو اتصل للتفعيل.' };
      return st;
    }
    const local = await readLocal();
    if (local.tamper) {
      st = { mode: 'tamper', daysLeft: 0, message: 'تم اكتشاف تلاعب في بيانات الترخيص. اتصل للتفعيل على 01008219417.' };
      return st;
    }
    if (local.rec) {
      record = local.rec;
      if (record.fp && record.fp !== fp) {
        st = { mode: 'other-device', daysLeft: 0, message: 'هذا الترخيص مربوط بجهاز آخر. كل ترخيص يشتغل على جهاز واحد — اتصل للتفعيل.' };
        return st;
      }
      const expired = record.exp ? new Date(record.exp).getTime() < Date.now() : false;
      if (!expired) {
        st = { mode: 'active', daysLeft: daysLeftFrom(record.exp), plan: record.plan || '', exp: record.exp || '' };
        await refreshIfDue();
        return st;
      }
      // منتهي — نسأل السيرفر لو اتجدد
      const r = await api('/api/check', { token: record.token });
      if (r.ok && r.valid !== false) {
        record.exp = r.exp || record.exp; record.plan = r.plan || record.plan; record.lastCheck = new Date().toISOString();
        await writeLocal(record);
        st = { mode: 'active', daysLeft: daysLeftFrom(r.exp), plan: record.plan, exp: r.exp };
        return st;
      }
      st = { mode: 'expired', daysLeft: 0, message: 'انتهت مدة الترخيص. للتفعيل اتصل على 01008219417.' };
      return st;
    }
    // مفيش ترخيص محلي: النسخة التجريبية محلية (البداية محفوظة في التخزين والـ IndexedDB)
    const start = await trialStart();
    st = trialState(start);
    return st;
  }

  async function refreshIfDue() {
    if (!record || !record.token) return;
    const last = record.lastCheck ? new Date(record.lastCheck).getTime() : 0;
    const due = Date.now() - last > RECHECK_HOURS * 3600000;
    if (!due) return;
    const r = await api('/api/check', { token: record.token });
    if (r.ok && r.valid === false) {
      st = { mode: 'revoked', daysLeft: 0, message: 'الترخيص غير صالح على السيرفر. اتصل للتفعيل على 01008219417.' };
      return;
    }
    if (r.ok && r.valid !== false) {
      record.exp = r.exp || record.exp;
      record.plan = r.plan || record.plan;
      record.lastCheck = new Date().toISOString();
      await writeLocal(record);
      st = { mode: 'active', daysLeft: daysLeftFrom(record.exp), plan: record.plan, exp: record.exp };
      return;
    }
    // أوفلاين: سماح محدود
    if (record.lastCheck && Date.now() - new Date(record.lastCheck).getTime() > OFFLINE_GRACE_DAYS * 86400000) {
      st = { mode: 'needs-online', daysLeft: 0, message: 'محتاج اتصال بالإنترنت مرة كل ' + OFFLINE_GRACE_DAYS + ' أيام لتأكيد الترخيص.' };
    }
  }

  async function activate(code) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { ok: false, message: 'اكتب كود التفعيل.' };
    if (!fp) fp = await fingerprint();
    const r = await api('https://abni-bi-edak.pages.dev/api/activate', { code: clean, codeHash: await sha256(clean) });
    if (!r.ok) {
      if (r.offline || String(r.error || '').indexOf('http-') === 0) return { ok: false, message: 'سيرفر الترخيص مش متاح دلوقتي. اتأكد من الإنترنت وحاول تاني، أو اتصل على 01008219417.' };
      const map = {
        invalid: 'الكود غير صحيح. راجع الكود أو اتصل على 01008219417.',
        used: 'الكود مستخدم على جهاز آخر. اتصل على 01008219417.',
        expired: 'الكود منتهي. اتصل على 01008219417.',
        seats: 'عدد الأجهزة المسموح بها لهذا الكود انتهى. اتصل على 01008219417.'
      };
      return { ok: false, message: map[r.error] || 'تعذر تفعيل الكود. اتصل على 01008219417.' };
    }
    record = {
      token: r.token, exp: r.exp || '', plan: r.plan || '',
      codeHash: await sha256(clean), fp: fp, app: APP, lastCheck: new Date().toISOString()
    };
    await writeLocal(record);
    st = { mode: 'active', daysLeft: daysLeftFrom(record.exp), plan: record.plan, exp: record.exp };
    return { ok: true, state: st };
  }

  function state() { return st; }
  function canUse() { return st.mode === 'active' || st.mode === 'trial'; }
  function locked() { return !canUse(); }
  function trialDaysLeft() { return st.mode === 'active' ? 9999 : (st.daysLeft || 0); }
  function planLabel() {
    if (st.mode !== 'active') return '';
    if (st.plan === 'monthly') return 'اشتراك شهري';
    if (st.plan === 'yearly') return 'ترخيص سنة';
    if (st.plan === 'permanent') return 'ترخيص دائم';
    return 'مفعّل';
  }
  function expLabel() { return st.exp ? new Date(st.exp).toLocaleDateString('ar-EG') : '—'; }

  let DB_REF = null;

  return {
    init, state, activate, canUse, locked, trialDaysLeft, planLabel, expLabel,
    fingerprint: () => fp, apiBase: API, trialDays: TRIAL_DAYS, sha256,
    setDB: (d) => { DB_REF = d; },
    refresh: async () => { await init(DB_REF); return st; }
  };
})();
