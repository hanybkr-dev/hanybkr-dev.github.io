/* ===== نظام إدارة المخازن — منطق التطبيق ===== */
(function () {
  'use strict';
  var LS_KEY = 'makhzan_v1';
  var DB = null, CACHE = {};
  var ST = { route: 'dashboard', args: [], user: 'هاني بكر', role: 'مدير المخازن', page: {}, filter: {}, draft: null };

  /* ---------- أدوات ---------- */
  function fmt(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function fmt2(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money(n) { return fmt(n) + ' <span class="cur">ج.م</span>'; }
  function compact(n) { n = Number(n) || 0; if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + ' مليون'; if (Math.abs(n) >= 1e4) return Math.round(n / 1000) + ' ألف'; return fmt(n); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n, l) { return String(n).padStart(l || 2, '0'); }
  function dAr(iso) { if (!iso) return '-'; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function nowISO() { return new Date().toISOString().slice(0, 10); }
  function monthKey(iso) { return String(iso).slice(0, 7); }
  function pl(n, one, two, few) { n = Math.abs(n); if (n === 1) return one; if (n === 2) return two; return (n >= 3 && n <= 10) ? few : one; }
  function sum(a, f) { var t = 0; for (var i = 0; i < a.length; i++) t += (f ? f(a[i]) : a[i]) || 0; return t; }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function cached(key, fn) { if (!(key in CACHE)) CACHE[key] = fn(); return CACHE[key]; }
  function item(id) { return byId(DB.items, id); }
  function wh(id) { return byId(DB.warehouses, id); }
  function sup(id) { return byId(DB.suppliers, id); }
  function snd() {
    if (!DB.settings) DB.settings = { sound: true, volume: 0.7 };
    if (DB.settings.sound === undefined) DB.settings.sound = true;
    if (DB.settings.volume === undefined) DB.settings.volume = 0.7;
    return DB.settings;
  }
  /* ---------- تسطيب البرنامج (PWA) ---------- */
  var INSTALL = { prompt: null };
  function isStandalone() {
    try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; }
  }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function installReady() { return !!INSTALL.prompt && !isStandalone(); }
  function toast(msg, kind) {
    var root = document.getElementById('toast-root');
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg><span>' + esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 300); }, 2600);
  }

  /* ---------- التخزين ---------- */
  function loadDB() {
    try { var raw = localStorage.getItem(LS_KEY); if (raw) DB = JSON.parse(raw); } catch (e) { DB = null; }
    if (!DB || !DB.items || !DB.receipts) { DB = window.MAKHZAN_SEED(); persist(); }
    ST.draft = DB.countDraft || null;
  }
  function persist() { try { localStorage.setItem(LS_KEY, JSON.stringify(DB)); } catch (e) { console.warn('storage full', e); } CACHE = {}; }
  function resetDemo() { DB = window.MAKHZAN_SEED(); persist(); ST.draft = null; toast('تم إرجاع البيانات التجريبية', 'ok'); render(); }

  /* مسح البيانات الوهمية: بيفضّي كل الحركات والأصناف والموردين، ويسيب الشركة والمخازن والإعدادات */
  function wipeDemo() {
    DB.items = []; DB.suppliers = [];
    DB.opening = []; DB.receipts = []; DB.issues = []; DB.transfers = []; DB.counts = [];
    CACHE = {}; ST.draft = null; ST.page = {};
    persist(); toast('البيانات الوهمية اتمسحت — البرنامج فاضي جاهز لبياناتك', 'ok'); render();
  }
  function delItem(id) {
    var it = item(id); if (!it) return;
    confirmBox('حذف صنف: ' + esc(it.name) + '<br>هيتشال من كل الأرصدة والأذون والتحويلات والجرد. متأكد؟', 'App.doDelItem(\'' + id + '\')');
  }
  function doDelItem(id) {
    DB.items = DB.items.filter(function (x) { return x.id !== id; });
    DB.opening = DB.opening.filter(function (x) { return x.itemId !== id; });
    ['receipts', 'issues', 'transfers', 'counts'].forEach(function (k) {
      DB[k].forEach(function (d) { d.items = (d.items || []).filter(function (l) { return l.itemId !== id; }); });
    });
    CACHE = {}; persist(); toast('الصنف اتحذف', 'ok'); render();
  }
  function delSupplier(id) {
    var sp = sup(id); if (!sp) return;
    confirmBox('حذف مورد: ' + esc(sp.name) + '<br>أذون الاستلام القديمة هتفضل موجودة في السجل. متأكد؟', 'App.doDelSupplier(\'' + id + '\')');
  }
  function doDelSupplier(id) {
    DB.suppliers = DB.suppliers.filter(function (x) { return x.id !== id; });
    CACHE = {}; persist(); toast('المورد اتحذف', 'ok'); render();
  }

  /* ---------- حسابات المخزون ---------- */
  function stockIndex() {
    return cached('idx', function () {
      var m = {};
      function add(w, i, n) { var k = w + '|' + i; m[k] = (m[k] || 0) + n; }
      DB.opening.forEach(function (o) { add(o.wh, o.itemId, o.qty); });
      DB.receipts.forEach(function (r) { r.items.forEach(function (l) { add(r.wh, l.itemId, l.qty); }); });
      DB.issues.forEach(function (r) { r.items.forEach(function (l) { add(r.wh, l.itemId, -l.qty); }); });
      DB.transfers.forEach(function (t) { t.items.forEach(function (l) { add(t.from, l.itemId, -l.qty); add(t.to, l.itemId, l.qty); }); });
      DB.counts.forEach(function (c) { c.items.forEach(function (l) { add(c.wh, l.itemId, (l.actual - l.book)); }); });
      return m;
    });
  }
  function qtyIn(w, i) { return stockIndex()[w + '|' + i] || 0; }
  function stockOf(i) { var m = stockIndex(), t = 0; DB.warehouses.forEach(function (w) { t += m[w.id + '|' + i] || 0; }); return t; }
  function itemValue(i) { var it = item(i); return it ? stockOf(i) * it.cost : 0; }
  function stockValue() { return cached('sv', function () { return sum(DB.items, function (it) { return itemValue(it.id); }); }); }
  function whValue(w) { return cached('wv' + w, function () { return sum(DB.items, function (it) { return qtyIn(w, it.id) * it.cost; }); }); }
  function whItems(w) { return DB.items.filter(function (it) { return qtyIn(w, it.id) > 0; }).length; }
  function stockUnits() { return cached('su', function () { return sum(DB.items, function (it) { return stockOf(it.id); }); }); }
  function lowStock() {
    return cached('low', function () {
      return DB.items.map(function (it) { return { it: it, qty: stockOf(it.id) }; })
        .filter(function (x) { return x.qty <= x.it.min; })
        .sort(function (a, b) { return (a.qty / Math.max(1, a.it.min)) - (b.qty / Math.max(1, b.it.min)); });
    });
  }
  function movements() {
    return cached('mv', function () {
      var out = [];
      DB.receipts.forEach(function (r) { r.items.forEach(function (l) { out.push({ date: r.date, no: r.no, kind: 'in', wh: r.wh, itemId: l.itemId, qty: l.qty, party: (sup(r.supplierId) || {}).name || '-', ref: r.id, note: r.note }); }); });
      DB.issues.forEach(function (r) { r.items.forEach(function (l) { out.push({ date: r.date, no: r.no, kind: 'out', wh: r.wh, itemId: l.itemId, qty: l.qty, party: r.to, ref: r.id, note: r.note }); }); });
      DB.transfers.forEach(function (t) { t.items.forEach(function (l) { out.push({ date: t.date, no: t.no, kind: 'tr', wh: t.from, itemId: l.itemId, qty: l.qty, party: (wh(t.to) || {}).name, ref: t.id, note: t.note }); }); });
      DB.counts.forEach(function (c) { c.items.forEach(function (l) { if (l.actual !== l.book) out.push({ date: c.date, no: c.no, kind: 'adj', wh: c.wh, itemId: l.itemId, qty: l.actual - l.book, party: 'جرد', ref: c.id, note: '' }); }); });
      out.sort(function (a, b) { return a.date === b.date ? (a.no < b.no ? 1 : -1) : (a.date < b.date ? 1 : -1); });
      return out;
    });
  }
  function inRange(d, from, to) { d = String(d).slice(0, 10); return (!from || d >= from) && (!to || d <= to); }
  function mvStats(from, to, w) {
    var mv = movements().filter(function (m) { return inRange(m.date, from, to) && (!w || m.wh === w); });
    var inQty = 0, inVal = 0, outQty = 0, outVal = 0, inDocs = {}, outDocs = {};
    mv.forEach(function (m) {
      var it = item(m.itemId) || { cost: 0 };
      if (m.kind === 'in' || m.kind === 'tr') { inQty += m.qty; inVal += m.qty * it.cost; inDocs[m.no] = 1; }
      if (m.kind === 'out' || m.kind === 'tr') { outQty += m.qty; outVal += m.qty * it.cost; outDocs[m.no] = 1; }
    });
    return { inQty: inQty, inVal: inVal, outQty: outQty, outVal: outVal, inDocs: Object.keys(inDocs).length, outDocs: Object.keys(outDocs).length };
  }
  function monthsBack(n) {
    var out = [], d = new Date();
    d.setDate(1);
    for (var i = n - 1; i >= 0; i--) {
      var x = new Date(d.getFullYear(), d.getMonth() - i, 1);
      out.push({ key: x.getFullYear() + '-' + pad(x.getMonth() + 1), label: x.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }), short: x.toLocaleDateString('ar-EG', { month: 'short' }) });
    }
    return out;
  }
  function monthEnd(key) { var p = key.split('-'); var d = new Date(+p[0], +p[1], 0); return key + '-' + pad(d.getDate()); }

  /* ---------- أيقونات ---------- */
  var ICONS = {
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
    tag: '<path d="M20.6 13.4 12 22l-9-9V4h9z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/>',
    wallet: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M16 15h2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7M21 3v6h-6"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
    arrow: '<path d="M9 18l6-6-6-6"/>',
    swap: '<path d="M7 16H3l4-4M17 8h4l-4 4"/><path d="M3 16h14M21 8H7"/>',
    scale: '<path d="M12 3v18M5 7h14"/><path d="M5 7 2 14h6zM19 7l-3 7h6z"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M17 7h4v4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    bellOff: '<path d="M18 8a6 6 0 0 0-9.3-5"/><path d="M6.3 6.3A6 6 0 0 0 6 8c0 7-3 8-3 8h14"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/><path d="M2 2l20 20"/>'
  };
  function ic(name, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>'; }
  var WA_PATH = 'M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99zm5.48-7.48c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.68-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z';
  function waIcon(cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 32 32" fill="#25D366" aria-hidden="true"><path d="' + WA_PATH + '"/></svg>'; }
  var WA_NUMBERS = [{ display: '0100 821 9417', link: '201008219417' }, { display: '0122 290 3071', link: '201222903071' }];
  function waLinks(cls) { return '<div class="wa-row ' + (cls || '') + '">' + WA_NUMBERS.map(function (n) { return '<a class="wa-link" href="https://wa.me/' + n.link + '" target="_blank" rel="noopener" title="واتساب ' + n.display + '">' + waIcon() + '<span>' + n.display + '</span></a>'; }).join('') + '</div>'; }

  /* ---------- القائمة ---------- */
  var NAV = [
    { g: 'الرئيسية', items: [{ k: 'dashboard', t: 'لوحة التحكم', i: 'grid' }] },
    { g: 'المخزون', items: [{ k: 'items', t: 'الأصناف', i: 'tag' }, { k: 'warehouses', t: 'المخازن', i: 'store' }, { k: 'alerts', t: 'تنبيهات النقص', i: 'alert' }] },
    { g: 'الحركات', items: [{ k: 'receipts', t: 'استلام (وارد)', i: 'download' }, { k: 'issues', t: 'صرف (منصرف)', i: 'arrow' }, { k: 'transfers', t: 'تحويل بين مخازن', i: 'swap' }, { k: 'counts', t: 'الجرد', i: 'scale' }] },
    { g: 'الإدارة', items: [{ k: 'suppliers', t: 'الموردين', i: 'users' }, { k: 'users', t: 'المستخدمين', i: 'shield' }, { k: 'reports', t: 'التقارير', i: 'chart' }, { k: 'settings', t: 'الإعدادات', i: 'cog' }] }
  ];
  var TITLES = {
    dashboard: ['لوحة التحكم', 'نظرة سريعة على المخزون والحركة'],
    items: ['الأصناف', 'أرصدة الأصناف وأسعارها وحدود الطلب'],
    warehouses: ['المخازن', 'أرصدة كل مخزن وقيمته'],
    warehouse: ['تفاصيل المخزن', 'أرصدة الأصناف داخل المخزن'],
    alerts: ['تنبيهات النقص', 'أصناف وصلت للحد الأدنى أو نفدت'],
    receipts: ['استلام (وارد)', 'أذون الاستلام من الموردين'],
    'receipt-new': ['استلام جديد', 'تسجيل وارد للمخزن'],
    issues: ['صرف (منصرف)', 'أذون الصرف للفروع والمناديب'],
    'issue-new': ['صرف جديد', 'تسجيل منصرف من المخزن'],
    transfers: ['تحويل بين المخازن', 'نقل أصناف بين المخازن'],
    'transfer-new': ['تحويل جديد', 'نقل أصناف من مخزن لمخزن'],
    counts: ['الجرد', 'جلسات الجرد وتسوياتها'],
    'count-new': ['جرد جديد', 'مطابقة الرصيد الفعلي بالدفتر'],
    suppliers: ['الموردين', 'الموردين وحجم التوريد'],
    reports: ['التقارير', 'تحليل الحركة والقيمة'],
    settings: ['الإعدادات', 'الصفارة وحدود النقص'],
    users: ['المستخدمين', 'الصلاحيات ودعوات الموظفين'],
    join: ['دعوة', 'دخول بدعوة']
  };

  function renderSidebar() {
    var low = lowStock().length;
    var html = '<div class="brand"><div class="brand-mark">' + esc(DB.company.short.charAt(0)) + '</div><div class="brand-txt"><b>' + esc(DB.company.short) + ' للتجارة</b><span>نظام إدارة المخازن</span></div></div>';
    NAV.forEach(function (grp) {
      html += '<div class="nav-group"><div class="nav-title">' + grp.g + '</div>';
      grp.items.forEach(function (it) {
        var on = ST.route === it.k || (it.k === 'warehouses' && ST.route === 'warehouse') ? ' active' : '';
        var badge = it.k === 'alerts' && low ? '<span class="badge">' + low + '</span>' : '';
        html += '<button class="nav-item' + on + '" onclick="App.go(\'' + it.k + '\')">' + ic(it.i) + '<span>' + it.t + '</span>' + badge + '</button>';
      });
      html += '</div>';
    });
    html += '<div class="sidebar-foot"><div class="brand-by"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b><span>تطبيقات وأنظمة إدارية</span></div></div>' + waLinks('side-wa') + '<div class="tiny" style="color:#7d97b0;margin-top:8px">نظام إدارة المخازن — نسخة تجريبية للعرض</div></div>';
    document.getElementById('sidebar').innerHTML = html;
  }
  function renderTopbar() {
    var t = TITLES[ST.route] || ['لوحة التحكم', ''];
    var html = '<button class="tb-icon hamburger" onclick="App.toggleDrawer()">' + ic('menu') + '</button>';
    html += '<div><div class="tb-title">' + t[0] + '</div><div class="tb-sub">' + t[1] + '</div></div><div class="tb-spacer"></div>';
    html += '<div class="tb-search">' + ic('search') + '<input placeholder="بحث سريع: صنف، إذن، مورد..." onkeydown="if(event.key===\'Enter\')App.quickSearch(this.value)"></div>';
    html += (window.LIC ? LIC.chipHtml() : '');
    html += '<div class="tb-brand" title="برمجة مهندس / هاني بكر"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b>' + waLinks() + '</div></div>';
    var lowN = lowStock().length;
    html += '<button class="tb-icon tb-alert' + (lowN ? ' has' : '') + '" title="تنبيهات المخزون" onclick="App.alertsMenu()">' + ic('bell') + (lowN ? '<span class="cnt">' + lowN + '</span>' : '') + '</button>';
    if (ST.route === 'alerts') html += '<button class="tb-icon" title="' + (snd().sound ? 'الصفارة شغالة — اضغط للكتم' : 'الصفارة مكتومة — اضغط للتشغيل') + '" onclick="App.toggleSound()">' + ic(snd().sound ? 'bell' : 'bellOff') + '</button>';
    if (installReady()) html += '<button class="tb-icon tb-install" title="تسطيب البرنامج على الجهاز" onclick="App.install()">' + ic('download') + '</button>';
    html += '<button class="tb-icon" title="إرجاع البيانات التجريبية" onclick="App.confirmReset()">' + ic('refresh') + '</button>';
    html += '<div class="user-chip" onclick="App.aboutUser()"><div class="avatar">' + esc(ST.user.charAt(0)) + '</div><div><b>' + esc(ST.user) + '</b><span>' + esc(ST.role) + '</span></div></div>';
    document.getElementById('topbar').innerHTML = html;
  }

  /* ---------- مكونات ---------- */
  function kpi(o) {
    return '<div class="kpi ' + (o.color || '') + '"><div class="lbl">' + (o.icon ? ic(o.icon) : '') + o.label + '</div><div class="val num">' + o.value + '</div><div class="foot">' + (o.trend && Math.abs(o.trend) <= 200 ? '<span class="trend ' + (o.trend > 0 ? 'up' : 'down') + '">' + (o.trend > 0 ? '+' : '') + o.trend + '%</span>' : '') + (o.sub || '') + '</div></div>';
  }
  function card(title, body, tools, cls) {
    return '<div class="card ' + (cls || '') + '"><div class="card-head"><h3>' + title + '</h3>' + (tools ? '<div class="tools">' + tools + '</div>' : '') + '</div>' + body + '</div>';
  }
  function chip(text, kind) { return '<span class="chip chip-' + (kind || 'gray') + '">' + text + '</span>'; }
  function empty(msg) { return '<div class="empty">' + ic('box') + '<div>' + msg + '</div></div>'; }
  function pager(total, page, per, fn) {
    var pages = Math.max(1, Math.ceil(total / per));
    if (pages <= 1) return '<div class="pager"><span>' + total + ' سجل</span></div>';
    var html = '<div class="pager"><span>عرض ' + ((page - 1) * per + 1) + ' - ' + Math.min(total, page * per) + ' من ' + total + '</span><div class="pg">';
    html += '<button ' + (page <= 1 ? 'disabled' : '') + ' onclick="' + fn + '(' + (page - 1) + ')">›</button>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && Math.abs(i - page) > 2 && i !== 1 && i !== pages) { if (Math.abs(i - page) === 3) html += '<button disabled>…</button>'; continue; }
      html += '<button class="' + (i === page ? 'on' : '') + '" onclick="' + fn + '(' + i + ')">' + i + '</button>';
    }
    html += '<button ' + (page >= pages ? 'disabled' : '') + ' onclick="' + fn + '(' + (page + 1) + ')">‹</button></div></div>';
    return html;
  }
  function pageOf(list, key, per) { per = per || 15; var p = ST.page[key] || 1; return { rows: list.slice((p - 1) * per, p * per), page: p, per: per, total: list.length }; }
  function kindChip(k) {
    return k === 'in' ? chip('وارد', 'green') : k === 'out' ? chip('منصرف', 'red') : k === 'tr' ? chip('تحويل', 'blue') : chip('تسوية جرد', 'amber');
  }
  function stateChip(itId) {
    var it = item(itId), q = stockOf(itId);
    if (q <= 0) return chip('نفد', 'red');
    if (q <= it.min) return chip('تحت الحد', 'amber');
    if (q <= it.min * 1.4) return chip('قريب من الحد', 'gold');
    return chip('متاح', 'green');
  }

  /* ---------- لوحة التحكم ---------- */
  function monthShift(key, n) { var p = key.split('-'); var d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function deadStock() {
    return cached('dead', function () {
      var last = {};
      movements().forEach(function (m) { if (!last[m.itemId] || m.date > last[m.itemId]) last[m.itemId] = m.date; });
      var lim = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
      return DB.items.filter(function (it) { return stockOf(it.id) > 0 && (!last[it.id] || last[it.id] < lim); });
    });
  }
  function viewDashboard() {
    var cur = monthKey(nowISO());
    var prev = monthShift(cur, -1);
    var s1 = mvStats(cur + '-01', monthEnd(cur));
    var s0 = mvStats(prev + '-01', monthEnd(prev));
    var today = mvStats(nowISO(), nowISO());
    var trend = function (a, b) { if (!b) return 0; var t = Math.round(((a - b) / b) * 100); return Math.max(-999, Math.min(999, t)); };
    var low = lowStock();
    var html = '<div class="page-head"><div><h1>أهلاً ' + esc(ST.user.split(' ')[0]) + '</h1><p>ملخص مخزون ' + esc(DB.company.name) + ' — ' + new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '</p></div><div class="page-actions"><button class="btn" onclick="App.go(\'reports\')">' + ic('chart') + ' التقارير</button><button class="btn btn-pri" onclick="App.go(\'receipt-new\')">' + ic('plus') + ' استلام جديد</button></div></div>';

    html += '<div class="grid g-4">';
    html += kpi({ label: 'قيمة المخزون', value: money(stockValue()), sub: fmt(stockUnits()) + ' وحدة في ' + DB.warehouses.length + ' مخازن', icon: 'box', color: 'k-gold' });
    html += kpi({ label: 'عدد الأصناف', value: fmt(DB.items.length), sub: DB.categories.length + ' فئات · ' + DB.suppliers.length + ' موردين', icon: 'tag' });
    html += kpi({ label: 'أصناف تحت الحد الأدنى', value: fmt(low.length), sub: low.filter(function (x) { return x.qty <= 0; }).length + ' صنف نفد تماماً', icon: 'alert', color: low.length ? 'k-red' : 'k-green' });
    html += kpi({ label: 'وارد الشهر', value: money(s1.inVal), trend: trend(s1.inVal, s0.inVal), sub: s1.inDocs + ' ' + pl(s1.inDocs, 'إذن استلام', 'إذنان', 'أذون استلام'), icon: 'download', color: 'k-green' });
    html += '</div>';

    html += '<div class="grid g-4 mt">';
    html += kpi({ label: 'منصرف الشهر', value: money(s1.outVal), trend: trend(s1.outVal, s0.outVal), sub: s1.outDocs + ' ' + pl(s1.outDocs, 'إذن صرف', 'إذنان', 'أذون صرف'), icon: 'arrow', color: 'k-red' });
    html += kpi({ label: 'حركة اليوم', value: fmt(today.inQty) + ' / ' + fmt(today.outQty), sub: 'وارد / منصرف بالوحدة', icon: 'refresh' });
    html += kpi({ label: 'مخزون راكد', value: fmt(deadStock().length), sub: 'صنف بدون حركة ٣٠ يوم', icon: 'box', color: 'k-amber' });
    var supMonth = {};
    DB.receipts.forEach(function (r) { if (monthKey(r.date) === cur) supMonth[r.supplierId] = (supMonth[r.supplierId] || 0) + r.total; });
    var topSupId = Object.keys(supMonth).sort(function (a, b) { return supMonth[b] - supMonth[a]; })[0];
    html += kpi({ label: 'أكبر مورد الشهر', value: '<span style="font-size:15px">' + esc(topSupId ? (sup(topSupId) || {}).name : '—') + '</span>', sub: topSupId ? money(supMonth[topSupId]) : 'لا توريد هذا الشهر', icon: 'users', color: 'k-gold' });
    html += '</div>';

    /* رسم الوارد والمنصرف */
    var months = monthsBack(6);
    var series = months.map(function (m) { var s = mvStats(m.key + '-01', monthEnd(m.key)); return { label: m.short, inVal: s.inVal, outVal: s.outVal }; });
    var mx = Math.max.apply(null, series.map(function (x) { return Math.max(x.inVal, x.outVal); })) || 1;
    var chart = '<div class="card-body"><div class="legend mb"><span><i style="background:#12558f"></i>وارد</span><span><i style="background:#c79a3e"></i>منصرف</span></div><div class="bars">';
    series.forEach(function (x) {
      chart += '<div class="col"><div class="pair"><div class="bar" style="height:' + Math.max(3, (x.inVal / mx) * 100) + '%"><span>' + (x.inVal ? Math.round(x.inVal / 1000) + 'ك' : '') + '</span></div><div class="bar alt" style="height:' + Math.max(3, (x.outVal / mx) * 100) + '%"><span>' + (x.outVal ? Math.round(x.outVal / 1000) + 'ك' : '') + '</span></div></div><div class="cap">' + esc(x.label) + '</div></div>';
    });
    chart += '</div></div>';

    /* دونات المخازن */
    var wVals = DB.warehouses.map(function (w) { return { name: w.name, v: whValue(w.id) }; });
    var totalW = sum(wVals, function (x) { return x.v; }) || 1;
    var colors = ['#12558f', '#0f9d6b', '#c79a3e'];
    var acc = 0, stops = [];
    wVals.forEach(function (x, i) { var st = acc / totalW * 100; acc += x.v; stops.push(colors[i % 3] + ' ' + st + '% ' + (acc / totalW * 100) + '%'); });
    var donut = '<div class="card-body"><div class="donut-wrap"><div class="donut" style="background:conic-gradient(' + stops.join(',') + ')"><div class="donut-c"><b>' + compact(totalW) + '</b><span>جنيه قيمة مخزون</span></div></div><div style="flex:1;min-width:150px">';
    wVals.forEach(function (x, i) {
      donut += '<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:9px"><i style="width:9px;height:9px;border-radius:3px;background:' + colors[i % 3] + '"></i><span>' + esc(x.name) + '</span><b style="margin-inline-start:auto">' + Math.round(x.v / totalW * 100) + '%</b></div>';
    });
    donut += '</div></div></div>';

    html += '<div class="grid g-2-1 mt">' + card('الوارد والمنصرف — آخر ٦ شهور', chart) + card('توزيع قيمة المخزون على المخازن', donut) + '</div>';

    /* تنبيهات النقص */
    var lowTop = low.slice(0, 6);
    var lowBody = lowTop.length ? '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">المتاح</th><th class="t-center">الحد الأدنى</th><th class="t-center">المطلوب طلبه</th><th></th></tr></thead><tbody>' + lowTop.map(function (x) {
      var need = Math.max(x.it.min * 2 - x.qty, 0);
      return '<tr><td class="strong">' + esc(x.it.name) + '<div class="tiny muted">' + esc(x.it.sku) + ' · ' + esc(x.it.cat) + '</div></td><td class="t-center">' + (x.qty <= 0 ? chip('نفد', 'red') : chip(fmt(x.qty) + ' ' + x.it.unit, 'amber')) + '</td><td class="t-center num">' + fmt(x.it.min) + '</td><td class="t-center num">' + fmt(need) + '</td><td><button class="btn btn-sm" onclick="App.go(\'receipt-new\')">تزويد</button></td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="card-body">' + chip('كل الأصناف فوق الحد الأدنى', 'green') + '</div>';

    /* آخر الحركات */
    var lastMv = movements().slice(0, 8);
    var mvBody = '<div class="table-wrap"><table class="tb"><thead><tr><th>الإذن</th><th>النوع</th><th>الصنف</th><th class="t-center">الكمية</th><th>المخزن</th><th class="t-center">التاريخ</th></tr></thead><tbody>' + lastMv.map(function (m) {
      var it = item(m.itemId) || { name: '-', unit: '' };
      return '<tr><td class="strong mono">' + esc(m.no) + '</td><td>' + kindChip(m.kind) + '</td><td>' + esc(it.name) + '</td><td class="t-center num ' + (m.kind === 'out' ? 'out-qty' : 'in-qty') + '">' + (m.kind === 'out' ? '-' : '+') + fmt(m.qty) + '</td><td class="small">' + esc((wh(m.wh) || {}).name) + '</td><td class="t-center num">' + dAr(m.date) + '</td></tr>';
    }).join('') + '</tbody></table></div>';

    html += '<div class="grid g-1-2 mt">' + card('تنبيهات نقص المخزون', lowBody, '<button class="btn btn-sm" onclick="App.go(\'alerts\')">الكل</button>') + card('آخر الحركات', mvBody, '<button class="btn btn-sm" onclick="App.go(\'receipts\')">الأذون</button>') + '</div>';

    /* أعلى الأصناف قيمة + حركة الفئات */
    var top = DB.items.map(function (it) { return { it: it, v: itemValue(it.id) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6);
    var mxr = top.length ? top[0].v : 1;
    var topBody = '<div class="card-body hbar">' + top.map(function (t) {
      return '<div class="row"><span title="' + esc(t.it.name) + '">' + esc(t.it.name.length > 18 ? t.it.name.slice(0, 17) + '…' : t.it.name) + '</span><div class="track"><div class="fill" style="width:' + Math.round(t.v / mxr * 100) + '%"></div></div><span class="val">' + compact(t.v) + '</span></div>';
    }).join('') + '</div>';

    var cats = DB.categories.map(function (c) {
      var its = DB.items.filter(function (it) { return it.cat === c; });
      return { name: c, items: its.length, val: sum(its, function (it) { return itemValue(it.id); }), low: low.filter(function (x) { return x.it.cat === c; }).length };
    }).sort(function (a, b) { return b.val - a.val; });
    var catBody = '<div class="table-wrap"><table class="tb"><thead><tr><th>الفئة</th><th class="t-center">أصناف</th><th class="t-left">قيمة المخزون</th><th class="t-center">تحت الحد</th></tr></thead><tbody>' + cats.map(function (c) {
      return '<tr><td class="strong">' + esc(c.name) + '</td><td class="t-center num">' + c.items + '</td><td class="t-left num strong">' + money(c.val) + '</td><td class="t-center">' + (c.low ? chip(c.low + ' صنف', 'amber') : chip('—', 'gray')) + '</td></tr>';
    }).join('') + '</tbody></table></div>';

    html += '<div class="grid g-2 mt">' + card('أعلى ٦ أصناف بقيمة المخزون', topBody) + card('المخزون حسب الفئة', catBody) + '</div>';
    return html;
  }

  /* ---------- الأصناف ---------- */
  function viewItems() {
    var f = ST.filter.items || (ST.filter.items = { q: '', cat: '', state: '' });
    var list = DB.items.filter(function (it) {
      var q = stockOf(it.id);
      var okQ = !f.q || (it.name + ' ' + it.sku + ' ' + it.cat).toLowerCase().indexOf(f.q.toLowerCase()) > -1;
      var okC = !f.cat || it.cat === f.cat;
      var okS = !f.state || (f.state === 'low' ? q <= it.min : f.state === 'ok' ? q > it.min : q <= 0);
      return okQ && okC && okS;
    });
    var pg = pageOf(list, 'items', 12);
    var totalVal = sum(list, function (it) { return itemValue(it.id); });
    var html = '<div class="page-head"><div><h1>الأصناف</h1><p>' + list.length + ' صنف · قيمة ' + money(totalVal) + ' · ' + fmt(sum(list, function (it) { return stockOf(it.id); })) + ' وحدة</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'items\')">' + ic('download') + ' تصدير Excel</button><button class="btn btn-pri" onclick="App.addItem()">' + ic('plus') + ' صنف جديد</button></div></div>';
    html += '<div class="card"><div class="toolbar"><div class="field" style="min-width:220px"><label>بحث</label><input value="' + esc(f.q) + '" placeholder="اسم الصنف أو الكود" oninput="App.filt(\'items\',\'q\',this.value)"></div><div class="field"><label>الفئة</label><select onchange="App.filt(\'items\',\'cat\',this.value)"><option value="">كل الفئات</option>' + DB.categories.map(function (c) { return '<option' + (f.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div><div class="field"><label>الحالة</label><select onchange="App.filt(\'items\',\'state\',this.value)"><option value="">الكل</option><option value="low"' + (f.state === 'low' ? ' selected' : '') + '>تحت الحد</option><option value="ok"' + (f.state === 'ok' ? ' selected' : '') + '>متاح</option><option value="zero"' + (f.state === 'zero' ? ' selected' : '') + '>نفد</option></select></div></div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="hide-sm">الفئة</th><th class="t-center hide-sm">الوحدة</th><th class="t-center">الرصيد</th><th class="t-center">الحد الأدنى</th><th class="t-left">سعر الشراء</th><th class="t-left hide-sm">سعر البيع</th><th class="t-left hide-sm">قيمة المخزون</th><th class="t-center">الحالة</th><th class="t-center">حذف</th></tr></thead><tbody>';
    if (!pg.rows.length) html += '<tr><td colspan="10">' + empty('لا توجد أصناف مطابقة') + '</td></tr>';
    pg.rows.forEach(function (it) {
      var q = stockOf(it.id);
      html += '<tr class="clickable" onclick="App.itemCard(\'' + it.id + '\')"><td class="strong">' + esc(it.name) + '<div class="tiny muted mono">' + esc(it.sku) + '</div></td><td class="small hide-sm">' + esc(it.cat) + '</td><td class="t-center small hide-sm">' + esc(it.unit) + '</td><td class="t-center num strong">' + fmt(q) + '</td><td class="t-center num muted">' + fmt(it.min) + '</td><td class="t-left num">' + fmt(it.cost) + '</td><td class="t-left num hide-sm">' + fmt(it.price) + '</td><td class="t-left num strong hide-sm">' + fmt(q * it.cost) + '</td><td class="t-center">' + stateChip(it.id) + '</td><td class="t-center"><button class="tb-icon" title="حذف الصنف" onclick="event.stopPropagation();App.delItem(\'' + it.id + '\')">✕</button></td></tr>';
    });
    html += '</tbody></table></div>' + pager(pg.total, pg.page, pg.per, 'App.pgItems') + '</div>';
    return html;
  }

  /* ---------- المخازن ---------- */
  function viewWarehouses() {
    var html = '<div class="page-head"><div><h1>المخازن</h1><p>' + DB.warehouses.length + ' مخازن · إجمالي ' + money(stockValue()) + '</p></div><div class="page-actions"><button class="btn" onclick="App.go(\'transfer-new\')">' + ic('swap') + ' تحويل بين مخازن</button><button class="btn btn-pri" onclick="App.go(\'count-new\')">' + ic('scale') + ' جرد جديد</button></div></div>';
    html += '<div class="grid g-3">';
    DB.warehouses.forEach(function (w) {
      var m = mvStats('2000-01-01', '2100-01-01', w.id);
      html += '<div class="card"><div class="card-head"><h3>' + esc(w.name) + '</h3><div class="tools">' + chip(w.id, 'blue') + '</div></div><div class="card-body">' +
        '<div style="display:flex;align-items:center;gap:11px;margin-bottom:12px"><div class="avatar" style="width:40px;height:40px;font-size:14px">' + esc(w.keeper.charAt(0)) + '</div><div><b style="font-size:13px">' + esc(w.keeper) + '</b><div class="tiny muted">أمين المخزن</div></div></div>' +
        '<div class="dl"><dt>قيمة المخزون</dt><dd class="num">' + money(whValue(w.id)) + '</dd><dt>عدد الأصناف</dt><dd class="num">' + whItems(w.id) + ' من ' + DB.items.length + '</dd><dt>وارد (٣ شهور)</dt><dd class="num in-qty">' + fmt(m.inQty) + ' وحدة</dd><dt>منصرف (٣ شهور)</dt><dd class="num out-qty">' + fmt(m.outQty) + ' وحدة</dd><dt>العنوان</dt><dd class="small">' + esc(w.addr) + '</dd></div>' +
        '<button class="btn btn-pri" style="width:100%;justify-content:center;margin-top:14px" onclick="App.go(\'warehouse\',\'' + w.id + '\')">فتح المخزن ' + ic('arrow') + '</button></div></div>';
    });
    html += '</div>';
    return html;
  }
  function viewWarehouse(id) {
    var w = wh(id); if (!w) return empty('المخزن غير موجود');
    var list = DB.items.map(function (it) { return { it: it, q: qtyIn(id, it.id) }; }).filter(function (x) { return x.q > 0; }).sort(function (a, b) { return b.q * b.it.cost - a.q * a.it.cost; });
    var pg = pageOf(list, 'wh' + id, 12);
    var html = '<div class="page-head"><div><h1>' + esc(w.name) + '</h1><p>أمين المخزن: ' + esc(w.keeper) + ' · ' + list.length + ' صنف · قيمة ' + money(whValue(id)) + '</p></div><div class="page-actions"><button class="btn" onclick="App.go(\'warehouses\')">' + ic('arrow') + ' كل المخازن</button><button class="btn btn-pri" onclick="App.go(\'issue-new\')">' + ic('plus') + ' صرف من المخزن</button></div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th>الفئة</th><th class="t-center">الرصيد هنا</th><th class="t-center">الرصيد الكلي</th><th class="t-left">القيمة</th><th class="t-center">الحالة</th></tr></thead><tbody>';
    if (!pg.rows.length) html += '<tr><td colspan="6">' + empty('لا يوجد رصيد في هذا المخزن') + '</td></tr>';
    pg.rows.forEach(function (x) {
      html += '<tr><td class="strong">' + esc(x.it.name) + '<div class="tiny muted mono">' + esc(x.it.sku) + '</div></td><td class="small">' + esc(x.it.cat) + '</td><td class="t-center num strong">' + fmt(x.q) + '</td><td class="t-center num muted">' + fmt(stockOf(x.it.id)) + '</td><td class="t-left num">' + fmt(x.q * x.it.cost) + '</td><td class="t-center">' + stateChip(x.it.id) + '</td></tr>';
    });
    html += '</tbody></table></div>' + pager(pg.total, pg.page, pg.per, 'App.pgWh') + '</div>';
    return html;
  }

  /* ---------- تنبيهات النقص ---------- */
  function viewAlerts() {
    var low = lowStock();
    var out = low.filter(function (x) { return x.qty <= 0; });
    var totalNeed = sum(low, function (x) { return Math.max(x.it.min * 2 - x.qty, 0) * x.it.cost; });
    var html = '<div class="page-head"><div><h1>تنبيهات النقص</h1><p>' + low.length + ' صنف تحت الحد الأدنى · ' + out.length + ' نفد · قيمة التزويد المقترح ' + money(totalNeed) + '</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'alerts\')">' + ic('download') + ' تصدير</button><button class="btn btn-pri" onclick="App.go(\'receipt-new\')">' + ic('plus') + ' إذن تزويد</button></div></div>';
    if (!low.length) { html += '<div class="card"><div class="card-body">' + chip('مفيش أصناف تحت الحد الأدنى', 'green') + '</div></div>'; return html; }
    html += '<div class="grid g-3 mb">' + kpi({ label: 'أصناف نفدت', value: fmt(out.length), sub: 'رصيدها صفر في كل المخازن', icon: 'alert', color: 'k-red' }) + kpi({ label: 'تحت الحد الأدنى', value: fmt(low.length - out.length), sub: 'محتاجة تزويد قريب', icon: 'bell', color: 'k-amber' }) + kpi({ label: 'قيمة التزويد المقترح', value: money(totalNeed), sub: 'لتغطية ضعف الحد الأدنى', icon: 'wallet', color: 'k-gold' }) + '</div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th>الفئة</th><th class="t-center">الرصيد</th><th class="t-center">الحد الأدنى</th><th class="t-center">الكمية المقترحة</th><th class="t-left">قيمة التزويد</th><th>المخزن الأقل</th></tr></thead><tbody>';
    low.forEach(function (x) {
      var need = Math.max(x.it.min * 2 - x.qty, 0);
      var minWh = DB.warehouses.map(function (w) { return { w: w, q: qtyIn(w.id, x.it.id) }; }).sort(function (a, b) { return a.q - b.q; })[0];
      html += '<tr><td class="strong">' + esc(x.it.name) + '<div class="tiny muted mono">' + esc(x.it.sku) + ' · ' + esc(x.it.unit) + '</div></td><td class="small">' + esc(x.it.cat) + '</td><td class="t-center">' + (x.qty <= 0 ? chip('نفد', 'red') : '<b class="num">' + fmt(x.qty) + '</b>') + '</td><td class="t-center num">' + fmt(x.it.min) + '</td><td class="t-center num strong">' + fmt(need) + '</td><td class="t-left num">' + money(need * x.it.cost) + '</td><td class="small">' + esc(minWh.w.name) + ' <span class="muted">(' + fmt(minWh.q) + ')</span></td></tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  /* ---------- الموردين ---------- */
  function viewSuppliers() {
    var rows = DB.suppliers.map(function (s) {
      var rs = DB.receipts.filter(function (r) { return r.supplierId === s.id; });
      var last = rs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
      var itemsSet = {};
      rs.forEach(function (r) { r.items.forEach(function (l) { itemsSet[l.itemId] = 1; }); });
      return { s: s, docs: rs.length, total: sum(rs, function (r) { return r.total; }), items: Object.keys(itemsSet).length, last: last ? last.date : '' };
    }).sort(function (a, b) { return b.total - a.total; });
    var html = '<div class="page-head"><div><h1>الموردين</h1><p>' + rows.length + ' مورد · إجمالي التوريد ' + money(sum(rows, function (r) { return r.total; })) + '</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'suppliers\')">' + ic('download') + ' تصدير</button><button class="btn btn-pri" onclick="App.addSupplier()">' + ic('plus') + ' مورد جديد</button></div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>المورد</th><th>المسؤول</th><th class="t-center">الموبايل</th><th class="t-center">أذون الاستلام</th><th class="t-center">أصناف</th><th class="t-left">إجمالي التوريد</th><th class="t-center">آخر توريد</th><th class="t-center">حذف</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr><td class="strong">' + esc(r.s.name) + '<div class="tiny muted">' + esc(r.s.addr) + '</div></td><td class="small">' + esc(r.s.contact) + '</td><td class="t-center mono small">' + esc(r.s.phone) + '</td><td class="t-center num">' + r.docs + '</td><td class="t-center num">' + r.items + '</td><td class="t-left num strong">' + money(r.total) + '</td><td class="t-center num small">' + (r.last ? dAr(r.last) : '—') + '</td><td class="t-center"><button class="tb-icon" title="حذف المورد" onclick="App.delSupplier(\'' + r.s.id + '\')">✕</button></td></tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }

  /* ---------- استلام (وارد) ---------- */
  function viewReceipts() {
    var f = ST.filter.receipts || (ST.filter.receipts = { q: '', sup: '', w: '' });
    var list = DB.receipts.filter(function (r) {
      var okQ = !f.q || (r.no + ' ' + ((sup(r.supplierId) || {}).name || '')).toLowerCase().indexOf(f.q.toLowerCase()) > -1;
      return okQ && (!f.sup || r.supplierId === f.sup) && (!f.w || r.wh === f.w);
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var pg = pageOf(list, 'receipts', 12);
    var html = '<div class="page-head"><div><h1>أذون الاستلام</h1><p>' + list.length + ' إذن · إجمالي ' + money(sum(list, function (r) { return r.total; })) + '</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'receipts\')">' + ic('download') + ' تصدير Excel</button><button class="btn btn-pri" onclick="App.go(\'receipt-new\')">' + ic('plus') + ' إذن استلام جديد</button></div></div>';
    html += '<div class="card"><div class="toolbar"><div class="field" style="min-width:200px"><label>بحث</label><input value="' + esc(f.q) + '" placeholder="رقم الإذن أو المورد" oninput="App.filt(\'receipts\',\'q\',this.value)"></div><div class="field"><label>المورد</label><select onchange="App.filt(\'receipts\',\'sup\',this.value)"><option value="">كل الموردين</option>' + DB.suppliers.map(function (s) { return '<option value="' + s.id + '"' + (f.sup === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div><div class="field"><label>المخزن</label><select onchange="App.filt(\'receipts\',\'w\',this.value)"><option value="">كل المخازن</option>' + DB.warehouses.map(function (w) { return '<option value="' + w.id + '"' + (f.w === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select></div></div>';
    html += '<div class="table-wrap"><table class="tb fit"><thead><tr><th>الإذن</th><th class="t-center">التاريخ</th><th>المورد</th><th class="hide-sm">المخزن</th><th class="t-center hide-sm">أصناف</th><th class="t-center hide-sm">كمية</th><th class="t-left">القيمة</th><th></th></tr></thead><tbody>';
    if (!pg.rows.length) html += '<tr><td colspan="8">' + empty('لا توجد أذون مطابقة') + '</td></tr>';
    pg.rows.forEach(function (r) {
      html += '<tr class="clickable" onclick="App.openDoc(\'in\',\'' + r.id + '\')"><td class="strong mono">' + esc(r.no) + '</td><td class="t-center num">' + dAr(r.date) + '</td><td>' + esc((sup(r.supplierId) || {}).name) + '</td><td class="small hide-sm">' + esc((wh(r.wh) || {}).name) + '</td><td class="t-center num hide-sm">' + r.items.length + '</td><td class="t-center num hide-sm">' + fmt(sum(r.items, function (l) { return l.qty; })) + '</td><td class="t-left num strong">' + money(r.total) + '</td><td class="t-center">' + ic('arrow') + '</td></tr>';
    });
    html += '</tbody></table></div>' + pager(pg.total, pg.page, pg.per, 'App.pgRec') + '</div>';
    return html;
  }
  function viewReceiptNew() {
    var d = ST.draft || (ST.draft = { sup: DB.suppliers[0].id, wh: 'W1', date: nowISO(), items: [{ itemId: DB.items[0].id, qty: 10, cost: DB.items[0].cost }] });
    var html = '<div class="page-head"><div><h1>إذن استلام جديد</h1><p>الوارد بيزيد رصيد المخزن المختار فوراً</p></div><div class="page-actions"><button class="btn" onclick="App.cancelDraft()">إلغاء</button><button class="btn btn-pri" onclick="App.saveReceipt()">' + ic('plus') + ' حفظ الإذن</button></div></div>';
    html += '<div class="card"><div class="card-body">' + docFormHead(d, 'sup', 'receipt') + '</div></div>';
    html += '<div class="card mt"><div class="card-head"><h3>أصناف الإذن</h3><div class="tools"><button class="btn btn-sm" onclick="App.lineAdd(\'receipt\')">' + ic('plus') + ' إضافة صنف</button></div></div>' + docLines(d, 'receipt') + '</div>';
    return html;
  }
  function viewIssues() {
    var f = ST.filter.issues || (ST.filter.issues = { q: '', to: '', w: '' });
    var tos = [];
    DB.issues.forEach(function (r) { if (tos.indexOf(r.to) < 0) tos.push(r.to); });
    var list = DB.issues.filter(function (r) {
      var okQ = !f.q || (r.no + ' ' + r.to).toLowerCase().indexOf(f.q.toLowerCase()) > -1;
      return okQ && (!f.to || r.to === f.to) && (!f.w || r.wh === f.w);
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var pg = pageOf(list, 'issues', 12);
    var html = '<div class="page-head"><div><h1>أذون الصرف</h1><p>' + list.length + ' إذن · إجمالي ' + money(sum(list, function (r) { return r.total; })) + '</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'issues\')">' + ic('download') + ' تصدير Excel</button><button class="btn btn-pri" onclick="App.go(\'issue-new\')">' + ic('plus') + ' إذن صرف جديد</button></div></div>';
    html += '<div class="card"><div class="toolbar"><div class="field" style="min-width:200px"><label>بحث</label><input value="' + esc(f.q) + '" placeholder="رقم الإذن أو الجهة" oninput="App.filt(\'issues\',\'q\',this.value)"></div><div class="field"><label>جهة الصرف</label><select onchange="App.filt(\'issues\',\'to\',this.value)"><option value="">كل الجهات</option>' + tos.map(function (t) { return '<option' + (f.to === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div><div class="field"><label>المخزن</label><select onchange="App.filt(\'issues\',\'w\',this.value)"><option value="">كل المخازن</option>' + DB.warehouses.map(function (w) { return '<option value="' + w.id + '"' + (f.w === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select></div></div>';
    html += '<div class="table-wrap"><table class="tb fit"><thead><tr><th>الإذن</th><th class="t-center">التاريخ</th><th>جهة الصرف</th><th class="hide-sm">المخزن</th><th class="t-center hide-sm">أصناف</th><th class="t-center hide-sm">كمية</th><th class="t-left">القيمة</th><th></th></tr></thead><tbody>';
    if (!pg.rows.length) html += '<tr><td colspan="8">' + empty('لا توجد أذون مطابقة') + '</td></tr>';
    pg.rows.forEach(function (r) {
      html += '<tr class="clickable" onclick="App.openDoc(\'out\',\'' + r.id + '\')"><td class="strong mono">' + esc(r.no) + '</td><td class="t-center num">' + dAr(r.date) + '</td><td>' + esc(r.to) + '</td><td class="small hide-sm">' + esc((wh(r.wh) || {}).name) + '</td><td class="t-center num hide-sm">' + r.items.length + '</td><td class="t-center num hide-sm">' + fmt(sum(r.items, function (l) { return l.qty; })) + '</td><td class="t-left num strong">' + money(r.total) + '</td><td class="t-center">' + ic('arrow') + '</td></tr>';
    });
    html += '</tbody></table></div>' + pager(pg.total, pg.page, pg.per, 'App.pgIss') + '</div>';
    return html;
  }
  function viewIssueNew() {
    var d = ST.draft || (ST.draft = { wh: 'W1', date: nowISO(), to: 'فرع العبور', items: [{ itemId: DB.items[0].id, qty: 5 }] });
    var html = '<div class="page-head"><div><h1>إذن صرف جديد</h1><p>المنصرف بيخصم من رصيد المخزن المختار</p></div><div class="page-actions"><button class="btn" onclick="App.cancelDraft()">إلغاء</button><button class="btn btn-pri" onclick="App.saveIssue()">' + ic('plus') + ' حفظ الإذن</button></div></div>';
    html += '<div class="card"><div class="card-body">' + docFormHead(d, 'out', 'issue') + '</div></div>';
    html += '<div class="card mt"><div class="card-head"><h3>أصناف الإذن</h3><div class="tools"><button class="btn btn-sm" onclick="App.lineAdd(\'issue\')">' + ic('plus') + ' إضافة صنف</button></div></div>' + docLines(d, 'issue') + '</div>';
    return html;
  }
  function viewTransfers() {
    var list = DB.transfers.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var pg = pageOf(list, 'transfers', 12);
    var html = '<div class="page-head"><div><h1>التحويلات بين المخازن</h1><p>' + list.length + ' تحويل · ' + fmt(sum(list, function (t) { return sum(t.items, function (l) { return l.qty; }); })) + ' وحدة منقولة</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'transfers\')">' + ic('download') + ' تصدير</button><button class="btn btn-pri" onclick="App.go(\'transfer-new\')">' + ic('swap') + ' تحويل جديد</button></div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb fit"><thead><tr><th>التحويل</th><th class="t-center">التاريخ</th><th>من مخزن</th><th>إلى مخزن</th><th class="t-center hide-sm">أصناف</th><th class="t-center hide-sm">كمية</th><th class="t-left">القيمة</th><th></th></tr></thead><tbody>';
    if (!pg.rows.length) html += '<tr><td colspan="8">' + empty('لا توجد تحويلات') + '</td></tr>';
    pg.rows.forEach(function (t) {
      var val = sum(t.items, function (l) { return l.qty * ((item(l.itemId) || {}).cost || 0); });
      html += '<tr class="clickable" onclick="App.openDoc(\'tr\',\'' + t.id + '\')"><td class="strong mono">' + esc(t.no) + '</td><td class="t-center num">' + dAr(t.date) + '</td><td>' + esc((wh(t.from) || {}).name) + '</td><td>' + esc((wh(t.to) || {}).name) + '</td><td class="t-center num hide-sm">' + t.items.length + '</td><td class="t-center num hide-sm">' + fmt(sum(t.items, function (l) { return l.qty; })) + '</td><td class="t-left num strong">' + money(val) + '</td><td class="t-center">' + ic('arrow') + '</td></tr>';
    });
    html += '</tbody></table></div>' + pager(pg.total, pg.page, pg.per, 'App.pgTr') + '</div>';
    return html;
  }
  function viewTransferNew() {
    var d = ST.draft || (ST.draft = { from: 'W1', to: 'W2', date: nowISO(), items: [{ itemId: DB.items[0].id, qty: 10 }] });
    var html = '<div class="page-head"><div><h1>تحويل بين مخازن</h1><p>بينقص من المخزن المصدر وبيزيد في المستلم — الرصيد الكلي ما بيتغيرش</p></div><div class="page-actions"><button class="btn" onclick="App.cancelDraft()">إلغاء</button><button class="btn btn-pri" onclick="App.saveTransfer()">' + ic('swap') + ' تنفيذ التحويل</button></div></div>';
    html += '<div class="card"><div class="card-body">' + docFormHead(d, 'tr', 'transfer') + '</div></div>';
    html += '<div class="card mt"><div class="card-head"><h3>أصناف التحويل</h3><div class="tools"><button class="btn btn-sm" onclick="App.lineAdd(\'transfer\')">' + ic('plus') + ' إضافة صنف</button></div></div>' + docLines(d, 'transfer') + '</div>';
    return html;
  }

  /* ---------- نموذج الأذون ---------- */
  function docFormHead(d, mode, kind) {
    var whOpts = function (sel) { return DB.warehouses.map(function (w) { return '<option value="' + w.id + '"' + (sel === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join(''); };
    var html = '<div class="form-grid">';
    if (mode === 'sup') {
      html += '<div class="field span2"><label>المورد <span class="req">*</span></label><select id="dParty" onchange="App.draftSet(\'sup\',this.value)">' + DB.suppliers.map(function (s) { return '<option value="' + s.id + '"' + (d.sup === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></div>';
      html += '<div class="field"><label>المخزن</label><select id="dWh" onchange="App.draftSet(\'wh\',this.value)">' + whOpts(d.wh) + '</select></div>';
    } else if (mode === 'out') {
      html += '<div class="field span2"><label>جهة الصرف <span class="req">*</span></label><select id="dParty" onchange="App.draftSet(\'to\',this.value)">' + ['فرع العبور', 'فرع الجيزة', 'فرع سموحة', 'مندوب الجملة', 'تالف ومكسور', 'استخدام داخلي', 'عينة للعميل'].map(function (t) { return '<option' + (d.to === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>';
      html += '<div class="field"><label>من مخزن</label><select id="dWh" onchange="App.draftSet(\'wh\',this.value)">' + whOpts(d.wh) + '</select></div>';
    } else {
      html += '<div class="field"><label>من مخزن</label><select id="dFrom" onchange="App.draftSet(\'from\',this.value)">' + whOpts(d.from) + '</select></div>';
      html += '<div class="field"><label>إلى مخزن</label><select id="dTo" onchange="App.draftSet(\'to\',this.value)">' + whOpts(d.to) + '</select></div>';
    }
    html += '<div class="field"><label>التاريخ</label><input type="date" id="dDate" value="' + esc(d.date) + '" onchange="App.draftSet(\'date\',this.value)"></div>';
    html += '<div class="field"><label>ملاحظات</label><input id="dNote" value="' + esc(d.note || '') + '" placeholder="اختياري" onchange="App.draftSet(\'note\',this.value)"></div>';
    html += '</div>';
    return html;
  }
  function docLines(d, kind) {
    var avail = function (itId) {
      var w = kind === 'transfer' ? d.from : d.wh;
      return qtyIn(w, itId);
    };
    var rows = d.items.map(function (l, i) {
      var it = item(l.itemId) || DB.items[0];
      return '<tr>' +
        '<td><select id="lItem_' + i + '" onchange="App.lineSet(' + i + ',\'itemId\',this.value)">' + DB.items.map(function (x) { return '<option value="' + x.id + '"' + (x.id === l.itemId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></td>' +
        '<td class="t-center small muted">' + fmt(avail(l.itemId)) + '</td>' +
        '<td><input id="lQty_' + i + '" type="number" min="1" value="' + l.qty + '" onchange="App.lineSet(' + i + ',\'qty\',this.value)" style="max-width:110px"></td>' +
        (kind === 'receipt' ? '<td><input id="lCost_' + i + '" type="number" min="0" value="' + (l.cost || it.cost) + '" onchange="App.lineSet(' + i + ',\'cost\',this.value)" style="max-width:120px"></td><td class="t-left num strong">' + fmt((l.qty || 0) * (l.cost || it.cost)) + '</td>' : '<td class="t-left num">' + fmt(it.cost) + '</td><td class="t-left num strong">' + fmt((l.qty || 0) * it.cost) + '</td>') +
        '<td class="t-center"><button class="btn btn-sm btn-danger" onclick="App.lineRemove(' + i + ')">حذف</button></td>' +
        '</tr>';
    }).join('');
    var total = sum(d.items, function (l) { var it = item(l.itemId) || {}; return (l.qty || 0) * (kind === 'receipt' ? (l.cost || it.cost || 0) : (it.cost || 0)); });
    return '<div class="table-wrap"><table class="tb"><thead><tr><th style="min-width:220px">الصنف</th><th class="t-center">المتاح</th><th class="t-center">الكمية</th>' + (kind === 'receipt' ? '<th>سعر الشراء</th>' : '<th class="t-left">التكلفة/وحدة</th>') + '<th class="t-left">الإجمالي</th><th></th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td colspan="4" class="strong">الإجمالي</td><td class="t-left num strong">' + money(total) + '</td><td></td></tr></tfoot></table></div>';
  }

  /* ---------- الجرد ---------- */
  var AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function cntPeriodLabel(c) {
    var per = String(c.period || (c.date || '').slice(0, 7));
    if ((c.kind || 'monthly') === 'annual') return 'جرد سنوي ' + per.slice(0, 4);
    var p2 = per.split('-');
    return 'جرد شهري ' + (AR_MONTHS[(+p2[1] || 1) - 1] || '') + ' ' + (p2[0] || '');
  }
  function printCount(id) {
    var c = byId(DB.counts, id); if (!c) return;
    var co = DB.company || {};
    var totS = 0, totO = 0;
    var rows = c.items.map(function (l) {
      var it = item(l.itemId) || {}; var d = (+l.actual) - (+l.book); var val = d * (+it.cost || 0);
      if (val < 0) totS += val; else totO += val;
      return '<tr><td>' + esc(it.name) + '</td><td>' + fmt(l.book) + '</td><td>' + fmt(l.actual) + '</td><td>' +
        (d === 0 ? 'مطابق' : (d < 0 ? 'ناقص ' + fmt(-d) : 'زايد ' + fmt(d))) + '</td><td>' + money(val) + '</td></tr>';
    }).join('');
    var html = '<div style="max-width:760px;margin:0 auto;color:#000;font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl">' +
      '<div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px">' +
      '<div style="font-size:20px;font-weight:900">' + esc(co.name || '') + '</div>' +
      (co.phone ? '<div style="font-size:13px">' + esc(co.phone) + '</div>' : '') +
      '<div style="font-size:16px;font-weight:900;margin-top:6px">تقرير ' + esc(cntPeriodLabel(c)) + ' — ' + esc(c.no) + '</div>' +
      '<div style="font-size:12.5px">المخزن: ' + esc((wh(c.wh) || {}).name || '') + ' · التاريخ: ' + esc(c.date) + (c.by ? ' · اللي عدّه: ' + esc(c.by) : '') + '</div></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#eee">' +
      '<th style="border:1px solid #999;padding:5px;text-align:right">الصنف</th><th style="border:1px solid #999;padding:5px">رصيد الدفتر</th>' +
      '<th style="border:1px solid #999;padding:5px">الفعلي</th><th style="border:1px solid #999;padding:5px">الفرق</th><th style="border:1px solid #999;padding:5px">قيمة الفرق</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="margin-top:10px;font-size:13px;font-weight:800">عدد الأصناف: ' + c.items.length + ' · إجمالي العجز: ' + money(totS) + ' · إجمالي الزيادة: ' + money(totO) + ' · الصافي: ' + money(totS + totO) + '</div>' +
      '<div style="margin-top:26px;display:flex;justify-content:space-between;font-size:12.5px"><div>توقيع اللي عدّ: ....................</div><div>توقيع المسؤول: ....................</div></div></div>';
    var st = document.getElementById('cntPrintCss');
    if (!st) { st = document.createElement('style'); st.id = 'cntPrintCss';
      st.textContent = '#cntPrint{display:none}@media print{html body > *:not(#cntPrint){display:none!important}#cntPrint{display:block!important;position:static;padding:0}}';
      document.head.appendChild(st); }
    var host = document.getElementById('cntPrint');
    if (!host) { host = document.createElement('div'); host.id = 'cntPrint'; document.body.appendChild(host); }
    host.innerHTML = html; window.print();
  }

  /* ---------- الجرد ---------- */
  function viewCounts() {
    var list = DB.counts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var html = '<div class="page-head"><div><h1>جلسات الجرد</h1><p>' + list.length + ' جلسة · آخر جرد ' + (list[0] ? dAr(list[0].date) : '—') + '</p></div><div class="page-actions"><button class="btn" onclick="App.exportCsv(\'counts\')">' + ic('download') + ' تصدير</button><button class="btn btn-pri" onclick="App.go(\'count-new\')">' + ic('scale') + ' جرد جديد</button></div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>الجلسة</th><th class="t-center">التاريخ</th><th>المخزن</th><th>النوع</th><th class="t-center">أصناف</th><th class="t-center">فروق</th><th class="t-left">قيمة الفرق</th><th class="t-center">الحالة</th><th></th></tr></thead><tbody>';
    if (!list.length) html += '<tr><td colspan="9">' + empty('لا توجد جلسات جرد') + '</td></tr>';
    list.forEach(function (c) {
      var diffs = c.items.filter(function (l) { return l.actual !== l.book; });
      var val = sum(diffs, function (l) { return (l.actual - l.book) * ((item(l.itemId) || {}).cost || 0); });
      html += '<tr class="clickable" onclick="App.openDoc(\'adj\',\'' + c.id + '\')"><td class="strong mono">' + esc(c.no) + '</td><td class="t-center num">' + dAr(c.date) + '</td><td>' + esc((wh(c.wh) || {}).name) + '</td><td class="small">' + esc(cntPeriodLabel(c)) + '</td><td class="t-center num">' + c.items.length + '</td><td class="t-center">' + (diffs.length ? chip(diffs.length + ' فرق', 'amber') : chip('مطابق', 'green')) + '</td><td class="t-left num">' + (val === 0 ? '—' : money(val)) + '</td><td class="t-center">' + chip(c.status, 'blue') + '</td><td class="t-center"><button class="btn btn-sm" onclick="event.stopPropagation();App.printCount(\'' + c.id + '\')">🖨</button> ' + ic('arrow') + '</td></tr>';
    });
    html += '</tbody></table></div></div>';
    return html;
  }
  function viewCountNew() {
    var d = ST.draft || (ST.draft = { wh: 'W1', date: nowISO(), actual: {}, kind: 'monthly', period: nowISO().slice(0, 7), by: ST.user || '' });
    if (!d.actual) d.actual = {};
    if (!d.kind) d.kind = 'monthly';
    if (!d.period) d.period = nowISO().slice(0, 7);
    if (d.by === undefined) d.by = ST.user || '';
    var itemsInWh = DB.items.filter(function (it) { return qtyIn(d.wh, it.id) > 0 || d.actual[it.id] !== undefined; });
    var rows = itemsInWh.map(function (it) {
      var book = qtyIn(d.wh, it.id);
      var val = d.actual[it.id];
      var diff = val === undefined || val === '' ? null : (+val - book);
      var dval = diff === null ? null : diff * (+it.cost || 0);
      return '<tr><td class="strong">' + esc(it.name) + '<div class="tiny muted mono">' + esc(it.sku) + '</div></td><td class="t-center small">' + esc(it.unit) + '</td><td class="t-center num">' + fmt(book) + '</td><td class="t-center"><input type="number" min="0" id="cAct_' + it.id + '" value="' + (val === undefined ? '' : val) + '" placeholder="—" onchange="App.countSet(\'' + it.id + '\',this.value)" style="max-width:110px"></td><td class="t-center">' + (diff === null ? '<span class="muted">—</span>' : diff === 0 ? chip('مطابق', 'green') : chip((diff > 0 ? '+' : '') + diff, diff > 0 ? 'blue' : 'red')) + '</td><td class="t-left num">' + (dval === null ? '—' : (dval === 0 ? '—' : money(dval))) + '</td></tr>';
    }).join('');
    var html = '<div class="page-head"><div><h1>جرد جديد</h1><p>اكتب الرصيد الفعلي، والنظام يحسب الفرق ويعمله تسوية</p></div><div class="page-actions"><button class="btn" onclick="App.cancelDraft()">إلغاء</button><button class="btn btn-pri" onclick="App.saveCount()">' + ic('scale') + ' اعتماد الجرد</button></div></div>';
    var totS = 0, totO = 0;
    itemsInWh.forEach(function (it) { var v = d.actual[it.id]; if (v === undefined || v === '') return; var df = (+v) - qtyIn(d.wh, it.id); var vl = df * (+it.cost || 0); if (vl < 0) totS += vl; else totO += vl; });
    html += '<div class="card"><div class="card-body"><div class="form-grid c2">' +
      '<div class="field"><label>نوع الجرد</label><select onchange="App.countKind(this.value)"><option value="monthly"' + (d.kind === 'monthly' ? ' selected' : '') + '>جرد شهري</option><option value="annual"' + (d.kind === 'annual' ? ' selected' : '') + '>جرد سنوي</option></select></div>' +
      '<div class="field"><label>' + (d.kind === 'annual' ? 'السنة' : 'الشهر') + '</label>' + (d.kind === 'annual' ? '<input inputmode="numeric" value="' + esc(String(d.period).slice(0, 4)) + '" onchange="App.countPeriod(this.value)">' : '<input type="month" value="' + esc(d.period) + '" onchange="App.countPeriod(this.value)">') + '</div>' +
      '<div class="field"><label>المخزن</label><select onchange="App.countWh(this.value)">' + DB.warehouses.map(function (w) { return '<option value="' + w.id + '"' + (d.wh === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>تاريخ الجرد</label><input type="date" value="' + esc(d.date) + '" onchange="App.draftSet(\'date\',this.value)"></div>' +
      '<div class="field"><label>مين بيعد؟</label><input value="' + esc(d.by || '') + '" onchange="App.draftSet(\'by\',this.value)" placeholder="اسم اللي بيعمل الجرد"></div>' +
      '</div><div class="notice" style="margin-top:8px">المسودة بتتحفظ لوحدها — تقدر تقفل وتكمّل بعدين. ناقص <b>' + money(totS) + '</b> · زايد <b>' + money(totO) + '</b> · الصافي <b>' + money(totS + totO) + '</b></div></div></div>';
    html += '<div class="card mt"><div class="card-head"><h3>أصناف المخزن (' + itemsInWh.length + ')</h3><div class="tools"><span class="small muted">الرصيد الدفتري مقابل الفعلي</span></div></div><div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الوحدة</th><th class="t-center">الرصيد الدفتري</th><th class="t-center">الرصيد الفعلي</th><th class="t-center">الفرق</th><th class="t-left">قيمة الفرق</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
    return html;
  }

  /* ---------- التقارير ---------- */
  function repRange() {
    var f = ST.filter.rep || (ST.filter.rep = { preset: '3m', from: '', to: '' });
    if (f.preset === 'all') return { from: '', to: '' };
    if (f.preset === 'custom') return { from: f.from, to: f.to };
    var t = new Date();
    if (f.preset === 'month') return { from: t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-01', to: nowISO() };
    if (f.preset === '30') return { from: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10), to: nowISO() };
    if (f.preset === '90') return { from: new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10), to: nowISO() };
    return { from: '', to: '' };
  }
  function viewReports() {
    var f = ST.filter.rep || (ST.filter.rep = { preset: '3m', from: '', to: '' });
    var r = repRange();
    var s = mvStats(r.from, r.to);
    var presets = [['month', 'الشهر الحالي'], ['30', 'آخر ٣٠ يوم'], ['3m', 'آخر ٩٠ يوم'], ['all', 'كل الفترة']];
    var html = '<div class="page-head"><div><h1>التقارير</h1><p>وارد ومنصرف وقيمة مخزون ' + (r.from ? 'من ' + dAr(r.from) + ' إلى ' + dAr(r.to) : 'على كل الفترة') + '</p></div><div class="page-actions"><button class="btn" onclick="App.printRep()">' + ic('print') + ' طباعة</button><button class="btn" onclick="App.exportCsv(\'reports\')">' + ic('download') + ' تصدير Excel</button></div></div>';
    html += '<div class="card mb"><div class="toolbar" style="border-bottom:0"><div class="seg">' + presets.map(function (p) { return '<button class="' + (f.preset === p[0] ? 'on' : '') + '" onclick="App.repPreset(\'' + p[0] + '\')">' + p[1] + '</button>'; }).join('') + '</div><div class="field"><label>من</label><input type="date" value="' + esc(f.from) + '" onchange="App.repRangeSet(\'from\',this.value)"></div><div class="field"><label>إلى</label><input type="date" value="' + esc(f.to) + '" onchange="App.repRangeSet(\'to\',this.value)"></div></div></div>';

    html += '<div class="grid g-4">';
    html += kpi({ label: 'إجمالي الوارد', value: money(s.inVal), sub: fmt(s.inQty) + ' وحدة · ' + s.inDocs + ' إذن', icon: 'download', color: 'k-green' });
    html += kpi({ label: 'إجمالي المنصرف', value: money(s.outVal), sub: fmt(s.outQty) + ' وحدة · ' + s.outDocs + ' إذن', icon: 'arrow', color: 'k-red' });
    html += kpi({ label: 'صافي الحركة', value: money(s.inVal - s.outVal), sub: 'وارد ناقص منصرف (بالتكلفة)', icon: 'trend', color: 'k-gold' });
    html += kpi({ label: 'قيمة المخزون الآن', value: money(stockValue()), sub: fmt(stockUnits()) + ' وحدة', icon: 'box' });
    html += '</div>';

    /* شهري */
    var months = monthsBack(6);
    var rowsM = months.map(function (m) { var x = mvStats(m.key + '-01', monthEnd(m.key)); return { label: m.label, inVal: x.inVal, outVal: x.outVal }; });
    var mTable = '<div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th class="t-left">وارد</th><th class="t-left">منصرف</th><th class="t-left">الصافي</th></tr></thead><tbody>' + rowsM.map(function (x) {
      return '<tr><td class="strong">' + esc(x.label) + '</td><td class="t-left num in-qty">' + fmt(x.inVal) + '</td><td class="t-left num out-qty">' + fmt(x.outVal) + '</td><td class="t-left num strong">' + fmt(x.inVal - x.outVal) + '</td></tr>';
    }).join('') + '</tbody></table></div>';

    /* حسب المخزن */
    var wTable = '<div class="table-wrap"><table class="tb"><thead><tr><th>المخزن</th><th class="t-center">أصناف</th><th class="t-left">قيمة المخزون</th><th class="t-left">وارد الفترة</th><th class="t-left">منصرف الفترة</th></tr></thead><tbody>' + DB.warehouses.map(function (w) {
      var x = mvStats(r.from, r.to, w.id);
      return '<tr><td class="strong">' + esc(w.name) + '</td><td class="t-center num">' + whItems(w.id) + '</td><td class="t-left num strong">' + fmt(whValue(w.id)) + '</td><td class="t-left num">' + fmt(x.inVal) + '</td><td class="t-left num">' + fmt(x.outVal) + '</td></tr>';
    }).join('') + '</tbody></table></div>';

    /* حسب الفئة */
    var catVal = DB.categories.map(function (c) {
      var its = DB.items.filter(function (it) { return it.cat === c; });
      return { name: c, v: sum(its, function (it) { return itemValue(it.id); }), n: its.length };
    }).sort(function (a, b) { return b.v - a.v; });
    var totCat = sum(catVal, function (x) { return x.v; }) || 1;
    var cTable = '<div class="table-wrap"><table class="tb"><thead><tr><th>الفئة</th><th class="t-center">أصناف</th><th class="t-left">القيمة</th><th class="t-center">النسبة</th></tr></thead><tbody>' + catVal.map(function (x) {
      return '<tr><td class="strong">' + esc(x.name) + '</td><td class="t-center num">' + x.n + '</td><td class="t-left num strong">' + fmt(x.v) + '</td><td class="t-center num">' + Math.round(x.v / totCat * 100) + '%</td></tr>';
    }).join('') + '</tbody></table></div>';

    html += '<div class="grid g-2 mt">' + card('الحركة الشهرية (آخر ٦ شهور)', mTable) + card('المخازن', wTable) + '</div>';
    html += '<div class="grid g-2 mt">' + card('قيمة المخزون حسب الفئة', cTable) + card('أكثر ٨ أصناف حركة في الفترة', topMovedTable(r)) + '</div>';
    return html;
  }
  function topMovedTable(r) {
    var mv = movements().filter(function (m) { return inRange(m.date, r.from, r.to); });
    var agg = {};
    mv.forEach(function (m) {
      agg[m.itemId] = agg[m.itemId] || { inQ: 0, outQ: 0 };
      if (m.kind === 'in' || m.kind === 'tr') agg[m.itemId].inQ += m.qty;
      if (m.kind === 'out' || m.kind === 'tr') agg[m.itemId].outQ += m.qty;
    });
    var top = Object.keys(agg).map(function (k) { return { it: item(k), inQ: agg[k].inQ, outQ: agg[k].outQ, tot: agg[k].inQ + agg[k].outQ }; }).filter(function (x) { return x.it; }).sort(function (a, b) { return b.tot - a.tot; }).slice(0, 8);
    if (!top.length) return '<div class="card-body">' + empty('لا حركة في الفترة') + '</div>';
    return '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">وارد</th><th class="t-center">منصرف</th><th class="t-center">إجمالي الحركة</th></tr></thead><tbody>' + top.map(function (x) {
      return '<tr><td class="strong">' + esc(x.it.name) + '</td><td class="t-center num in-qty">' + fmt(x.inQ) + '</td><td class="t-center num out-qty">' + fmt(x.outQ) + '</td><td class="t-center num strong">' + fmt(x.tot) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }

  /* ---------- نوافذ ---------- */
  function modal(title, body, footer, cls) {
    document.getElementById('modal-root').innerHTML = '<div class="modal-mask" onclick="if(event.target===this)App.closeModal()"><div class="modal ' + (cls || '') + '"><div class="modal-head"><h3>' + title + '</h3><button class="x" onclick="App.closeModal()">×</button></div><div class="modal-body">' + body + '</div>' + (footer ? '<div class="modal-foot">' + footer + '</div>' : '') + '</div></div>';
  }
  function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
  function confirmBox(msg, fn) { modal('تأكيد', '<div class="notice warn">' + ic('alert') + '<div>' + msg + '</div></div>', '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.closeModal();' + fn + '">تأكيد</button>', 'narrow'); }

  function openDoc(kind, id) {
    if (kind === 'in' || kind === 'out') {
      var list = kind === 'in' ? DB.receipts : DB.issues;
      var r = byId(list, id); if (!r) return;
      var party = kind === 'in' ? (sup(r.supplierId) || {}).name : r.to;
      var body = '<div class="grid g-3 mb">' +
        '<div class="kpi"><div class="lbl">' + (kind === 'in' ? 'المورد' : 'جهة الصرف') + '</div><div class="val" style="font-size:15px">' + esc(party) + '</div></div>' +
        '<div class="kpi"><div class="lbl">المخزن</div><div class="val" style="font-size:15px">' + esc((wh(r.wh) || {}).name) + '</div></div>' +
        '<div class="kpi"><div class="lbl">القيمة</div><div class="val" style="font-size:17px">' + money(r.total) + '</div></div></div>';
      body += '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الكمية</th><th class="t-center">الوحدة</th><th class="t-left">التكلفة/وحدة</th><th class="t-left">الإجمالي</th></tr></thead><tbody>' + r.items.map(function (l) {
        var it = item(l.itemId) || { name: '-', unit: '', cost: 0 };
        return '<tr><td class="strong">' + esc(it.name) + '</td><td class="t-center num">' + fmt(l.qty) + '</td><td class="t-center small">' + esc(it.unit) + '</td><td class="t-left num">' + fmt(l.cost || it.cost) + '</td><td class="t-left num strong">' + fmt(l.qty * (l.cost || it.cost)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      if (r.note) body += '<div class="notice mt">' + ic('list') + '<div>' + esc(r.note) + '</div></div>';
      modal((kind === 'in' ? 'إذن استلام ' : 'إذن صرف ') + r.no + ' — ' + dAr(r.date), body, '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
    } else if (kind === 'tr') {
      var t = byId(DB.transfers, id); if (!t) return;
      var body2 = '<div class="grid g-3 mb"><div class="kpi"><div class="lbl">من</div><div class="val" style="font-size:15px">' + esc((wh(t.from) || {}).name) + '</div></div><div class="kpi"><div class="lbl">إلى</div><div class="val" style="font-size:15px">' + esc((wh(t.to) || {}).name) + '</div></div><div class="kpi"><div class="lbl">الوحدات</div><div class="val" style="font-size:17px">' + fmt(sum(t.items, function (l) { return l.qty; })) + '</div></div></div>';
      body2 += '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الكمية</th><th class="t-left">القيمة</th></tr></thead><tbody>' + t.items.map(function (l) {
        var it = item(l.itemId) || { name: '-' };
        return '<tr><td class="strong">' + esc(it.name) + '</td><td class="t-center num">' + fmt(l.qty) + '</td><td class="t-left num">' + fmt(l.qty * (it.cost || 0)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      modal('تحويل ' + t.no + ' — ' + dAr(t.date), body2, '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
    } else {
      var c = byId(DB.counts, id); if (!c) return;
      var body3 = '<div class="grid g-3 mb"><div class="kpi"><div class="lbl">المخزن</div><div class="val" style="font-size:15px">' + esc((wh(c.wh) || {}).name) + '</div></div><div class="kpi"><div class="lbl">التاريخ</div><div class="val" style="font-size:15px">' + dAr(c.date) + '</div></div><div class="kpi"><div class="lbl">الفروق</div><div class="val" style="font-size:17px">' + c.items.filter(function (l) { return l.actual !== l.book; }).length + '</div></div></div>';
      body3 += '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">دفتري</th><th class="t-center">فعلي</th><th class="t-center">الفرق</th><th class="t-left">قيمة الفرق</th></tr></thead><tbody>' + c.items.map(function (l) {
        var it = item(l.itemId) || { name: '-', cost: 0 };
        var d = l.actual - l.book;
        return '<tr><td class="strong">' + esc(it.name) + '</td><td class="t-center num">' + fmt(l.book) + '</td><td class="t-center num">' + fmt(l.actual) + '</td><td class="t-center">' + (d === 0 ? chip('مطابق', 'green') : chip((d > 0 ? '+' : '') + d, d > 0 ? 'blue' : 'red')) + '</td><td class="t-left num">' + fmt(d * (it.cost || 0)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      modal('جلسة جرد ' + c.no + ' — ' + dAr(c.date), body3, '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
    }
  }

  /* ---------- حفظ الحركات ---------- */
  function nextSeq(list) { var m = 0; list.forEach(function (x) { var n = +String(x.id).replace(/\D/g, ''); if (n > m) m = n; }); return m + 1; }
  function syncLines() {
    var d = ST.draft; if (!d) return;
    d.items.forEach(function (l, i) {
      var sel = document.getElementById('lItem_' + i), q = document.getElementById('lQty_' + i), c = document.getElementById('lCost_' + i);
      if (sel) l.itemId = sel.value;
      if (q) l.qty = +q.value || 0;
      if (c) l.cost = +c.value || 0;
    });
  }
  function saveReceipt() {
    var d = ST.draft; if (!d) return;
    syncLines();
    var items = d.items.filter(function (l) { return +l.qty > 0; }).map(function (l) { return { itemId: l.itemId, qty: +l.qty, cost: +(l.cost || (item(l.itemId) || {}).cost || 0) }; });
    if (!items.length) return toast('ضيف صنف بكمية أكبر من صفر', 'err');
    var seq = nextSeq(DB.receipts);
    DB.receipts.push({ id: 'ST' + pad(seq, 4), no: 'ST-' + pad(seq, 4), date: d.date || nowISO(), supplierId: d.sup, wh: d.wh, items: items, total: sum(items, function (l) { return l.qty * l.cost; }), note: d.note || '' });
    ST.draft = null; persist(); toast('تم حفظ إذن الاستلام وزيادة الرصيد', 'ok'); go('receipts');
  }
  function saveIssue() {
    var d = ST.draft; if (!d) return;
    syncLines();
    var items = d.items.filter(function (l) { return +l.qty > 0; }).map(function (l) { var it = item(l.itemId) || { cost: 0 }; return { itemId: l.itemId, qty: +l.qty, cost: it.cost || 0 }; });
    if (!items.length) return toast('ضيف صنف بكمية أكبر من صفر', 'err');
    var need = {};
    items.forEach(function (l) { need[l.itemId] = (need[l.itemId] || 0) + l.qty; });
    var bad = Object.keys(need).filter(function (k) { return need[k] > qtyIn(d.wh, k); });
    if (bad.length) return toast('الكمية أكبر من المتاح في ' + (item(bad[0]) || {}).name, 'err');
    var seq = nextSeq(DB.issues);
    DB.issues.push({ id: 'SR' + pad(seq, 4), no: 'SR-' + pad(seq, 4), date: d.date || nowISO(), wh: d.wh, to: d.to, items: items, total: sum(items, function (l) { return l.qty * l.cost; }), note: d.note || '' });
    ST.draft = null; persist(); toast('تم حفظ إذن الصرف وخصم الكمية', 'ok'); go('issues');
  }
  function saveTransfer() {
    var d = ST.draft; if (!d) return;
    syncLines();
    if (d.from === d.to) return toast('اختار مخزنين مختلفين', 'err');
    var items = d.items.filter(function (l) { return +l.qty > 0; }).map(function (l) { return { itemId: l.itemId, qty: +l.qty }; });
    if (!items.length) return toast('ضيف صنف بكمية أكبر من صفر', 'err');
    var need = {};
    items.forEach(function (l) { need[l.itemId] = (need[l.itemId] || 0) + l.qty; });
    var bad = Object.keys(need).filter(function (k) { return need[k] > qtyIn(d.from, k); });
    if (bad.length) return toast('المتاح في المخزن المصدر أقل من كده: ' + (item(bad[0]) || {}).name, 'err');
    var seq = nextSeq(DB.transfers);
    DB.transfers.push({ id: 'TR' + pad(seq, 3), no: 'TR-' + pad(seq, 3), date: d.date || nowISO(), from: d.from, to: d.to, items: items, note: d.note || '' });
    ST.draft = null; persist(); toast('تم تنفيذ التحويل', 'ok'); go('transfers');
  }
  function saveCount() {
    var d = ST.draft; if (!d) return;
    var items = [];
    DB.items.forEach(function (it) {
      var el = document.getElementById('cAct_' + it.id);
      if (!el || el.value === '') return;
      var book = qtyIn(d.wh, it.id);
      items.push({ itemId: it.id, book: book, actual: Math.max(0, +el.value || 0) });
    });
    if (!items.length) return toast('اكتب الرصيد الفعلي لصنف واحد على الأقل', 'err');
    var seq = nextSeq(DB.counts);
    DB.counts.push({ id: 'JD' + pad(seq, 3), no: 'JD-' + pad(seq, 3), date: d.date || nowISO(), wh: d.wh, items: items, status: 'مقفول',
      kind: d.kind || 'monthly', period: d.period || (d.date || nowISO()).slice(0, 7), by: d.by || ST.user, closedAt: nowISO() });
    ST.draft = null; DB.countDraft = null; persist(); toast('تم اعتماد الجرد وعمل التسويات', 'ok'); go('counts');
  }

  /* ---------- التصدير ---------- */
  function exportCsv(kind) {
    var rows = [];
    if (kind === 'items') { rows.push(['الكود', 'الصنف', 'الفئة', 'الوحدة', 'الرصيد', 'الحد الأدنى', 'سعر الشراء', 'سعر البيع', 'قيمة المخزون']); DB.items.forEach(function (it) { var q = stockOf(it.id); rows.push([it.sku, it.name, it.cat, it.unit, q, it.min, it.cost, it.price, q * it.cost]); }); }
    else if (kind === 'alerts') { rows.push(['الصنف', 'الفئة', 'الرصيد', 'الحد الأدنى', 'المقترح', 'قيمة التزويد']); lowStock().forEach(function (x) { var need = Math.max(x.it.min * 2 - x.qty, 0); rows.push([x.it.name, x.it.cat, x.qty, x.it.min, need, need * x.it.cost]); }); }
    else if (kind === 'suppliers') { rows.push(['المورد', 'المسؤول', 'الموبايل', 'أذون', 'إجمالي التوريد']); DB.suppliers.forEach(function (s) { var rs = DB.receipts.filter(function (r) { return r.supplierId === s.id; }); rows.push([s.name, s.contact, s.phone, rs.length, sum(rs, function (r) { return r.total; })]); }); }
    else if (kind === 'receipts') { rows.push(['الإذن', 'التاريخ', 'المورد', 'المخزن', 'أصناف', 'القيمة']); DB.receipts.forEach(function (r) { rows.push([r.no, r.date, (sup(r.supplierId) || {}).name, (wh(r.wh) || {}).name, r.items.length, r.total]); }); }
    else if (kind === 'issues') { rows.push(['الإذن', 'التاريخ', 'جهة الصرف', 'المخزن', 'أصناف', 'القيمة']); DB.issues.forEach(function (r) { rows.push([r.no, r.date, r.to, (wh(r.wh) || {}).name, r.items.length, r.total]); }); }
    else if (kind === 'transfers') { rows.push(['التحويل', 'التاريخ', 'من', 'إلى', 'أصناف', 'كمية']); DB.transfers.forEach(function (t) { rows.push([t.no, t.date, (wh(t.from) || {}).name, (wh(t.to) || {}).name, t.items.length, sum(t.items, function (l) { return l.qty; })]); }); }
    else if (kind === 'counts') { rows.push(['الجلسة', 'التاريخ', 'المخزن', 'أصناف', 'فروق']); DB.counts.forEach(function (c) { rows.push([c.no, c.date, (wh(c.wh) || {}).name, c.items.length, c.items.filter(function (l) { return l.actual !== l.book; }).length]); }); }
    else { var r = repRange(); rows.push(['الشهر', 'وارد', 'منصرف', 'الصافي']); monthsBack(6).forEach(function (m) { var x = mvStats(m.key + '-01', monthEnd(m.key)); rows.push([m.key, Math.round(x.inVal), Math.round(x.outVal), Math.round(x.inVal - x.outVal)]); }); rows.push([]); rows.push(['قيمة المخزون', Math.round(stockValue())]); }
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'makhzan-' + kind + '-' + nowISO() + '.csv'; a.click();
    toast('تم تصدير الملف', 'ok');
  }

  /* ---------- الواجهة ---------- */
  var App = {
    go: go, closeModal: closeModal, render: render, openDoc: openDoc,
    toggleDrawer: function () { document.getElementById('sidebar').classList.toggle('open'); document.getElementById('drawerMask').classList.toggle('show'); },
    filt: function (key, f, v) { ST.filter[key] = ST.filter[key] || {}; ST.filter[key][f] = v; ST.page[key] = 1; render(); },
    pgItems: function (p) { ST.page.items = p; render(); },
    pgWh: function (p) { var k = 'wh' + (ST.args[0] || ''); ST.page[k] = p; render(); },
    pgRec: function (p) { ST.page.receipts = p; render(); },
    pgIss: function (p) { ST.page.issues = p; render(); },
    pgTr: function (p) { ST.page.transfers = p; render(); },
    repPreset: function (p) { ST.filter.rep = { preset: p, from: '', to: '' }; render(); },
    repRangeSet: function (k, v) { ST.filter.rep = ST.filter.rep || {}; ST.filter.rep[k] = v; ST.filter.rep.preset = 'custom'; render(); },
    exportCsv: exportCsv,
    printRep: function () { document.body.classList.add('printing'); window.print(); setTimeout(function () { document.body.classList.remove('printing'); }, 600); },
    exportJson: function () {
      var blob = new Blob([JSON.stringify(DB, null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'makhzan-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
      toast('تم تنزيل نسخة احتياطية', 'ok');
    },
    importJson: function (inp) {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        try {
          var obj = JSON.parse(r.result);
          if (!obj || !obj.items || !obj.receipts) return toast('الملف مش نسخة صالحة من البرنامج', 'err');
          DB = obj; persist(); toast('تم استرجاع النسخة الاحتياطية', 'ok'); render();
        } catch (e) { toast('الملف تالف — مش JSON صالح', 'err'); }
      };
      r.readAsText(f);
    },
    confirmReset: function () { confirmBox('هيتم إرجاع كل البيانات التجريبية للحالة الأصلية وحذف أي تعديلات عملتها. تحب نكمل؟', 'App.doReset()'); },
    doReset: resetDemo,
    confirmWipe: function () { confirmBox('هيتم مسح كل الأصناف والموردين والأذون والتحويلات والجرد نهائي. اسم الشركة والمخازن والإعدادات بيفضلوا زي ما هما. متأكد؟', 'App.doWipe()'); },
    doWipe: wipeDemo,
    delItem: delItem,
    doDelItem: doDelItem,
    delSupplier: delSupplier,
    doDelSupplier: doDelSupplier,
    trialHelp: function () {
      var s = window.LIC ? LIC.info() : null;
      var body = '<div class="notice">' + ic('list') + '<div>' + (s && s.mode === 'lic' ? 'النسخة مفعّلة' + (s.perp ? ' بشكل دائم.' : ' حتى ' + LIC.dstr(s.exp) + '.') : 'عندك ' + (s ? s.days : 0) + ' يوم باقي في التجربة.') + '</div></div>';
      body += '<div style="margin-top:14px">' + (window.LIC ? LIC.lockHtml() : '') + '</div>';
      modal('التجربة والتفعيل', body, '', 'narrow');
    },
    aboutUser: function () {
      var body = '<div class="notice">' + ic('users') + '<div>النسخة التجريبية دي شغالة على جهازك — البيانات محفوظة في المتصفح.</div></div>';
      body += '<div style="margin-top:12px"><button class="btn" style="width:100%;justify-content:center" onclick="App.closeModal();App.trialHelp()">التجربة والتفعيل</button></div>';
      modal('حسابي', body, '', 'narrow');
    },
    quickSearch: function (v) {
      v = (v || '').trim(); if (!v) return;
      var low = v.toLowerCase();
      var it = DB.items.filter(function (x) { return (x.name + ' ' + x.sku).toLowerCase().indexOf(low) > -1; })[0];
      if (it) return App.itemCard(it.id);
      var rc = DB.receipts.filter(function (x) { return x.no.toLowerCase() === low; })[0];
      if (rc) return openDoc('in', rc.id);
      var is = DB.issues.filter(function (x) { return x.no.toLowerCase() === low; })[0];
      if (is) return openDoc('out', is.id);
      var sp = DB.suppliers.filter(function (x) { return x.name.toLowerCase().indexOf(low) > -1; })[0];
      if (sp) { ST.filter.receipts = { q: '', sup: sp.id, w: '' }; return go('receipts'); }
      toast('مفيش نتائج للبحث', 'err');
    },
    itemCard: function (id) {
      var it = item(id); if (!it) return;
      var wRows = DB.warehouses.map(function (w) { return { w: w, q: qtyIn(w.id, id) }; });
      var mv = movements().filter(function (m) { return m.itemId === id; }).slice(0, 8);
      var body = '<div class="grid g-3 mb"><div class="kpi"><div class="lbl">الرصيد الكلي</div><div class="val">' + fmt(stockOf(id)) + ' <small>' + esc(it.unit) + '</small></div><div class="foot">الحد الأدنى ' + it.min + '</div></div>' +
        '<div class="kpi"><div class="lbl">قيمة المخزون</div><div class="val">' + money(itemValue(id)) + '</div><div class="foot">بسعر الشراء</div></div>' +
        '<div class="kpi"><div class="lbl">الحالة</div><div class="val" style="font-size:16px">' + stateChip(id) + '</div><div class="foot">' + esc(it.cat) + '</div></div></div>';
      body += '<div class="table-wrap"><table class="tb"><thead><tr><th>المخزن</th><th class="t-center">الرصيد</th><th class="t-left">القيمة</th></tr></thead><tbody>' + wRows.map(function (x) {
        return '<tr><td>' + esc(x.w.name) + '</td><td class="t-center num strong">' + fmt(x.q) + '</td><td class="t-left num">' + fmt(x.q * it.cost) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      body += '<h3 style="font-size:13px;margin:16px 0 8px">آخر الحركات</h3><div class="timeline">' + (mv.length ? mv.map(function (m) {
        return '<div class="ti"><div class="t">' + dAr(m.date) + ' · ' + esc(m.no) + ' · ' + esc((wh(m.wh) || {}).name) + '</div><b>' + (m.kind === 'out' ? 'صرف ' : m.kind === 'in' ? 'استلام ' : m.kind === 'tr' ? 'تحويل ' : 'تسوية ') + fmt(m.qty) + '</b> <span class="muted small">' + esc(m.party || '') + '</span></div>';
      }).join('') : '<div class="ti muted small">لا حركات</div>') + '</div>';
      modal(esc(it.name) + ' — ' + esc(it.sku), body, '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
    },
    addItem: function () {
      var body = '<div class="form-grid c2"><div class="field span2"><label>اسم الصنف</label><input id="itName" placeholder="مثال: أرز مصري 5 كجم"></div><div class="field"><label>الفئة</label><select id="itCat">' + DB.categories.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></div><div class="field"><label>الوحدة (كرتونة / كيس / كيلو …)</label><select id="itUnit"><option>كرتونة</option><option>شيكارة</option><option>عبوة</option><option>بالة</option><option>جالون</option></select></div><div class="field"><label>سعر الشراء</label><input id="itCost" type="number" value="0"></div><div class="field"><label>سعر البيع</label><input id="itPrice" type="number" value="0"></div><div class="field"><label>الحد الأدنى (نفس وحدة الصنف)</label><input id="itMin" type="number" value="10"></div><div class="field"><label>رصيد افتتاحي (نفس وحدة الصنف)</label><input id="itOpen" type="number" value="0"></div></div>';
      modal('صنف جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveItem()">حفظ</button>');
    },
    saveItem: function () {
      var name = document.getElementById('itName').value.trim();
      if (!name) return toast('اكتب اسم الصنف', 'err');
      var n = nextSeq(DB.items);
      var id = 'I' + pad(n, 2);
      DB.items.push({ id: id, sku: 'SKU-' + pad(n, 3), name: name, cat: document.getElementById('itCat').value, unit: document.getElementById('itUnit').value, cost: +document.getElementById('itCost').value || 0, price: +document.getElementById('itPrice').value || 0, min: +document.getElementById('itMin').value || 0, open: 0 });
      var op = +document.getElementById('itOpen').value || 0;
      if (op) DB.opening.push({ itemId: id, wh: 'W1', qty: op });
      persist(); closeModal(); toast('تم إضافة الصنف', 'ok'); render();
    },
    addSupplier: function () {
      var body = '<div class="form-grid c2"><div class="field span2"><label>اسم المورد</label><input id="spName"></div><div class="field"><label>المسؤول</label><input id="spContact"></div><div class="field"><label>الموبايل</label><input id="spPhone" placeholder="01xxxxxxxxx"></div><div class="field span2"><label>العنوان</label><input id="spAddr"></div></div>';
      modal('مورد جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveSupplier()">حفظ</button>');
    },
    saveSupplier: function () {
      var name = document.getElementById('spName').value.trim();
      if (!name) return toast('اكتب اسم المورد', 'err');
      var n = nextSeq(DB.suppliers);
      DB.suppliers.push({ id: 'S' + pad(n, 2), name: name, contact: document.getElementById('spContact').value, phone: document.getElementById('spPhone').value, addr: document.getElementById('spAddr').value });
      persist(); closeModal(); toast('تم إضافة المورد', 'ok'); render();
    },
    draftSet: function (k, v) { if (ST.draft) ST.draft[k] = v; },
    lineAdd: function (kind) {
      if (!ST.draft) return;
      syncLines();
      var first = DB.items[0].id;
      if (kind === 'receipt') ST.draft.items.push({ itemId: first, qty: 10, cost: DB.items[0].cost });
      else ST.draft.items.push({ itemId: first, qty: 5 });
      render();
    },
    lineSet: function (i, k, v) { if (!ST.draft) return; ST.draft.items[i][k] = (k === 'qty' || k === 'cost') ? (+v || 0) : v; },
    lineRemove: function (i) { if (!ST.draft) return; syncLines(); ST.draft.items.splice(i, 1); if (!ST.draft.items.length) ST.draft.items.push({ itemId: DB.items[0].id, qty: 1, cost: DB.items[0].cost }); render(); },
    cancelDraft: function () { ST.draft = null; DB.countDraft = null; persist(); go('dashboard'); },
    saveReceipt: saveReceipt, saveIssue: saveIssue, saveTransfer: saveTransfer, saveCount: saveCount,
    countWh: function (w) { var d0 = ST.draft || {}; ST.draft = { wh: w, date: d0.date || nowISO(), kind: d0.kind || 'monthly', period: d0.period || nowISO().slice(0, 7), by: d0.by || '', actual: d0.actual || {} }; DB.countDraft = ST.draft; persist(); render(); },
    countKind: function (k) { if (!ST.draft) return; ST.draft.kind = k; ST.draft.period = k === 'annual' ? String(ST.draft.period || nowISO()).slice(0, 4) : (String(ST.draft.period || nowISO().slice(0, 7)).slice(0, 7) || nowISO().slice(0, 7)); DB.countDraft = ST.draft; persist(); render(); },
    countPeriod: function (v) { if (!ST.draft) return; ST.draft.period = String(v || ''); DB.countDraft = ST.draft; persist(); render(); },
    printCount: printCount,
    countSet: function (id, v) { if (!ST.draft) return; ST.draft.actual[id] = v; DB.countDraft = ST.draft; persist(); render(); },
  };
  window.App = App;

  /* ---------- تسطيب البرنامج ---------- */
  App.install = function () {
    if (isStandalone()) return toast('البرنامج متسطّب على الجهاز بالفعل', 'ok');
    if (!INSTALL.prompt) return App.installHelp();
    var p = INSTALL.prompt;
    try { p.prompt(); } catch (e) { return App.installHelp(); }
    var done = p.userChoice || Promise.resolve({ outcome: 'dismissed' });
    done.then(function (c) {
      toast(c && c.outcome === 'accepted' ? 'تمام — البرنامج بيتسطّب' : 'التسطيب اتلغى، تقدر تجربه تاني من الإعدادات', c && c.outcome === 'accepted' ? 'ok' : '');
      INSTALL.prompt = null;
      render();
    });
  };
  App.installHelp = function () {
    var body = '<div class="notice">' + ic('download') + '<div>التسطيب بيخلي البرنامج يفتح من أيقونة على الشاشة، في نافذة لوحده، ومن غير نت.</div></div>';
    body += '<div class="table-wrap mt"><table class="tb"><thead><tr><th>الجهاز</th><th>الخطوات</th></tr></thead><tbody>' +
      '<tr><td class="strong">كروم على الكمبيوتر</td><td class="small">فوق يمين في المتصفح ⋮ ← «تسطيب نظام إدارة المخازن» أو من الأيقونة في شريط العنوان.</td></tr>' +
      '<tr><td class="strong">كروم على أندرويد</td><td class="small">⋮ ← «إضافة إلى الشاشة الرئيسية» / «تسطيب التطبيق».</td></tr>' +
      '<tr><td class="strong">سفاري على الآيفون</td><td class="small">زرار المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية» ← إضافة.</td></tr>' +
      '</tbody></table></div>';
    body += '<div class="notice warn mt">' + ic('alert') + '<div>لو زرار «تسطيب» مش ظاهر، يعني المتصفح لسه مش جاهز للتسطيب — افتح البرنامج من لينك https (مش ملف محلي) وجرب تاني.</div></div>';
    modal('تسطيب البرنامج', body, '<button class="btn btn-pri" onclick="App.closeModal()">تمام</button>');
  };
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    INSTALL.prompt = e;
    try { render(); } catch (x) {}
  });
  window.addEventListener('appinstalled', function () {
    INSTALL.prompt = null;
    try { toast('البرنامج بقى على شاشة جهازك', 'ok'); render(); } catch (x) {}
  });
  window.MKINSTALL = { ready: installReady, standalone: isStandalone, state: function () { return { ready: installReady(), standalone: isStandalone(), ios: isIOS() }; } };

  /* ---------- أفعال المستخدمين والدعوات ---------- */
  App.invite = function (uid) {
    var u = byId(DB.users, uid); if (!u) return;
    DB.invites = DB.invites || [];
    var code = newInviteCode();
    while (DB.invites.filter(function (x) { return x.code === code; }).length) code = newInviteCode();
    var rec = { code: code, userId: uid, name: u.name, role: u.role, phone: u.phone || '', at: nowISO(), used: false };
    DB.invites.push(rec);
    persist();
    var link = inviteLink(code);
    var wa = waNumber(u.phone);
    var msg = 'أهلاً ' + u.name + '، دعتك ' + DB.company.name + ' للدخول على نظام المخازن. لينك الدعوة: ' + link;
    var body = '<div class="notice">' + ic('users') + '<div>ده لينك دعوة شخصي لـ <b>' + esc(u.name) + '</b> (' + esc(roleName(u.role)) + ') — يفتح على الموبايل أو الكمبيوتر.</div></div>';
    body += '<div class="field mt"><label>لينك الدعوة</label><input id="invLink" readonly value="' + esc(link) + '" style="direction:ltr;text-align:left;font-size:12px"></div>';
    body += '<div class="grid g-2 mt"><div class="kpi"><div class="lbl">كود الدعوة</div><div class="val mono" style="font-size:17px">' + esc(code) + '</div></div><div class="kpi"><div class="lbl">الموبايل</div><div class="val mono" style="font-size:15px">' + esc(u.phone || 'مفيش رقم') + '</div></div></div>';
    body += '<div class="notice warn mt">' + ic('alert') + '<div>اللينك خاص بالموظف ده لوحده. لو بعته لحد تاني، اعمل دعوة جديدة.</div></div>';
    var foot = '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn" onclick="App.copyLink(\'' + link + '\')">نسخ اللينك</button>';
    if (wa) foot += '<a class="btn btn-pri" target="_blank" rel="noopener" style="background:#25D366;border-color:#1da851" href="https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) + '">إرسال واتساب</a>';
    modal('دعوة ' + esc(u.name), body, foot);
    render();
  };
  App.inviteAll = function () {
    var act = DB.users.filter(function (u) { return u.active && u.phone; });
    if (!act.length) return toast('مفيش مستخدمين نشطين بأرقام موبايل', 'err');
    var rows = act.map(function (u) { return '<tr><td class="strong">' + esc(u.name) + '</td><td class="small">' + esc(roleName(u.role)) + '</td><td class="t-center mono small">' + esc(u.phone) + '</td><td class="t-center"><button class="btn btn-sm btn-gold" onclick="App.invite(\'' + u.id + '\')">دعوة</button></td></tr>'; }).join('');
    modal('دعوة الموظفين', '<div class="notice">' + ic('users') + '<div>كل موظف بياخد لينك خاص بيه. دوس «دعوة» جنبه وابعتهوله على واتساب.</div></div><div class="table-wrap mt"><table class="tb"><thead><tr><th>الموظف</th><th>الصلاحية</th><th class="t-center">الموبايل</th><th class="t-center">دعوة</th></tr></thead><tbody>' + rows + '</tbody></table></div>', '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
  };
  App.copyLink = function (link) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () { toast('اتنسخ اللينك', 'ok'); }, function () { toast('انسخ اللينك من الخانة', 'err'); });
        return;
      }
    } catch (e) {}
    var el = document.getElementById('invLink');
    if (el) { el.select(); try { document.execCommand('copy'); toast('اتنسخ اللينك', 'ok'); } catch (e) { toast('انسخ اللينك من الخانة', 'err'); } }
  };
  App.addUser = function () {
    var body = '<div class="form-grid c2"><div class="field span2"><label>الاسم</label><input id="usName" placeholder="اسم الموظف"></div><div class="field"><label>الصلاحية</label><select id="usRole">' + Object.keys(ROLE_NAMES).map(function (k) { return '<option value="' + k + '">' + esc(ROLE_NAMES[k]) + '</option>'; }).join('') + '</select></div><div class="field"><label>الموبايل</label><input id="usPhone" placeholder="01xxxxxxxxx"></div></div>';
    modal('مستخدم جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveUser()">حفظ ودعوة</button>');
  };
  App.saveUser = function () {
    var name = (document.getElementById('usName').value || '').trim();
    if (!name) return toast('اكتب اسم الموظف', 'err');
    var role = document.getElementById('usRole').value;
    var phone = (document.getElementById('usPhone').value || '').trim();
    var n = nextSeq(DB.users);
    var u = { id: 'U' + n, name: name, role: role, title: roleName(role), phone: phone, active: true, last: 'لسه' };
    DB.users.push(u);
    persist();
    closeModal();
    toast('تم إضافة المستخدم', 'ok');
    render();
    App.invite(u.id);
  };
  App.toggleUser = function (uid) {
    var u = byId(DB.users, uid); if (!u) return;
    u.active = !u.active; persist(); render();
    toast(u.active ? 'تم تنشيط المستخدم' : 'تم إيقاف المستخدم', 'ok');
  };



/* ===== تنبيه نفاد المخزون: صفارة صوتية + شريط أحمر + قائمة من الهيدر ===== */
  function audioCtor() { return window.AudioContext || window.webkitAudioContext; }
  var AC = null, ARMED = false, LAST_SIG = '', BEEPS = 0;

  function ensureCtx() {
    try {
      var C = audioCtor(); if (!C) return null;
      if (!AC) AC = new C();
      if (AC.state === 'suspended' && AC.resume) AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  /* نغمة صفارة: مربع ١١٨٠ هرتز + ٨٨٠ هرتز */
  function tone(ctx, freq, start, dur, gainVal, type) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainVal, start + 0.012);
    g.gain.setValueAtTime(gainVal, start + Math.max(0.05, dur - 0.035));
    g.gain.linearRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(start); o.stop(start + dur + 0.03);
  }
  function gainOf() { return Math.max(0.03, Math.min(1, +snd().volume || 0.7)) * 0.32; }
  function beep(times) {
    if (!snd().sound) return false;
    var ctx = ensureCtx(); if (!ctx) return false;
    var g = gainOf(), t = ctx.currentTime + 0.03, n = Math.min(times || 2, 4);
    for (var i = 0; i < n; i++) {
      tone(ctx, 1180, t, 0.13, g, 'square');
      tone(ctx, 880, t + 0.17, 0.13, g, 'square');
      t += 0.36;
    }
    BEEPS += n;
    return true;
  }
  function arm() {
    if (ARMED) return;
    var ctx = ensureCtx();
    if (!ctx) return;
    ARMED = true;
    checkAlarm(true);
  }
  function checkAlarm(force) {
    if (!ARMED) return;
    var low = lowStock();
    if (!low.length) { LAST_SIG = ''; return; }
    var sig = low.map(function (x) { return x.it.id + ':' + x.qty; }).join('|');
    if (sig === LAST_SIG && !force) return;
    LAST_SIG = sig;
    beep(low.filter(function (x) { return x.qty <= 0; }).length ? 3 : 2);
  }
  function stockBanner() {
    var low = lowStock();
    if (!low.length) return '';
    var out = low.filter(function (x) { return x.qty <= 0; }).length;
    return '<div class="stock-banner" onclick="App.go(\'alerts\')" role="alert">' + ic('alert') +
      '<div><b>' + low.length + ' صنف محتاج تزويد</b> — ' + out + ' صنف نفد تماماً و' + (low.length - out) + ' تحت الحد الأدنى</div>' +
      '<span class="sb-go">اعرض التنبيهات ›</span></div>';
  }
  function viewSettings() {
    var s = snd();
    var low = lowStock();
    var html = '<div class="page-head"><div><h1>الإعدادات</h1><p>الصفارة وحدود النقص لكل صنف</p></div><div class="page-actions"><button class="btn" onclick="App.beepTest()">' + ic('bell') + ' تجربة الصفارة</button><button class="btn btn-pri" onclick="App.go(\'alerts\')">' + ic('alert') + ' التنبيهات (' + low.length + ')</button></div></div>';

    var instState = isStandalone() ? chip('متسطّب على الجهاز', 'green') : (installReady() ? chip('جاهز للتسطيب', 'gold') : chip('افتحه من كروم أو سفاري', 'gray'));
    html += '<div class="card mb"><div class="card-head"><h3>تسطيب البرنامج</h3><div class="tools">' + instState + '</div></div><div class="card-body" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<img src="assets/icons/icon-192.png" alt="" width="56" height="56" style="border-radius:14px;flex:0 0 56px">' +
      '<div style="flex:1;min-width:200px"><b style="font-size:13.5px">' + esc(DB.company.name) + '</b><div class="small muted">سطّبه على الموبايل أو الكمبيوتر: يفتح في نافذة لوحده، وأيقونته على الشاشة، وبيشتغل من غير نت.</div></div>' +
      '<button class="btn btn-pri" onclick="App.install()">' + ic('download') + ' تسطيب البرنامج</button></div></div>';

    html += '<div class="card mb"><div class="card-head"><h3>نسخة احتياطية</h3></div><div class="card-body" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px" class="small muted">نزّل نسخة من كل بياناتك (أصناف، أذون، تحويلات، جرد) كملف JSON، وارجعها في أي وقت أو على جهاز تاني.</div><button class="btn" onclick="App.exportJson()">' + ic('download') + ' تنزيل نسخة</button><label class="btn" style="cursor:pointer">' + ic('upload') + ' استرجاع نسخة<input type="file" accept=".json,application/json" style="display:none" onchange="App.importJson(this)"></label></div></div>' +
      '<div class="card mb"><div class="card-head"><h3>بيانات التجربة</h3></div><div class="card-body" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. اسم الشركة والمخازن والإعدادات بيفضلوا زي ما هما.</div>' +
      '<button class="btn" style="background:#b3261e;color:#fff;border-color:#b3261e" onclick="App.confirmWipe()">🗑 حذف البيانات الوهمية</button></div></div>';

    html += '<div class="grid g-2">';
    html += '<div class="card"><div class="card-head"><h3>صفارة نفاد المخزون</h3><div class="tools">' + (s.sound ? chip('شغالة', 'green') : chip('مكتومة', 'gray')) + '</div></div><div class="card-body">' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px"><button class="sw ' + (s.sound ? 'on' : '') + '" onclick="App.toggleSound()"><i></i>' + (s.sound ? 'الصفارة شغالة' : 'الصفارة مكتومة') + '</button>' +
      '<div class="field" style="flex:1;min-width:180px"><label>مستوى الصوت: <b id="volLbl">' + Math.round(s.volume * 100) + '%</b></label><input type="range" min="10" max="100" value="' + Math.round(s.volume * 100) + '" oninput="App.setVolume(this.value)" style="width:100%"></div></div>' +
      '<div class="notice">' + ic('bell') + '<div>الصفارة بتزمر أول ما تلمس الشاشة (المتصفح بيمنع الصوت قبل أول تفاعل)، وبعد كده بتزمر كل مرة صنف يوصل للحد الأدنى أو يخلص. فيه زرار كتم في الهيدر.</div></div>' +
      '<div class="dl mt"><dt>أصناف تحت الحد الأدنى</dt><dd>' + low.length + ' صنف</dd><dt>أصناف نفدت</dt><dd>' + low.filter(function (x) { return x.qty <= 0; }).length + ' صنف</dd><dt>عدد النغمات من آخر تحميل</dt><dd>' + BEEPS + '</dd></div>' +
      '</div></div>';

    html += '<div class="card"><div class="card-head"><h3>حدود النقص</h3><div class="tools"><span class="small muted">عدّل الحد الأدنى لأي صنف</span></div></div><div class="table-wrap" style="max-height:520px;overflow:auto"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الرصيد</th><th class="t-center">الحد الأدنى</th><th class="t-center">الحالة</th></tr></thead><tbody>';
    DB.items.forEach(function (it) {
      var q = stockOf(it.id);
      html += '<tr><td class="strong">' + esc(it.name) + '<div class="tiny muted mono">' + esc(it.sku) + '</div></td><td class="t-center num">' + fmt(q) + '</td>' +
        '<td class="t-center"><input type="number" min="0" value="' + it.min + '" style="max-width:90px" onchange="App.setMin(\'' + it.id + '\',this.value)"></td>' +
        '<td class="t-center">' + stateChip(it.id) + '</td></tr>';
    });
    html += '</tbody></table></div></div>';
    html += '</div>';
    return html;
  }

  window.MKALARM = {
    arm: arm, beep: beep, check: checkAlarm, state: function () { return { armed: ARMED, ctx: AC ? AC.state : 'none', beeps: BEEPS, sound: snd().sound, volume: snd().volume, sig: LAST_SIG }; },
    /* اختبار فعلي: بنرسم نفس النغمة في OfflineAudioContext وبنجيب أعلى قيمة وRMS */
    selfTest: function () {
      var C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!C) return Promise.resolve(null);
      var rate = 44100, ctx = new C(1, Math.round(rate * 1.2), rate);
      var g = gainOf();
      tone(ctx, 1180, 0.02, 0.13, g, 'square');
      tone(ctx, 880, 0.19, 0.13, g, 'square');
      return ctx.startRendering().then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, sum = 0;
        for (var i = 0; i < d.length; i++) { var v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; }
        return { peak: +peak.toFixed(4), rms: +Math.sqrt(sum / d.length).toFixed(4), samples: d.length, seconds: +(d.length / rate).toFixed(2) };
      });
    }
  };

  document.addEventListener('pointerdown', arm, true);
  document.addEventListener('keydown', arm, true);
  document.addEventListener('touchstart', arm, true);

  App.alertsMenu = function () {
    var low = lowStock();
    var body;
    if (!low.length) body = '<div class="notice ok">' + ic('box') + '<div>مفيش أي صنف تحت الحد الأدنى دلوقتي.</div></div>';
    else {
      body = '<div class="notice warn">' + ic('alert') + '<div><b>' + low.length + ' صنف</b> محتاج تزويد — ' + low.filter(function (x) { return x.qty <= 0; }).length + ' نفد تماماً.</div></div>';
      body += '<div class="table-wrap mt"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الرصيد</th><th class="t-center">الحد الأدنى</th><th class="t-center">المقترح</th></tr></thead><tbody>' + low.slice(0, 12).map(function (x) {
        return '<tr><td class="strong">' + esc(x.it.name) + '</td><td class="t-center">' + (x.qty <= 0 ? chip('نفد', 'red') : fmt(x.qty)) + '</td><td class="t-center num">' + fmt(x.it.min) + '</td><td class="t-center num">' + fmt(Math.max(x.it.min * 2 - x.qty, 0)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      if (low.length > 12) body += '<div class="small muted mt">و' + (low.length - 12) + ' صنف كمان في صفحة التنبيهات.</div>';
    }
    body += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="sw ' + (snd().sound ? 'on' : '') + '" onclick="App.toggleSound()"><i></i>' + (snd().sound ? 'الصفارة شغالة' : 'الصفارة مكتومة') + '</button><button class="btn btn-sm" onclick="App.beepTest()">' + ic('bell') + ' تجربة الصوت</button></div>';
    modal('تنبيهات المخزون', body, '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn btn-pri" onclick="App.closeModal();App.go(\'alerts\')">كل التنبيهات</button>', 'wide');
  };
  App.toggleSound = function () {
    var s = snd();
    s.sound = !s.sound;
    persist();
    if (s.sound) { ARMED = true; ensureCtx(); beep(1); }
    toast(s.sound ? 'الصفارة اتشغلت' : 'الصفارة اتكتمت', s.sound ? 'ok' : '');
    render();
  };
  App.setVolume = function (v) {
    snd().volume = Math.max(0.1, Math.min(1, (+v || 70) / 100));
    persist();
    var lbl = document.getElementById('volLbl');
    if (lbl) lbl.textContent = Math.round(snd().volume * 100) + '%';
  };
  App.beepTest = function () {
    ARMED = true;
    var ok = beep(2);
    toast(ok ? 'الصفارة اتشغلت' : 'الصوت مكتوم — شغّل الصفارة الأول', ok ? 'ok' : 'err');
  };
  App.setMin = function (id, v) {
    var it = item(id); if (!it) return;
    it.min = Math.max(0, +v || 0);
    persist();
    toast('تم تحديث الحد الأدنى: ' + it.name, 'ok');
    render();
    checkAlarm(false);
  };

/* ===== المستخدمين والدعوات ===== */
  var ROLE_NAMES = { admin: 'مدير النظام', keeper: 'أمين مخزن', accountant: 'محاسبة مخازن', viewer: 'مراجع مخازن' };
  function roleName(r) { return ROLE_NAMES[r] || r; }
  function waNumber(phone) {
    var d = String(phone || '').replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.charAt(0) === '0') d = '20' + d.slice(1);
    return d;
  }
  function inviteLink(code) { return location.origin + location.pathname + '#/join/' + code; }
  function newInviteCode() {
    var s = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    for (var i = 0; i < 5; i++) out += s.charAt(Math.floor(Math.random() * s.length));
    return 'MD' + out;
  }

  function viewUsers() {
    var inv = DB.invites || [];
    var active = DB.users.filter(function (u) { return u.active; }).length;
    var html = '<div class="page-head"><div><h1>المستخدمين</h1><p>' + DB.users.length + ' مستخدم · ' + active + ' نشط · ' + inv.length + ' دعوة</p></div><div class="page-actions"><button class="btn" onclick="App.addUser()">' + ic('plus') + ' مستخدم جديد</button><button class="btn btn-pri" onclick="App.inviteAll()">' + ic('users') + ' دعوة الكل واتساب</button></div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>المستخدم</th><th>الصلاحية</th><th class="t-center">الموبايل</th><th class="t-center hide-sm">آخر دخول</th><th class="t-center">الحالة</th><th class="t-center">دعوة</th></tr></thead><tbody>';
    DB.users.forEach(function (u) {
      html += '<tr><td class="strong">' + esc(u.name) + '<div class="tiny muted">' + esc(u.title || roleName(u.role)) + '</div></td>' +
        '<td class="small">' + esc(roleName(u.role)) + '</td>' +
        '<td class="t-center mono small">' + esc(u.phone || '—') + '</td>' +
        '<td class="t-center small hide-sm">' + esc(u.last || '—') + '</td>' +
        '<td class="t-center">' + (u.active ? chip('نشط', 'green') : chip('موقوف', 'gray')) + '</td>' +
        '<td class="t-center"><button class="btn btn-sm btn-gold" onclick="App.invite(\'' + u.id + '\')">' + ic('users') + ' دعوة</button></td></tr>';
    });
    html += '</tbody></table></div></div>';

    html += '<div class="card mt"><div class="card-head"><h3>الدعوات المرسلة</h3><div class="tools"><span class="small muted">لينك شخصي لكل موظف</span></div></div>';
    if (!inv.length) html += '<div class="card-body">' + empty('لسه مفيش دعوات — اضغط «دعوة» جنب أي مستخدم') + '</div>';
    else {
      html += '<div class="table-wrap"><table class="tb"><thead><tr><th>الموظف</th><th class="t-center">الكود</th><th class="t-center hide-sm">التاريخ</th><th class="t-center">الحالة</th><th class="t-center">إرسال</th></tr></thead><tbody>';
      inv.slice().reverse().forEach(function (v) {
        var link = inviteLink(v.code);
        var wa = waNumber(v.phone);
        html += '<tr><td class="strong">' + esc(v.name) + '<div class="tiny muted">' + esc(roleName(v.role)) + '</div></td>' +
          '<td class="t-center mono">' + esc(v.code) + '</td>' +
          '<td class="t-center small hide-sm">' + dAr(v.at) + '</td>' +
          '<td class="t-center">' + (v.used ? chip('اتفتحت', 'green') : chip('لسه', 'amber')) + '</td>' +
          '<td class="t-center"><button class="btn btn-sm" onclick="App.copyLink(\'' + link + '\')">نسخ</button> ' +
          (wa ? '<a class="btn btn-sm" style="color:#0f7a44;border-color:#bce8cf" target="_blank" rel="noopener" href="https://wa.me/' + wa + '?text=' + encodeURIComponent('أهلاً ' + v.name + '، دعتك ' + DB.company.name + ' للدخول على نظام المخازن. لينك الدعوة: ' + link) + '">واتساب</a>' : '<span class="muted small">مفيش رقم</span>') +
          '</td></tr>';
      });
      html += '</tbody></table></div>';
    }
    html += '</div>';
    return html;
  }

  function viewJoin(code) {
    var inv = (DB.invites || []).filter(function (x) { return x.code === String(code || '').toUpperCase(); })[0];
    if (!inv) {
      return '<div class="card" style="max-width:560px;margin:40px auto"><div class="card-body" style="text-align:center">' +
        '<div class="lock-ico" style="margin:6px auto 12px">' + ic('alert') + '</div><h2 style="font-size:19px;margin-bottom:8px">لينك الدعوة غير صحيح</h2>' +
        '<p class="muted" style="font-size:13px">اتأكد إن اللينك كامل، أو اطلب من مدير النظام يبعتلك دعوة جديدة.</p>' +
        '<button class="btn btn-pri" style="margin-top:12px" onclick="App.go(\'dashboard\')">الدخول على النظام</button></div></div>';
    }
    if (!inv.used) { inv.used = true; persist(); }
    return '<div class="card" style="max-width:620px;margin:30px auto"><div class="card-body" style="text-align:center">' +
      '<div class="brand-mark" style="margin:0 auto 14px;width:56px;height:56px;font-size:24px">' + esc(DB.company.short.charAt(0)) + '</div>' +
      '<h2 style="font-size:20px;margin-bottom:6px">أهلاً ' + esc(inv.name) + '</h2>' +
      '<p class="muted" style="font-size:13px;margin-bottom:16px">دعتك <b>' + esc(DB.company.name) + '</b> للدخول على نظام إدارة المخازن بصلاحية <b>' + esc(roleName(inv.role)) + '</b>.</p>' +
      '<div class="notice" style="text-align:right">' + ic('shield') + '<div>اللينك ده خاص بك انت لوحدك — متبعتوش لحد تاني. الدعوة اتفتحت بتاريخ ' + dAr(nowISO()) + '.</div></div>' +
      '<button class="btn btn-pri" style="margin-top:16px;width:100%;justify-content:center" onclick="App.go(\'dashboard\')">ابدأ الشغل</button>' +
      '<div class="small muted" style="margin-top:10px">كود الدعوة: <b class="mono">' + esc(inv.code) + '</b></div></div></div>';
  }

  /* ---------- الراوتر ---------- */
  function render() {
    if (window.LIC && LIC.locked()) { document.getElementById('app').innerHTML = LIC.lockHtml(); return; }
    renderSidebar(); renderTopbar();
    var html = '';
    switch (ST.route) {
      case 'dashboard': html = viewDashboard(); break;
      case 'items': html = viewItems(); break;
      case 'warehouses': html = viewWarehouses(); break;
      case 'warehouse': html = viewWarehouse(ST.args[0]); break;
      case 'alerts': html = viewAlerts(); break;
      case 'receipts': html = viewReceipts(); break;
      case 'receipt-new': html = viewReceiptNew(); break;
      case 'issues': html = viewIssues(); break;
      case 'issue-new': html = viewIssueNew(); break;
      case 'transfers': html = viewTransfers(); break;
      case 'transfer-new': html = viewTransferNew(); break;
      case 'counts': html = viewCounts(); break;
      case 'count-new': html = viewCountNew(); break;
      case 'suppliers': html = viewSuppliers(); break;
      case 'reports': html = viewReports(); break;
      case 'settings': html = viewSettings(); break;
      case 'users': html = viewUsers(); break;
      case 'join': html = viewJoin(ST.args[0]); break;
      default: html = viewDashboard();
    }
    document.getElementById('view').innerHTML = (ST.route === 'join' ? '' : stockBanner()) + html;
    window.scrollTo(0, 0);
    checkAlarm(false);
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('drawerMask').classList.remove('show');
  }
  function parseHash() {
    var h = (location.hash || '#/dashboard').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    ST.route = parts[0] || 'dashboard';
    ST.args = parts.slice(1);
  }
  function go(route, arg) {
    if (ST.route !== route) ST.draft = null;
    location.hash = '#/' + route + (arg ? '/' + arg : '');
  }

  /* ---------- التشغيل ---------- */
  function boot() {
    loadDB();
    parseHash();
    window.addEventListener('hashchange', function () { parseHash(); render(); });
    if (window.LIC && typeof LIC.boot === 'function') { try { LIC.boot(function () { render(); }); } catch (e) { } }
    render();   /* الرسم مستقل عن الترخيص — شاشة القفل بتيجي فوق البرنامج */
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
