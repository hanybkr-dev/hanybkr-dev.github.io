/* نظام إجازات الموظفين — واجهة عربية RTL */
(function () {
  'use strict';

  const state = {
    meta: null,
    me: null,
    boot: null,
    view: 'home',
    modal: null,
    cache: {},
    theme: localStorage.getItem('leave-theme') || 'light',
    filters: { queue: 'all', report: {} },
    loading: false,
  };

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1.3"/><circle cx="3.5" cy="12" r="1.3"/><circle cx="3.5" cy="18" r="1.3"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5S20 17 20 21"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-3.4 2.9-5.6 6.5-5.6s6.5 2.2 6.5 5.6"/><path d="M17 11.2a3.4 3.4 0 0 0 0-6.4"/><path d="M18.5 20c0-2.4-.8-4-2.2-5"/>',
    inbox: '<path d="M4 13h4l1.5 3h5L16 13h4"/><path d="M4 13 6.5 5h11L20 13v6H4z"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.4 8.3-8 9-4.6-.7-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M19 5l-1.8 1.8M6.8 17.2 5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.5l3.5 2"/>',
    arrow: '<path d="M15 5l-7 7 7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    warn: '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5M12 17.2v.1"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.1"/>',
    users2: '<circle cx="12" cy="7" r="3.6"/><path d="M4.5 21c0-3.9 3.4-6.4 7.5-6.4s7.5 2.5 7.5 6.4"/>',
    send: '<path d="M21 3 10.5 13.5"/><path d="M21 3l-6.5 18-4-7.5L3 9.5z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  };

  function icon(name, size) {
    const s = size || 20;
    return `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6.1-.2.3-.4.5-.6.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.7-.9-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4 0 1.4 1 2.8 1.2 3 .2.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.8.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.2-.2-.2-.5-.4z"/><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .9.9-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';

  // ---------------------------------------------------------------- utils
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function h(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function arDate(s) {
    if (!s) return '';
    const d = String(s).slice(0, 10).split('-');
    return `${d[2]}/${d[1]}/${d[0]}`;
  }
  function fmtNum(n) {
    const v = Number(n || 0);
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }
  function daysBetween(a, b) {
    return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000) + 1;
  }
  function addDays(s, n) {
    const d = new Date(s + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function today() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function weekendDays() {
    const raw = (state.boot && state.boot.me && state.boot.me.company.week_end_days) || '5,6';
    return raw.split(',').map(Number);
  }
  function isWork(s) { return !weekendDays().includes(new Date(s + 'T00:00:00Z').getUTCDay()); }
  function countWorkDays(a, b) {
    let n = 0; let cur = a; let g = 0;
    while (cur <= b && g < 400) { if (isWork(cur)) n += 1; cur = addDays(cur, 1); g += 1; }
    return n;
  }
  function nextWork(a) {
    let cur = addDays(a, 1); let g = 0;
    while (!isWork(cur) && g < 20) { cur = addDays(cur, 1); g += 1; }
    return cur;
  }
  function workDaysInMonth(a, b, monthKey) {
    let n = 0; let cur = a; let g = 0;
    while (cur <= b && g < 400) { if (isWork(cur) && cur.slice(0, 7) === monthKey) n += 1; cur = addDays(cur, 1); g += 1; }
    return n;
  }

  let toastTimer = null;
  function toast(msg, isErr) {
    const el = $('#toast');
    el.textContent = msg;
    el.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 3600);
  }

  // البرنامج مستضاف تحت /leave على موقع م. هاني بكر — كل نداءات الـAPI تروح لنفس المسار
  const API_BASE = location.pathname.indexOf('/leave') === 0 ? '/leave' : '';

  async function api(path, opts) {
    const o = opts || {};
    const res = await fetch(API_BASE + path, {
      method: o.method || 'GET',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: o.body ? JSON.stringify(o.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || 'حدث خطأ غير متوقع');
      err.status = res.status;
      err.code = data.error;
      throw err;
    }
    return data;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#06070a' : '#0f766e');
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('leave-theme', state.theme);
    applyTheme();
    render();
  }

  const STATUS = {
    pending_substitute: { label: 'بانتظار البديل', cls: 'amber', stage: 0 },
    pending_manager: { label: 'بانتظار المدير', cls: 'amber', stage: 1 },
    pending_hr: { label: 'بانتظار الموارد البشرية', cls: 'blue', stage: 2 },
    approved: { label: 'معتمدة', cls: 'green', stage: 3 },
    rejected: { label: 'مرفوضة', cls: 'red', stage: -1 },
    cancelled: { label: 'ملغاة', cls: '', stage: -2 },
  };
  function statusPill(s) {
    const st = STATUS[s] || { label: s, cls: '' };
    return `<span class="pill ${st.cls}"><span class="dotmark"></span>${h(st.label)}</span>`;
  }

  function credit() {
    return `<div class="credit">
      <span>البرامج هدية من المبرمج هاني بكر</span>
      <a class="wa" href="https://wa.me/201008219417" target="_blank" rel="noopener">${WA_ICON} 01008219417</a>
      <a class="wa" href="https://wa.me/201222903071" target="_blank" rel="noopener">${WA_ICON} 01222903071</a>
    </div>`;
  }

  function themeBtn() {
    return `<button class="icon-btn theme-toggle" data-act="theme" aria-label="تبديل الوضع الليلي" title="الوضع الليلي / النهاري">
      <span class="moon">${icon('moon', 19)}</span><span class="sun">${icon('sun', 19)}</span></button>`;
  }

  // ---------------------------------------------------------------- boot
  async function boot() {
    applyTheme();
    try {
      const meta = await api('/api/meta');
      state.meta = meta;
      if (meta.needs_setup) { renderSetup(); return; }
      try {
        const me = await api('/api/me');
        state.me = me;
        await loadBoot();
        renderShell();
      } catch (e) {
        if (e.status === 401) renderLogin();
        else throw e;
      }
    } catch (e) {
      $('#app').innerHTML = `<div class="boot"><div class="boot-mark">!</div><div class="boot-text">${h(e.message || 'تعذر تحميل التطبيق')}</div>
        <button class="btn ghost" onclick="location.reload()">إعادة المحاولة</button></div>`;
    }
  }

  async function loadBoot() {
    state.boot = await api('/api/bootstrap');
    state.me = state.boot.me;
  }

  // ---------------------------------------------------------------- auth views
  function authLayout(inner, opts) {
    const o = opts || {};
    return `<div class="auth">
      <div class="auth-hero">
        <div>
          <div class="brand" style="padding:0">
            <img class="brand-logo" src="icons/logo-mark.png" alt="شعار" style="width:52px;height:52px" />
            <div class="brand-text"><b style="color:inherit;font-size:16px">نظام إجازات الموظفين</b><span style="color:rgba(255,255,255,.7)">إدارة الإجازات والموافقات والأرصدة</span></div>
          </div>
          <h1 style="margin-top:26px">${o.heroTitle || 'إجازات منظمة، موافقات واضحة، وأرصدة دقيقة'}</h1>
          <p>${o.heroText || 'يقدّم الموظف طلبه من الموبايل، يوافق البديل ثم المدير ثم الموارد البشرية، ويُخصم الرصيد بعد الاعتماد فقط — مع إشعارات وتقارير جاهزة.'}</p>
          <div class="hero-features">
            <div class="hero-feature"><span class="tick">${icon('check', 13)}</span><span>مسار موافقات ثلاثي: البديل ← المدير ← الموارد البشرية</span></div>
            <div class="hero-feature"><span class="tick">${icon('check', 13)}</span><span>حساب أيام العمل وتاريخ العودة تلقائيًا</span></div>
            <div class="hero-feature"><span class="tick">${icon('check', 13)}</span><span>تنبيهات الحد الشهري ونقص الرصيد والطلبات بأثر رجعي</span></div>
            <div class="hero-feature"><span class="tick">${icon('check', 13)}</span><span>لوحة موارد بشرية وتقارير من يعمل ومن في إجازة</span></div>
          </div>
        </div>
        <div class="small" style="color:rgba(255,255,255,.65)">إعداد وبرمجة هاني بكر — يعمل على الكمبيوتر والموبايل</div>
      </div>
      <div class="auth-panel">
        <div class="auth-card">${inner}${credit()}</div>
      </div>
    </div>`;
  }

  function renderLogin(err) {
    const meta = state.meta || {};
    const demos = (meta.demoAccounts || []).map((a) => `
      <button class="demo-btn" data-act="demo-login" data-email="${h(a.email)}">
        <span class="avatar" style="width:32px;height:32px;font-size:12px">${h((a.name || '?').trim().charAt(0))}</span>
        <span class="who"><b>${h(a.name)}</b><span>${h(a.job_title || '')} — ${a.role === 'hr' ? 'موارد بشرية' : a.role === 'manager' ? 'مدير' : 'موظف'}</span></span>
        <span class="spacer"></span>${icon('arrow', 16)}
      </button>`).join('');
    $('#app').innerHTML = authLayout(`
      <div class="row" style="justify-content:flex-end;margin-bottom:8px">${themeBtn()}</div>
      <h2>تسجيل الدخول</h2>
      <div class="lead">ادخل ببريد العمل وكلمة المرور التي أعطتها لك الموارد البشرية.</div>
      ${err ? `<div class="alert danger" style="margin-bottom:14px"><span class="ic">${icon('warn', 18)}</span><div>${h(err)}</div></div>` : ''}
      <form id="login-form">
        <label class="field"><span>البريد الإلكتروني</span><input type="email" name="email" required autocomplete="username" placeholder="name@company.com" /></label>
        <label class="field"><span>كلمة المرور</span><input type="password" name="password" required autocomplete="current-password" placeholder="••••••••" /></label>
        <button class="btn block" type="submit">دخول</button>
      </form>
      ${demos ? `<div class="demo-box"><div class="t">دخول سريع لحسابات العرض (كلمة المرور ${h(meta.demoPassword || '')})</div><div class="demo-btns">${demos}</div></div>` : ''}
    `);
    $('#login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const btn = f.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'جارٍ الدخول…';
      try {
        await api('/api/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } });
        await boot();
      } catch (ex) {
        renderLogin(ex.message);
      }
    });
  }

  function renderSetup(err) {
    $('#app').innerHTML = authLayout(`
      <div class="row" style="justify-content:flex-end;margin-bottom:8px">${themeBtn()}</div>
      <h2>الإعداد الأول</h2>
      <div class="lead">أنشئ حساب مدير النظام (الموارد البشرية). كلمة المرور تُحفظ مشفّرة على السيرفر، ويمكن تغييرها لاحقًا من الإعدادات.</div>
      ${err ? `<div class="alert danger" style="margin-bottom:14px"><span class="ic">${icon('warn', 18)}</span><div>${h(err)}</div></div>` : ''}
      <form id="setup-form">
        <label class="field"><span>اسم الشركة</span><input type="text" name="company_name" required placeholder="مثال: شركة مدار للصناعات الغذائية" /></label>
        <label class="field"><span>اسمك (مدير الموارد البشرية)</span><input type="text" name="name" required placeholder="الاسم بالكامل" /></label>
        <label class="field"><span>البريد الإلكتروني</span><input type="email" name="email" required placeholder="hr@company.com" /></label>
        <label class="field"><span>كلمة المرور <span class="hint">(6 أحرف على الأقل)</span></span><input type="password" name="password" required minlength="6" /></label>
        <label class="field"><span>تأكيد كلمة المرور</span><input type="password" name="confirm" required minlength="6" /></label>
        <button class="btn block" type="submit">إنشاء النظام وبدء التجربة</button>
        <div class="small muted mt12 center">سيتم إنشاء بيانات عرض لشركة من 100 موظف لتجربة النظام فورًا.</div>
      </form>
    `, { heroTitle: 'خطوة واحدة وتصبح جاهزًا', heroText: 'حدّد اسم الشركة وحساب مدير النظام، وسيُنشئ البرنامج بيانات تجريبية كاملة (100 موظف، أنواع إجازات، أرصدة، وطلبات) ليعمل عليه فورًا.' });
    $('#setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.password.value !== f.confirm.value) { renderSetup('كلمتا المرور غير متطابقتين'); return; }
      const btn = f.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'جارٍ الإعداد…';
      try {
        await api('/api/setup', {
          method: 'POST',
          body: { company_name: f.company_name.value, name: f.name.value, email: f.email.value, password: f.password.value },
        });
        toast('تم إعداد النظام بنجاح');
        await boot();
      } catch (ex) {
        renderSetup(ex.message);
      }
    });
  }

  // ---------------------------------------------------------------- shell
  const NAV = [
    { id: 'home', label: 'الرئيسية', icon: 'home', roles: ['employee', 'manager', 'hr'] },
    { id: 'new', label: 'طلب إجازة', icon: 'plus', roles: ['employee', 'manager', 'hr'] },
    { id: 'requests', label: 'طلباتي', icon: 'list', roles: ['employee', 'manager', 'hr'] },
    { id: 'inbox', label: 'بانتظار موافقتي', icon: 'inbox', roles: ['manager', 'hr'], badge: 'inbox' },
    { id: 'hr', label: 'لوحة الموارد البشرية', icon: 'grid', roles: ['hr'] },
    { id: 'employees', label: 'الموظفون والأرصدة', icon: 'users', roles: ['hr', 'manager'] },
    { id: 'queue', label: 'كل الطلبات', icon: 'inbox', roles: ['hr'] },
    { id: 'reports', label: 'التقارير', icon: 'chart', roles: ['hr', 'manager'] },
    { id: 'away', label: 'من في إجازة', icon: 'calendar', roles: ['hr', 'manager'] },
    { id: 'audit', label: 'سجل العمليات', icon: 'shield', roles: ['hr'] },
    { id: 'settings', label: 'الإعدادات', icon: 'settings', roles: ['hr'] },
  ];

  function navFor(role) {
    return NAV.filter((n) => n.roles.includes(role));
  }

  function renderShell() {
    const me = state.me;
    const role = me.employee.role;
    const counts = me.counts || {};
    const items = navFor(role);
    const unread = counts.unread || 0;
    const inbox = counts.inbox || 0;
    const trial = me.trial || {};
    const mobileItems = items.filter((i) => ['home', 'new', 'requests', 'inbox'].includes(i.id)).slice(0, 4);
    if (role === 'hr' && mobileItems.length < 5) mobileItems.push(items.find((i) => i.id === 'hr'));
    const active = state.view;

    $('#app').innerHTML = `<div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <img class="brand-logo" src="icons/logo-mark.png" alt="شعار" />
          <div class="brand-text"><b>${h(me.company.name)}</b><span>نظام إجازات الموظفين</span></div>
        </div>
        ${items.map((i) => `<button class="nav-item ${active === i.id ? 'active' : ''}" data-act="nav" data-view="${i.id}">
          ${icon(i.icon, 19)}<span>${h(i.label)}</span>
          ${i.badge === 'inbox' && inbox ? `<span class="pill amber badge-count">${inbox}</span>` : ''}
        </button>`).join('')}
        <div class="sidebar-foot">
          <button class="nav-item" data-act="theme">${icon('moon', 19)}<span>الوضع الليلي / النهاري</span></button>
          <button class="nav-item" data-act="logout">${icon('logout', 19)}<span>تسجيل الخروج</span></button>
        </div>
      </aside>
      <div class="main">
        <div class="topbar">
          <div class="only-sm"><img class="brand-logo" src="icons/logo-mark.png" alt="شعار" style="width:34px;height:34px" /></div>
          <h1 class="hide-sm">${h((items.find((i) => i.id === active) || {}).label || 'الرئيسية')}</h1>
          <span class="spacer"></span>
          ${themeBtn()}
          <button class="icon-btn" data-act="nav" data-view="notifications" aria-label="الإشعارات">${icon('bell', 19)}${unread ? `<span class="dot">${unread > 9 ? '9+' : unread}</span>` : ''}</button>
          <button class="user-chip" data-act="nav" data-view="profile">
            <span class="avatar">${h(me.employee.name.charAt(0))}</span>
            <span class="who hide-sm"><b>${h(me.employee.name)}</b><span>${h(me.employee.job_title || '')}</span></span>
          </button>
        </div>
        <div class="page" id="page"></div>
        ${credit()}
      </div>
      <nav class="bottom-nav"><div class="items">
        ${mobileItems.map((i) => `<button class="${active === i.id ? 'active' : ''}" data-act="nav" data-view="${i.id}">
          ${icon(i.icon, 22)}<span>${h(i.label.replace('لوحة الموارد البشرية', 'اللوحة').replace('بانتظار موافقتي', 'موافقاتي').replace('طلب إجازة', 'طلب جديد'))}</span>
          ${i.badge === 'inbox' && inbox ? `<span class="dot">${inbox}</span>` : ''}
        </button>`).join('')}
      </div></nav>
    </div>`;
    renderPage();
  }

  function render() {
    if (!state.me) { if (state.meta && state.meta.needs_setup) renderSetup(); else renderLogin(); return; }
    renderShell();
  }

  function renderPage() {
    const page = $('#page');
    if (!page) return;
    const fn = {
      home: viewHome, new: viewNew, requests: viewRequests, inbox: viewInbox, notifications: viewNotifications,
      profile: viewProfile, hr: viewHrDashboard, employees: viewEmployees, queue: viewQueue, reports: viewReports,
      away: viewAway, audit: viewAudit, settings: viewSettings,
    }[state.view] || viewHome;
    page.innerHTML = '<div class="skeleton" style="height:120px"></div>';
    Promise.resolve(fn()).catch((e) => {
      page.innerHTML = `<div class="card"><div class="alert danger"><span class="ic">${icon('warn', 18)}</span><div>${h(e.message)}</div></div></div>`;
    });
  }

  function go(view) {
    state.view = view;
    renderShell();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------------------------------------------------------------- modal
  function openModal(html, opts) {
    closeModal();
    const o = opts || {};
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">
      <div class="grabber"></div>
      <div class="sheet-head">
        <div><h2>${h(o.title || '')}</h2>${o.sub ? `<div class="sub">${h(o.sub)}</div>` : ''}</div>
        <span class="spacer"></span>
        <button class="icon-btn" data-act="close-modal" aria-label="إغلاق">${icon('x', 18)}</button>
      </div>
      <div id="modal-body">${html}</div>
    </div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener('click', (e) => { if (e.target === wrap) closeModal(); });
    document.addEventListener('keydown', escClose);
    return wrap;
  }
  function escClose(e) { if (e.key === 'Escape') closeModal(); }
  function closeModal() {
    const w = $('.overlay');
    if (w) w.remove();
    document.removeEventListener('keydown', escClose);
  }

  // ---------------------------------------------------------------- employee views
  function greeting() {
    const hr = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hour12: false }).format(new Date()));
    if (hr < 12) return 'صباح الخير';
    return 'مساء الخير';
  }

  function requestRow(r, opts) {
    const o = opts || {};
    return `<div class="req" data-act="open-request" data-id="${r.id}">
      <span class="type-dot" style="background:${h(r.type_color || '#0f766e')}"></span>
      <div class="mainline">
        <b>${o.showEmployee ? h(r.emp_name) : h(r.type_name || '')}${o.showEmployee ? ` <span class="muted" style="font-weight:400">— ${h(r.type_name || '')}</span>` : ''}</b>
        <span>${arDate(r.start_date)} ← ${arDate(r.end_date)} · ${fmtNum(r.working_days)} يوم عمل${o.showEmployee && r.department ? ' · ' + h(r.department) : ''}</span>
      </div>
      <div class="side">${statusPill(r.status)}<span class="days">#${r.id}</span></div>
    </div>`;
  }

  async function viewHome() {
    const b = state.boot;
    const me = b.me;
    const mine = (await api('/api/requests?scope=mine')).requests || [];
    const pending = mine.filter((r) => r.status.indexOf('pending') === 0);
    const approved = mine.filter((r) => r.status === 'approved');
    const daysApproved = approved.reduce((s, r) => s + r.working_days, 0);
    const needReturn = approved.filter((r) => !r.return_confirmed_at && r.return_date <= today());
    const paidBal = b.balances.filter((x) => x.paid);
    const totalRemaining = paidBal.reduce((s, x) => s + x.remaining, 0);
    const monthlyLimit = b.monthlyLimit;
    const usage = b.monthlyUsage;
    const usagePct = Math.min(100, Math.round((usage / (monthlyLimit || 1)) * 100));
    const recent = mine.slice(0, 5);
    const inbox = me.counts.inbox || 0;

    const balRows = b.balances.map((x) => {
      const pct = x.entitled > 0 ? Math.max(0, Math.min(100, Math.round(((x.entitled - x.remaining) / x.entitled) * 100))) : 0;
      return `<div class="balrow">
        <div class="name"><span style="width:9px;height:9px;border-radius:50%;background:${h(x.color || '#0f766e')};display:inline-block"></span>${h(x.name)}</div>
        <div class="num"><b>${fmtNum(x.remaining)}</b> متبقٍ من ${fmtNum(x.entitled)}</div>
        <div class="bar"><i style="width:${x.entitled ? pct : 0}%;background:${h(x.color || '#0f766e')}"></i></div>
      </div>`;
    }).join('');

    $('#page').innerHTML = `
      <div class="grid" style="gap:16px">
        <div class="card hero-card">
          <div class="row wrap">
            <div style="flex:1;min-width:200px">
              <div class="small" style="color:rgba(255,255,255,.75)">${greeting()}،</div>
              <h2 style="font-size:22px;margin-top:2px">${h(me.employee.name)}</h2>
              <div class="small" style="color:rgba(255,255,255,.8);margin-top:4px">${h(me.employee.job_title || '')} · ${h(me.employee.department || '')}</div>
            </div>
            <div class="row wrap" style="gap:8px">
              <button class="btn hero-btn" data-act="nav" data-view="new">${icon('plus', 18)} طلب إجازة جديد</button>
              ${inbox ? `<button class="btn hero-btn-ghost" data-act="nav" data-view="inbox">${icon('inbox', 18)} ${inbox} بانتظار موافقتك</button>` : ''}
            </div>
          </div>
        </div>

        ${needReturn.length ? `<div class="alert ok" style="align-items:center">
          <span class="ic">${icon('check', 18)}</span>
          <div style="flex:1">انتهت إجازتك رقم #${needReturn[0].id}. من فضلك أكّد عودتك للعمل حتى يُحدَّث سجلك.</div>
          <button class="btn sm" data-act="confirm-return" data-id="${needReturn[0].id}">تأكيد العودة</button>
        </div>` : ''}

        <div class="grid c3 stats">
          <div class="card"><div class="row"><div class="stat-icon">${icon('calendar', 20)}</div><div class="stat">
            <div class="label">رصيد متبقٍ (مدفوع)</div><div class="value">${fmtNum(totalRemaining)} <small>يوم</small></div>
            <div class="foot">من أصل ${fmtNum(paidBal.reduce((s, x) => s + x.entitled, 0))} يوم هذا العام</div>
          </div></div></div>
          <div class="card"><div class="row"><div class="stat-icon amber">${icon('clock', 20)}</div><div class="stat">
            <div class="label">طلبات قيد الموافقة</div><div class="value">${pending.length} <small>طلب</small></div>
            <div class="foot">${pending.length ? 'أحدثها: ' + h(pending[0].type_name) : 'لا يوجد طلبات معلقة'}</div>
          </div></div></div>
          <div class="card"><div class="row"><div class="stat-icon blue">${icon('check', 20)}</div><div class="stat">
            <div class="label">أيام معتمدة هذا العام</div><div class="value">${fmtNum(daysApproved)} <small>يوم عمل</small></div>
            <div class="foot">${approved.length} طلب معتمد</div>
          </div></div></div>
        </div>

        <div class="grid c2">
          <div class="card">
            <div class="card-head"><h3>أرصدتي حسب النوع</h3><span class="spacer"></span><span class="pill brand">${b.year}</span></div>
            ${balRows || '<div class="empty">لا توجد أنواع إجازات</div>'}
          </div>
          <div class="card">
            <div class="card-head"><h3>الاستخدام هذا الشهر</h3><span class="spacer"></span>
              <span class="pill ${usage >= monthlyLimit ? 'amber' : 'green'}">${fmtNum(usage)} / ${fmtNum(monthlyLimit)} يوم</span></div>
            <div class="small muted">الحد الشهري الذي تحدده الشركة ${fmtNum(monthlyLimit)} أيام عمل. تجاوزه يحتاج مراجعة الموارد البشرية.</div>
            <div class="bar" style="height:10px;margin-top:14px"><i style="width:${usagePct}%;background:${usage >= monthlyLimit ? '#d97706' : '#0f766e'}"></i></div>
            <div class="divider"></div>
            <div class="kv">
              <dt>مديري المباشر</dt><dd>${b.manager ? h(b.manager.name) : 'غير محدد'}</dd>
              <dt>الحد الشهري</dt><dd>${fmtNum(monthlyLimit)} أيام عمل</dd>
              <dt>أيام الراحة</dt><dd>${weekendDays().map((d) => ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d]).join(' و')}</dd>
            </div>
            <button class="btn soft block mt16" data-act="nav" data-view="new">${icon('plus', 17)} تقديم طلب إجازة</button>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>آخر طلباتي</h3><span class="spacer"></span><button class="link-btn small" data-act="nav" data-view="requests">عرض الكل</button></div>
          <div class="grid" style="gap:8px">
            ${recent.length ? recent.map((r) => requestRow(r)).join('') : '<div class="empty"><div class="big">🗓️</div>لم تقدّم أي طلب إجازة بعد</div>'}
          </div>
        </div>
      </div>`;
  }

  function newRequestState() {
    if (!state.newForm) {
      state.newForm = { type: (state.boot.types[0] || {}).id, start: addDays(today(), 1), end: addDays(today(), 1), substitute: '', reason: '' };
    }
    return state.newForm;
  }

  async function viewNew() {
    const b = state.boot;
    const f = newRequestState();
    const emps = b.employees.filter((e) => e.id !== b.me.employee.id);
    const teammates = b.me.employee.department ? emps.filter((e) => e.department === b.me.employee.department) : [];
    const others = emps.filter((e) => teammates.indexOf(e) < 0);
    const optgroup = (label, list) => list.length ? `<optgroup label="${h(label)}">${list.map((e) => `<option value="${e.id}" ${String(f.substitute) === String(e.id) ? 'selected' : ''}>${h(e.name)} — ${h(e.job_title || '')}</option>`).join('')}</optgroup>` : '';
    $('#page').innerHTML = `
      <form id="req-form" class="grid c2" style="align-items:start">
        <div class="card">
          <div class="card-head"><h3>بيانات الطلب</h3><span class="spacer"></span><span class="pill brand">${h(b.me.employee.name)}</span></div>
          <div class="small muted" style="margin-bottom:8px">بياناتك الوظيفية تُملأ تلقائيًا: ${h(b.me.employee.job_title || '')} — ${h(b.me.employee.department || '')}${b.manager ? ' — المدير: ' + h(b.manager.name) : ''}</div>
          <div class="section-title mt16">نوع الإجازة</div>
          <div class="chips" id="type-chips">
            ${b.types.map((t) => `<button type="button" class="chip ${String(f.type) === String(t.id) ? 'active' : ''}" data-act="pick-type" data-id="${t.id}">
              <span class="swatch" style="background:${h(t.color)}"></span>${h(t.name)}${t.paid ? '' : ' <span class="tiny muted">(بدون أجر)</span>'}</button>`).join('')}
          </div>
          <div class="grid c2 mt16" style="gap:12px">
            <label class="field mb0"><span>من تاريخ</span><input type="date" name="start" value="${f.start}" required /></label>
            <label class="field mb0"><span>إلى تاريخ</span><input type="date" name="end" value="${f.end}" required /></label>
          </div>
          <div id="preview" class="mt16"></div>
          <label class="field mt16"><span>الموظف البديل <span class="hint">(يوافق أولًا على تغطية العمل)</span></span>
            <select name="substitute" required>
              <option value="">— اختر البديل —</option>
              ${optgroup(b.me.employee.department ? 'نفس الإدارة' : 'الموظفون', teammates)}
              ${optgroup('إدارات أخرى', others)}
            </select>
          </label>
          <label class="field"><span>سبب الإجازة</span><textarea name="reason" required placeholder="اكتب سببًا واضحًا ليتمكن البديل والمدير من الموافقة">${h(f.reason)}</textarea></label>
          <div class="row wrap">
            <button class="btn" type="submit">${icon('send', 17)} إرسال الطلب للموافقات</button>
            <button class="btn ghost" type="button" data-act="nav" data-view="home">إلغاء</button>
          </div>
        </div>
        <div class="grid" style="gap:14px">
          <div class="card">
            <div class="card-head"><h3>مسار الموافقات</h3></div>
            <div class="timeline">
              <div class="tl-step current"><span class="marker">${icon('check', 11)}</span><div class="t">1. البديل</div><div class="d">يوافق الموظف الذي سيغطي عملك</div></div>
              <div class="tl-step"><span class="marker">${icon('check', 11)}</span><div class="t">2. المدير المباشر</div><div class="d">${b.manager ? h(b.manager.name) : 'غير محدد'}</div></div>
              <div class="tl-step"><span class="marker">${icon('check', 11)}</span><div class="t">3. الموارد البشرية</div><div class="d">الاعتماد النهائي وخصم الرصيد</div></div>
            </div>
          </div>
          <div class="card">
            <div class="card-head"><h3>رصيدي الحالي</h3></div>
            ${b.balances.map((x) => `<div class="balrow"><div class="name">${h(x.name)}</div><div class="num"><b>${fmtNum(x.remaining)}</b> متبقٍ</div></div>`).join('')}
          </div>
        </div>
      </form>`;
    updatePreview();
    const form = $('#req-form');
    form.addEventListener('input', updatePreview);
    form.addEventListener('change', updatePreview);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; btn.innerHTML = 'جارٍ الإرسال…';
      try {
        const res = await api('/api/requests', {
          method: 'POST',
          body: {
            leave_type_id: Number(f.type), start_date: form.start.value, end_date: form.end.value,
            substitute_id: Number(form.substitute.value), reason: form.reason.value,
          },
        });
        state.newForm = null;
        await loadBoot();
        toast('تم إرسال الطلب ووصل للبديل للموافقة');
        go('requests');
        setTimeout(() => openRequest(res.id), 400);
      } catch (ex) {
        toast(ex.message, true);
        btn.disabled = false; btn.innerHTML = 'إرسال الطلب للموافقات';
      }
    });
  }

  function updatePreview() {
    const form = $('#req-form');
    if (!form) return;
    const f = state.newForm;
    const start = form.start.value;
    const end = form.end.value;
    const box = $('#preview');
    if (!start || !end) { box.innerHTML = ''; return; }
    if (end < start) { box.innerHTML = `<div class="alert danger"><span class="ic">${icon('warn', 18)}</span><div>تاريخ النهاية قبل تاريخ البداية.</div></div>`; return; }
    const total = daysBetween(start, end);
    const wd = countWorkDays(start, end);
    const ret = nextWork(end);
    const bal = state.boot.balances.find((x) => String(x.leave_type_id) === String(f.type)) || { remaining: 0, name: '', paid: 1 };
    const monthKey = start.slice(0, 7);
    const monthDays = workDaysInMonth(start, end, monthKey);
    const usage = (state.boot.monthlyUsage || 0) + monthDays;
    const limit = state.boot.monthlyLimit || 0;
    const warns = [];
    if (wd === 0) warns.push({ t: 'danger', m: 'المدة المختارة كلها أيام راحة أسبوعية — اختر أيام عمل.' });
    if (start < today()) warns.push({ t: 'warn', m: 'بداية الإجازة قبل تاريخ اليوم: سيُعلَّم الطلب كطلب بأثر رجعي ويُراجع من الموارد البشرية.' });
    if (wd > bal.remaining) {
      const unpaid = Math.round((wd - Math.max(bal.remaining, 0)) * 10) / 10;
      warns.push({ t: 'warn', m: `رصيد «${bal.name}» غير كافٍ: المطلوب ${fmtNum(wd)} يوم والمتاح ${fmtNum(bal.remaining)}. يمكن اعتماد ${fmtNum(unpaid)} يوم بدون أجر حسب سياسة الشركة.` });
    }
    if (usage > limit) warns.push({ t: 'warn', m: `سيتجاوز استخدامك الشهري الحد المسموح (${fmtNum(limit)} أيام): سيصل إلى ${fmtNum(usage)} يوم في ${monthKey}. سيُنبَّه الموارد البشرية.` });
    box.innerHTML = `
      <div class="grid c3" style="gap:10px">
        <div class="card tight preview-tile"><div class="tiny muted">أيام الإجازة</div><div class="strong" style="font-size:18px">${fmtNum(total)}</div></div>
        <div class="card tight preview-tile"><div class="tiny muted">أيام العمل</div><div class="strong" style="font-size:18px">${fmtNum(wd)}</div></div>
        <div class="card tight preview-tile"><div class="tiny muted">العودة المتوقعة</div><div class="strong" style="font-size:15px">${arDate(ret)}</div></div>
      </div>
      ${warns.map((w) => `<div class="alert ${w.t} mt12"><span class="ic">${icon(w.t === 'danger' ? 'warn' : 'info', 18)}</span><div>${h(w.m)}</div></div>`).join('')}`;
  }

  async function viewRequests() {
    const res = await api('/api/requests?scope=mine');
    const list = res.requests || [];
    const groups = [
      { id: 'all', label: 'الكل', test: () => true },
      { id: 'pending', label: 'قيد الموافقة', test: (r) => r.status.indexOf('pending') === 0 },
      { id: 'approved', label: 'معتمدة', test: (r) => r.status === 'approved' },
      { id: 'closed', label: 'مرفوضة/ملغاة', test: (r) => ['rejected', 'cancelled'].indexOf(r.status) >= 0 },
    ];
    const cur = state.filters.mine || 'all';
    const g = groups.find((x) => x.id === cur) || groups[0];
    const shown = list.filter(g.test);
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="row wrap">
          <div class="seg">${groups.map((x) => `<button class="${x.id === cur ? 'active' : ''}" data-act="filter-mine" data-id="${x.id}">${x.label}</button>`).join('')}</div>
          <span class="spacer"></span>
          <button class="btn sm" data-act="nav" data-view="new">${icon('plus', 16)} طلب جديد</button>
        </div>
        <div class="grid" style="gap:8px">
          ${shown.length ? shown.map((r) => requestRow(r)).join('') : '<div class="card"><div class="empty"><div class="big">📭</div>لا توجد طلبات في هذا القسم</div></div>'}
        </div>
      </div>`;
  }

  async function viewInbox() {
    const res = await api('/api/requests?scope=inbox');
    const list = res.requests || [];
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="card tight" style="background:var(--brand-50);border-color:transparent">
          <div class="row"><div class="stat-icon">${icon('inbox', 20)}</div><div class="stat">
            <div class="label">طلبات تنتظر قرارك</div><div class="value">${list.length}</div>
            <div class="foot">وافق أو ارفض مع كتابة سبب الرفض — يصل إشعار لصاحب الطلب وللمرحلة التالية.</div>
          </div></div>
        </div>
        <div class="grid" style="gap:8px">
          ${list.length ? list.map((r) => requestRow(r, { showEmployee: true })).join('') : '<div class="card"><div class="empty"><div class="big">✅</div>لا توجد طلبات بانتظارك الآن</div></div>'}
        </div>
      </div>`;
  }

  async function viewNotifications() {
    const res = await api('/api/notifications');
    const list = res.notifications || [];
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="row"><h2 style="font-size:18px">الإشعارات</h2><span class="spacer"></span>
          <button class="btn ghost sm" data-act="read-all">تحديد الكل كمقروء</button></div>
        <div class="grid" style="gap:8px">
          ${list.length ? list.map((n) => `
            <div class="card tight notif ${n.read_at ? '' : 'unread'}">
              <div class="row" style="align-items:flex-start">
                <span class="stat-icon" style="width:34px;height:34px;border-radius:11px">${icon(n.kind === 'rejected' ? 'x' : n.kind === 'approved' ? 'check' : n.kind === 'action_needed' ? 'bell' : 'info', 16)}</span>
                <div style="flex:1;min-width:0">
                  <div class="row" style="gap:6px"><b style="font-size:13.5px">${h(n.title)}</b>${n.read_at ? '' : '<span class="pill brand">جديد</span>'}</div>
                  <div class="small muted" style="white-space:pre-line;margin-top:2px">${h(n.body || '')}</div>
                  <div class="tiny muted mt8">${arDate(n.created_at.slice(0, 10))}${n.email_status ? ' · بريد: ' + h(n.email_status === 'sent' ? 'أُرسل' : n.email_status === 'skipped' ? 'غير مربوط' : 'خطأ') : ''}</div>
                </div>
                ${n.request_id ? `<button class="btn ghost sm" data-act="open-request" data-id="${n.request_id}">الطلب</button>` : ''}
              </div>
            </div>`).join('') : '<div class="card"><div class="empty"><div class="big">🔔</div>لا توجد إشعارات</div></div>'}
        </div>
      </div>`;
  }

  async function viewProfile() {
    const me = state.boot.me;
    const e = me.employee;
    $('#page').innerHTML = `
      <div class="grid c2" style="align-items:start">
        <div class="card">
          <div class="row" style="gap:14px">
            <span class="avatar" style="width:58px;height:58px;font-size:22px">${h(e.name.charAt(0))}</span>
            <div><h2 style="font-size:18px">${h(e.name)}</h2><div class="small muted">${h(e.job_title || '')} · ${h(e.department || '')}</div></div>
          </div>
          <div class="divider"></div>
          <div class="kv">
            <dt>الكود</dt><dd>${h(e.code || '—')}</dd>
            <dt>البريد</dt><dd>${h(e.email || '—')}</dd>
            <dt>الهاتف</dt><dd>${h(e.phone || '—')}</dd>
            <dt>الصلاحية</dt><dd>${e.role === 'hr' ? 'موارد بشرية' : e.role === 'manager' ? 'مدير' : 'موظف'}</dd>
            <dt>الشركة</dt><dd>${h(me.company.name)}</dd>
          </div>
          <div class="divider"></div>
          <div class="row wrap">
            <button class="btn ghost sm" data-act="theme">${icon('moon', 16)} تبديل الوضع الليلي</button>
            <button class="btn ghost sm" data-act="logout">${icon('logout', 16)} تسجيل الخروج</button>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>تغيير كلمة المرور</h3></div>
          <form id="pw-form">
            <label class="field"><span>كلمة المرور الحالية</span><input type="password" name="current_password" required /></label>
            <label class="field"><span>كلمة المرور الجديدة</span><input type="password" name="new_password" required minlength="6" /></label>
            <button class="btn block" type="submit">حفظ كلمة المرور</button>
          </form>
        </div>
      </div>`;
    $('#pw-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      try {
        await api('/api/auth/password', { method: 'POST', body: { current_password: f.current_password.value, new_password: f.new_password.value } });
        toast('تم تغيير كلمة المرور');
        f.reset();
      } catch (ex) { toast(ex.message, true); }
    });
  }

  // ---------------------------------------------------------------- request modal
  async function openRequest(id) {
    let d;
    try { d = await api('/api/requests/' + id); } catch (e) { toast(e.message, true); return; }
    if (d.error) { toast(d.message || 'تعذر عرض الطلب', true); return; }
    const r = d.request;
    const stages = [
      { key: 'substitute', title: 'موافقة البديل', person: d.substitute ? d.substitute.name : '—' },
      { key: 'manager', title: 'موافقة المدير', person: d.manager ? d.manager.name : 'غير محدد' },
      { key: 'hr', title: 'اعتماد الموارد البشرية', person: 'إدارة الموارد البشرية' },
    ];
    const apprBy = {};
    (d.approvals || []).forEach((a) => { apprBy[a.stage] = a; });
    const curStage = r.status === 'pending_substitute' ? 0 : r.status === 'pending_manager' ? 1 : r.status === 'pending_hr' ? 2 : -1;
    const tl = stages.map((s, i) => {
      const a = apprBy[s.key];
      let cls = '';
      if (a) cls = a.action === 'rejected' ? 'rejected' : 'done';
      else if (curStage === i) cls = 'current';
      return `<div class="tl-step ${cls}">
        <span class="marker">${a ? (a.action === 'rejected' ? icon('x', 11) : icon('check', 11)) : icon('clock', 11)}</span>
        <div class="t">${s.title}</div>
        <div class="d">${h(s.person)}${a ? ` · ${a.action === 'rejected' ? 'رفض' : 'وافق'} في ${arDate((a.acted_at || '').slice(0, 10))}` : (curStage === i ? ' · بانتظار القرار' : '')}</div>
        ${a && a.comment ? `<div class="comment">${h(a.comment)}</div>` : ''}
      </div>`;
    }).join('');

    const flags = r.hr_flag ? r.hr_flag.split(' | ').filter(Boolean) : [];
    const html = `
      <div class="row wrap" style="gap:8px;margin-bottom:12px">
        ${statusPill(r.status)}
        <span class="pill brand">${h(r.type_name)}</span>
        ${r.backdated ? '<span class="pill red">بأثر رجعي</span>' : ''}
        ${r.over_monthly_limit ? '<span class="pill amber">تجاوز الحد الشهري</span>' : ''}
        ${r.insufficient_balance ? '<span class="pill amber">رصيد غير كافٍ</span>' : ''}
      </div>
      <div class="grid c2" style="gap:10px">
        <div class="card tight"><div class="tiny muted">الموظف</div><div class="strong">${h(r.emp_name)}</div><div class="tiny muted">${h(r.job_title || '')} · ${h(r.department || '')}</div></div>
        <div class="card tight"><div class="tiny muted">المدة</div><div class="strong">${arDate(r.start_date)} ← ${arDate(r.end_date)}</div><div class="tiny muted">${fmtNum(r.days)} يوم · ${fmtNum(r.working_days)} يوم عمل</div></div>
        <div class="card tight"><div class="tiny muted">العودة المتوقعة</div><div class="strong">${arDate(r.return_date)}</div>${r.return_confirmed_at ? '<div class="tiny" style="color:var(--green)">تم تأكيد العودة</div>' : ''}</div>
        <div class="card tight"><div class="tiny muted">الرصيد المتبقي من النوع</div><div class="strong">${d.balance ? fmtNum(d.balance.remaining) + ' يوم' : '—'}</div><div class="tiny muted">${d.balance ? 'المستخدم ' + fmtNum(d.balance.used) + ' من ' + fmtNum(d.balance.entitled) : ''}</div></div>
      </div>
      <div class="card tight mt12"><div class="tiny muted">سبب الإجازة</div><div>${h(r.reason || '—')}</div></div>
      ${flags.length ? `<div class="alert warn mt12"><span class="ic">${icon('warn', 18)}</span><div>${flags.map((f) => `<div>• ${h(f)}</div>`).join('')}</div></div>` : ''}
      <div class="section-title mt16">مسار الموافقات</div>
      <div class="timeline">${tl}</div>
      ${d.can_decide ? `
        <div class="divider"></div>
        <label class="field"><span>ملاحظة (اختياري)</span><textarea id="decide-comment" placeholder="مثال: تم ترتيب تغطية العمل" style="min-height:70px"></textarea></label>
        <div class="row wrap">
          <button class="btn" data-act="decide" data-id="${r.id}" data-decision="approve">${icon('check', 17)} موافقة</button>
          <button class="btn danger ghost" data-act="decide" data-id="${r.id}" data-decision="reject">${icon('x', 17)} رفض</button>
        </div>` : ''}
      ${(state.me.employee.id === r.employee_id && r.status.indexOf('pending') === 0) ? `<div class="divider"></div><button class="btn ghost sm" data-act="cancel-request" data-id="${r.id}">إلغاء الطلب</button>` : ''}
      ${(state.me.employee.id === r.employee_id && r.status === 'approved' && !r.return_confirmed_at) ? `<div class="divider"></div><button class="btn soft sm" data-act="confirm-return" data-id="${r.id}">تأكيد العودة للعمل</button>` : ''}
    `;
    openModal(html, { title: `طلب إجازة #${r.id}`, sub: `${r.type_name} — ${r.status_label}` });
  }

  // ---------------------------------------------------------------- charts
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function barChart(monthsIn) {
    const months = monthsIn.slice().reverse();
    const w = 560; const hgt = 190; const pad = { t: 18, r: 10, b: 28, l: 10 };
    const max = Math.max(1, ...months.map((m) => Number(m.days) || 0));
    const innerW = w - pad.l - pad.r;
    const innerH = hgt - pad.t - pad.b;
    const bw = innerW / months.length;
    const bars = months.map((m, i) => {
      const v = Number(m.days) || 0;
      const bh = Math.max(3, (v / max) * innerH);
      const x = pad.l + i * bw + bw * 0.18;
      const y = pad.t + innerH - bh;
      const label = MONTHS_AR[Number(m.month.slice(5, 7)) - 1] || m.month;
      return `<rect class="bar-rect" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${bh.toFixed(1)}" rx="6"></rect>
        <text class="axis" x="${(x + bw * 0.32).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" style="font-weight:700;fill:var(--brand)">${fmtNum(v)}</text>
        <text class="axis" x="${(x + bw * 0.32).toFixed(1)}" y="${(hgt - 8).toFixed(1)}" text-anchor="middle">${label}</text>`;
    }).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${hgt}" role="img" aria-label="أيام الإجازات المعتمدة شهريًا">
      <defs><linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
        <stop class="g1" offset="0%"/><stop class="g2" offset="100%"/>
      </linearGradient></defs>
      ${[0, 0.25, 0.5, 0.75, 1].map((t) => `<line class="grid-line" x1="${pad.l}" x2="${w - pad.r}" y1="${(pad.t + innerH * t).toFixed(1)}" y2="${(pad.t + innerH * t).toFixed(1)}"></line>`).join('')}
      ${bars}
    </svg>`;
  }

  function donut(items) {
    const total = items.reduce((s, i) => s + Number(i.days || 0), 0) || 1;
    const R = 52; const C = 2 * Math.PI * R;
    let offset = 0;
    const colors = ['#0f766e', '#d97706', '#0ea5e9', '#7c3aed', '#be185d', '#65a30d'];
    const arcs = items.map((it, i) => {
      const len = (Number(it.days || 0) / total) * C;
      const el = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${it.color || colors[i % colors.length]}" stroke-width="17"
        stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 70 70)" stroke-linecap="butt"></circle>`;
      offset += len;
      return el;
    }).join('');
    return `<div class="row" style="gap:16px;align-items:center;flex-wrap:wrap">
      <svg viewBox="0 0 140 140" style="width:150px;height:150px;flex:0 0 auto" role="img" aria-label="توزيع الإجازات حسب النوع">
        <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--line)" stroke-width="17"></circle>
        ${arcs}
        <text x="70" y="66" text-anchor="middle" style="font-size:20px;font-weight:800;fill:var(--text)">${fmtNum(total)}</text>
        <text x="70" y="84" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">يوم معتمد</text>
      </svg>
      <div class="legend" style="flex-direction:column;align-items:flex-start;gap:7px;margin:0">
        ${items.map((it, i) => `<div class="item"><span class="sw" style="background:${it.color || colors[i % colors.length]}"></span>${h(it.type_name)} · <b>${fmtNum(it.days)}</b> يوم</div>`).join('')}
      </div>
    </div>`;
  }

  function hbars(items) {
    const max = Math.max(1, ...items.map((i) => Number(i.days) || 0));
    return items.map((it) => `<div class="balrow">
      <div class="name">${h(it.department || 'غير محدد')}</div>
      <div class="num"><b>${fmtNum(it.days)}</b> يوم · ${it.employees} موظف</div>
      <div class="bar"><i style="width:${Math.round((Number(it.days) / max) * 100)}%"></i></div>
    </div>`).join('');
  }

  // ---------------------------------------------------------------- HR dashboard
  async function viewHrDashboard() {
    if (state.me.employee.role !== 'hr') { $('#page').innerHTML = '<div class="card"><div class="empty">هذه الشاشة للموارد البشرية فقط</div></div>'; return; }
    const d = await api('/api/hr/overview');
    const k = d.kpis;
    $('#page').innerHTML = `
      <div class="grid" style="gap:16px">
        <div class="row wrap">
          <div><h2 style="font-size:20px">لوحة الموارد البشرية</h2><div class="small muted">نظرة سريعة على الإجازات والأرصدة والطلبات المعلقة</div></div>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="nav" data-view="reports">${icon('chart', 16)} التقارير</button>
          <button class="btn sm" data-act="nav" data-view="queue">${icon('inbox', 16)} مراجعة الطلبات</button>
        </div>

        <div class="grid c4">
          <div class="card"><div class="row"><div class="stat-icon">${icon('users', 20)}</div><div class="stat">
            <div class="label">الموظفون النشطون</div><div class="value">${k.employees}</div><div class="foot">في كل الإدارات</div></div></div></div>
          <div class="card"><div class="row"><div class="stat-icon amber">${icon('clock', 20)}</div><div class="stat">
            <div class="label">طلبات قيد الموافقة</div><div class="value">${k.pending}</div><div class="foot">${k.pending_hr} بانتظار اعتماد HR</div></div></div></div>
          <div class="card"><div class="row"><div class="stat-icon blue">${icon('calendar', 20)}</div><div class="stat">
            <div class="label">في إجازة اليوم</div><div class="value">${k.on_leave_today}</div><div class="foot">${k.flagged} طلب معلَّم للمراجعة</div></div></div></div>
          <div class="card"><div class="row"><div class="stat-icon red">${icon('check', 20)}</div><div class="stat">
            <div class="label">أيام معتمدة هذا العام</div><div class="value">${fmtNum(k.days_year)}</div><div class="foot">${k.approved_year} طلب معتمد</div></div></div></div>
        </div>

        <div class="grid c2">
          <div class="card">
            <div class="card-head"><h3>أيام الإجازات المعتمدة (6 شهور)</h3></div>
            ${barChart(d.monthly)}
          </div>
          <div class="card">
            <div class="card-head"><h3>التوزيع حسب نوع الإجازة</h3></div>
            ${d.by_type.length ? donut(d.by_type) : '<div class="empty">لا توجد إجازات معتمدة هذا العام</div>'}
          </div>
        </div>

        <div class="grid c2">
          <div class="card">
            <div class="card-head"><h3>في إجازة اليوم</h3><span class="spacer"></span><span class="pill brand">${d.on_leave_today.length}</span></div>
            ${d.on_leave_today.length ? d.on_leave_today.map((r) => `<div class="row" style="padding:9px 0;border-bottom:1px dashed var(--line)">
              <span class="avatar" style="width:32px;height:32px;font-size:12px">${h(r.name.charAt(0))}</span>
              <div style="flex:1;min-width:0"><b class="small">${h(r.name)}</b><div class="tiny muted">${h(r.department || '')} · ${h(r.type_name)}</div></div>
              <div class="tiny muted">حتى ${arDate(r.end_date)}</div></div>`).join('') : '<div class="empty">لا أحد في إجازة اليوم</div>'}
          </div>
          <div class="card">
            <div class="card-head"><h3>عائدون قريبًا (7 أيام)</h3><span class="spacer"></span><span class="pill amber">${d.back_soon.length}</span></div>
            ${d.back_soon.length ? d.back_soon.map((r) => `<div class="row" style="padding:9px 0;border-bottom:1px dashed var(--line)">
              <span class="avatar" style="width:32px;height:32px;font-size:12px">${h(r.name.charAt(0))}</span>
              <div style="flex:1;min-width:0"><b class="small">${h(r.name)}</b><div class="tiny muted">${h(r.department || '')} · ${h(r.type_name)}</div></div>
              <div class="tiny muted">يعود ${arDate(r.return_date)}</div></div>`).join('') : '<div class="empty">لا عائدين خلال أسبوعين</div>'}
          </div>
        </div>

        <div class="grid c2">
          <div class="card">
            <div class="card-head"><h3>الإجازات حسب الإدارة</h3></div>
            ${d.by_department.length ? hbars(d.by_department) : '<div class="empty">لا توجد بيانات</div>'}
          </div>
          <div class="card">
            <div class="card-head"><h3>بانتظار تأكيد العودة</h3><span class="spacer"></span><span class="pill amber">${d.awaiting_return.length}</span></div>
            ${d.awaiting_return.length ? d.awaiting_return.map((r) => `<div class="row" style="padding:9px 0;border-bottom:1px dashed var(--line)">
              <div style="flex:1"><b class="small">${h(r.name)}</b><div class="tiny muted">${h(r.department || '')}</div></div>
              <button class="btn ghost sm" data-act="open-request" data-id="${r.id}">الطلب #${r.id}</button></div>`).join('') : '<div class="empty">كل العائدين أكدوا عودتهم</div>'}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>أحدث الطلبات</h3><span class="spacer"></span><button class="link-btn small" data-act="nav" data-view="queue">كل الطلبات</button></div>
          <div class="grid" style="gap:8px">${d.recent.map((r) => requestRow(r, { showEmployee: true })).join('')}</div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- employees
  async function viewEmployees() {
    const q = state.empQuery || '';
    const d = await api('/api/hr/employees?q=' + encodeURIComponent(q));
    const types = d.types;
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="row wrap">
          <div style="position:relative;flex:1;min-width:220px">
            <input id="emp-search" type="text" placeholder="ابحث بالاسم أو الكود أو الإدارة…" value="${h(q)}" style="padding-inline-start:38px" />
            <span style="position:absolute;inset-inline-start:12px;top:11px;color:var(--muted)">${icon('search', 17)}</span>
          </div>
          ${state.me.employee.role === 'hr' ? `<button class="btn sm" data-act="new-employee">${icon('plus', 16)} موظف جديد</button>` : ''}
          <span class="pill brand">${d.employees.length} موظف · ${d.year}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الموظف</th><th>الإدارة</th><th>المدير</th>${types.map((t) => `<th>${h(t.name)}</th>`).join('')}<th></th></tr></thead>
            <tbody>
              ${d.employees.map((e) => `<tr>
                <td><div class="row" style="gap:8px"><span class="avatar" style="width:30px;height:30px;font-size:12px">${h(e.name.charAt(0))}</span>
                  <div><b>${h(e.name)}</b><div class="tiny muted">${h(e.job_title || '')} · ${h(e.code || '')}</div></div></div></td>
                <td>${h(e.department || '—')}</td>
                <td class="tiny">${h(e.manager_name || '—')}</td>
                ${e.balances.map((b) => `<td class="num"><b>${fmtNum(b.remaining)}</b><span class="tiny muted"> / ${fmtNum(b.entitled)}</span></td>`).join('')}
                <td>${state.me.employee.role === 'hr' ? `<button class="btn ghost sm" data-act="edit-employee" data-id="${e.id}">تعديل</button>` : ''}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="small muted">الأرقام تعني: المتبقي / الرصيد الكلي لكل نوع في سنة ${d.year}. اضغط «تعديل» لتغيير الأرصدة أو المدير أو كلمة المرور.</div>
      </div>`;
    const search = $('#emp-search');
    let t = null;
    search.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { state.empQuery = search.value; renderPage(); }, 350);
    });
  }

  async function openEmployee(id) {
    const d = await api('/api/hr/employees?year=' + new Date().getFullYear());
    const e = d.employees.find((x) => String(x.id) === String(id));
    if (!e) { toast('لم يتم العثور على الموظف', true); return; }
    const types = d.types;
    const mgrs = d.employees.filter((x) => String(x.id) !== String(id));
    openModal(`
      <div class="row" style="gap:12px;margin-bottom:14px">
        <span class="avatar" style="width:48px;height:48px;font-size:18px">${h(e.name.charAt(0))}</span>
        <div><b>${h(e.name)}</b><div class="small muted">${h(e.job_title || '')} · ${h(e.department || '')}</div></div>
      </div>
      <form id="emp-form">
        <div class="grid c2" style="gap:12px">
          <label class="field"><span>الاسم</span><input type="text" name="name" value="${h(e.name)}" required /></label>
          <label class="field"><span>الكود</span><input type="text" name="code" value="${h(e.code || '')}" /></label>
          <label class="field"><span>المسمى الوظيفي</span><input type="text" name="job_title" value="${h(e.job_title || '')}" /></label>
          <label class="field"><span>الإدارة</span><input type="text" name="department" value="${h(e.department || '')}" /></label>
          <label class="field"><span>البريد</span><input type="email" name="email" value="${h(e.email || '')}" /></label>
          <label class="field"><span>الهاتف</span><input type="text" name="phone" value="${h(e.phone || '')}" /></label>
          <label class="field"><span>الصلاحية</span><select name="role">
            <option value="employee" ${e.role === 'employee' ? 'selected' : ''}>موظف</option>
            <option value="manager" ${e.role === 'manager' ? 'selected' : ''}>مدير</option>
            <option value="hr" ${e.role === 'hr' ? 'selected' : ''}>موارد بشرية</option>
          </select></label>
          <label class="field"><span>المدير المباشر</span><select name="manager_id">
            <option value="">— بدون —</option>
            ${mgrs.map((m) => `<option value="${m.id}" ${String(e.manager_id) === String(m.id) ? 'selected' : ''}>${h(m.name)}</option>`).join('')}
          </select></label>
        </div>
        <div class="section-title mt8">الأرصدة السنوية (${d.year})</div>
        <div class="table-wrap"><table style="min-width:420px"><thead><tr><th>النوع</th><th>الرصيد الكلي</th><th>المستخدم</th><th>المتبقي</th></tr></thead><tbody>
          ${e.balances.map((b) => `<tr>
            <td>${h(b.name)}</td>
            <td><input type="number" step="0.5" min="0" name="ent_${b.leave_type_id}" value="${b.entitled}" style="width:90px;padding:6px 8px" /></td>
            <td><input type="number" step="0.5" min="0" name="used_${b.leave_type_id}" value="${b.used}" style="width:90px;padding:6px 8px" /></td>
            <td class="num"><b>${fmtNum(b.remaining)}</b></td></tr>`).join('')}
        </tbody></table></div>
        <div class="divider"></div>
        <label class="field"><span>كلمة مرور جديدة <span class="hint">(اتركها فارغة لعدم التغيير)</span></span><input type="password" name="password" minlength="6" placeholder="••••••" /></label>
        <button class="btn block" type="submit">حفظ التعديلات</button>
      </form>
    `, { title: 'بيانات الموظف والأرصدة', sub: e.email || '' });
    $('#emp-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      const body = {
        name: f.name.value, code: f.code.value, job_title: f.job_title.value, department: f.department.value,
        email: f.email.value, phone: f.phone.value, role: f.role.value,
        manager_id: f.manager_id.value ? Number(f.manager_id.value) : null,
      };
      if (f.password.value) body.password = f.password.value;
      try {
        await api('/api/hr/employees/' + id, { method: 'PUT', body });
        const balances = types.map((t) => ({
          leave_type_id: t.id,
          entitled: Number(f['ent_' + t.id].value || 0),
          used: Number(f['used_' + t.id].value || 0),
        }));
        await api('/api/hr/employees/' + id + '/balances', { method: 'POST', body: { balances } });
        toast('تم حفظ بيانات الموظف وأرصدته');
        closeModal();
        await loadBoot();
        renderPage();
      } catch (ex) { toast(ex.message, true); }
    });
  }

  function openNewEmployee() {
    openModal(`
      <form id="new-emp-form">
        <label class="field"><span>الاسم</span><input type="text" name="name" required /></label>
        <div class="grid c2" style="gap:12px">
          <label class="field"><span>البريد</span><input type="email" name="email" required /></label>
          <label class="field"><span>الهاتف</span><input type="text" name="phone" /></label>
          <label class="field"><span>المسمى الوظيفي</span><input type="text" name="job_title" /></label>
          <label class="field"><span>الإدارة</span><input type="text" name="department" /></label>
          <label class="field"><span>الصلاحية</span><select name="role"><option value="employee">موظف</option><option value="manager">مدير</option><option value="hr">موارد بشرية</option></select></label>
          <label class="field"><span>كلمة المرور المبدئية</span><input type="text" name="password" value="123456" /></label>
        </div>
        <button class="btn block" type="submit">إضافة الموظف</button>
      </form>`, { title: 'موظف جديد', sub: 'سيُضاف بأرصدة أنواع الإجازات الافتراضية' });
    $('#new-emp-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      try {
        const res = await api('/api/hr/employees', {
          method: 'POST',
          body: { name: f.name.value, email: f.email.value, phone: f.phone.value, job_title: f.job_title.value, department: f.department.value, role: f.role.value, password: f.password.value },
        });
        toast('تمت إضافة الموظف. كلمة المرور: ' + res.default_password);
        closeModal();
        renderPage();
      } catch (ex) { toast(ex.message, true); }
    });
  }

  // ---------------------------------------------------------------- queue
  async function viewQueue() {
    if (state.me.employee.role !== 'hr') { $('#page').innerHTML = '<div class="card"><div class="empty">هذه الشاشة للموارد البشرية فقط</div></div>'; return; }
    const cur = state.filters.queue || 'all';
    const d = await api('/api/requests?scope=all&limit=300');
    const all = d.requests || [];
    const tests = {
      all: () => true,
      pending_hr: (r) => r.status === 'pending_hr',
      pending: (r) => r.status.indexOf('pending') === 0,
      flagged: (r) => Boolean(r.hr_flag),
      approved: (r) => r.status === 'approved',
      rejected: (r) => r.status === 'rejected',
    };
    const shown = all.filter(tests[cur] || tests.all);
    const counts = { all: all.length };
    Object.keys(tests).forEach((k) => { counts[k] = all.filter(tests[k]).length; });
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="row wrap">
          <div class="seg">
            ${[['all', 'الكل'], ['pending_hr', 'بانتظار HR'], ['pending', 'قيد الموافقة'], ['flagged', 'معلَّمة'], ['approved', 'معتمدة'], ['rejected', 'مرفوضة']]
              .map(([id, label]) => `<button class="${cur === id ? 'active' : ''}" data-act="queue-filter" data-id="${id}">${label} <span class="tiny muted">${counts[id] || 0}</span></button>`).join('')}
          </div>
          <span class="spacer"></span>
          <button class="btn ghost sm" data-act="csv-requests">${icon('download', 16)} تصدير CSV</button>
        </div>
        <div class="grid" style="gap:8px">
          ${shown.length ? shown.map((r) => `<div class="req" data-act="open-request" data-id="${r.id}">
            <span class="type-dot" style="background:${h(r.type_color || '#0f766e')}"></span>
            <div class="mainline"><b>${h(r.emp_name)} <span class="muted" style="font-weight:400">— ${h(r.type_name)}</span> ${r.hr_flag ? '<span class="pill red" style="margin-inline-start:6px">معلَّم</span>' : ''}</b>
              <span>${arDate(r.start_date)} ← ${arDate(r.end_date)} · ${fmtNum(r.working_days)} يوم عمل · ${h(r.department || '')}</span></div>
            <div class="side">${statusPill(r.status)}<span class="days">#${r.id}</span></div>
          </div>`).join('') : '<div class="card"><div class="empty">لا توجد طلبات في هذا القسم</div></div>'}
        </div>
      </div>`;
    state.queueCache = shown;
  }

  // ---------------------------------------------------------------- reports
  async function viewReports() {
    const f = state.filters.report || {};
    const from = f.from || `${today().slice(0, 4)}-01-01`;
    const to = f.to || today();
    const qs = `from=${from}&to=${to}&department=${encodeURIComponent(f.department || '')}&type=${f.type || 0}&status=${f.status || 'approved'}`;
    const d = await api('/api/hr/reports?' + qs);
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="card">
          <div class="row wrap" style="gap:10px;align-items:flex-end">
            <label class="field mb0" style="min-width:140px"><span>من تاريخ</span><input type="date" id="rep-from" value="${from}" /></label>
            <label class="field mb0" style="min-width:140px"><span>إلى تاريخ</span><input type="date" id="rep-to" value="${to}" /></label>
            <label class="field mb0" style="min-width:150px"><span>الإدارة</span><select id="rep-dept"><option value="">كل الإدارات</option>
              ${(d.departments || []).map((x) => `<option value="${h(x)}" ${f.department === x ? 'selected' : ''}>${h(x)}</option>`).join('')}</select></label>
            <label class="field mb0" style="min-width:140px"><span>الحالة</span><select id="rep-status">
              ${[['approved', 'معتمدة'], ['pending_hr', 'بانتظار HR'], ['rejected', 'مرفوضة'], ['cancelled', 'ملغاة']].map(([v, l]) => `<option value="${v}" ${(f.status || 'approved') === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select></label>
            <button class="btn sm" data-act="run-report">${icon('search', 16)} عرض</button>
            <span class="spacer"></span>
            <button class="btn ghost sm" data-act="csv-report">${icon('download', 16)} CSV</button>
          </div>
        </div>
        <div class="grid c3">
          <div class="card"><div class="stat"><div class="label">عدد الطلبات</div><div class="value">${d.totals.requests}</div><div class="foot">${arDate(d.from)} ← ${arDate(d.to)}</div></div></div>
          <div class="card"><div class="stat"><div class="label">إجمالي أيام العمل</div><div class="value">${fmtNum(d.totals.days)}</div><div class="foot">بعد استبعاد أيام الراحة</div></div></div>
          <div class="card"><div class="stat"><div class="label">متوسط أيام الطلب</div><div class="value">${fmtNum(d.totals.requests ? d.totals.days / d.totals.requests : 0)}</div><div class="foot">يوم عمل لكل طلب</div></div></div>
        </div>
        <div class="grid c2">
          <div class="card"><div class="card-head"><h3>حسب النوع</h3></div>
            ${d.by_type.length ? hbars(d.by_type.map((t) => ({ department: t.name, days: t.days, employees: t.requests }))) : '<div class="empty">لا بيانات</div>'}</div>
          <div class="card"><div class="card-head"><h3>حسب الإدارة</h3></div>
            ${d.by_department.length ? hbars(d.by_department.map((t) => ({ department: t.name, days: t.days, employees: t.employees }))) : '<div class="empty">لا بيانات</div>'}</div>
        </div>
        <div class="table-wrap">
          <table><thead><tr><th>#</th><th>الموظف</th><th>الإدارة</th><th>النوع</th><th>من</th><th>إلى</th><th>أيام عمل</th><th>بدون أجر</th><th>الحالة</th></tr></thead>
          <tbody>${d.rows.length ? d.rows.map((r) => `<tr>
            <td class="num">${r.id}</td><td>${h(r.emp_name)}</td><td>${h(r.department || '')}</td><td>${h(r.type_name)}</td>
            <td class="num">${r.start_ar}</td><td class="num">${r.end_ar}</td><td class="num">${fmtNum(r.working_days)}</td>
            <td class="num">${fmtNum(r.unpaid_days)}</td><td>${statusPill(r.status)}</td></tr>`).join('') : '<tr><td colspan="9"><div class="empty">لا توجد نتائج في هذه الفترة</div></td></tr>'}
          </tbody></table>
        </div>
      </div>`;
    state.reportCache = d;
  }

  // ---------------------------------------------------------------- away
  async function viewAway() {
    const f = state.filters.away || {};
    const from = f.from || today();
    const to = f.to || addDays(today(), 21);
    const d = await api('/api/hr/away?from=' + from + '&to=' + to);
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="card"><div class="row wrap" style="align-items:flex-end;gap:10px">
          <label class="field mb0" style="min-width:140px"><span>من</span><input type="date" id="away-from" value="${from}" /></label>
          <label class="field mb0" style="min-width:140px"><span>إلى</span><input type="date" id="away-to" value="${to}" /></label>
          <button class="btn sm" data-act="run-away">${icon('search', 16)} عرض</button>
          <span class="spacer"></span><span class="pill brand">${d.rows.length} إجازة معتمدة</span>
        </div></div>
        <div class="grid c2" style="align-items:start">
          <div class="card">
            <div class="card-head"><h3>الإجازات في الفترة</h3></div>
            ${d.rows.length ? d.rows.map((r) => `<div class="row" style="padding:10px 0;border-bottom:1px dashed var(--line);align-items:flex-start">
              <span class="avatar" style="width:32px;height:32px;font-size:12px">${h(r.name.charAt(0))}</span>
              <div style="flex:1;min-width:0"><b class="small">${h(r.name)}</b>
                <div class="tiny muted">${h(r.department || '')} · ${h(r.type_name)} · البديل: ${h(r.substitute_name || '—')}</div></div>
              <div class="tiny muted" style="text-align:end">${r.start_ar}<br>${r.end_ar}</div>
            </div>`).join('') : '<div class="empty">لا إجازات معتمدة في هذه الفترة</div>'}
          </div>
          <div class="card">
            <div class="card-head"><h3>يومًا بيوم</h3></div>
            <div class="grid" style="gap:6px">
              ${d.days.map((day) => `<div class="row" style="padding:7px 10px;border-radius:10px;background:${day.is_weekend ? 'var(--gray-bg)' : day.people.length ? 'var(--amber-bg)' : 'transparent'};border:1px solid var(--line)">
                <b class="small" style="min-width:82px">${day.date_ar}</b>
                <span class="tiny muted" style="flex:1">${day.is_weekend ? 'راحة أسبوعية' : day.people.length ? day.people.map((p) => h(p.name)).join('، ') : 'الجميع في العمل'}</span>
                ${day.people.length ? `<span class="pill amber">${day.people.length}</span>` : ''}
              </div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
  }

  // ---------------------------------------------------------------- audit
  async function viewAudit() {
    const d = await api('/api/hr/audit?limit=300');
    const label = {
      login: 'تسجيل دخول', request_created: 'إنشاء طلب', request_approved_stage: 'موافقة مرحلة',
      request_rejected: 'رفض طلب', request_final_approved: 'اعتماد نهائي', request_cancelled: 'إلغاء طلب',
      return_confirmed: 'تأكيد عودة', employee_created: 'إضافة موظف', employee_updated: 'تعديل موظف',
      balances_updated: 'تعديل أرصدة', leave_type_created: 'إضافة نوع إجازة', leave_type_updated: 'تعديل نوع إجازة',
      settings_updated: 'تعديل إعدادات', password_changed: 'تغيير كلمة مرور', setup_completed: 'إعداد النظام',
      data_cleared: 'مسح البيانات', demo_seeded: 'تحميل بيانات عرض', licence_activated: 'تفعيل',
    };
    $('#page').innerHTML = `
      <div class="grid" style="gap:14px">
        <div class="row"><h2 style="font-size:18px">سجل العمليات</h2><span class="spacer"></span><span class="pill brand">${d.entries.length} عملية</span></div>
        <div class="table-wrap"><table><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>الكيان</th><th>تفاصيل</th></tr></thead>
          <tbody>${d.entries.map((e) => `<tr>
            <td class="tiny num">${e.created_ar} ${(e.created_at || '').slice(11, 16)}</td>
            <td class="small">${h(e.actor_name || 'النظام')}</td>
            <td><span class="pill brand">${h(label[e.action] || e.action)}</span></td>
            <td class="tiny">${h(e.entity || '')}${e.entity_id ? ' #' + e.entity_id : ''}</td>
            <td class="tiny muted" style="max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${h(e.details || '')}</td>
          </tr>`).join('')}</tbody></table></div>
      </div>`;
  }

  // ---------------------------------------------------------------- settings
  async function viewSettings() {
    if (state.me.employee.role !== 'hr') { $('#page').innerHTML = '<div class="card"><div class="empty">هذه الشاشة للموارد البشرية فقط</div></div>'; return; }
    const d = await api('/api/settings');
    const s = d.settings;
    const wk = (s.week_end_days || '5,6').split(',').map(Number);
    $('#page').innerHTML = `
      <div class="grid c2" style="align-items:start;gap:14px">
        <div class="card">
          <div class="card-head"><h3>إعدادات الشركة</h3></div>
          <form id="company-form">
            <label class="field"><span>اسم الشركة</span><input type="text" name="name" value="${h(s.name)}" required /></label>
            <label class="field"><span>الحد الشهري للإجازات (أيام عمل)</span><input type="number" step="0.5" min="0" name="monthly_limit_days" value="${s.monthly_limit_days}" /></label>
            <label class="field"><span>أيام الراحة الأسبوعية</span>
              <div class="chips" style="margin-top:4px">
                ${['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((n, i) => `<label class="chip ${wk.indexOf(i) >= 0 ? 'active' : ''}" style="cursor:pointer">
                  <input type="checkbox" name="wk" value="${i}" ${wk.indexOf(i) >= 0 ? 'checked' : ''} style="width:auto;margin:0" /> ${n}</label>`).join('')}
              </div>
            </label>
            <button class="btn block" type="submit">حفظ إعدادات الشركة</button>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h3>كلمة مرور مدير النظام</h3></div>
          <form id="admin-pw-form">
            <label class="field"><span>كلمة المرور الحالية</span><input type="password" name="current_password" required /></label>
            <label class="field"><span>كلمة المرور الجديدة</span><input type="password" name="new_password" required minlength="6" /></label>
            <button class="btn block" type="submit">تغيير كلمة المرور</button>
          </form>
          <div class="divider"></div>
          <div class="small muted">تُحفظ كلمة المرور مشفّرة (PBKDF2) على السيرفر ولا يمكن استخراجها.</div>
          <div class="divider"></div>
          <a class="link-btn" href="guide/" target="_blank" rel="noopener">دليل الاستخدام — صفحة كاملة</a>
        </div>

        <div class="card">
          <div class="card-head"><h3>ربط Zoho Mail للإشعارات</h3><span class="spacer"></span>
            <span class="pill ${s.notify_email ? 'green' : 'amber'}">${s.notify_email ? 'مفعّل' : 'غير مفعّل'}</span></div>
          <div class="small muted" style="margin-bottom:12px">أنشئ تطبيقًا في Zoho API Console بصلاحية <b>ZohoMail.messages.CREATE</b>، ثم الصق بياناته هنا. الإشعارات تعمل داخل التطبيق حتى قبل الربط.</div>
          <form id="zoho-form">
            <div class="grid c2" style="gap:12px">
              <label class="field"><span>نطاق Zoho</span><select name="zoho_domain">
                ${['com', 'eu', 'in', 'com.au'].map((x) => `<option value="${x}" ${s.zoho_domain === x ? 'selected' : ''}>zoho.${x}</option>`).join('')}
              </select></label>
              <label class="field"><span>البريد المُرسِل</span><input type="email" name="zoho_from" value="${h(s.zoho_from)}" placeholder="hr@company.com" /></label>
              <label class="field"><span>Client ID</span><input type="text" name="zoho_client_id" value="${h(s.zoho_client_id)}" /></label>
              <label class="field"><span>Client Secret</span><input type="password" name="zoho_client_secret" placeholder="${s.has_secret ? 'محفوظ — اتركه فارغًا' : 'أدخل السر'}" /></label>
              <label class="field"><span>Refresh Token</span><input type="password" name="zoho_refresh_token" placeholder="${s.has_refresh ? s.refresh_hint + ' — اتركه فارغًا' : 'أدخل التوكن'}" /></label>
              <label class="field"><span>Account ID</span><input type="text" name="zoho_account_id" value="${h(s.zoho_account_id)}" /></label>
            </div>
            <label class="field" style="display:flex;align-items:center;gap:8px">
              <input type="checkbox" name="notify_email" ${s.notify_email ? 'checked' : ''} style="width:auto;margin:0" />
              <span style="margin:0">إرسال الإشعارات بالبريد أيضًا</span>
            </label>
            <div class="row wrap">
              <button class="btn" type="submit">حفظ إعدادات البريد</button>
              <button class="btn ghost" type="button" data-act="test-email">${icon('send', 16)} إرسال رسالة تجريبية</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-head"><h3>البيانات والنسخ</h3></div>
          <div class="kv">
            <dt>قاعدة البيانات</dt><dd>سحابية (Cloudflare KV) — تُحفظ تلقائيًا</dd>
            <dt>نسخة البيانات</dt><dd>يمكن تصدير الطلبات CSV من شاشة التقارير</dd>
          </div>
          <div class="divider"></div>
          <div class="alert warn"><span class="ic">${icon('warn', 18)}</span><div>«مسح بيانات العرض» يحذف كل الموظفين والطلبات ويُبقي حسابك فقط — استخدمه قبل تسليم النسخة لعميل حقيقي.</div></div>
          <button class="btn danger ghost block mt12" data-act="clear-data">مسح بيانات العرض والبدء بشركة فارغة</button>
        </div>
      </div>`;

    $('#company-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      const wkDays = $$('input[name=wk]:checked', f).map((x) => x.value).join(',') || '5,6';
      try {
        await api('/api/settings', { method: 'POST', body: { name: f.name.value, monthly_limit_days: Number(f.monthly_limit_days.value), week_end_days: wkDays } });
        toast('تم حفظ إعدادات الشركة');
        await loadBoot();
        renderPage();
      } catch (ex) { toast(ex.message, true); }
    });
    $('#admin-pw-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      try {
        await api('/api/auth/password', { method: 'POST', body: { current_password: f.current_password.value, new_password: f.new_password.value } });
        toast('تم تغيير كلمة المرور');
        f.reset();
      } catch (ex) { toast(ex.message, true); }
    });
    $('#zoho-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target;
      const body = {
        zoho_domain: f.zoho_domain.value, zoho_from: f.zoho_from.value, zoho_client_id: f.zoho_client_id.value,
        zoho_account_id: f.zoho_account_id.value, notify_email: f.notify_email.checked,
      };
      if (f.zoho_client_secret.value) body.zoho_client_secret = f.zoho_client_secret.value;
      if (f.zoho_refresh_token.value) body.zoho_refresh_token = f.zoho_refresh_token.value;
      try {
        await api('/api/settings', { method: 'POST', body });
        toast('تم حفظ إعدادات Zoho');
        renderPage();
      } catch (ex) { toast(ex.message, true); }
    });
  }

  // ---------------------------------------------------------------- csv
  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((c) => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    const id = el.getAttribute('data-id');
    try {
      if (act === 'nav') { closeModal(); go(el.getAttribute('data-view')); return; }
      if (act === 'theme') { toggleTheme(); return; }
      if (act === 'close-modal') { closeModal(); return; }
      if (act === 'logout') {
        await api('/api/logout', { method: 'POST' });
        state.me = null; state.boot = null; state.view = 'home';
        await boot();
        return;
      }
      if (act === 'demo-login') {
        const email = el.getAttribute('data-email');
        const pass = (state.meta && state.meta.demoPassword) || '123456';
        await api('/api/login', { method: 'POST', body: { email, password: pass } });
        await boot();
        return;
      }
      if (act === 'open-request') { openRequest(id); return; }
      if (act === 'pick-type') {
        state.newForm.type = Number(id);
        $$('#type-chips .chip').forEach((c) => c.classList.toggle('active', String(c.getAttribute('data-id')) === String(id)));
        updatePreview();
        return;
      }
      if (act === 'filter-mine') { state.filters.mine = id; renderPage(); return; }
      if (act === 'queue-filter') { state.filters.queue = id; renderPage(); return; }
      if (act === 'read-all') { await api('/api/notifications/read', { method: 'POST', body: { all: true } }); await loadBoot(); renderPage(); return; }
      if (act === 'decide') {
        const decision = el.getAttribute('data-decision');
        const commentEl = $('#decide-comment');
        el.disabled = true;
        await api('/api/requests/' + id + '/decide', { method: 'POST', body: { action: decision, comment: commentEl ? commentEl.value : '' } });
        toast(decision === 'approve' ? 'تمت الموافقة وإرسال الإشعارات' : 'تم رفض الطلب وإبلاغ الموظف');
        closeModal();
        await loadBoot();
        renderPage();
        return;
      }
      if (act === 'cancel-request') {
        if (!confirm('هل تريد إلغاء هذا الطلب؟')) return;
        await api('/api/requests/' + id + '/cancel', { method: 'POST' });
        toast('تم إلغاء الطلب');
        closeModal(); await loadBoot(); renderPage();
        return;
      }
      if (act === 'confirm-return') {
        await api('/api/requests/' + id + '/confirm-return', { method: 'POST', body: {} });
        toast('تم تأكيد عودتك للعمل، شكرًا');
        closeModal(); renderPage();
        return;
      }
      if (act === 'edit-employee') { await openEmployee(id); return; }
      if (act === 'new-employee') { openNewEmployee(); return; }
      if (act === 'run-report') {
        state.filters.report = { from: $('#rep-from').value, to: $('#rep-to').value, department: $('#rep-dept').value, status: $('#rep-status').value };
        renderPage(); return;
      }
      if (act === 'run-away') {
        state.filters.away = { from: $('#away-from').value, to: $('#away-to').value };
        renderPage(); return;
      }
      if (act === 'csv-report') {
        const d = state.reportCache;
        if (!d) return;
        downloadCsv('leave-report.csv', [['#', 'الموظف', 'الإدارة', 'النوع', 'من', 'إلى', 'أيام عمل', 'بدون أجر', 'الحالة'],
          ...d.rows.map((r) => [r.id, r.emp_name, r.department, r.type_name, r.start_date, r.end_date, r.working_days, r.unpaid_days, (STATUS[r.status] || {}).label || r.status])]);
        toast('تم تصدير التقرير');
        return;
      }
      if (act === 'csv-requests') {
        const list = state.queueCache || [];
        downloadCsv('leave-requests.csv', [['#', 'الموظف', 'الإدارة', 'النوع', 'من', 'إلى', 'أيام عمل', 'الحالة', 'ملاحظات'],
          ...list.map((r) => [r.id, r.emp_name, r.department, r.type_name, r.start_date, r.end_date, r.working_days, (STATUS[r.status] || {}).label || r.status, r.hr_flag || ''])]);
        toast('تم تصدير الطلبات');
        return;
      }
      if (act === 'test-email') {
        el.disabled = true;
        const res = await api('/api/settings/test-email', { method: 'POST', body: {} });
        el.disabled = false;
        toast(res.ok ? 'تم إرسال الرسالة التجريبية إلى ' + res.to : ('تعذر الإرسال: ' + (res.error || res.status)), !res.ok);
        return;
      }
      if (act === 'clear-data') {
        if (!confirm('سيتم حذف كل الموظفين والطلبات والإشعارات والإبقاء على حسابك فقط. هل تريد المتابعة؟')) return;
        await api('/api/demo/reset', { method: 'POST' });
        toast('تم مسح بيانات العرض');
        await loadBoot();
        go('hr');
        return;
      }
    } catch (ex) {
      toast(ex.message || 'حدث خطأ', true);
      el.disabled = false;
    }
  });

  // ---------------------------------------------------------------- init
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => { navigator.serviceWorker.register((location.pathname.indexOf('/leave') === 0 ? '/leave' : '') + '/sw.js').catch(() => {}); });
  }
  document.addEventListener('DOMContentLoaded', boot);
  if (document.readyState !== 'loading') boot();
})();
