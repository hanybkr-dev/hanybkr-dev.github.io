/* ===== نظام البروفسير — النواة: الأدوات، البيانات، محرك المحاسبة، الهيكل ===== */
window.PROF = (function () {
  'use strict';
  var P = {};
  var LS_KEY = 'professor_db_v1';
  P.DB = null; P.CACHE = {}; P.views = {};
  P.ST = { route: 'dashboard', args: {}, page: {}, filter: {}, draft: null, user: 'هاني بكر محمد', role: 'مدير النظام' };

  /* ---------- أدوات عامة ---------- */
  function fmt(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function fmt2(n) { n = Number(n) || 0; return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function money(n) { return '<span class="tnum">' + fmt2(n) + '</span> <span class="cur">ج.م</span>'; }
  function money0(n) { return '<span class="tnum">' + fmt(n) + '</span> <span class="cur">ج.م</span>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n, l) { return String(n).padStart(l || 2, '0'); }
  function dAr(iso) { if (!iso) return '—'; var p = String(iso).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function nowISO() { return new Date().toISOString().slice(0, 10); }
  function sum(a, f) { var t = 0; for (var i = 0; i < a.length; i++) t += (f ? f(a[i]) : a[i]) || 0; return t; }
  function byId(arr, id) { if (!arr) return null; for (var i = 0; i < arr.length; i++) if (arr[i].id === id || arr[i].code === id) return arr[i]; return null; }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  P.fmt = fmt; P.fmt2 = fmt2; P.money = money; P.money0 = money0; P.esc = esc; P.dAr = dAr;
  P.nowISO = nowISO; P.sum = sum; P.byId = byId; P.r2 = r2; P.pad = pad;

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
    scale: '<path d="M12 3v18M5 7h14M7 7l-3 7h6zM17 7l-3 7h6zM8 21h8"/>',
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
  /* مدّ الفترة المالية تلقائيًا لو العملية برة الفترة — بيرجّع true لو اتمدّت */
  function ensurePeriod(iso) {
    var s = P.DB.settings || (P.DB.settings = {});
    var d = String(iso || '').slice(0, 10);
    if (!d || d.length < 10) return false;
    if (s.lockedThrough && d <= s.lockedThrough) return false;   // الفترة مقفولة — مفيش تمديد
    var changed = false;
    if (s.periodFrom && d < s.periodFrom) { s.periodFrom = d; changed = true; }
    if (s.periodTo && d > s.periodTo) { s.periodTo = d; changed = true; }
    if (changed) {
      try { toast('التاريخ ' + dAr(d) + ' برة الفترة المالية — الفترة اتمدّت تلقائيًا لـ ' + dAr(s.periodFrom) + ' ← ' + dAr(s.periodTo), 'warn'); } catch (e) {}
    }
    return changed;
  }
  /* ---------- قفل الفترة المالية ---------- */
  function lockedThrough() { return ((P.DB.settings || {}).lockedThrough) || ''; }
  // بيرمي خطأ لو التاريخ جوه فترة مقفولة — بيتنادى قبل أي ترحيل
  function assertOpen(iso) {
    var L = lockedThrough(), d = String(iso || '').slice(0, 10);
    if (!L || d.length < 10) return true;
    if (d <= L) {
      try { toast('الفترة المالية مقفولة لحد ' + dAr(L) + ' — مش ينفع ترحّل بتاريخ ' + dAr(d), 'err'); } catch (e) {}
      throw new Error('period_locked');
    }
    return true;
  }
  P.lockedThrough = lockedThrough;
  P.assertOpen = assertOpen;
  P.ensurePeriod = ensurePeriod;
  function loadDB() {
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { }
    if (raw) { try { P.DB = JSON.parse(raw); } catch (e) { P.DB = null; } }
    if (!P.DB || !P.DB.accounts || !P.DB.entries) { P.DB = window.PROF_SEED(); }
    P.CACHE = {};
  }
  function persist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(P.DB)); }
    catch (e) { toast('مساحة التخزين امتلأت — صدّر نسخة احتياطية', 'err'); }
    P.CACHE = {};
  }
  P.loadDB = loadDB; P.persist = persist;
  function resetDemo() { P.DB = window.PROF_SEED(); persist(); toast('تم إرجاع البيانات التجريبية', 'ok'); render(); }

  /* مسح البيانات الوهمية: بيفضّي كل السجلات ويسيب بيانات الشركة والإعدادات */
  function wipeDemo() {
    var seed = window.PROF_SEED();
    Object.keys(P.DB).forEach(function (k) { if (Array.isArray(P.DB[k])) P.DB[k] = []; });
    /* دليل الحسابات والمستخدمين بيفضلوا جاهزين — دول إعداد مش بيانات */
    if (seed.accounts) P.DB.accounts = seed.accounts;
    if (seed.users) P.DB.users = seed.users;
    P.CACHE = {}; persist(); toast('البيانات الوهمية اتمسحت — البرنامج فاضي جاهز لبياناتك', 'ok'); render();
  }
  P.wipeDemo = wipeDemo;
  P.resetDemo = resetDemo;

  /* ---------- محرك المحاسبة ---------- */
  function accounts() { return P.DB.accounts; }
  function acc(code) { return byId(P.DB.accounts, code); }
  function kids(code) { return P.DB.accounts.filter(function (a) { return a.parent === code; }); }
  function isLeaf(a) { return !P.DB.accounts.some(function (x) { return x.parent === a.code; }); }
  function subcodes(code) {
    var out = [code], stack = [code];
    while (stack.length) {
      var c = stack.pop();
      P.DB.accounts.forEach(function (a) { if (a.parent === c) { out.push(a.code); stack.push(a.code); } });
    }
    return out;
  }
  function leaves() { return P.DB.accounts.filter(isLeaf); }
  P.acc = acc; P.kids = kids; P.isLeaf = isLeaf; P.subcodes = subcodes; P.leaves = leaves;

  function lines(opts) {
    opts = opts || {};
    var out = [];
    P.DB.entries.forEach(function (e) {
      if (opts.from && e.date < opts.from) return;
      if (opts.to && e.date > opts.to) return;
      if (opts.party && e.lines.every(function (l) { return l.party !== opts.party; })) return;
      e.lines.forEach(function (l) {
        if (opts.party && l.party !== opts.party) return;
        out.push({ entry: e, line: l, date: e.date, no: e.no, desc: e.desc, acc: l.acc, debit: l.debit || 0, credit: l.credit || 0, party: l.party });
      });
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.entry.id < b.entry.id ? -1 : 1); });
    return out;
  }
  P.lines = lines;

  function accSum(codes, from, to, party) {
    if (typeof codes === 'string') codes = [codes];
    var d = 0, c = 0;
    lines({ from: from, to: to, party: party }).forEach(function (l) {
      if (codes.indexOf(l.acc) > -1) { d += l.debit; c += l.credit; }
    });
    return { d: r2(d), c: r2(c), raw: r2(d - c) };
  }
  P.accSum = accSum;
  function groupRaw(code, from, to, party) { return accSum(subcodes(code), from, to, party).raw; }
  P.groupRaw = groupRaw;
  function isCreditType(a) { return a && (a.type === 'liability' || a.type === 'equity' || a.type === 'revenue'); }
  function dispBal(code, asOf) {
    var a = acc(code); if (!a) return 0;
    var raw = groupRaw(code, null, asOf);
    return r2(isCreditType(a) ? -raw : raw);
  }
  P.dispBal = dispBal;
  P.isCreditType = isCreditType;

  function entryTotals(e) { var d = 0, c = 0; e.lines.forEach(function (l) { d += l.debit || 0; c += l.credit || 0; }); return { d: r2(d), c: r2(c) }; }
  P.entryTotals = entryTotals;

  function trialBalance(from, to) {
    var rows = [];
    leaves().forEach(function (a) {
      var op = accSum([a.code], null, shiftDay(from, -1)).raw;
      var mv = accSum([a.code], from, to);
      var cl = r2(op + mv.raw);
      if (Math.abs(op) < 0.005 && Math.abs(mv.d) < 0.005 && Math.abs(mv.c) < 0.005) return;
      rows.push({ code: a.code, name: a.name, type: a.type, op: op, d: mv.d, c: mv.c, cl: cl });
    });
    rows.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
    return rows;
  }
  P.trialBalance = trialBalance;

  function shiftDay(iso, n) {
    if (!iso) return null;
    var d = new Date(iso + 'T00:00:00');
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  P.shiftDay = shiftDay;

  function balanceSheet(asOf) {
    var assets = [], liabs = [], eqs = [];
    function bucket(code, arr, sign) {
      var a = acc(code);
      var val = groupRaw(code, null, asOf);
      arr.push({ code: code, name: a ? a.name : code, val: r2(sign * val), lvl: a ? a.level : 3 });
    }
    // الأصول
    kids('1').forEach(function (g) {
      var sub = kids(g.code).map(function (a) { return { code: a.code, name: a.name, val: r2(groupRaw(a.code, null, asOf)), lvl: 3 }; });
      assets.push({ code: g.code, name: g.name, val: r2(groupRaw(g.code, null, asOf)), lvl: 2, sub: sub });
    });
    // الالتزامات
    kids('2').forEach(function (g) {
      var sub = kids(g.code).map(function (a) { return { code: a.code, name: a.name, val: r2(-groupRaw(a.code, null, asOf)), lvl: 3 }; });
      liabs.push({ code: g.code, name: g.name, val: r2(-groupRaw(g.code, null, asOf)), lvl: 2, sub: sub });
    });
    // حقوق الملكية
    kids('3').forEach(function (a) { eqs.push({ code: a.code, name: a.name, val: r2(-groupRaw(a.code, null, asOf)), lvl: 3 }); });
    var rev = -groupRaw('4', null, asOf), exp = groupRaw('5', null, asOf);
    var profit = r2(rev - exp);
    eqs.push({ code: '3999', name: 'صافي ربح الفترة (حتى ' + dAr(asOf) + ')', val: profit, lvl: 3, profit: true });
    var ta = r2(sum(assets, function (x) { return x.val; }));
    var tl = r2(sum(liabs, function (x) { return x.val; }));
    var te = r2(sum(eqs, function (x) { return x.val; }));
    return { assets: assets, liabs: liabs, equity: eqs, totalAssets: ta, totalLiab: tl, totalEquity: te, totalLiabEq: r2(tl + te), diff: r2(ta - tl - te), netProfit: profit, rev: rev, exp: exp };
  }
  P.balanceSheet = balanceSheet;

  function incomeStatement(from, to) {
    var revs = [], exps = [];
    leaves().forEach(function (a) {
      var raw = accSum([a.code], from, to).raw;
      if (a.code.charAt(0) === '4' && Math.abs(raw) > 0.005) revs.push({ code: a.code, name: a.name, val: r2(-raw) });
      if (a.code.charAt(0) === '5' && Math.abs(raw) > 0.005) exps.push({ code: a.code, name: a.name, val: r2(raw) });
    });
    revs.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
    exps.sort(function (a, b) { return a.code < b.code ? -1 : 1; });
    var totalRev = r2(sum(revs, function (x) { return x.val; }));
    var cogs = r2(sum(exps.filter(function (x) { return x.code === '5101'; }), function (x) { return x.val; }));
    var gross = r2(totalRev - cogs);
    var admin = exps.filter(function (x) { return x.code.indexOf('52') === 0; });
    var sell = exps.filter(function (x) { return x.code.indexOf('53') === 0; });
    var other = exps.filter(function (x) { return x.code !== '5101' && x.code.indexOf('52') !== 0 && x.code.indexOf('53') !== 0; });
    var totalAdmin = r2(sum(admin, function (x) { return x.val; }));
    var totalSell = r2(sum(sell, function (x) { return x.val; }));
    var totalOther = r2(sum(other, function (x) { return x.val; }));
    var net = r2(gross - totalAdmin - totalSell - totalOther);
    return { revs: revs, exps: exps, totalRev: totalRev, cogs: cogs, gross: gross, admin: admin, sell: sell, other: other, totalAdmin: totalAdmin, totalSell: totalSell, totalOther: totalOther, net: net, totalExp: r2(totalAdmin + totalSell + totalOther + cogs) };
  }
  P.incomeStatement = incomeStatement;

  function vatReport(from, to) {
    var months = {};
    function m(k) { if (!months[k]) months[k] = { key: k, out: 0, in: 0, paid: 0 }; return months[k]; }
    P.DB.invoices.forEach(function (iv) {
      if (iv.date < from || iv.date > to) return;
      var k = iv.date.slice(0, 7);
      if (iv.type === 'sale') m(k).out += iv.vat; else m(k).in += iv.vat;
    });
    P.DB.returns.forEach(function (rt) {
      if (rt.date < from || rt.date > to) return;
      var k = rt.date.slice(0, 7);
      if (rt.type === 'sale') m(k).out -= rt.vat; else m(k).in -= rt.vat;
    });
    P.DB.entries.forEach(function (e) {
      if (e.source !== 'vat' || e.date < from || e.date > to) return;
      var k = e.date.slice(0, 7);
      var paid = 0;
      e.lines.forEach(function (l) { if (l.acc === '1102' || l.acc === '1101') paid += (l.credit || 0) - (l.debit || 0); });
      m(k).paid += paid;
    });
    var rows = Object.keys(months).sort().map(function (k) {
      var x = months[k];
      return { key: k, out: r2(x.out), in: r2(x.in), due: r2(x.out - x.in), paid: r2(x.paid), left: r2(x.out - x.in - x.paid) };
    });
    return {
      rows: rows,
      totalOut: r2(sum(rows, function (x) { return x.out; })),
      totalIn: r2(sum(rows, function (x) { return x.in; })),
      totalDue: r2(sum(rows, function (x) { return x.due; })),
      totalPaid: r2(sum(rows, function (x) { return x.paid; })),
      totalLeft: r2(sum(rows, function (x) { return x.left; }))
    };
  }
  P.vatReport = vatReport;

  function partyBalance(pid) {
    var op = (P.DB.partyOpening && P.DB.partyOpening[pid]) || 0;
    var s = accSum([pid.charAt(0) === 'C' ? '1103' : '2101'], null, null, pid);
    return r2(pid.charAt(0) === 'C' ? op + s.raw : op - s.raw);
  }
  P.partyBalance = partyBalance;

  function partyLedger(pid) {
    var isC = pid.charAt(0) === 'C';
    var rows = lines({ party: pid }).map(function (l) {
      var amt = isC ? (l.debit - l.credit) : (l.credit - l.debit);
      var kind = l.entry.source;
      return { date: l.date, no: l.no, desc: l.desc, debit: isC ? l.debit : l.credit, credit: isC ? l.credit : l.debit, amt: r2(amt), kind: kind, id: l.entry.id };
    });
    rows.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var bal = (P.DB.partyOpening && P.DB.partyOpening[pid]) || 0, out = [];
    rows.forEach(function (x) { bal = r2(bal + x.amt); x.bal = bal; out.push(x); });
    return { opening: (P.DB.partyOpening && P.DB.partyOpening[pid]) || 0, rows: out, closing: r2(bal) };
  }
  P.partyLedger = partyLedger;

  function cashAccounts() { return P.DB.accounts.filter(function (a) { return a.note === 'cash' || a.note === 'bank'; }); }
  P.cashAccounts = cashAccounts;
  function cashBal(code) { return accSum([code]).raw; }
  P.cashBal = cashBal;

  function monthlySeries(n) {
    var out = [], seen = {};
    P.DB.entries.forEach(function (e) { seen[e.date.slice(0, 7)] = 1; });
    var keys = Object.keys(seen).sort().slice(-(n || 6));
    keys.forEach(function (k) {
      var from = k + '-01', to = k + '-31';
      var inc = incomeStatement(from, to);
      out.push({ key: k, label: monthName(k), rev: inc.totalRev, exp: inc.totalExp, net: inc.net });
    });
    return out;
  }
  P.monthlySeries = monthlySeries;
  function monthName(k) {
    var names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var p = k.split('-'); return names[+p[1] - 1] + ' ' + p[0];
  }
  P.monthName = monthName;

  function period() {
    var f = P.ST.filter;
    return { from: f.from || P.DB.settings.periodFrom, to: f.to || P.DB.settings.periodTo };
  }
  P.period = period;

  /* ---------- الهيكل ---------- */
  var NAV = [
    { g: 'الرئيسية', items: [{ k: 'dashboard', t: 'لوحة التحكم', i: 'grid' }] },
    { g: 'المحاسبة', items: [
      { k: 'accounts', t: 'دليل الحسابات', i: 'list' },
      { k: 'journal', t: 'القيود اليومية', i: 'doc' },
      { k: 'ledger', t: 'دفتر الأستاذ', i: 'book' },
      { k: 'trial', t: 'ميزان المراجعة', i: 'scale' },
      { k: 'balance', t: 'الميزانية العمومية', i: 'shield' },
      { k: 'income', t: 'قائمة الدخل', i: 'chart' }
    ] },
    { g: 'التشغيل', items: [
      { k: 'invoices', t: 'فواتير البيع والشراء', i: 'tag' },
      { k: 'payroll', t: 'الرواتب والموظفين', i: 'user' },
      { k: 'items', t: 'الأصناف والمخزون', i: 'box' },
      { k: 'stocktake', t: 'الجرد الشهري والسنوي', i: 'scale' },
      { k: 'etax', t: 'الفاتورة الإلكترونية', i: 'shield' },
      { k: 'returns', t: 'المرتجعات', i: 'refresh' },
      { k: 'parties', t: 'العملاء والموردون', i: 'users' },
      { k: 'treasury', t: 'الخزائن والبنوك', i: 'wallet' },
      { k: 'taxes', t: 'الضرائب', i: 'percent' }
    ] },
    { g: 'الإدارة', items: [
      { k: 'aging', t: 'أعمار الديون', i: 'chart' },
      { k: 'reports', t: 'التقارير والطباعة', i: 'print' },
      { k: 'settings', t: 'الإعدادات والنسخ الاحتياطي', i: 'gear' }
    ] }
  ];
  var TITLES = {
    dashboard: ['لوحة التحكم', 'نظرة شاملة على حسابات شركة مدار'],
    accounts: ['دليل الحسابات', 'شجرة الحسابات والأرصدة الحالية'],
    journal: ['القيود اليومية', 'تسجيل ومراجعة كل القيود بالمدين والدائن'],
    ledger: ['دفتر الأستاذ', 'حركة كل حساب ورصيده بعد كل عملية'],
    trial: ['ميزان المراجعة', 'أرصدة كل الحسابات في فترة محددة'],
    balance: ['الميزانية العمومية', 'الأصول مقابل الالتزامات وحقوق الملكية'],
    income: ['قائمة الدخل', 'الإيرادات والمصروفات وصافي الربح'],
    invoices: ['فواتير البيع والشراء', 'إصدار الفواتير مع ضريبة القيمة المضافة'],
    payroll: ['الرواتب والموظفين', 'مسير رواتب بيترحّل قيد في الحسابات'],
    items: ['الأصناف والمخزون', 'كميات وأسعار وتقييم المخزون والحد الأدنى'],
    stocktake: ['الجرد', 'جرد شهري وسنوي — الفرق وقيمته وتقرير مطبوع'],
    etax: ['الفاتورة الإلكترونية (ETA)', 'مستندات بصيغة مصلحة الضرائب المصرية'],
    returns: ['المرتجعات', 'مرتجع بيع ومرتجع شراء مع القيد العكسي'],
    parties: ['العملاء والموردون', 'أرصدة وكشوف حساب'],
    treasury: ['الخزائن والبنوك', 'أرصدة النقدية والبنوك والتحويلات'],
    taxes: ['الضرائب', 'ضريبة القيمة المضافة والخصم والإضافة'],
    aging: ['أعمار الديون', 'مين مدينك وكام يوم'],
    reports: ['التقارير والطباعة', 'تقارير جاهزة للعرض والطباعة والتصدير'],
    settings: ['الإعدادات', 'بيانات الشركة والنسخ الاحتياطي']
  };

  function installBlock(where) {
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
    var html = '<div class="brand"><div class="brand-mark">ن</div><div class="brand-txt"><b>نظام البروفسير</b><span>محاسبة متكاملة</span></div></div>';
    NAV.forEach(function (grp) {
      html += '<div class="nav-group"><div class="nav-title">' + grp.g + '</div>';
      grp.items.forEach(function (it) {
        var on = P.ST.route === it.k ? ' active' : '';
        html += '<button class="nav-item' + on + '" onclick="App.go(\'' + it.k + '\')">' + ic(it.i) + '<span>' + it.t + '</span></button>';
      });
      html += '</div>';
    });
    html += '<div class="sidebar-foot">' + installBlock('side') + '<div class="brand-by"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b><span>تطبيقات وأنظمة إدارية</span></div></div>' + waLinks('side-wa') +
      '<div class="tiny" style="color:#7d97b0;margin-top:8px">' + esc(P.DB.company.name) + ' — بيانات تجريبية</div></div>';
    document.getElementById('sidebar').innerHTML = html;
  }

  function renderTopbar() {
    var t = TITLES[P.ST.route] || ['نظام البروفسير', ''];
    var html = '<button class="tb-icon hamburger" onclick="App.toggleDrawer()">' + ic('menu') + '</button>';
    html += '<div><div class="tb-title">' + t[0] + '</div><div class="tb-sub">' + t[1] + '</div></div><div class="tb-spacer"></div>';
    html += '<div class="tb-search">' + ic('search') + '<input placeholder="بحث: فاتورة، عميل، قيد..." onkeydown="if(event.key===\'Enter\')App.quickSearch(this.value)"></div>';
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
    try { location.hash = route; } catch (e) { }
    render();
  }
  P.go = go;

  function routeFromHash() {
    var h = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (h && (P.views[h] || TITLES[h])) P.ST.route = h;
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
  function empty(msg) { return '<div class="empty">' + ic('book') + '<div>' + msg + '</div></div>'; }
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

  var SRC_LABEL = { opening: ['قيد افتتاحي', 'gold'], sale: ['فاتورة بيع', 'green'], purchase: ['فاتورة شراء', 'blue'], return: ['مرتجع', 'amber'], receipt: ['تحصيل', 'green'], payment: ['سداد', 'blue'], expense: ['مصروف', 'red'], depreciation: ['إهلاك', 'gray'], loan: ['قرض', 'amber'], vat: ['ضريبة', 'gold'], transfer: ['تحويل', 'gray'], manual: ['قيد يدوي', 'gray'] };
  function srcChip(s) { var x = SRC_LABEL[s] || [s, 'gray']; return chip(x[0], x[1]); }
  P.srcChip = srcChip;
  function partyName(pid) { var p = byId(P.DB.customers, pid) || byId(P.DB.suppliers, pid); return p ? p.name : (pid || '—'); }
  P.partyName = partyName;

  function repHead(title, sub) {
    var c = P.DB.company;
    return '<div class="print-head"><b>' + esc(c.name) + '</b><span>س.ت ' + esc(c.cr) + ' · ض.ر ' + esc(c.taxId) + '</span><div class="ph-meta">' + esc(title) + '<br>' + esc(sub || '') + '<br>' + dAr(nowISO()) + '</div></div>' +
      '<div class="rep-head"><div class="rep-logo">ن</div><div class="rep-co"><b>' + esc(c.name) + '</b><div>' + esc(c.activity) + '</div><div>' + esc(c.address) + ' · ' + esc(c.phone) + '</div><div>س.ت ' + esc(c.cr) + ' · البطاقة الضريبية ' + esc(c.taxId) + '</div></div>' +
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
    confirmModal('إرجاع البيانات التجريبية', 'كل التعديلات اللي عملتها هتتشال وترجع بيانات شركة مدار التجريبية. تحب تكمل؟', function () { resetDemo(); });
  };
  App.printDoc = function () { window.print(); };
  App.printInvoice = function (id) {
    document.body.classList.add('printing-invoice');
    window.print();
    setTimeout(function () { document.body.classList.remove('printing-invoice'); }, 900);
  };
  App.exportJSON = function () {
    var blob = new Blob([JSON.stringify(P.DB, null, 1)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'professor-backup-' + nowISO() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('تم تصدير نسخة احتياطية', 'ok');
  };
  App.importJSON = function (input) {
    var f = input.files && input.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var d = JSON.parse(rd.result);
        if (!d.accounts || !d.entries) throw new Error('ملف غير صالح');
        P.DB = d; persist(); toast('تم استيراد النسخة الاحتياطية', 'ok'); render();
      } catch (e) { toast('الملف مش نسخة احتياطية صالحة', 'err'); }
    };
    rd.readAsText(f);
  };
  App.quickSearch = function (q) {
    q = (q || '').trim(); if (!q) return;
    var inv = P.DB.invoices.filter(function (i) { return i.no.indexOf(q) > -1 || partyName(i.partyId).indexOf(q) > -1; })[0];
    if (inv) { P.ST.args.tab = inv.type; P.ST.args.openInvoice = inv.id; go('invoices'); P.ST.args.openInvoice = null; return; }
    var p = P.DB.customers.concat(P.DB.suppliers).filter(function (x) { return x.name.indexOf(q) > -1; })[0];
    if (p) { P.ST.args.tab = p.id.charAt(0) === 'C' ? 'customers' : 'suppliers'; P.ST.args.statement = p.id; go('parties'); P.ST.args.statement = null; return; }
    P.ST.filter.q = q; go('journal');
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
