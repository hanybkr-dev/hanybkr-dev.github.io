/* ===== نظام الفاتورة الإلكترونية — النواة: الأدوات، البيانات، الهيكل ===== */
window.EINV = (function () {
  'use strict';
  var P = {};
  var LS_KEY = 'einvoice_db_v1';
  P.DB = null; P.CACHE = {}; P.views = {};
  P.ST = { route: 'dashboard', args: {}, page: {}, filter: {}, draft: null, user: 'هاني بكر محمد', role: 'مدير المنشأة' };

  /* ---------- أدوات عامة ---------- */
  function fmt(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function fmt2(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money(n) { return '<span class="tnum">' + fmt2(n) + '</span> <span class="cur">ج.م</span>'; }
  function money0(n) { return '<span class="tnum">' + fmt(n) + '</span> <span class="cur">ج.م</span>'; }
  function ltr(s) { return '<span class="ltr">' + esc(s == null ? '' : s) + '</span>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n, l) { return String(n).padStart(l || 2, '0'); }
  function dAr(iso) { if (!iso) return '—'; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function nowISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function sum(a, f) { var t = 0; for (var i = 0; i < a.length; i++) t += (f ? f(a[i]) : a[i]) || 0; return t; }
  function byId(arr, id) { if (!arr) return null; for (var i = 0; i < arr.length; i++) if (arr[i].id === id || arr[i].code === id || arr[i].no === id) return arr[i]; return null; }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function monthKey(iso) { return String(iso || '').slice(0, 7); }
  function monthName(k) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var p = String(k).split('-'); return (m[(+p[1] || 1) - 1] || '') + ' ' + (p[0] || '');
  }
  P.ltr = ltr; P.fmt = fmt; P.fmt2 = fmt2; P.money = money; P.money0 = money0; P.esc = esc; P.dAr = dAr;
  P.nowISO = nowISO; P.sum = sum; P.byId = byId; P.r2 = r2; P.pad = pad; P.monthKey = monthKey; P.monthName = monthName;

  function toast(msg, kind) {
    var root = document.getElementById('toast-root'); if (!root) return;
    var el = document.createElement('div'); el.className = 'toast ' + (kind || '');
    el.innerHTML = (kind === 'ok' ? '✓ ' : kind === 'err' ? '! ' : '') + esc(msg);
    root.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 320); }, 2600);
  }
  P.toast = toast;

  function modal(title, body, foot, cls) {
    var root = document.getElementById('modal-root');
    root.innerHTML = '<div class="modal-mask" onclick="if(event.target===this)App.closeModal()"><div class="modal ' + (cls || '') + '">' +
      '<div class="modal-head"><h3>' + title + '</h3><button class="x" onclick="App.closeModal()">×</button></div>' +
      '<div class="modal-body">' + body + '</div>' +
      (foot ? '<div class="modal-foot">' + foot + '</div>' : '') + '</div></div>';
  }
  function closeModal() { var r = document.getElementById('modal-root'); if (r) r.innerHTML = ''; }
  P.modal = modal; P.closeModal = closeModal;

  function confirmModal(title, text, onOk) {
    P._ok = onOk;
    modal(title, '<div class="notice warn">' + ic('alert') + '<div>' + text + '</div></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.doConfirm()">تأكيد</button>', 'narrow');
  }
  P.confirmModal = confirmModal;

  /* ---------- أيقونات ---------- */
  var ICONS = {
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
    tag: '<path d="M20.6 13.4 12 22l-9-9V4h9z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/>',
    wallet: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 15h2"/>',
    percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 13.7H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v.01M18 14v.01"/>',
    bank: '<path d="M3 10 12 3l9 7"/><path d="M5 10v9h14v-9"/><path d="M9 19v-5h6v5"/>',
    arrow: '<path d="M9 18l6-6-6-6"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    box: '<path d="M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>'
  };
  function ic(name, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>'; }
  P.ic = ic;

  var WA_PATH = 'M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99z';
  var WA_NUMBERS = [{ display: '0100 821 9417', link: '201008219417' }, { display: '0122 290 3071', link: '201222903071' }];
  function waLinks(cls) {
    return '<div class="wa-row ' + (cls || '') + '">' + WA_NUMBERS.map(function (n) {
      return '<a class="wa-link" href="https://wa.me/' + n.link + '" target="_blank" rel="noopener">' +
        '<svg viewBox="0 0 32 32" fill="#25D366" width="11" height="11"><path d="' + WA_PATH + '"/></svg><span>' + n.display + '</span></a>';
    }).join('') + '</div>';
  }
  P.waLinks = waLinks;

  /* ---------- البيانات ---------- */
  function loadDB() {
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { }
    if (raw) { try { P.DB = JSON.parse(raw); } catch (e) { P.DB = null; } }
    if (!P.DB || !P.DB.invoices || !P.DB.customers) { P.DB = window.EINV_SEED(); }
    P.CACHE = {};
  }
  function persist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(P.DB)); }
    catch (e) { toast('مساحة التخزين امتلأت — صدّر نسخة احتياطية', 'err'); }
    P.CACHE = {};
  }
  P.loadDB = loadDB; P.persist = persist;
  function resetDemo() { P.DB = window.EINV_SEED(); persist(); toast('تم إرجاع البيانات التجريبية', 'ok'); render(); }

  /* مسح البيانات الوهمية: بيفضّي كل السجلات ويسيب بيانات المنشأة والإعدادات */
  function wipeDemo() {
    Object.keys(P.DB).forEach(function (k) { if (Array.isArray(P.DB[k])) P.DB[k] = []; });
    P.CACHE = {}; persist(); toast('البيانات الوهمية اتمسحت — البرنامج فاضي جاهز لبياناتك', 'ok'); render();
  }
  P.wipeDemo = wipeDemo;
  P.resetDemo = resetDemo;

  /* ---------- محرك الحساب ---------- */
  function cust(id) { return byId(P.DB.customers, id); }
  function item(id) { return byId(P.DB.items, id); }
  function partyName(id) { var p = cust(id); return p ? p.name : (id || '—'); }
  P.cust = cust; P.item = item; P.partyName = partyName;

  /* حساب سطور الفاتورة: ضريبة على مستوى كل سطر + خصم مستند موزّع نسبيًا */
  function calc(doc) {
    var lines = (doc.items || []).map(function (l) {
      var gross = r2((Number(l.qty) || 0) * (Number(l.price) || 0));
      var rate = l.vat == null ? (P.DB.settings.vatRate || 14) : Number(l.vat);
      return { l: l, gross: gross, rate: rate };
    });
    var sub = r2(sum(lines, function (x) { return x.gross; }));
    var disc = Math.min(r2(doc.discount || 0), sub);
    var factor = sub > 0 ? (sub - disc) / sub : 0;
    var net = 0, vat = 0;
    lines.forEach(function (x) {
      x.net = r2(x.gross * factor);
      x.vat = r2(x.net * x.rate / 100);
      x.total = r2(x.net + x.vat);
      net = r2(net + x.net); vat = r2(vat + x.vat);
    });
    /* توزيع فرق التقريب على أكبر سطر */
    var diffNet = r2((sub - disc) - net);
    if (lines.length && diffNet) {
      var big = lines.slice().sort(function (a, b) { return b.gross - a.gross; })[0];
      big.net = r2(big.net + diffNet);
      big.vat = r2(big.net * big.rate / 100);
      big.total = r2(big.net + big.vat);
      net = r2(net + diffNet); vat = r2(sum(lines, function (x) { return x.vat; }));
    }
    return { lines: lines, sub: sub, disc: disc, net: net, vat: vat, total: r2(net + vat) };
  }
  P.calc = calc;
  function totals(doc) { if (!doc._t) doc._t = calc(doc); return doc._t; }
  P.totals = totals;
  function due(doc) { var t = totals(doc); return r2(t.total - (Number(doc.paid) || 0)); }
  P.due = due;

  /* ---------- الترقيم التسلسلي ---------- */
  function nextNo(kind, dateISO) {
    var prefix = kind === 'credit' ? (P.DB.settings.cnPrefix || 'CN') : (P.DB.settings.invPrefix || 'INV');
    var year = String(dateISO || nowISO()).slice(0, 4);
    var list = kind === 'credit' ? P.DB.credits : P.DB.invoices;
    var max = 0;
    (list || []).forEach(function (d) {
      var m = String(d.no || '').match(/(\d+)\s*$/);
      if (m && String(d.no).indexOf(prefix + '-' + year) === 0) max = Math.max(max, +m[1]);
    });
    return prefix + '-' + year + '-' + pad(max + 1, 4);
  }
  P.nextNo = nextNo;

  /* UUID ثابت لكل مستند (مشتق من رقمه الداخلي) — نفس منطق نظام البروفسير */
  function uuidFor(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    var hex = '';
    var x = h >>> 0;
    for (var k = 0; k < 4; k++) { x = Math.imul(x ^ (x >>> 13), 2654435761) >>> 0; hex += ('00000000' + x.toString(16)).slice(-8); }
    hex = hex.slice(0, 32);
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-4' + hex.slice(13, 16) + '-a' + hex.slice(17, 20) + '-' + hex.slice(20, 32);
  }
  P.uuid = uuidFor;
  function ensureEta(doc) {
    if (!doc.uuid) doc.uuid = uuidFor('einvoice|' + (doc.no || doc.id) + '|' + doc.id);
    if (!doc.docNo) doc.docNo = doc.no;
    if (!doc.etaStatus) doc.etaStatus = 'ready';
    return doc;
  }
  P.ensureEta = ensureEta;

  /* ---------- الهيكل ---------- */
  var NAV = [
    { g: 'الرئيسية', items: [{ k: 'dashboard', t: 'لوحة التحكم', i: 'grid' }] },
    { g: 'الفواتير', items: [
      { k: 'invoices', t: 'فواتير البيع', i: 'tag' },
      { k: 'credit', t: 'إشعارات دائن', i: 'refresh' },
      { k: 'etax', t: 'الفاتورة الإلكترونية (ETA)', i: 'shield' }
    ] },
    { g: 'البيانات', items: [
      { k: 'customers', t: 'العملاء', i: 'users' },
      { k: 'items', t: 'الأصناف والخدمات', i: 'box' }
    ] },
    { g: 'الإدارة', items: [
      { k: 'reports', t: 'التقارير والطباعة', i: 'print' },
      { k: 'settings', t: 'الإعدادات والنسخ الاحتياطي', i: 'gear' }
    ] }
  ];
  var TITLES = {
    dashboard: ['لوحة التحكم', 'ملخص الفواتير والضريبة'],
    invoices: ['فواتير البيع', 'إصدار الفواتير بضريبة القيمة المضافة 14%'],
    credit: ['إشعارات دائن', 'مرتجعات مرتبطة بفواتيرها'],
    etax: ['الفاتورة الإلكترونية (ETA)', 'مستندات بصيغة مصلحة الضرائب المصرية'],
    customers: ['العملاء', 'بيانات العملاء والرقم الضريبي لكل عميل'],
    items: ['الأصناف والخدمات', 'الأكواد والأسعار ونسبة الضريبة'],
    invoice: ['مستند الفاتورة', 'عرض وطباعة وتصدير المستند'],
    statement: ['كشف حساب عميل', 'حركة العميل ورصيده'],
    reports: ['التقارير والطباعة', 'مبيعات وضريبة وكشوف حساب'],
    settings: ['الإعدادات', 'بيانات المنشأة والترقيم والنسخ الاحتياطي']
  };

  function installBlock() {
    if (!window.PWA) return '';
    if (PWA.available()) {
      return '<button class="side-install" onclick="PWA.install()">' + ic('download') + '<span>تسطيب البرنامج على الجهاز</span></button>';
    }
    if (PWA.installed()) return '<div class="side-installed">' + ic('check') + '<span>البرنامج مسطّب — يفتح من غير نت</span></div>';
    if (PWA.iosHint()) return '<div class="side-hint">من Safari: مشاركة ← إضافة إلى الشاشة الرئيسية</div>';
    return '';
  }
  P.installBlock = installBlock;

  function renderSidebar() {
    var html = '<div class="brand"><div class="brand-mark">ف</div><div class="brand-txt"><b>الفاتورة الإلكترونية</b><span>فواتير وضريبة 14%</span></div></div>';
    NAV.forEach(function (grp) {
      html += '<div class="nav-group"><div class="nav-title">' + grp.g + '</div>';
      grp.items.forEach(function (it) {
        var on = P.ST.route === it.k ? ' active' : '';
        html += '<button class="nav-item' + on + '" onclick="App.go(\'' + it.k + '\')">' + ic(it.i) + '<span>' + it.t + '</span></button>';
      });
      html += '</div>';
    });
    html += '<div class="sidebar-foot">' + installBlock() + '<div class="brand-by"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b><span>تطبيقات وأنظمة إدارية</span></div></div>' + waLinks('side-wa') +
      '<div class="tiny" style="color:#7d97b0;margin-top:8px">' + esc(P.DB.company.name) + '</div></div>';
    document.getElementById('sidebar').innerHTML = html;
  }

  function renderTopbar() {
    var t = TITLES[P.ST.route] || ['الفاتورة الإلكترونية', ''];
    var html = '<button class="tb-icon hamburger" onclick="App.toggleDrawer()">' + ic('menu') + '</button>';
    html += '<div><div class="tb-title">' + t[0] + '</div><div class="tb-sub">' + t[1] + '</div></div><div class="tb-spacer"></div>';
    html += '<div class="tb-search">' + ic('search') + '<input placeholder="بحث: فاتورة، عميل، صنف..." onkeydown="if(event.key===\'Enter\')App.quickSearch(this.value)"></div>';
    html += (window.LIC ? LIC.chipHtml() : '');
    html += '<div class="tb-brand" title="برمجة مهندس / هاني بكر"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b>' + waLinks() + '</div></div>';
    if (window.PWA && PWA.available()) html += '<button class="tb-icon tb-install" title="تسطيب البرنامج على الجهاز" onclick="PWA.install()">' + ic('download') + '</button>';
    html += '<button class="tb-icon" title="إعادة ضبط البيانات التجريبية" onclick="App.confirmReset()">' + ic('refresh') + '</button>';
    html += '<div class="user-chip" onclick="App.go(\'settings\')"><div class="avatar">' + esc(P.ST.user.charAt(0)) + '</div><div><b>' + esc(P.ST.user) + '</b><span>' + esc(P.ST.role) + '</span></div></div>';
    document.getElementById('topbar').innerHTML = html;
  }

  function render() {
    if (!P.DB) return;
    var fn = P.views[P.ST.route] || P.views.dashboard;
    renderSidebar(); renderTopbar();
    var v = document.getElementById('view');
    try { v.innerHTML = fn(); } catch (e) {
      v.innerHTML = '<div class="notice warn">' + ic('alert') + '<div>حصل خطأ في عرض الشاشة: ' + esc(e.message) + '</div></div>';
      if (window.console) console.error(e);
    }
    var sb = document.getElementById('sidebar'); if (sb) sb.classList.remove('open');
    var dm = document.getElementById('drawerMask'); if (dm) dm.classList.remove('show');
  }
  P.render = render;

  function go(route, args) {
    P.ST.route = route;
    if (args) { for (var k in args) P.ST.args[k] = args[k]; }
    try { location.hash = route + (args && args.id ? '/' + encodeURIComponent(args.id) : ''); } catch (e) { }
    render();
  }
  P.go = go;

  function routeFromHash() {
    var h = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (!h) return;
    var parts = h.split('/');
    var r = parts[0];
    if (r && (P.views[r] || TITLES[r])) {
      P.ST.route = r;
      if (parts[1]) P.ST.args.id = decodeURIComponent(parts[1]);
    }
  }
  P.routeFromHash = routeFromHash;

  /* ---------- مكوّنات مشتركة ---------- */
  function kpi(o) {
    return '<div class="kpi ' + (o.color || '') + '"><div class="lbl">' + (o.icon ? ic(o.icon) : '') + o.label + '</div><div class="val num">' + o.value + '</div><div class="foot">' + (o.sub || '') + '</div></div>';
  }
  P.kpi = kpi;
  function card(title, body, tools, cls) {
    return '<div class="card ' + (cls || '') + '">' + (title ? '<div class="card-head"><h3>' + title + '</h3>' + (tools ? '<div class="tools">' + tools + '</div>' : '') + '</div>' : '') + body + '</div>';
  }
  P.card = card;
  function chip(text, kind) { return '<span class="chip chip-' + (kind || 'gray') + '">' + text + '</span>'; }
  P.chip = chip;
  function empty(msg) { return '<div class="empty">' + ic('doc') + '<div>' + msg + '</div></div>'; }
  P.empty = empty;
  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + title + '</h1><p>' + sub + '</p></div>' + (actions ? '<div class="page-actions">' + actions + '</div>' : '') + '</div>';
  }
  P.pageHead = pageHead;
  function pager(total, page, per, fnName) {
    var pages = Math.max(1, Math.ceil(total / per));
    if (pages <= 1) return '<div class="pager"><span>' + total + ' سجل</span></div>';
    var html = '<div class="pager"><span>صفحة ' + page + ' من ' + pages + ' — ' + total + ' سجل</span><div class="pg">';
    html += '<button ' + (page <= 1 ? 'disabled' : '') + ' onclick="App.' + fnName + '(' + (page - 1) + ')">›</button>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && Math.abs(i - page) > 2 && i !== 1 && i !== pages) { if (Math.abs(i - page) === 3) html += '<button disabled>…</button>'; continue; }
      html += '<button class="' + (i === page ? 'on' : '') + '" onclick="App.' + fnName + '(' + i + ')">' + i + '</button>';
    }
    html += '<button ' + (page >= pages ? 'disabled' : '') + ' onclick="App.' + fnName + '(' + (page + 1) + ')">‹</button></div></div>';
    return html;
  }
  P.pager = pager;
  function setPage(key, p) { P.ST.page[key] = p; render(); }
  P.setPage = setPage;

  function repHead(title, sub) {
    var c = P.DB.company;
    return '<div class="print-head"><b>' + esc(c.name) + '</b><span>س.ت ' + ltr(c.cr) + ' · ض.ر ' + ltr(c.taxId) + '</span><div class="ph-meta">' + esc(title) + '<br>' + esc(sub || '') + '<br>' + dAr(nowISO()) + '</div></div>' +
      '<div class="rep-head"><div class="rep-logo">ف</div><div class="rep-co"><b>' + esc(c.name) + '</b><div>' + esc(c.activity) + '</div><div>' + esc(c.address) + ' · ' + esc(c.phone) + '</div><div>س.ت ' + ltr(c.cr) + ' · رقم التسجيل الضريبي ' + ltr(c.taxId) + '</div></div>' +
      '<div class="rep-title"><b>' + esc(title) + '</b><span>' + esc(sub || '') + '</span></div></div>';
  }
  P.repHead = repHead;

  function csvDownload(name, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  P.csvDownload = csvDownload;

  /* ---------- App (أزرار الواجهة) ---------- */
  var App = {};
  App.go = go;
  App.render = render;
  App.toggleDrawer = function () {
    var sb = document.getElementById('sidebar'), dm = document.getElementById('drawerMask');
    sb.classList.toggle('open'); dm.classList.toggle('show');
  };
  App.closeModal = closeModal;
  App.doConfirm = function () { var f = P._ok; closeModal(); if (f) f(); };
  App.toast = toast;
  App.confirmReset = function () {
    confirmModal('إرجاع البيانات التجريبية', 'كل التعديلات اللي عملتها هتتشال وترجع بيانات المنشأة التجريبية. تحب تكمل؟', function () { resetDemo(); });
  };
  App.printDoc = function () { window.print(); };
  App.printInvoice = function () {
    document.body.classList.add('printing-invoice');
    window.print();
    setTimeout(function () { document.body.classList.remove('printing-invoice'); }, 900);
  };
  App.exportJSON = function () {
    var blob = new Blob([JSON.stringify(P.DB, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'einvoice-backup-' + nowISO() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('تم تصدير نسخة احتياطية', 'ok');
  };
  App.importJSON = function (input) {
    var f = input.files && input.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result);
        if (!d.invoices || !d.customers) throw new Error('ملف غير صالح');
        P.DB = d; persist(); toast('تم استيراد النسخة الاحتياطية', 'ok'); render();
      } catch (e) { toast('الملف مش نسخة احتياطية صالحة', 'err'); }
    };
    rd.readAsText(f);
  };
  App.quickSearch = function (q) {
    q = (q || '').trim(); if (!q) return;
    var inv = P.DB.invoices.filter(function (i) { return String(i.no).indexOf(q) > -1 || partyName(i.partyId).indexOf(q) > -1; })[0];
    if (inv) { go('invoice', { id: inv.id }); return; }
    var p = P.DB.customers.filter(function (x) { return x.name.indexOf(q) > -1; })[0];
    if (p) { P.ST.args.id = p.id; go('customers'); return; }
    var it = P.DB.items.filter(function (x) { return x.name.indexOf(q) > -1 || String(x.code).indexOf(q) > -1; })[0];
    if (it) { go('items'); return; }
    toast('مفيش نتيجة للبحث ده', 'err');
  };
  App.trialHelp = function () {
    var s = window.LIC ? LIC.info() : null;
    var body = '<div class="grid g-3 mb">' +
      '<div class="kpi"><div class="lbl">نوع النسخة</div><div class="val" style="font-size:15px">' + (s && s.mode === 'lic' ? 'مفعّلة' : 'تجريبية') + '</div></div>' +
      '<div class="kpi"><div class="lbl">المتبقي</div><div class="val" style="font-size:15px">' + (s ? s.days + ' يوم' : '—') + '</div></div>' +
      '<div class="kpi"><div class="lbl">رقم الجهاز</div><div class="val" style="font-size:13px;direction:ltr">' + (window.LIC ? LIC.deviceFp().slice(0, 12).toUpperCase() : '—') + '</div></div></div>' +
      '<div class="notice">' + ic('alert') + '<div>النسخة التجريبية 7 أيام من أول تشغيل على الجهاز. بعدها بيقفل البرنامج لحد ما تدخل كود التفعيل، وبياناتك كلها بتفضل موجودة.</div></div>';
    modal('حالة الترخيص', body, '<button class="btn btn-pri" onclick="App.closeModal()">تمام</button>', 'narrow');
  };
  P.App = App;
  window.App = App;

  P.ICONS = ICONS;
  return P;
})();
