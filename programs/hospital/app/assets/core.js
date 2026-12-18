/* ============================================================
   النواة المشتركة — إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
(function () {
  'use strict';

  /* ---------- أدوات عامة ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US') + ' ' + (DB.data.settings.currency || 'ج.م');
  const num = (n) => (Number(n) || 0).toLocaleString('en-US');
  const dShort = (d) => { const x = new Date(d); return isNaN(x) ? '—' : pad(x.getDate()) + '/' + pad(x.getMonth() + 1) + '/' + x.getFullYear(); };
  const dTime = (d) => { const x = new Date(d); return isNaN(x) ? '—' : pad(x.getHours()) + ':' + pad(x.getMinutes()); };
  const dFull = (d) => { const x = new Date(d); return isNaN(x) ? '—' : dShort(x) + ' — ' + dTime(x); };
  const todayStr = () => { const x = new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const monthStr = () => { const x = new Date(); return x.getFullYear() + '-' + pad(x.getMonth() + 1); };
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
  const age = (birth) => {
    if (!birth) return '—';
    const b = new Date(birth); if (isNaN(b)) return '—';
    const t = new Date(); let a = t.getFullYear() - b.getFullYear();
    const m = t.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--;
    return a + ' سنة';
  };
  const uid = (p) => (p || 'id') + '-' + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
  const nextNo = (arr, prefix) => {
    let max = 0;
    arr.forEach((r) => { const m = String(r.no || '').match(/(\d+)\s*$/); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    return prefix + '-' + String(max + 1).padStart(4, '0');
  };
  const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f ? f(x) : x) || 0), 0);
  const by = (arr, f) => arr.filter(f);
  const find = (arr, id) => arr.find((x) => x.id === id);
  const sortDesc = (arr, f) => arr.slice().sort((a, b) => String(f(b)).localeCompare(String(f(a))));
  const initials = (name) => String(name || '؟').trim().replace(/^(د\.|أ\.|م\.)\s*/, '').charAt(0);

  /* ---------- أيقونات ---------- */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M17 5.5a3 3 0 0 1 0 5.6"/><path d="M18.5 14.2c2 .8 3 2.8 3 5.8"/>',
    user: '<circle cx="12" cy="8" r="3.4"/><path d="M4.5 21c0-4 3.4-6.6 7.5-6.6S19.5 17 19.5 21"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6l-5.5 9.2A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.8L14 9V3"/><path d="M7.5 15h9"/>',
    list: '<path d="M8 6h12"/><path d="M8 12h12"/><path d="M8 18h12"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
    invoice: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
    steth: '<path d="M6 3v6a5 5 0 0 0 10 0V3"/><path d="M11 14v2a5 5 0 0 0 10 0v-2"/><circle cx="21" cy="11" r="2"/>',
    bed: '<path d="M3 20V8"/><path d="M3 14h18v6"/><path d="M21 20v-5"/><path d="M7 10h4a2 2 0 0 1 2 2v2H7z"/><path d="M14 14h7"/>',
    pill: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.3a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 2.9 14H3a2 2 0 1 1 0-4h-.1A1.7 1.7 0 0 0 4.7 7a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 2.9V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a2 2 0 1 1 0 4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 17h12v4H6z"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    upload: '<path d="M12 21V9"/><path d="m7 14 5-5 5 5"/><path d="M4 3h16"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    phone: '<path d="M21 16.9v2.6a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.7 2 2 0 0 1 3.1 1.5h2.6a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L6.8 9.3a16 16 0 0 0 6 6l1.2-1.1a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.4 8.4-8 9-4.6-.6-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 9v5"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/>',
    install: '<path d="M12 3v10"/><path d="m8 9 4 4 4-4"/><rect x="4" y="15" width="16" height="6" rx="2"/>',
    money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9v6M18 9v6"/>',
    scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3"/><path d="M16 4h3a1 1 0 0 1 1 1v3"/><path d="M20 16v3a1 1 0 0 1-1 1h-3"/><path d="M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 12h8"/>',
    syringe: '<path d="M18 3l3 3"/><path d="m15 6 3 3"/><path d="M11 8l5 5"/><path d="M4 20l7-7 3 3-7 7H4z"/><path d="m13 6 5 5"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h3"/>',
    activity: '<path d="M2 12h4l3-8 5 16 3-8h5"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/><path d="M10 21v-3h4v3"/>',
    backup: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v5h-5"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 2 2-3 3-2-2-3 3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'
  };
  const icon = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || P.file) + '</svg>';
  const wa = (size) => '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.6.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.1-.6-1.6-.9-2.2-.2-.5-.4-.5-.6-.5h-.5c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.8 3.3.7.5-.1 1.6-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.2-.2-.5-.3zM12 21.8c-1.7 0-3.4-.5-4.9-1.4l-.3-.2-3.6.9 1-3.5-.2-.4A9.5 9.5 0 0 1 2.5 12 9.5 9.5 0 0 1 12 2.5 9.5 9.5 0 0 1 21.5 12 9.5 9.5 0 0 1 12 21.8z"/></svg>';

  /* ---------- قاعدة البيانات ---------- */
  const DB = {
    key: null,
    data: null,
    load() {
      let raw = null;
      try { raw = localStorage.getItem(this.key); } catch (e) { raw = null; }
      if (raw) { try { this.data = JSON.parse(raw); } catch (e) { this.data = null; } }
      if (!this.data || !this.data.meta || !this.data.settings) {
        this.data = window.APP.factory();
        window.APP.seed(this.data);
        this.data.meta.createdAt = new Date().toISOString();
        this.save();
      }
      this.data.meta.lastOpen = new Date().toISOString();
      /* تنظيف تضارب البيانات التجريبية: سرير «مشغول» لمريض مش موجود في الملفات */
      try {
        var ids = {};
        (this.data.patients || []).forEach(function (p) { ids[p.id] = 1; });
        var fixed = 0;
        (this.data.beds || []).forEach(function (b) {
          if (b.status === 'occ' && (!b.patientId || !ids[b.patientId])) { b.status = 'free'; b.patientId = null; fixed++; }
        });
        if (fixed) this.save();
      } catch (e) {}
      return this.data;
    },
    save() {
      try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { toast('تعذر الحفظ — مساحة التخزين ممتلئة', 'err'); }
    },
    reset(keepMeta) {
      const meta = keepMeta && this.data ? JSON.parse(JSON.stringify(this.data.meta)) : null;
      this.data = window.APP.factory();
      window.APP.seed(this.data);
      if (meta) this.data.meta = Object.assign(this.data.meta, meta);
      this.save();
    },
    wipeDemo() {
      /* بيفضّي سجلات المرضى والشغل ويسيب الإعدادات والمستخدمين والكتالوجات زي ما هما */
      ['patients','appointments','orders','nursing','surgeries','invoices'].forEach((k) => { if (Array.isArray(this.data[k])) this.data[k] = []; });
      this.save();
    }
  };

  window.WIPE_DEMO = function (msg) {
    if (!window.confirm(msg)) return;
    DB.wipeDemo();
    location.reload();
  };

  /* ---------- واجهة ---------- */
  let toastTimer = null;
  function toast(msg, kind) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast ' + (kind || ''); }, 2600);
  }

  function confirmBox(msg, onYes, yesLabel) {
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="modal"><div class="modal-b"><h2 style="margin-bottom:6px">تأكيد</h2><p class="muted" style="font-size:13px;font-weight:600">' + esc(msg) + '</p></div>' +
      '<div class="modal-f"><button class="btn btn-primary" data-yes>' + esc(yesLabel || 'تأكيد') + '</button><button class="btn" data-no>إلغاء</button></div></div>';
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector('[data-no]').onclick = close;
    ov.querySelector('[data-yes]').onclick = () => { close(); onYes(); };
    ov.onclick = (e) => { if (e.target === ov) close(); };
  }

  /* ---------- التوجيه ---------- */
  function parseHash() {
    let h = location.hash.replace(/^#\/?/, '');
    if (!h) h = 'dashboard';
    const qIdx = h.indexOf('?');
    const query = {};
    if (qIdx >= 0) {
      h.slice(qIdx + 1).split('&').forEach((kv) => { const p = kv.split('='); if (p[0]) query[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
      h = h.slice(0, qIdx);
    }
    const parts = h.split('/').filter(Boolean);
    return { path: parts[0] || 'dashboard', parts: parts, id: parts[1] || null, query: query };
  }
  function go(hash) { location.hash = '#/' + String(hash).replace(/^#?\/?/, ''); }

  function currentUser() {
    const id = DB.data.settings.currentUserId;
    return find(DB.data.users, id) || DB.data.users[0];
  }
  function allowed(path) {
    const perms = window.APP.perms || {};
    const u = currentUser();
    if (!u || u.role === 'admin') return true;
    const list = perms[path];
    if (!list) return true;
    return list.indexOf(u.role) >= 0;
  }

  /* ---------- الهيكل ---------- */
  function navHTML(active) {
    let out = '';
    (window.APP.nav || []).forEach((g) => {
      let items = '';
      g.items.forEach((it) => {
        if (!allowed(it.path)) return;
        items += '<a href="#/' + it.path + '" class="' + (active === it.path ? 'active' : '') + '">' + icon(it.icon) + '<span>' + esc(it.label) + '</span></a>';
      });
      if (!items) return;
      out += '<div class="nav-group">' + esc(g.title) + '</div><div class="nav">' + items + '</div>';
    });
    return out;
  }
  function bottomHTML(active) {
    let out = '<nav class="bottomnav">';
    (window.APP.bottom || []).forEach((it) => {
      if (!allowed(it.path)) return;
      out += '<a href="#/' + it.path + '" class="' + (active === it.path ? 'active' : '') + '">' + icon(it.icon) + '<span>' + esc(it.label) + '</span></a>';
    });
    out += '</nav>';
    return out;
  }
  function trialChip() {
    const s = window.License.state();
    if (s.mode === 'active') return '<span class="trial-chip ok">' + icon('check') + ' ' + esc(window.License.planLabel()) + '</span>';
    return '<span class="trial-chip">' + icon('clock') + ' نسخة تجربة — فاضل ' + window.License.trialDaysLeft() + ' يوم</span>';
  }
  function shellHTML(active, title, sub) {
    const u = currentUser();
    return '<div class="layout">' +
      '<aside class="sidebar no-print">' +
        '<div class="brand"><img src="assets/icon-192.png" alt=""><div><div class="brand-t">' + esc(DB.data.settings.appName) + '</div><div class="brand-s">إعداد وبرمجة هاني بكر</div></div></div>' +
        navHTML(active) +
        '<div class="side-foot">للتفعيل والدعم<br><span dir="ltr" style="font-weight:800;font-size:13px">01008219417</span><br>إعداد وبرمجة هاني بكر</div>' +
      '</aside>' +
      '<div class="main">' +
        '<header class="topbar no-print">' +
          '<div><div class="tb-title">' + esc(title) + '</div><div class="tb-sub">' + esc(sub || '') + '</div></div>' +
          '<div class="sp"></div>' +
          '<span id="trialChip">' + trialChip() + '</span>' +
          '<button class="btn btn-sm btn-outline mobile-only" data-act="install" title="تثبيت التطبيق">' + icon('install') + '</button>' +
          '<a class="user-chip" href="#/settings"><span class="avatar">' + esc(initials(u && u.name)) + '</span><span class="hide-sm">' + esc(u ? u.name : '') + '</span></a>' +
        '</header>' +
        '<main class="page" id="view"></main>' +
        bottomHTML(active) +
      '</div></div>';
  }

  /* ---------- رسم بياني ---------- */
  function barChart(rows, opts) {
    const o = opts || {};
    const max = Math.max.apply(null, rows.map((r) => r.value).concat([1]));
    return '<div class="bars">' + rows.map((r) => {
      const h = Math.max(3, Math.round((r.value / max) * 100));
      return '<div class="bar" title="' + esc(r.label + ': ' + (o.fmt ? o.fmt(r.value) : r.value)) + '">' +
        '<div class="col" style="height:' + h + '%;' + (r.color ? 'background:' + r.color : '') + '"></div>' +
        '<div class="lbl">' + esc(r.label) + '</div></div>';
    }).join('') + '</div>';
  }

  /* ---------- النسخ الاحتياطي ---------- */
  function exportBackup() {
    const payload = { app: window.APP.id, appName: DB.data.settings.appName, exportedAt: new Date().toISOString(), version: 1, data: DB.data };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = window.APP.id + '-backup-' + todayStr() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('تم تنزيل النسخة الاحتياطية', 'ok');
  }
  function importBackup(file, done) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const obj = JSON.parse(r.result);
        const data = obj && obj.data ? obj.data : obj;
        if (!data || !data.meta || !data.settings || !Array.isArray(data.users)) throw new Error('bad');
        DB.data = data;
        DB.save();
        toast('تم استرجاع النسخة الاحتياطية', 'ok');
        if (done) done();
      } catch (e) { toast('الملف غير صالح — اختر ملف نسخة احتياطية من نفس البرنامج', 'err'); }
    };
    r.readAsText(file);
  }

  /* ---------- التثبيت ---------- */
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
  window.addEventListener('appinstalled', () => { installPrompt = null; toast('تم تثبيت التطبيق على الجهاز', 'ok'); });
  async function installApp() {
    if (installPrompt) {
      installPrompt.prompt();
      const res = await installPrompt.userChoice.catch(() => null);
      installPrompt = null;
      if (res && res.outcome === 'accepted') toast('جاري تثبيت التطبيق', 'ok');
      return;
    }
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="modal"><div class="modal-b"><h2 style="margin-bottom:8px">تثبيت التطبيق على الكمبيوتر</h2>' +
      '<p style="font-size:12.5px;font-weight:600;line-height:2.1">على Chrome أو Edge:<br>1. اضغط أيقونة التثبيت (⊕) في شريط العنوان، أو قائمة المتصفح (⋮).<br>2. اختر «تثبيت التطبيق» / «تثبيت هذه الصفحة كتطبيق».<br>3. اضغط «تثبيت» — هيظهر على سطح المكتب ويفتح في نافذة لوحده.<br><br>على الموبايل: قائمة المتصفح ← «إضافة إلى الشاشة الرئيسية».</p></div>' +
      '<div class="modal-f"><button class="btn btn-primary" data-no>تمام</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-no]').onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  }

  /* ---------- التفعيل ---------- */
  async function activateCode(code, btn) {
    const input = $('#actCode');
    const err = $('#actErr');
    if (err) err.style.display = 'none';
    if (btn) { btn.disabled = true; btn.textContent = 'جاري التحقق...'; }
    const res = await window.License.activate(code || (input ? input.value : ''));
    if (btn) { btn.disabled = false; btn.textContent = 'تفعيل'; }
    if (!res.ok) {
      if (err) { err.textContent = res.message; err.style.display = 'block'; }
      toast(res.message, 'err');
      return;
    }
    toast('تم تفعيل النسخة بنجاح', 'ok');
    document.getElementById('app').dataset.built = '';
    render();
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.getAttribute('data-act');
    if (act === 'install') { e.preventDefault(); installApp(); return; }
    if (act === 'print') { e.preventDefault(); window.print(); return; }
    if (act === 'backup') { e.preventDefault(); exportBackup(); return; }
    if (act === 'activate') { e.preventDefault(); activateCode(t.dataset.code, t); return; }
    const fn = (window.APP.actions || {})[act];
    if (fn) { e.preventDefault(); fn(t.dataset, t, e); }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('form[data-form]');
    if (!f) return;
    e.preventDefault();
    const fn = (window.APP.forms || {})[f.getAttribute('data-form')];
    if (!fn) return;
    const data = {};
    new FormData(f).forEach((v, k) => { data[k] = typeof v === 'string' ? v.trim() : v; });
    $$('input[type=checkbox]', f).forEach((c) => { data[c.name] = c.checked; });
    fn(data, f.getAttribute('data-id') || null, f);
  });
  document.addEventListener('input', (e) => {
    const f = e.target.closest('[data-live]');
    if (!f) return;
    const fn = (window.APP.live || {})[f.getAttribute('data-live')];
    if (fn) fn(e.target);
  });
  document.addEventListener('change', (e) => {
    const f = e.target.closest('[data-change]');
    if (!f) return;
    const fn = (window.APP.changes || {})[e.target.getAttribute('data-change')];
    if (fn) fn(e.target);
  });

  /* ---------- التحقق من الفورم ---------- */
  function validate(form) {
    let ok = true, first = null;
    $$('.field', form).forEach((f) => f.classList.remove('invalid'));
    $$('[required]', form).forEach((inp) => {
      const v = (inp.value || '').trim();
      if (!v) {
        ok = false;
        const f = inp.closest('.field'); if (f) f.classList.add('invalid');
        if (!first) first = inp;
      }
    });
    if (!ok && first) { first.focus(); first.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast('راجع الحقول المطلوبة', 'err'); }
    return ok;
  }

  /* ---------- شاشة الترخيص ---------- */
  function plansHTML() {
    const pr = window.APP.pricing || {};
    const rows = [];
    rows.push(['ترخيص دائم (مرة واحدة)', money(pr.permanent)]);
    rows.push(['اشتراك شهري', money(pr.monthly) + ' / شهر']);
    rows.push(['ترخيص سنة كاملة', money(pr.yearly)]);
    if (pr.bundle) rows.push([pr.bundleLabel || 'النظامين مع بعض', money(pr.bundle)]);
    if (pr.other) rows.push([pr.otherLabel, money(pr.other)]);
    return '<table class="tbl" style="min-width:0"><tbody>' + rows.map((r) =>
      '<tr><td style="font-weight:700">' + esc(r[0]) + '</td><td class="num nowrap" style="text-align:left">' + esc(r[1]) + '</td></tr>').join('') + '</tbody></table>';
  }

  function renderLock() {
    const root = $('#app');
    const s = window.License.state();
    root.dataset.built = '';
    root.innerHTML = '<div class="lock"><div class="lock-card" style="max-width:470px">' +
      '<img src="assets/icon-192.png" alt="">' +
      '<h2>' + esc(DB.data.settings.appName) + '</h2>' +
      '<p>' + esc(s.message || 'النسخة التجريبية انتهت. للتفعيل اتصل على 01008219417.') + '</p>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:6px 12px;margin-bottom:12px">' + plansHTML() + '</div>' +
      '<div class="code-in"><input id="actCode" placeholder="كود التفعيل" autocomplete="off" dir="ltr"><button class="btn btn-primary" data-act="activate">تفعيل</button></div>' +
      '<div class="tiny" id="actErr" style="color:#b91c1c;display:none;font-weight:700;margin-top:6px"></div>' +
      '<a class="call" href="https://wa.me/201008219417" target="_blank" rel="noopener">' + wa(18) + ' 01008219417</a>' +
      '<div class="lock-foot">التحقق من الكود يتم على سيرفر الترخيص — كل كود يشتغل على جهاز واحد.<br>إعداد وبرمجة هاني بكر — نسخة ' + esc(window.APP.version) + '</div>' +
      '</div></div>';
  }

  /* ---------- العرض ---------- */
  function render() {
    /* أي نافذة منبثقة قديمة تتقفل عند التنقل */
    try { document.querySelectorAll('.overlay').forEach((o) => o.remove()); } catch (e) {}
    if (window.License.locked()) { renderLock(); return; }
    const r = parseHash();
    const route = (window.APP.routes || {})[r.path];
    const title = (window.APP.titles && window.APP.titles[r.path]) || 'الرئيسية';
    const sub = (window.APP.subs && window.APP.subs[r.path]) || '';
    const root = $('#app');
    if (!root.dataset.built) {
      root.innerHTML = shellHTML(r.path, title, sub);
      root.dataset.built = '1';
    } else {
      const sb = $('.sidebar', root); if (sb) sb.innerHTML = navHTML(r.path);
      const tt = $('.tb-title'); if (tt) tt.textContent = title;
      const ts = $('.tb-sub'); if (ts) ts.textContent = sub;
      const chip = $('#trialChip'); if (chip) chip.innerHTML = trialChip();
      const bn = $('.bottomnav'); if (bn) bn.outerHTML = bottomHTML(r.path);
      const u = currentUser();
      const uc = $('.user-chip .avatar'); if (uc) uc.textContent = initials(u && u.name);
      const un = $('.user-chip .hide-sm'); if (un) un.textContent = u ? u.name : '';
    }
    const view = $('#view');
    if (!route) {
      view.innerHTML = '<div class="card"><div class="empty">' + icon('alert') + '<div>الصفحة غير موجودة</div><div style="margin-top:10px"><a class="btn btn-primary" href="#/dashboard">الرجوع للرئيسية</a></div></div></div>';
      return;
    }
    if (!allowed(r.path)) {
      view.innerHTML = '<div class="card"><div class="empty">' + icon('lock') + '<div>ليس لديك صلاحية لهذه الشاشة</div><div class="tiny" style="margin-top:6px">ادخل بمستخدم له صلاحية، أو غيّر المستخدم الحالي من الإعدادات.</div><div style="margin-top:12px"><a class="btn btn-primary" href="#/dashboard">الرجوع للرئيسية</a></div></div></div>';
      return;
    }
    view.innerHTML = route(r);
    window.scrollTo(0, 0);
  }

  /* ---------- الإقلاع ---------- */
  async function boot() {
    DB.key = window.APP.dbKey;
    DB.load();
    try {
      await window.License.init(DB);
    } catch (e) {
      // لو فشل التحقق لأي سبب: النسخة التجريبية شغالة لحد ما ينتهي وقتها
    }
    render();
    window.addEventListener('hashchange', render);
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  window.Core = {
    $, $$, esc, pad, money, num, dShort, dTime, dFull, todayStr, monthStr, daysBetween, age, uid, nextNo, sum, by, find, sortDesc, initials,
    icon, wa, DB, toast, confirmBox, go, parseHash, render, renderLock, currentUser, allowed, barChart, exportBackup, importBackup,
    installApp, activateCode, validate, boot, plansHTML
  };
})();
