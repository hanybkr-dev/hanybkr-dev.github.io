/* برنامج إدارة الموارد البشرية — نسخة الويب
   إعداد وبرمجة هاني بكر — 01008219417 */
(function () {
  'use strict';
  var K = 'hr_data_v1';
  var DB = null, CUR = 'dash';

  function $(s, r) { return (r || document).querySelector(s); }
  function el(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function money(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function int(n) { return (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 1 }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dstr(s) { if (!s) return '—'; var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function hm(t) { var p = String(t || '0:0').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthLabel(m) { var p = String(m).split('-'); return MONTHS[(+p[1] || 1) - 1] + ' ' + p[0]; }

  function seedClone() { return JSON.parse(JSON.stringify(window.HR_SEED)); }
  function load() {
    try { var raw = localStorage.getItem(K); if (raw) { DB = JSON.parse(raw); return; } } catch (e) { }
    DB = seedClone(); save();
  }
  function save() { try { localStorage.setItem(K, JSON.stringify(DB)); } catch (e) { } }

  /* ============ الحسابات (نفس معادلات ملف الإكسل) ============ */
  function workdaysInMonth(month) {
    var p = String(month).split('-'), y = +p[0], m = +p[1], d = 1, out = 0;
    while (true) {
      var dt = new Date(y, m - 1, d);
      if (dt.getMonth() !== m - 1) break;
      if (dt.getDay() !== (+DB.settings.weekend || 5)) out++;
      d++;
    }
    return out;
  }
  function leaveDays(code, month) {
    var s = DB.settings, out = 0;
    DB.leaves.forEach(function (l) {
      if (l.code !== code) return;
      var d = new Date(l.fromD), end = new Date(l.toD);
      while (d <= end) {
        if (d.getDay() !== (+s.weekend || 5) && String(l.fromD).slice(0, 7) <= month && month <= String(l.toD).slice(0, 7)) {
          if (String(l.fromD).slice(0, 7) === month || String(l.toD).slice(0, 7) === month) out++;
        }
        d.setDate(d.getDate() + 1);
      }
    });
    return out;
  }
  function paidLeaveDays(code, month) {
    var s = DB.settings, out = 0;
    DB.leaves.forEach(function (l) {
      if (l.code !== code || !l.paid) return;
      var d = new Date(l.fromD), end = new Date(l.toD);
      while (d <= end) {
        var ds = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        if (ds.slice(0, 7) === month && d.getDay() !== (+s.weekend || 5)) out++;
        d.setDate(d.getDate() + 1);
      }
    });
    return out;
  }
  function payrollRow(e, month) {
    var s = DB.settings;
    var rows = DB.attendance.filter(function (a) { return a.code === e.code && String(a.date).slice(0, 7) === month; });
    var late = 0, ot = 0;
    rows.forEach(function (a) {
      var inM = hm(a.inT), outM = hm(a.outT);
      if (outM < inM) outM += 1440;
      late += Math.max(0, inM - hm(s.workStart) - (+s.grace || 0));
      ot += Math.max(0, (outM - inM) / 60 - (+s.stdHours || 8));
    });
    var scheduled = workdaysInMonth(month);
    var present = rows.length;
    var paidLv = paidLeaveDays(e.code, month);
    var absent = Math.max(0, scheduled - present - paidLv);
    var hourly = (+e.basic || 0) / ((+s.absBase || 30) * (+s.stdHours || 8));
    var otVal = ot * hourly * (+s.otFactor || 1.5);
    var lateDed = late / 60 * hourly * (+s.lateFactor || 1);
    var absDed = absent * ((+e.basic || 0) / (+s.absBase || 30));
    var penalty = 0, advDed = 0;
    DB.advances.forEach(function (r) {
      if (r.code !== e.code) return;
      if (r.type === 'جزاء' && String(r.date).slice(0, 7) === month) penalty += +r.amount || 0;
      if (r.type === 'سلفة' && (+r.amount - +r.paid) > 0) advDed += +r.installment || 0;
    });
    var ins = e.insured ? (+e.basic || 0) * (+s.insEmp || 0.11) : 0;
    var earn = (+e.basic || 0) + (+e.housing || 0) + (+e.transport || 0) + (+e.other || 0) + otVal;
    var ded = lateDed + absDed + penalty + advDed + ins;
    return {
      code: e.code, name: e.name, dept: e.dept, basic: +e.basic || 0,
      housing: +e.housing || 0, transport: +e.transport || 0, other: +e.other || 0,
      allowances: (+e.housing || 0) + (+e.transport || 0) + (+e.other || 0),
      hourly: hourly, scheduled: scheduled, present: present, paidLv: paidLv, absent: absent,
      late: Math.round(late), ot: Math.round(ot * 100) / 100, otVal: otVal,
      lateDed: lateDed, absDed: absDed, penalty: penalty, advDed: advDed, ins: ins,
      earn: earn, ded: ded, net: Math.round((earn - ded) * 100) / 100
    };
  }
  function payroll(month) { return DB.employees.map(function (e) { return payrollRow(e, month || DB.settings.month); }); }
  function kpis(month) {
    var rows = payroll(month), s = DB.settings;
    var net = 0, absent = 0, late = 0, ot = 0, sched = 0, present = 0;
    rows.forEach(function (r) { net += r.net; absent += r.absent; late += r.late; ot += r.ot; sched += r.scheduled; present += r.present; });
    var advOut = 0, pen = 0;
    DB.advances.forEach(function (r) {
      if (r.type === 'سلفة') advOut += Math.max(0, (+r.amount || 0) - (+r.paid || 0));
      else pen += +r.amount || 0;
    });
    return {
      count: rows.length, net: net, avg: rows.length ? net / rows.length : 0,
      attendance: sched ? present / sched : 0, absent: absent, lateAvg: rows.length ? late / rows.length : 0,
      ot: ot, advOut: advOut, pen: pen
    };
  }

  /* ============ الهيكل ============ */
  var NAV = [
    { id: 'dash', t: 'لوحة التحكم', i: 'grid' },
    { id: 'emp', t: 'الموظفين والأقسام', i: 'users', sec: 'sec-emp' },
    { id: 'att', t: 'الحضور والانصراف', i: 'clock', sec: 'sec-att' },
    { id: 'leave', t: 'الإجازات والأرصدة', i: 'cal', sec: 'sec-leave' },
    { id: 'adv', t: 'السلف والجزاءات', i: 'cash', sec: 'sec-adv' },
    { id: 'pay', t: 'الرواتب', i: 'wallet', sec: 'sec-pay' },
    { id: 'slip', t: 'قسيمة الراتب', i: 'doc', sec: 'sec-pay' },
    { id: 'rep', t: 'التقارير', i: 'chart', sec: 'sec-rep' },
    { id: 'set', t: 'الإعدادات', i: 'gear', sec: 'sec-set' }
  ];
  var ICON = {
    grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M16 12h3"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/>'
  };
  function svg(n, cls) { return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICON[n] || '') + '</svg>'; }

  function shell() {
    var nav = NAV.map(function (n) {
      return '<button class="nav-item' + (n.id === CUR ? ' active' : '') + '" onclick="HR.go(\'' + n.id + '\')">' +
        svg(n.i) + '<span>' + n.t + '</span></button>';
    }).join('');
    el('sidebar').innerHTML =
      '<div class="brand"><div class="brand-mark">HR</div><div class="brand-txt"><b>الموارد البشرية</b><span>إعداد وبرمجة هاني بكر</span></div></div>' +
      '<div class="nav-group"><div class="nav-title">الأقسام</div>' + nav + '</div>' +
      '<div class="sidebar-foot">للتفعيل والدعم<br><b>0100 821 9417</b> · <b>0122 290 3071</b></div>';
    var s = DB.settings;
    el('topbar').innerHTML =
      '<button class="tb-icon hamburger" id="hrMenu" aria-label="القائمة" aria-expanded="false" aria-controls="sidebar" type="button"><span aria-hidden="true">☰</span></button>' +
      '<div><div class="tb-title">' + esc(NAV.filter(function (n) { return n.id === CUR; })[0].t) + '</div>' +
      '<div class="tb-sub">' + esc(s.company) + ' — ' + monthLabel(s.month) + '</div></div>' +
      '<div class="tb-spacer"></div>' +
      '<div id="chip">' + (window.LIC ? LIC.chipHtml() : '') + '</div>' +
      '<button class="tb-icon" title="طباعة" onclick="window.print()">' + svg('doc') + '</button>';
    el('hrMenu').onclick = function () { drawer(!el('sidebar').classList.contains('open')); };
    el('drawerMask').onclick = function () { drawer(false); };
  }
  function drawer(open) { el('sidebar').classList.toggle('open',open); el('drawerMask').classList.toggle('show',open); var b=el('hrMenu'); if (b) b.setAttribute('aria-expanded',String(open)); }
  function go(id) { drawer(false); CUR = id; location.hash = id; render(); }
  function render() {
    shell();
    var v = el('view');
    if (CUR === 'dash') v.innerHTML = viewDash();
    else if (CUR === 'emp') v.innerHTML = viewEmp();
    else if (CUR === 'att') v.innerHTML = viewAtt();
    else if (CUR === 'leave') v.innerHTML = viewLeave();
    else if (CUR === 'adv') v.innerHTML = viewAdv();
    else if (CUR === 'pay') v.innerHTML = viewPay();
    else if (CUR === 'slip') v.innerHTML = viewSlip();
    else if (CUR === 'rep') v.innerHTML = viewRep();
    else v.innerHTML = viewSet();
    v.scrollTop = 0; window.scrollTo(0, 0);
  }

  function pageHead(sec, title, sub, actions) {
    return '<div class="page-head ' + (sec || '') + '"><div><h1><span class="tag-sec"></span>' + title + '</h1><p>' + sub + '</p></div>' +
      '<div class="page-actions">' + (actions || '') + '</div></div>';
  }
  function kpiCard(cls, lbl, val, foot) {
    return '<div class="kpi ' + cls + '"><div class="lbl">' + lbl + '</div><div class="val">' + val + '</div>' +
      (foot ? '<div class="foot">' + foot + '</div>' : '') + '</div>';
  }

  /* ============ لوحة التحكم ============ */
  function viewDash() {
    var k = kpis(), m = DB.settings.month;
    var byDept = {};
    payroll().forEach(function (r) {
      byDept[r.dept] = byDept[r.dept] || { net: 0, n: 0 };
      byDept[r.dept].net += r.net; byDept[r.dept].n++;
    });
    var depts = Object.keys(byDept).sort(function (a, b) { return byDept[b].net - byDept[a].net; });
    var maxNet = Math.max.apply(null, depts.map(function (d) { return byDept[d].net; }).concat([1]));
    var maxN = Math.max.apply(null, depts.map(function (d) { return byDept[d].n; }).concat([1]));
    var bars = depts.map(function (d) {
      return '<div class="hrow"><span>' + esc(d) + '</span><div class="htrack"><div class="hfill" style="width:' +
        Math.round(byDept[d].net / maxNet * 100) + '%"></div></div><span class="hval">' + money(byDept[d].net) + '</span></div>';
    }).join('');
    var bars2 = depts.map(function (d) {
      return '<div class="hrow"><span>' + esc(d) + '</span><div class="htrack"><div class="hfill g" style="width:' +
        Math.round(byDept[d].n / maxN * 100) + '%"></div></div><span class="hval">' + byDept[d].n + ' موظف</span></div>';
    }).join('');

    return pageHead('', 'لوحة تحكم الموارد البشرية', 'كل الأرقام محسوبة تلقائياً من الحضور والإجازات والسلف — الشهر: ' + monthLabel(m),
      '<button class="btn btn-pri" onclick="HR.go(\'pay\')">مسير الرواتب</button>') +
      '<div class="grid g-4">' +
      kpiCard('', 'عدد الموظفين', k.count, 'على رأس العمل') +
      kpiCard('k-green', 'إجمالي صافي الرواتب', money(k.net) + ' <small>' + DB.settings.currency + '</small>', monthLabel(m)) +
      kpiCard('k-gold', 'متوسط صافي الراتب', money(k.avg) + ' <small>' + DB.settings.currency + '</small>', 'لكل موظف') +
      kpiCard('', 'نسبة الحضور', (k.attendance * 100).toFixed(1) + '%', 'من أيام العمل المقررة') +
      '</div><div class="grid g-4" style="margin-top:14px">' +
      kpiCard('k-red', 'أيام الغياب', int(k.absent), 'يوم هذا الشهر') +
      kpiCard('k-amber', 'متوسط التأخير', int(k.lateAvg) + ' <small>دقيقة</small>', 'لكل موظف') +
      kpiCard('', 'إجمالي السلف المتبقية', money(k.advOut) + ' <small>' + DB.settings.currency + '</small>', 'لم تُسدد بعد') +
      kpiCard('k-red', 'إجمالي الجزاءات', money(k.pen) + ' <small>' + DB.settings.currency + '</small>', 'كل الجزاءات المسجلة') +
      '</div>' +
      '<div class="grid g-2" style="margin-top:14px">' +
      '<div class="card"><div class="card-head"><h3>صافي الرواتب حسب القسم</h3><span class="sub">' + monthLabel(m) + '</span></div><div class="card-body"><div class="hbars">' + bars + '</div></div></div>' +
      '<div class="card"><div class="card-head"><h3>توزيع الموظفين على الأقسام</h3><span class="sub">' + k.count + ' موظف</span></div><div class="card-body"><div class="hbars">' + bars2 + '</div></div></div>' +
      '</div>';
  }

  /* ============ الموظفين ============ */
  function viewEmp() {
    var q = (window._empQ || '').trim();
    var rows = DB.employees.filter(function (e) {
      return !q || (e.code + ' ' + e.name + ' ' + e.dept + ' ' + e.job).indexOf(q) > -1;
    });
    var body = rows.map(function (e) {
      return '<tr><td class="mono">' + esc(e.code) + '</td><td class="strong">' + esc(e.name) + '</td><td>' + esc(e.dept) + '</td>' +
        '<td>' + esc(e.job) + '</td><td class="mono">' + dstr(e.hire) + '</td>' +
        '<td class="mono">' + money(e.basic) + '</td><td class="mono">' + money(+e.housing + +e.transport + +e.other) + '</td>' +
        '<td class="mono strong">' + money(+e.basic + +e.housing + +e.transport + +e.other) + '</td>' +
        '<td class="t-center">' + (e.insured ? '<span class="chip chip-green">مؤمن</span>' : '<span class="chip chip-gray">غير مؤمن</span>') + '</td>' +
        '<td class="t-center"><button class="btn btn-sm" onclick="HR.editEmp(\'' + e.code + '\')">تعديل</button> ' +
        '<button class="btn btn-sm btn-danger" onclick="HR.delEmp(\'' + e.code + '\')">حذف</button></td></tr>';
    }).join('');
    var totBasic = rows.reduce(function (a, e) { return a + (+e.basic || 0); }, 0);
    var totAll = rows.reduce(function (a, e) { return a + (+e.basic + +e.housing + +e.transport + +e.other); }, 0);
    return pageHead('sec-emp', 'بيانات الموظفين والأقسام والوظائف', 'الكود هو مفتاح الربط بين كل الأقسام — متغيّرش كود موظف بعد تسجيل حضوره',
      '<input class="tb-search" style="width:220px" placeholder="ابحث بالاسم أو الكود" value="' + esc(q) + '" oninput="HR.searchEmp(this.value)">' +
      '<button class="btn btn-pri" onclick="HR.editEmp()">+ موظف جديد</button>') +
      '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr>' +
      '<th>الكود</th><th>الاسم</th><th>القسم</th><th>الوظيفة</th><th>تاريخ التعيين</th><th>الأساسي</th><th>البدلات</th><th>الراتب الثابت</th><th>التأمين</th><th></th>' +
      '</tr></thead><tbody>' + (body || '<tr><td colspan="10" class="muted t-center">مفيش موظفين مطابقين</td></tr>') + '</tbody>' +
      '<tfoot><tr><td colspan="5">الإجمالي — ' + rows.length + ' موظف</td><td class="mono">' + money(totBasic) + '</td><td class="mono">' + money(totAll - totBasic) + '</td>' +
      '<td class="mono">' + money(totAll) + '</td><td colspan="2"></td></tr></tfoot></table></div></div>';
  }

  /* ============ الحضور ============ */
  function attRows(month) {
    return DB.attendance.filter(function (a) { return String(a.date).slice(0, 7) === (month || DB.settings.month); })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }
  function attCalc(a) {
    var s = DB.settings, inM = hm(a.inT), outM = hm(a.outT);
    if (outM < inM) outM += 1440;
    var late = Math.max(0, inM - hm(s.workStart) - (+s.grace || 0));
    var worked = (outM - inM) / 60;
    var ot = Math.max(0, worked - (+s.stdHours || 8));
    return { late: late, worked: worked, ot: ot, status: late > 0 ? 'تأخير' : 'حاضر' };
  }
  function viewAtt() {
    var m = DB.settings.month, rows = attRows(m).slice(0, 300);
    var body = rows.map(function (a) {
      var c = attCalc(a), e = DB.employees.filter(function (x) { return x.code === a.code; })[0];
      return '<tr><td class="mono">' + dstr(a.date) + '</td><td class="mono">' + esc(a.code) + '</td><td>' + esc(e ? e.name : '—') + '</td>' +
        '<td class="mono">' + esc(a.inT) + '</td><td class="mono">' + esc(a.outT) + '</td><td class="mono">' + c.worked.toFixed(2) + '</td>' +
        '<td class="mono">' + Math.round(c.late) + '</td><td class="mono">' + c.ot.toFixed(2) + '</td>' +
        '<td class="t-center"><span class="chip ' + (c.status === 'تأخير' ? 'st-late' : 'st-present') + '">' + c.status + '</span></td></tr>';
    }).join('');
    var late = rows.reduce(function (x, a) { return x + attCalc(a).late; }, 0);
    return pageHead('sec-att', 'الحضور والانصراف', 'الصق تقرير جهاز البصمة (التاريخ / الكود / الحضور / الانصراف) والبرنامج يحسب الباقي — الشهر: ' + monthLabel(m),
      '<button class="btn" onclick="HR.paste()">لصق من جهاز البصمة</button>' +
      '<button class="btn btn-pri" onclick="HR.addAtt()">+ سجل حضور</button>') +
      '<div class="grid g-4" style="margin-bottom:14px">' +
      kpiCard('', 'سجلات الشهر', rows.length, 'صف حضور') +
      kpiCard('k-amber', 'إجمالي دقائق التأخير', Math.round(late), 'لكل السجلات') +
      kpiCard('k-green', 'متوسط ساعات العمل', (rows.length ? rows.reduce(function (x, a) { return x + attCalc(a).worked; }, 0) / rows.length : 0).toFixed(2), 'ساعة/يوم') +
      kpiCard('', 'أيام العمل المقررة', workdaysInMonth(m), 'بدون يوم الراحة') +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr>' +
      '<th>التاريخ</th><th>الكود</th><th>الموظف</th><th>الحضور</th><th>الانصراف</th><th>ساعات العمل</th><th>تأخير (د)</th><th>إضافي (س)</th><th>الحالة</th>' +
      '</tr></thead><tbody>' + (body || '<tr><td colspan="9" class="t-center muted">مفيش سجلات للشهر ده</td></tr>') + '</tbody></table></div></div>' +
      '<p class="small muted" style="margin-top:10px">بيتم عرض أول 300 سجل للشهر. باقي السجلات محسوبة في الرواتب والتقارير.</p>';
  }

  /* ============ الإجازات ============ */
  function viewLeave() {
    var m = DB.settings.month;
    var bal = DB.employees.map(function (e) {
      var used = 0, sick = 0;
      DB.leaves.forEach(function (l) {
        if (l.code !== e.code) return;
        var d = new Date(l.fromD), end = new Date(l.toD), n = 0;
        while (d <= end) { if (d.getDay() !== (+DB.settings.weekend || 5)) n++; d.setDate(d.getDate() + 1); }
        if (l.type === 'سنوية') used += n; if (l.type === 'مرضية') sick += n;
      });
      return { code: e.code, name: e.name, dept: e.dept, quota: +DB.settings.leaveDays || 21, used: used, left: Math.max(0, (+DB.settings.leaveDays || 21) - used), sick: sick };
    });
    var body = bal.map(function (b) {
      var cls = b.left <= 0 ? 'chip-red' : (b.left <= 5 ? 'chip-amber' : 'chip-green');
      return '<tr><td class="mono">' + esc(b.code) + '</td><td class="strong">' + esc(b.name) + '</td><td>' + esc(b.dept) + '</td>' +
        '<td class="mono">' + b.quota + '</td><td class="mono">' + b.used + '</td>' +
        '<td class="t-center"><span class="chip ' + cls + '">' + b.left + ' يوم</span></td><td class="mono">' + b.sick + '</td></tr>';
    }).join('');
    var recs = DB.leaves.map(function (l, i) {
      var e = DB.employees.filter(function (x) { return x.code === l.code; })[0];
      return '<tr><td class="mono">' + esc(l.code) + '</td><td>' + esc(e ? e.name : '—') + '</td><td>' + esc(l.type) + '</td>' +
        '<td class="mono">' + dstr(l.fromD) + '</td><td class="mono">' + dstr(l.toD) + '</td>' +
        '<td class="t-center">' + (l.paid ? '<span class="chip chip-green">مدفوعة</span>' : '<span class="chip chip-red">بدون أجر</span>') + '</td>' +
        '<td>' + esc(l.note || '') + '</td>' +
        '<td class="t-center"><button class="btn btn-sm btn-danger" onclick="HR.delLeave(' + i + ')">حذف</button></td></tr>';
    }).join('');
    return pageHead('sec-leave', 'الإجازات والأرصدة', 'الرصيد بيتحدّث لوحده — الإجازة المدفوعة بتتخصم من أيام الغياب في الرواتب',
      '<button class="btn btn-pri" onclick="HR.addLeave()">+ إجازة جديدة</button>') +
      '<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>أرصدة الإجازات السنوية</h3><span class="sub">' + monthLabel(m) + '</span></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الموظف</th><th>القسم</th><th>الاستحقاق</th><th>المستخدم</th><th>المتبقي</th><th>مرضية</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h3>سجل الإجازات</h3><span class="sub">' + DB.leaves.length + ' سجل</span></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الموظف</th><th>النوع</th><th>من</th><th>إلى</th><th>مدفوعة؟</th><th>ملاحظات</th><th></th></tr></thead>' +
      '<tbody>' + (recs || '<tr><td colspan="8" class="t-center muted">مفيش إجازات مسجلة</td></tr>') + '</tbody></table></div></div>';
  }

  /* ============ السلف ============ */
  function viewAdv() {
    var body = DB.advances.map(function (r, i) {
      var e = DB.employees.filter(function (x) { return x.code === r.code; })[0];
      var left = Math.max(0, (+r.amount || 0) - (+r.paid || 0));
      return '<tr><td class="mono">' + esc(r.code) + '</td><td>' + esc(e ? e.name : '—') + '</td>' +
        '<td class="t-center"><span class="chip ' + (r.type === 'جزاء' ? 'chip-red' : 'chip-blue') + '">' + esc(r.type) + '</span></td>' +
        '<td class="mono">' + dstr(r.date) + '</td><td class="mono">' + money(r.amount) + '</td><td class="mono">' + money(r.installment) + '</td>' +
        '<td class="mono">' + money(r.paid) + '</td><td class="mono strong">' + money(left) + '</td><td>' + esc(r.note || '') + '</td>' +
        '<td class="t-center"><button class="btn btn-sm btn-danger" onclick="HR.delAdv(' + i + ')">حذف</button></td></tr>';
    }).join('');
    var adv = DB.advances.filter(function (r) { return r.type === 'سلفة'; });
    var pen = DB.advances.filter(function (r) { return r.type === 'جزاء'; });
    var out = adv.reduce(function (a, r) { return a + Math.max(0, (+r.amount || 0) - (+r.paid || 0)); }, 0);
    var penSum = pen.reduce(function (a, r) { return a + (+r.amount || 0); }, 0);
    return pageHead('sec-adv', 'السلف والجزاءات', 'السلفة بتتخصم بقسطها الشهري لحد ما تتسدد، والجزاء بيتخصم في شهره',
      '<button class="btn btn-pri" onclick="HR.addAdv()">+ سلفة أو جزاء</button>') +
      '<div class="grid g-3" style="margin-bottom:14px">' +
      kpiCard('k-gold', 'إجمالي السلف المتبقية', money(out) + ' <small>' + DB.settings.currency + '</small>', adv.length + ' سلفة') +
      kpiCard('k-red', 'إجمالي الجزاءات', money(penSum) + ' <small>' + DB.settings.currency + '</small>', pen.length + ' جزاء') +
      kpiCard('', 'عدد السجلات', DB.advances.length, 'سلف وجزاءات') +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr>' +
      '<th>الكود</th><th>الموظف</th><th>النوع</th><th>التاريخ</th><th>المبلغ</th><th>القسط</th><th>المسدد</th><th>المتبقي</th><th>ملاحظات</th><th></th>' +
      '</tr></thead><tbody>' + (body || '<tr><td colspan="10" class="t-center muted">مفيش سجلات</td></tr>') + '</tbody></table></div></div>';
  }

  /* ============ الرواتب ============ */
  function viewPay() {
    var m = DB.settings.month, rows = payroll(m);
    var body = rows.map(function (r) {
      return '<tr><td class="mono">' + esc(r.code) + '</td><td class="strong">' + esc(r.name) + '</td><td>' + esc(r.dept) + '</td>' +
        '<td class="mono">' + money(r.basic) + '</td><td class="mono">' + money(r.allowances) + '</td>' +
        '<td class="mono">' + money(r.otVal) + '</td><td class="mono">' + money(r.lateDed) + '</td>' +
        '<td class="mono">' + money(r.absDed) + '</td><td class="mono">' + money(r.penalty) + '</td>' +
        '<td class="mono">' + money(r.advDed) + '</td><td class="mono">' + money(r.ins) + '</td>' +
        '<td class="mono">' + money(r.earn) + '</td><td class="mono">' + money(r.ded) + '</td>' +
        '<td class="mono strong">' + money(r.net) + '</td></tr>';
    }).join('');
    var T = rows.reduce(function (a, r) {
      ['basic', 'allowances', 'otVal', 'lateDed', 'absDed', 'penalty', 'advDed', 'ins', 'earn', 'ded', 'net'].forEach(function (k) { a[k] = (a[k] || 0) + r[k]; });
      return a;
    }, {});
    return pageHead('sec-pay', 'مسير الرواتب الشهري', 'كل الخانات محسوبة من الحضور والإجازات والسلف — الشهر: ' + monthLabel(m),
      '<button class="btn" onclick="HR.exportPay()">تصدير CSV</button><button class="btn btn-pri" onclick="window.print()">طباعة</button>') +
      '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr>' +
      '<th>الكود</th><th>الموظف</th><th>القسم</th><th>الأساسي</th><th>البدلات</th><th>الإضافي</th><th>خصم تأخير</th>' +
      '<th>خصم غياب</th><th>جزاءات</th><th>خصم سلف</th><th>تأمينات</th><th>الاستحقاقات</th><th>الخصومات</th><th>الصافي</th>' +
      '</tr></thead><tbody>' + body + '</tbody>' +
      '<tfoot><tr><td colspan="3">الإجمالي — ' + rows.length + ' موظف</td>' +
      '<td class="mono">' + money(T.basic) + '</td><td class="mono">' + money(T.allowances) + '</td><td class="mono">' + money(T.otVal) + '</td>' +
      '<td class="mono">' + money(T.lateDed) + '</td><td class="mono">' + money(T.absDed) + '</td><td class="mono">' + money(T.penalty) + '</td>' +
      '<td class="mono">' + money(T.advDed) + '</td><td class="mono">' + money(T.ins) + '</td>' +
      '<td class="mono">' + money(T.earn) + '</td><td class="mono">' + money(T.ded) + '</td><td class="mono">' + money(T.net) + '</td></tr></tfoot>' +
      '</table></div></div>';
  }

  /* ============ قسيمة الراتب ============ */
  function viewSlip() {
    var m = DB.settings.month, code = window._slipCode || (DB.employees[0] && DB.employees[0].code);
    var e = DB.employees.filter(function (x) { return x.code === code; })[0];
    if (!e) return '<div class="card"><div class="card-body">مفيش موظفين.</div></div>';
    var r = payrollRow(e, m);
    var opts = DB.employees.map(function (x) { return '<option value="' + x.code + '"' + (x.code === code ? ' selected' : '') + '>' + esc(x.code + ' — ' + x.name) + '</option>'; }).join('');
    return pageHead('sec-pay', 'قسيمة الراتب', 'اختار الموظف واطبع القسيمة — جاهزة على A4',
      '<select class="btn" style="min-width:230px" onchange="HR.slip(this.value)">' + opts + '</select>' +
      '<button class="btn btn-pri" onclick="window.print()">طباعة القسيمة</button>') +
      '<div class="slip"><div class="slip-head"><b>' + esc(DB.settings.company) + '</b><span>قسيمة راتب — ' + monthLabel(m) + '</span></div>' +
      '<div class="slip-body">' +
      '<table class="slip-table"><tr><th>الاسم</th><td>' + esc(r.name) + '</td><th>القسم</th><td>' + esc(r.dept) + '</td></tr>' +
      '<tr><th>الكود</th><td class="mono">' + esc(r.code) + '</td><th>الوظيفة</th><td>' + esc(e.job) + '</td></tr>' +
      '<tr><th>أيام الحضور</th><td class="mono">' + r.present + '</td><th>أيام الغياب</th><td class="mono">' + r.absent + '</td></tr>' +
      '<tr><th>دقائق التأخير</th><td class="mono">' + r.late + '</td><th>ساعات الإضافي</th><td class="mono">' + r.ot.toFixed(2) + '</td></tr></table>' +
      '<div class="grid g-2" style="margin-top:14px">' +
      '<table class="slip-table"><tr><th colspan="2">الاستحقاقات</th></tr>' +
      '<tr><td>الراتب الأساسي</td><td class="mono">' + money(r.basic) + '</td></tr>' +
      '<tr><td>بدل سكن</td><td class="mono">' + money(r.housing) + '</td></tr>' +
      '<tr><td>بدل انتقال</td><td class="mono">' + money(r.transport) + '</td></tr>' +
      '<tr><td>بدل آخر</td><td class="mono">' + money(r.other) + '</td></tr>' +
      '<tr><td>قيمة ساعات الإضافي</td><td class="mono">' + money(r.otVal) + '</td></tr>' +
      '<tr><th>إجمالي الاستحقاقات</th><th class="mono">' + money(r.earn) + '</th></tr></table>' +
      '<table class="slip-table"><tr><th colspan="2">الخصومات</th></tr>' +
      '<tr><td>خصم التأخير</td><td class="mono">' + money(r.lateDed) + '</td></tr>' +
      '<tr><td>خصم الغياب</td><td class="mono">' + money(r.absDed) + '</td></tr>' +
      '<tr><td>جزاءات</td><td class="mono">' + money(r.penalty) + '</td></tr>' +
      '<tr><td>خصم السلف</td><td class="mono">' + money(r.advDed) + '</td></tr>' +
      '<tr><td>تأمينات الموظف</td><td class="mono">' + money(r.ins) + '</td></tr>' +
      '<tr><th>إجمالي الخصومات</th><th class="mono">' + money(r.ded) + '</th></tr></table></div>' +
      '<div class="slip-net"><span>صافي الراتب المستحق</span><b>' + money(r.net) + ' ' + DB.settings.currency + '</b></div>' +
      '<p class="small muted" style="margin-top:10px">فقط ' + int(Math.round(r.net)) + ' جنيهاً مصرياً لا غير — التوقيع: ____________________</p>' +
      '<p class="tiny muted">إعداد وبرمجة هاني بكر — 01008219417</p>' +
      '</div></div>';
  }

  /* ============ التقارير ============ */
  function viewRep() {
    var m = DB.settings.month, rows = payroll(m), by = {};
    rows.forEach(function (r) {
      by[r.dept] = by[r.dept] || { n: 0, basic: 0, allow: 0, ot: 0, ded: 0, net: 0, sched: 0, present: 0, absent: 0 };
      var b = by[r.dept];
      b.n++; b.basic += r.basic; b.allow += r.allowances; b.ot += r.otVal; b.ded += r.ded; b.net += r.net;
      b.sched += r.scheduled; b.present += r.present; b.absent += r.absent;
    });
    var depts = Object.keys(by);
    var totalNet = rows.reduce(function (a, r) { return a + r.net; }, 0) || 1;
    var body = depts.map(function (d) {
      var b = by[d];
      return '<tr><td class="strong">' + esc(d) + '</td><td class="mono">' + b.n + '</td><td class="mono">' + money(b.basic) + '</td>' +
        '<td class="mono">' + money(b.allow) + '</td><td class="mono">' + money(b.ot) + '</td><td class="mono">' + money(b.ded) + '</td>' +
        '<td class="mono strong">' + money(b.net) + '</td><td class="mono">' + (b.net / totalNet * 100).toFixed(1) + '%</td></tr>';
    }).join('');
    var att = depts.map(function (d) {
      var b = by[d], pct = b.sched ? (b.present / b.sched * 100) : 0;
      return '<tr><td class="strong">' + esc(d) + '</td><td class="mono">' + b.sched + '</td><td class="mono">' + b.present + '</td>' +
        '<td class="mono">' + b.absent + '</td><td class="t-center"><span class="chip ' + (pct >= 95 ? 'chip-green' : pct >= 85 ? 'chip-amber' : 'chip-red') + '">' + pct.toFixed(1) + '%</span></td></tr>';
    }).join('');
    return pageHead('sec-rep', 'التقارير الشهرية', 'ملخص الرواتب والحضور لكل قسم — الشهر: ' + monthLabel(m),
      '<button class="btn btn-pri" onclick="window.print()">طباعة التقرير</button>') +
      '<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>١) ملخص الرواتب حسب القسم</h3></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>القسم</th><th>الموظفين</th><th>الأساسي</th><th>البدلات</th><th>الإضافي</th><th>الخصومات</th><th>صافي الرواتب</th><th>النسبة</th></tr></thead>' +
      '<tbody>' + body + '</tbody><tfoot><tr><td>الإجمالي</td><td class="mono">' + rows.length + '</td>' +
      '<td class="mono">' + money(rows.reduce(function (a, r) { return a + r.basic; }, 0)) + '</td>' +
      '<td class="mono">' + money(rows.reduce(function (a, r) { return a + r.allowances; }, 0)) + '</td>' +
      '<td class="mono">' + money(rows.reduce(function (a, r) { return a + r.otVal; }, 0)) + '</td>' +
      '<td class="mono">' + money(rows.reduce(function (a, r) { return a + r.ded; }, 0)) + '</td>' +
      '<td class="mono">' + money(totalNet) + '</td><td class="mono">100%</td></tr></tfoot></table></div></div>' +
      '<div class="card"><div class="card-head"><h3>٢) ملخص الحضور والغياب حسب القسم</h3></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>القسم</th><th>أيام العمل</th><th>أيام الحضور</th><th>أيام الغياب</th><th>نسبة الالتزام</th></tr></thead>' +
      '<tbody>' + att + '</tbody></table></div></div>';
  }

  /* ============ الإعدادات ============ */
  function viewSet() {
    var s = DB.settings;
    function row(lbl, id, val, type, note) {
      return '<tr><td class="strong">' + lbl + '</td><td><input id="' + id + '" class="btn" style="width:100%;text-align:right" type="' + (type || 'text') + '" value="' + esc(val) + '"></td><td class="small muted">' + (note || '') + '</td></tr>';
    }
    return pageHead('sec-set', 'إعدادات البرنامج', 'كل الأرقام في باقي الأقسام بتتحسب من هنا — عدّلها مرة واحدة',
      '<button class="btn btn-pri" onclick="HR.saveSet()">حفظ الإعدادات</button>') +
      '<div class="card" style="margin-bottom:14px"><h3 style="margin-bottom:8px">بيانات التجربة</h3><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. الإعدادات بيفضلوا زي ما هما.</div><button class="btn" style="background:#b3261e;color:#fff" onclick="HR.wipeDemo()">🗑 حذف البيانات الوهمية</button></div></div>' +
      '<div class="card" style="margin-bottom:14px"><div class="table-wrap"><table class="tb"><thead><tr><th style="width:220px">الإعداد</th><th style="width:260px">القيمة</th><th>ملاحظات</th></tr></thead><tbody>' +
      row('اسم الشركة', 's_company', s.company) +
      row('الشهر الحالي', 's_month', s.month, 'month', 'الشهر اللي بيتبني عليه الرواتب') +
      row('بداية العمل', 's_ws', s.workStart, 'time') +
      row('نهاية العمل', 's_we', s.workEnd, 'time') +
      row('ساعات العمل اليومية', 's_std', s.stdHours, 'number') +
      row('دقائق السماح', 's_grace', s.grace, 'number', 'تأخير أقل من كده مش بيتحسب') +
      row('أيام الشهر الأساس', 's_abs', s.absBase, 'number', 'أجر اليوم = الأساسي ÷ الرقم ده') +
      row('معامل الإضافي', 's_ot', s.otFactor, 'number', '1.5 = ساعة ونص') +
      row('معامل خصم التأخير', 's_late', s.lateFactor, 'number') +
      row('نسبة تأمينات الموظف', 's_ins', s.insEmp, 'number', '0.11 = 11%') +
      row('رصيد الإجازة السنوية', 's_lv', s.leaveDays, 'number', 'يوم في السنة') +
      row('يوم الراحة الأسبوعية', 's_wk', s.weekend, 'number', '5 = الجمعة (0 الأحد … 6 السبت)') +
      '</tbody></table></div></div>' +
      '<div class="card"><div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button class="btn" onclick="HR.exportJson()">تصدير نسخة احتياطية (JSON)</button>' +
      '<button class="btn" onclick="HR.importJson()">استرجاع نسخة</button>' +
      '<button class="btn btn-danger" onclick="HR.resetData()">رجّع البيانات التجريبية</button>' +
      '<span class="small muted" style="align-self:center">البيانات محفوظة على المتصفح — خد نسخة احتياطية قبل أي تعديل كبير.</span>' +
      '</div></div>';
  }

  /* ============ أدوات ============ */
  function toast(msg) {
    var t = el('toast-root');
    t.innerHTML = '<div style="position:fixed;bottom:22px;inset-inline-start:50%;transform:translateX(-50%);background:#14505C;color:#fff;padding:10px 18px;border-radius:10px;font-size:13px;z-index:9999">' + esc(msg) + '</div>';
    setTimeout(function () { t.innerHTML = ''; }, 2200);
  }
  function modal(html) { el('modal-root').innerHTML = '<div class="drawer-mask" style="display:block;position:fixed;inset:0;overflow-y:auto;-webkit-overflow-scrolling:touch;background:rgba(10,30,35,.45);z-index:9000" onclick="HR.closeModal()"><div class="card" style="max-width:520px;margin:8vh auto;background:#fff" onclick="event.stopPropagation()"><div class="card-body">' + html + '</div></div></div>'; }
  function closeModal() { el('modal-root').innerHTML = ''; }
  function fld(id, lbl, val, type) {
    return '<label class="small strong" style="display:block;margin:8px 0 3px">' + lbl + '</label>' +
      '<input id="' + id + '" class="btn" style="width:100%;text-align:right" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '">';
  }
  function val(id) { var e = el(id); return e ? e.value.trim() : ''; }

  function editEmp(code) {
    var e = code ? DB.employees.filter(function (x) { return x.code === code; })[0] : null;
    var next = 'EMP-' + pad(DB.employees.length + 1) .replace(/^0+/, '');
    next = 'EMP-' + ('00' + (DB.employees.length + 1)).slice(-3);
    modal('<h3 style="margin:0 0 10px">' + (e ? 'تعديل موظف' : 'موظف جديد') + '</h3>' +
      fld('f_code', 'كود الموظف', e ? e.code : next) +
      fld('f_name', 'اسم الموظف', e ? e.name : '') +
      '<div class="grid g-2">' + fld('f_dept', 'القسم', e ? e.dept : DB.settings.departments[0]) + fld('f_job', 'الوظيفة', e ? e.job : DB.settings.jobs[0]) + '</div>' +
      '<div class="grid g-2">' + fld('f_hire', 'تاريخ التعيين', e ? e.hire : new Date().toISOString().slice(0, 10), 'date') + fld('f_phone', 'الهاتف', e ? e.phone : '') + '</div>' +
      '<div class="grid g-4">' + fld('f_basic', 'الأساسي', e ? e.basic : 5000, 'number') + fld('f_h', 'بدل سكن', e ? e.housing : 500, 'number') +
      fld('f_t', 'بدل انتقال', e ? e.transport : 300, 'number') + fld('f_o', 'بدل آخر', e ? e.other : 0, 'number') + '</div>' +
      '<label class="small strong" style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" id="f_ins"' + (!e || e.insured ? ' checked' : '') + '> مؤمن عليه</label>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-pri" style="flex:1" onclick="HR.saveEmp(\'' + (e ? e.code : '') + '\')">حفظ</button>' +
      '<button class="btn" onclick="HR.closeModal()">إلغاء</button></div>');
  }
  function saveEmp(code) {
    var rec = {
      code: val('f_code'), name: val('f_name'), dept: val('f_dept'), job: val('f_job'), hire: val('f_hire'),
      phone: val('f_phone'), basic: +val('f_basic') || 0, housing: +val('f_h') || 0,
      transport: +val('f_t') || 0, other: +val('f_o') || 0, insured: el('f_ins').checked, status: 'على رأس العمل', note: ''
    };
    if (!rec.code || !rec.name) return toast('الكود والاسم مطلوبين');
    if (code) {
      var i = DB.employees.findIndex(function (x) { return x.code === code; });
      DB.employees[i] = rec;
    } else {
      if (DB.employees.some(function (x) { return x.code === rec.code; })) return toast('الكود مستخدم بالفعل');
      DB.employees.push(rec);
    }
    save(); closeModal(); render(); toast('تم الحفظ');
  }
  function delEmp(code) {
    if (!confirm('حذف الموظف ' + code + '؟')) return;
    DB.employees = DB.employees.filter(function (x) { return x.code !== code; });
    save(); render(); toast('تم الحذف');
  }
  function searchEmp(q) { window._empQ = q; var v = el('view'); v.innerHTML = viewEmp(); var i = $('.tb-search', v); if (i) { i.focus(); i.setSelectionRange(q.length, q.length); } }
  function slip(code) { window._slipCode = code; render(); }

  function paste() {
    modal('<h3 style="margin:0 0 6px">لصق من جهاز البصمة</h3><p class="small muted">كل سطر: التاريخ، كود الموظف، وقت الحضور، وقت الانصراف (فاصلة أو Tab)</p>' +
      '<textarea id="f_paste" class="btn" style="width:100%;height:180px;text-align:right;font-family:monospace" placeholder="2026-11-01,EMP-001,08:05,16:30"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn btn-pri" style="flex:1" onclick="HR.doPaste()">استيراد</button>' +
      '<button class="btn" onclick="HR.closeModal()">إلغاء</button></div>');
  }
  function doPaste() {
    var txt = el('f_paste').value, n = 0, bad = 0;
    txt.split(/\r?\n/).forEach(function (line) {
      line = line.trim(); if (!line) return;
      var p = line.split(/[,\t;]+/).map(function (x) { return x.trim(); });
      if (p.length < 4) { bad++; return; }
      var d = p[0].replace(/(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1').slice(0, 10);
      DB.attendance.push({ date: d, code: p[1], inT: p[2], outT: p[3] }); n++;
    });
    save(); closeModal(); render(); toast('تم استيراد ' + n + ' سجل' + (bad ? ' — ' + bad + ' سطر مش مفهوم' : ''));
  }
  function addAtt() {
    modal('<h3 style="margin:0 0 10px">سجل حضور</h3>' +
      fld('a_date', 'التاريخ', new Date().toISOString().slice(0, 10), 'date') +
      fld('a_code', 'كود الموظف', DB.employees[0] ? DB.employees[0].code : '') +
      '<div class="grid g-2">' + fld('a_in', 'الحضور', '08:00', 'time') + fld('a_out', 'الانصراف', '16:00', 'time') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-pri" style="flex:1" onclick="HR.saveAtt()">حفظ</button>' +
      '<button class="btn" onclick="HR.closeModal()">إلغاء</button></div>');
  }
  function saveAtt() {
    if (!val('a_code')) return toast('اكتب كود الموظف');
    DB.attendance.push({ date: val('a_date'), code: val('a_code'), inT: val('a_in'), outT: val('a_out') });
    save(); closeModal(); render(); toast('تم تسجيل الحضور');
  }
  function addLeave() {
    modal('<h3 style="margin:0 0 10px">إجازة جديدة</h3>' +
      fld('l_code', 'كود الموظف', DB.employees[0] ? DB.employees[0].code : '') +
      fld('l_type', 'النوع (سنوية / مرضية / عارضة / بدون أجر)', 'سنوية') +
      '<div class="grid g-2">' + fld('l_from', 'من تاريخ', new Date().toISOString().slice(0, 10), 'date') + fld('l_to', 'إلى تاريخ', new Date().toISOString().slice(0, 10), 'date') + '</div>' +
      '<label class="small strong" style="display:flex;gap:8px;align-items:center;margin:12px 0"><input type="checkbox" id="l_paid" checked> مدفوعة</label>' +
      fld('l_note', 'ملاحظات', '') +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-pri" style="flex:1" onclick="HR.saveLeave()">حفظ</button>' +
      '<button class="btn" onclick="HR.closeModal()">إلغاء</button></div>');
  }
  function saveLeave() {
    if (!val('l_code')) return toast('اكتب كود الموظف');
    DB.leaves.push({ code: val('l_code'), type: val('l_type') || 'سنوية', fromD: val('l_from'), toD: val('l_to'), paid: el('l_paid').checked, note: val('l_note') });
    save(); closeModal(); render(); toast('تم تسجيل الإجازة');
  }
  function delLeave(i) { if (!confirm('حذف الإجازة؟')) return; DB.leaves.splice(i, 1); save(); render(); }
  function addAdv() {
    modal('<h3 style="margin:0 0 10px">سلفة أو جزاء</h3>' +
      fld('v_code', 'كود الموظف', DB.employees[0] ? DB.employees[0].code : '') +
      fld('v_type', 'النوع (سلفة / جزاء)', 'سلفة') +
      '<div class="grid g-2">' + fld('v_date', 'التاريخ', new Date().toISOString().slice(0, 10), 'date') + fld('v_amount', 'المبلغ', 1000, 'number') + '</div>' +
      '<div class="grid g-2">' + fld('v_inst', 'القسط الشهري (للسلفة)', 500, 'number') + fld('v_paid', 'المسدد', 0, 'number') + '</div>' +
      fld('v_note', 'ملاحظات', '') +
      '<div style="display:flex;gap:8px;margin-top:14px"><button class="btn btn-pri" style="flex:1" onclick="HR.saveAdv()">حفظ</button>' +
      '<button class="btn" onclick="HR.closeModal()">إلغاء</button></div>');
  }
  function saveAdv() {
    if (!val('v_code')) return toast('اكتب كود الموظف');
    DB.advances.push({ code: val('v_code'), type: val('v_type') || 'سلفة', date: val('v_date'), amount: +val('v_amount') || 0, installment: +val('v_inst') || 0, paid: +val('v_paid') || 0, note: val('v_note') });
    save(); closeModal(); render(); toast('تم الحفظ');
  }
  function delAdv(i) { if (!confirm('حذف السجل؟')) return; DB.advances.splice(i, 1); save(); render(); }
  function saveSet() {
    var s = DB.settings;
    s.company = val('s_company'); s.month = val('s_month') || s.month;
    s.workStart = val('s_ws'); s.workEnd = val('s_we');
    s.stdHours = +val('s_std') || 8; s.grace = +val('s_grace') || 0; s.absBase = +val('s_abs') || 30;
    s.otFactor = +val('s_ot') || 1.5; s.lateFactor = +val('s_late') || 1; s.insEmp = +val('s_ins') || 0.11;
    s.leaveDays = +val('s_lv') || 21; s.weekend = +val('s_wk'); if (isNaN(s.weekend)) s.weekend = 5;
    save(); render(); toast('تم حفظ الإعدادات');
  }
  function exportPay() {
    var rows = payroll(), head = ['الكود', 'الاسم', 'القسم', 'الأساسي', 'البدلات', 'الإضافي', 'خصم تأخير', 'خصم غياب', 'جزاءات', 'خصم سلف', 'تأمينات', 'الصافي'];
    var csv = [head.join(',')].concat(rows.map(function (r) {
      return [r.code, '"' + r.name + '"', '"' + r.dept + '"', r.basic, r.allowances, r.otVal.toFixed(2), r.lateDed.toFixed(2), r.absDed.toFixed(2), r.penalty, r.advDed, r.ins.toFixed(2), r.net.toFixed(2)].join(',');
    })).join('\n');
    var a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,%EF%BB%BF' + encodeURIComponent(csv);
    a.download = 'payroll-' + DB.settings.month + '.csv'; a.click();
  }
  function exportJson() {
    var a = document.createElement('a');
    a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(DB));
    a.download = 'hr-backup-' + new Date().toISOString().slice(0, 10) + '.json'; a.click();
  }
  function importJson() {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json';
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { try { DB = JSON.parse(rd.result); save(); render(); toast('تم الاسترجاع'); } catch (e) { toast('الملف مش سليم'); } };
      rd.readAsText(f);
    };
    inp.click();
  }
  function wipeDemo() {
    if (!confirm('هيتم مسح كل البيانات الوهمية (الموظفين والحضور والأجازات والسلف) نهائي. الإعدادات بيفضلوا زي ما هما. متأكد؟')) return;
    Object.keys(DB).forEach(function (k) { if (Array.isArray(DB[k])) DB[k] = []; });
    save(); render(); toast('البيانات الوهمية اتمسحت — البرنامج فاضي جاهز لبياناتك', 'ok');
  }
  function resetData() { if (!confirm('رجّع البيانات التجريبية؟ كل تعديلاتك هتتمسح.')) return; DB = seedClone(); save(); render(); toast('تم استرجاع البيانات التجريبية'); }
  function trialHelp() { if (window.LIC) modal('<h3>فترة التجربة</h3><p class="small">' + LIC.info().days + ' يوم باقي من ' + LIC.TRIAL_DAYS + ' يوم. للتفعيل: 0100 821 9417 أو 0122 290 3071</p><button class="btn btn-pri" onclick="HR.closeModal()">تمام</button>'); }

  /* ============ التشغيل ============ */
  window.HR = {
    go: go, wipeDemo: wipeDemo, editEmp: editEmp, saveEmp: saveEmp, delEmp: delEmp, searchEmp: searchEmp, slip: slip,
    paste: paste, doPaste: doPaste, addAtt: addAtt, saveAtt: saveAtt,
    addLeave: addLeave, saveLeave: saveLeave, delLeave: delLeave,
    addAdv: addAdv, saveAdv: saveAdv, delAdv: delAdv,
    saveSet: saveSet, exportPay: exportPay, exportJson: exportJson, importJson: importJson,
    resetData: resetData, closeModal: closeModal, trialHelp: trialHelp,
    kpis: kpis, payroll: payroll
  };

  function boot() {
    load();
    var h = (location.hash || '').replace('#', '');
    if (h && NAV.some(function (n) { return n.id === h; })) CUR = h;
    render();
    if (window.LIC && typeof LIC.boot === 'function') LIC.boot();
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (h && h !== CUR && NAV.some(function (n) { return n.id === h; })) { CUR = h; render(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
