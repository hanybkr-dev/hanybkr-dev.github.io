/* ===== نظام البروفسير — مسير الرواتب (بيترحّل قيد في الحسابات) ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  var ACC_EXP = '5102';   // الرواتب والأجور
  var ACC_INS = '2107';   // تأمينات اجتماعية مستحقة
  var ACC_TAX = '2103';   // ضريبة الخصم والإضافة (ضريبة كسب العمل)
  var ACC_NET = '2108';   // رواتب مستحقة الدفع

  function ensureAcc() {
    var need = [
      { code: ACC_INS, name: 'تأمينات اجتماعية مستحقة', type: 'liability' },
      { code: ACC_NET, name: 'رواتب مستحقة الدفع', type: 'liability' }
    ];
    var added = false;
    need.forEach(function (a) {
      if (!P.acc(a.code)) { P.DB.accounts.push({ code: a.code, name: a.name, type: a.type, parent: '21', level: 3, note: '' }); added = true; }
    });
    if (added) P.CACHE = {};
    return added;
  }

  function emps() { return (P.DB.employees || (P.DB.employees = [])); }
  function payrolls() { return (P.DB.payrolls || (P.DB.payrolls = [])); }
  function empName(id) { var e = P.byId(emps(), id); return e ? e.name : '—'; }
  function gross(e) { return r2((+e.basic || 0) + (+e.allow || 0)); }
  function net(e) { return r2(gross(e) - (+e.ins || 0) - (+e.tax || 0)); }
  function monthNow() { return P.nowISO().slice(0, 7); }
  function monthEnd(m) {
    var y = +m.slice(0, 4), mo = +m.slice(5, 7);
    var d = new Date(y, mo, 0);
    return y + '-' + P.pad(mo, 2) + '-' + P.pad(d.getDate(), 2);
  }
  function payrollOf(m) { return payrolls().filter(function (p) { return p.month === m; })[0] || null; }

  /* ---------------- الشاشة ---------------- */
  views.payroll = function () {
    var list = emps();
    var totGross = P.sum(list, gross), totNet = P.sum(list, net);
    var html = P.pageHead('الرواتب', list.length + ' موظف — إجمالي شهري ' + fmt2(totGross) + ' ج.م',
      '<button class="btn btn-pri" onclick="App.newEmployee()">' + ic('plus') + ' موظف جديد</button>');

    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'عدد الموظفين', value: String(list.length), color: 'k-green' }) +
      P.kpi({ label: 'إجمالي الرواتب والخامات', value: money(totGross), color: 'k-gold' }) +
      P.kpi({ label: 'إجمالي الصافي المستحق', value: money(totNet), color: 'k-blue' }) +
      P.kpi({ label: 'مسيرات مرحّلة', value: String(payrolls().length), color: 'k-green' }) +
      '</div>';

    /* مسير الشهر */
    var m = P.ST.payMonth || monthNow();
    var done = payrollOf(m);
    html += P.card('مسير رواتب شهر ' + P.monthName(m),
      '<div class="card-body"><div class="toolbar" style="display:flex;gap:8px;align-items:end;flex-wrap:wrap">' +
      '<div class="field" style="max-width:190px"><label>الشهر</label><input type="month" value="' + esc(m) + '" onchange="App.setPayMonth(this.value)"></div>' +
      (done
        ? chip('مرحّل بقيد ' + esc(done.entryNo || ''), 'green')
        : '<button class="btn btn-pri" onclick="App.buildPayroll()">' + ic('check') + ' اعمل المسير وارحّل القيد</button>') +
      '</div>' +
      (done
        ? '<div class="notice mt">' + ic('alert') + '<div>مسير ' + P.monthName(m) + ' مرحّل بقيد <b>' + esc(done.entryNo) + '</b> بتاريخ ' + dAr(done.date) + ' — إجمالي ' + fmt2(done.gross) + ' ج.م وصافي ' + fmt2(done.net) + ' ج.م. لو عايز تعيده، ارجع للقيود واحذف القيد الأول.</div></div>'
        : '<div class="notice mt">' + ic('alert') + '<div>المسير بيتحسب من جدول الموظفين تحت: الأساسي + الخامات − التأمينات − الضريبة = الصافي. ولما ترحّله بيتعمل قيد يومية: <b>مدين 5102 الرواتب والأجور</b> بالإجمالي، و<b>دائن</b> التأمينات (2107) + الضريبة (2103) + الصافي المستحق (2108).</div></div>') +
      '</div>', '', 'mb');

    /* جدول الموظفين */
    var rows = list.map(function (e) {
      return '<tr><td class="strong">' + esc(e.name) + '<div class="tiny muted">' + esc(e.job || '') + '</div></td>' +
        '<td class="t-left amt">' + fmt2(e.basic) + '</td><td class="t-left amt hide-sm">' + fmt2(e.allow) + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(e.ins) + '</td><td class="t-left amt hide-sm">' + fmt2(e.tax) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(net(e)) + '</td>' +
        '<td class="t-center no-print"><button class="btn btn-sm" onclick="App.editEmployee(\'' + e.id + '\')">تعديل</button></td></tr>';
    }).join('');
    html += P.card('الموظفون',
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الاسم</th><th class="t-left">الأساسي</th><th class="t-left hide-sm">خامات</th><th class="t-left hide-sm">تأمينات</th><th class="t-left hide-sm">ضريبة</th><th class="t-left">الصافي</th><th></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش موظفين — اضغط «موظف جديد»</td></tr>') +
      '</tbody></table></div>');

    /* المسيرات السابقة */
    var pr = payrolls().slice().sort(function (a, b) { return a.month < b.month ? 1 : -1; }).map(function (p) {
      return '<tr><td class="strong">' + P.monthName(p.month) + '</td><td class="nowrap">' + dAr(p.date) + '</td>' +
        '<td class="t-left amt">' + fmt2(p.gross) + '</td><td class="t-left amt">' + fmt2(p.ins) + '</td>' +
        '<td class="t-left amt">' + fmt2(p.tax) + '</td><td class="t-left amt strong">' + fmt2(p.net) + '</td>' +
        '<td class="tnum">' + esc(p.entryNo || '') + '</td></tr>';
    }).join('');
    html += P.card('المسيرات المرحّلة',
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th>التاريخ</th><th class="t-left">الإجمالي</th><th class="t-left">تأمينات</th><th class="t-left">ضريبة</th><th class="t-left">الصافي</th><th>القيد</th></tr></thead><tbody>' +
      (pr || '<tr><td colspan="7" class="tb-empty">لسه مفيش مسير مرحّل</td></tr>') + '</tbody></table></div>', '', 'mt');
    return html;
  };

  App.setPayMonth = function (v) { P.ST.payMonth = v; P.render(); };

  /* ---------------- موظف ---------------- */
  function empForm(e) {
    e = e || { id: '', name: '', job: '', basic: '', allow: '', ins: '', tax: '' };
    var f = function (k, label, type) {
      return '<div class="field"><label>' + label + '</label><input id="em_' + k + '" value="' + esc(e[k] === 0 ? '0' : (e[k] || '')) + '"' + (type ? ' type="' + type + '" inputmode="decimal"' : '') + '></div>';
    };
    P.modal(e.id ? 'تعديل موظف' : 'موظف جديد',
      '<div class="form-grid c2">' + f('name', 'الاسم') + f('job', 'الوظيفة') +
      f('basic', 'الراتب الأساسي', 'number') + f('allow', 'خامات وبدلات', 'number') +
      f('ins', 'تأمينات (خصم)', 'number') + f('tax', 'ضريبة كسب عمل (خصم)', 'number') + '</div>' +
      '<div class="notice mt">' + ic('alert') + '<div>الصافي = الأساسي + الخامات − التأمينات − الضريبة. الخصومات مبالغ ثابتة الشهر — تقدر تعدّلها لكل موظف في أي وقت.</div></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveEmployee(\'' + (e.id || '') + '\')">' + ic('check') + ' حفظ</button>');
  }
  App.newEmployee = function () { empForm(null); };
  App.editEmployee = function (id) { var e = P.byId(emps(), id); if (e) empForm(e); };
  App.saveEmployee = function (id) {
    var g = function (k) { var el = document.getElementById('em_' + k); return el ? el.value : ''; };
    var name = g('name').trim();
    if (!name) return P.toast('اكتب اسم الموظف', 'err');
    var o = { name: name, job: g('job').trim(), basic: r2(+g('basic') || 0), allow: r2(+g('allow') || 0), ins: r2(+g('ins') || 0), tax: r2(+g('tax') || 0) };
    if (id) { var e = P.byId(emps(), id); if (e) { for (var k in o) e[k] = o[k]; } }
    else { o.id = 'EMP' + (emps().length + 1) + P.pad(Math.floor(Math.random() * 900) + 100, 3); emps().push(o); }
    P.persist(); P.closeModal(); P.toast('تم حفظ بيانات الموظف', 'ok'); P.render();
  };

  /* ---------------- المسير + القيد ---------------- */
  App.buildPayroll = function () {
    var m = P.ST.payMonth || monthNow();
    var list = emps();
    if (!list.length) return P.toast('ضيف موظفين الأول', 'err');
    if (payrollOf(m)) return P.toast('الشهر ده مرحّل خلاص', 'err');
    var date = monthEnd(m);
    try { P.assertOpen(date); } catch (e) { return; }
    var g = 0, i2 = 0, t = 0, n = 0;
    list.forEach(function (e) { g += gross(e); i2 += (+e.ins || 0); t += (+e.tax || 0); n += net(e); });
    g = r2(g); i2 = r2(i2); t = r2(t); n = r2(n);
    if (g <= 0) return P.toast('مفيش رواتب محسوبة', 'err');
    if (Math.abs(g - (i2 + t + n)) > 0.05) return P.toast('فيه فرق في الحساب — راجع بيانات الموظفين', 'err');
    ensureAcc();
    var no = 'PAY-' + P.pad(payrolls().length + 1, 4);
    var eid = 'E' + P.pad(P.DB.entries.length + 1, 4) + 'Y';
    var lines = [{ acc: ACC_EXP, debit: g, credit: 0 }];
    if (i2 > 0) lines.push({ acc: ACC_INS, debit: 0, credit: i2 });
    if (t > 0) lines.push({ acc: ACC_TAX, debit: 0, credit: t });
    lines.push({ acc: ACC_NET, debit: 0, credit: n });
    P.DB.entries.push({ id: eid, no: no, date: date, desc: 'مسير رواتب ' + P.monthName(m) + ' — ' + list.length + ' موظف', source: 'payroll', ref: '', lines: lines });
    payrolls().push({ id: 'PR' + (payrolls().length + 1), month: m, date: date, gross: g, ins: i2, tax: t, net: n, entryId: eid, entryNo: no, count: list.length });
    P.persist(); P.toast('تم ترحيل مسير ' + P.monthName(m) + ' — قيد ' + no, 'ok'); P.render();
  };

  App.payrollInfo = function () { return { count: emps().length, gross: P.sum(emps(), gross), net: P.sum(emps(), net) }; };
})(window.PROF);
