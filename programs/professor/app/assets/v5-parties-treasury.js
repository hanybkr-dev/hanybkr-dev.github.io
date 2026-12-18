/* ===== نظام البروفسير — العملاء والموردون والخزائن والبنوك ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  /* ---------------- العملاء والموردون ---------------- */
  views.parties = function () {
    var tab = P.ST.args.ptab === 'suppliers' ? 'suppliers' : 'customers';
    var list = tab === 'customers' ? P.DB.customers : P.DB.suppliers;
    var total = P.sum(list, function (x) { return P.partyBalance(x.id); });
    var rows = list.map(function (x) {
      var bal = P.partyBalance(x.id);
      return '<tr class="clickable" onclick="App.statement(\'' + x.id + '\')"><td class="strong">' + esc(x.name) + '<div class="tiny muted">' + esc(x.taxId || '') + '</div></td>' +
        '<td class="tnum" style="direction:ltr">' + esc(x.phone || '') + '</td><td class="muted hide-sm">' + esc(x.address || '') + '</td>' +
        '<td class="t-center hide-sm">' + chip(x.type || (tab === 'customers' ? 'عميل' : 'مورد'), 'gray') + '</td>' +
        '<td class="t-left amt strong">' + money(bal) + '</td>' +
        '<td class="t-center no-print hide-sm"><button class="btn btn-sm" onclick="event.stopPropagation();App.statement(\'' + x.id + '\')">كشف حساب</button> ' +
        '<button class="btn btn-sm" onclick="event.stopPropagation();App.newPayment(\'' + x.id + '\')">' + (tab === 'customers' ? 'تحصيل' : 'سداد') + '</button></td></tr>';
    }).join('');
    var html = P.pageHead(tab === 'customers' ? 'العملاء' : 'الموردون', list.length + ' حساب — إجمالي الأرصدة ' + fmt2(total) + ' ج.م',
      '<button class="btn btn-pri" onclick="App.newParty(\'' + tab + '\')">' + ic('plus') + (tab === 'customers' ? ' عميل جديد' : ' مورد جديد') + '</button>');
    html += '<div class="card"><div class="toolbar no-print"><div class="seg">' +
      '<button class="' + (tab === 'customers' ? 'on' : '') + '" onclick="App.setPartyTab(\'customers\')">العملاء</button>' +
      '<button class="' + (tab === 'suppliers' ? 'on' : '') + '" onclick="App.setPartyTab(\'suppliers\')">الموردون</button></div></div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th>الاسم</th><th>الموبايل</th><th class="hide-sm">العنوان</th><th class="t-center hide-sm">النوع</th><th class="t-left">الرصيد</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش بيانات</td></tr>') + '</tbody></table></div></div>';
    return html;
  };
  App.setPartyTab = function (t) { P.ST.args.ptab = t; P.render(); };
  App.newParty = function (tab) {
    var body = '<div class="form-grid c2">' +
      '<div class="field span2"><label>الاسم <span class="req">*</span></label><input id="ptName" placeholder="اسم ' + (tab === 'customers' ? 'العميل' : 'المورد') + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="ptPhone" placeholder="01xxxxxxxxx" style="direction:ltr"></div>' +
      '<div class="field"><label>البطاقة الضريبية</label><input id="ptTax" placeholder="اختياري"></div>' +
      '<div class="field span2"><label>العنوان</label><input id="ptAddr"></div>' +
      '<div class="field"><label>النوع</label><select id="ptType"><option>' + (tab === 'customers' ? 'جملة' : 'مورد') + '</option><option>' + (tab === 'customers' ? 'تجزئة' : 'مورد فرعي') + '</option></select></div>' +
      '<div class="field"><label>رصيد افتتاحي</label><input id="ptOpen" type="number" value="0"></div></div>';
    P.modal(tab === 'customers' ? 'عميل جديد' : 'مورد جديد', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveParty(\'' + tab + '\')">حفظ</button>');
  };
  App.saveParty = function (tab) {
    var name = (document.getElementById('ptName').value || '').trim();
    if (!name) return P.toast('اكتب الاسم', 'err');
    var list = tab === 'customers' ? P.DB.customers : P.DB.suppliers;
    var prefix = tab === 'customers' ? 'C' : 'S';
    var id = prefix + P.pad(list.length + 1, 2);
    while (P.byId(P.DB.customers, id) || P.byId(P.DB.suppliers, id)) id = prefix + P.pad(++list.length + 1, 2);
    list.push({ id: id, name: name, phone: document.getElementById('ptPhone').value, address: document.getElementById('ptAddr').value, taxId: document.getElementById('ptTax').value, type: document.getElementById('ptType').value });
    var open = +document.getElementById('ptOpen').value || 0;
    if (open) { P.DB.partyOpening = P.DB.partyOpening || {}; P.DB.partyOpening[id] = open; }
    P.persist(); P.closeModal(); P.toast('تم الحفظ', 'ok'); P.render();
  };

  App.statement = function (pid) {
    var led = P.partyLedger(pid), p = P.byId(P.DB.customers, pid) || P.byId(P.DB.suppliers, pid);
    var rows = led.rows.map(function (r) {
      return '<tr class="st-row"><td class="nowrap">' + dAr(r.date) + '</td><td class="tnum">' + esc(r.no) + '</td><td>' + esc(r.desc) + '</td>' +
        '<td class="t-left amt">' + (r.debit ? fmt2(r.debit) : '') + '</td><td class="t-left amt">' + (r.credit ? fmt2(r.credit) : '') + '</td>' +
        '<td class="t-left amt">' + fmt2(r.bal) + '</td></tr>';
    }).join('');
    var body = '<div class="grid g-3 mb">' +
      '<div class="kpi"><div class="lbl">الرصيد الافتتاحي</div><div class="val" style="font-size:15px">' + fmt2(led.opening) + '</div></div>' +
      '<div class="kpi"><div class="lbl">عدد الحركات</div><div class="val" style="font-size:15px">' + led.rows.length + '</div></div>' +
      '<div class="kpi"><div class="lbl">الرصيد الحالي</div><div class="val" style="font-size:15px">' + fmt2(led.closing) + '</div></div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th>المستند</th><th>البيان</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">الرصيد</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    P.modal('كشف حساب — ' + esc(p ? p.name : pid), body,
      '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>' +
      '<button class="btn btn-pri" onclick="App.newPayment(\'' + pid + '\')">' + (pid.charAt(0) === 'C' ? 'تحصيل' : 'سداد') + '</button>', 'wide');
  };

  App.newPayment = function (pid) {
    var isC = pid.charAt(0) === 'C';
    var bal = P.partyBalance(pid);
    var boxes = P.cashAccounts().map(function (a) { return '<option value="' + a.code + '">' + esc(a.name) + '</option>'; }).join('');
    var body = '<div class="form-grid c2">' +
      '<div class="field span2"><div class="notice">' + ic('alert') + '<div>الرصيد الحالي: <b>' + fmt2(bal) + ' ج.م</b></div></div></div>' +
      '<div class="field"><label>المبلغ <span class="req">*</span></label><input id="pmAmt" type="number" step="0.01" value="' + (bal > 0 ? bal : 0) + '"></div>' +
      '<div class="field"><label>التاريخ</label><input id="pmDate" type="date" value="' + P.nowISO() + '"></div>' +
      '<div class="field span2"><label>' + (isC ? 'الخزينة / البنك المستلم' : 'الخزينة / البنك المدفوع منه') + '</label><select id="pmBox">' + boxes + '</select></div></div>';
    P.modal(isC ? 'تحصيل من العميل' : 'سداد للمورد', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.savePayment(\'' + pid + '\')">حفظ</button>');
  };
  App.savePayment = function (pid) {
    var amt = r2(+document.getElementById('pmAmt').value || 0);
    var date = document.getElementById('pmDate').value || P.nowISO();
    var box = document.getElementById('pmBox').value;
    if (amt <= 0) return P.toast('اكتب مبلغ صحيح', 'err');
    try { P.assertOpen(date); } catch (e) { return; }
    var isC = pid.charAt(0) === 'C';
    var no = (isC ? 'R-' : 'PM-') + P.pad(P.DB.payments.filter(function (x) { return x.partyType === (isC ? 'customer' : 'supplier'); }).length + 1, 4);
    var lines = isC
      ? [{ acc: box, debit: amt, credit: 0 }, { acc: '1103', debit: 0, credit: amt, party: pid }]
      : [{ acc: '2101', debit: amt, credit: 0, party: pid }, { acc: box, debit: 0, credit: amt }];
    P.DB.entries.push({ id: 'E' + P.pad(P.DB.entries.length + 1, 4) + 'P', no: no, date: date, desc: (isC ? 'تحصيل من العميل ' : 'سداد للمورد ') + P.partyName(pid), source: isC ? 'receipt' : 'payment', ref: '', lines: lines });
    P.DB.payments.push({ id: 'PY' + P.DB.payments.length, no: no, date: date, partyId: pid, partyType: isC ? 'customer' : 'supplier', amount: amt, box: box });
    P.persist(); P.closeModal(); P.toast('تم التسجيل', 'ok'); P.render();
  };

  /* ---------------- الخزائن والبنوك ---------------- */
  views.treasury = function () {
    var accs = P.cashAccounts();
    var sel = P.ST.args.box || accs[0].code;
    var a = P.acc(sel) || accs[0];
    var total = P.sum(accs, function (x) { return P.cashBal(x.code); });
    var cards = accs.map(function (x) {
      var bal = P.cashBal(x.code);
      return '<div class="card"><div class="card-body box-card">' +
        '<div class="bname"><span class="icn-round">' + ic(x.note === 'bank' ? 'bank' : 'cash') + '</span>' + esc(x.name) + '</div>' +
        '<div class="bval tnum">' + fmt2(bal) + ' <span class="cur">ج.م</span></div>' +
        '<div class="bmeta">كود ' + esc(x.code) + ' · ' + (x.note === 'bank' ? 'حساب بنكي' : 'خزينة نقدية') + '</div>' +
        '<div class="mt"><button class="btn btn-sm" onclick="App.openBox(\'' + x.code + '\')">الحركة</button></div></div></div>';
    }).join('');
    var lines = P.lines({ from: P.DB.settings.periodFrom, to: P.DB.settings.periodTo }).filter(function (l) { return l.acc === a.code; });
    var rows = lines.map(function (l) {
      return '<tr><td class="nowrap">' + dAr(l.date) + '</td><td class="tnum hide-sm">' + esc(l.no) + '</td><td>' + esc(l.desc) + '</td><td class="t-center hide-sm">' + P.srcChip(l.entry.source) + '</td>' +
        '<td class="t-left amt pos">' + (l.debit ? fmt2(l.debit) : '') + '</td><td class="t-left amt neg">' + (l.credit ? fmt2(l.credit) : '') + '</td></tr>';
    }).join('');
    var html = P.pageHead('الخزائن والبنوك', 'إجمالي النقدية والأرصدة البنكية ' + fmt2(total) + ' ج.م',
      '<button class="btn" onclick="App.transferModal()">' + ic('refresh') + ' تحويل بين الحسابات</button>' +
      '<button class="btn btn-pri" onclick="App.newPayment(P.ST.args.ptab===\'suppliers\'?P.DB.suppliers[0].id:P.DB.customers[0].id)">' + ic('plus') + ' حركة نقدية</button>');
    html += '<div class="grid g-4 mb">' + cards + '</div>';
    html += '<div class="card"><div class="card-head"><h3>حركة ' + esc(a.name) + '</h3><div class="tools">' + chip('الرصيد ' + fmt2(P.cashBal(a.code)) + ' ج.م', 'green') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th class="hide-sm">المستند</th><th>البيان</th><th class="t-center hide-sm">النوع</th><th class="t-left">وارد</th><th class="t-left">صادر</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش حركة على الحساب ده</td></tr>') + '</tbody></table></div></div>';
    return html;
  };
  App.openBox = function (code) { P.ST.args.box = code; P.render(); };
  App.transferModal = function () {
    var opts = P.cashAccounts().map(function (a) { return '<option value="' + a.code + '">' + esc(a.name) + '</option>'; }).join('');
    var body = '<div class="form-grid c2">' +
      '<div class="field"><label>من حساب</label><select id="trFrom">' + opts + '</select></div>' +
      '<div class="field"><label>إلى حساب</label><select id="trTo">' + opts + '</select></div>' +
      '<div class="field"><label>المبلغ <span class="req">*</span></label><input id="trAmt" type="number" step="0.01" placeholder="0.00"></div>' +
      '<div class="field"><label>التاريخ</label><input id="trDate" type="date" value="' + P.nowISO() + '"></div>' +
      '<div class="field span2"><label>البيان</label><input id="trNote" value="تحويل بين الخزائن"></div></div>';
    P.modal('تحويل بين الخزائن والبنوك', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveTransfer()">تحويل</button>');
  };
  App.saveTransfer = function () {
    var from = document.getElementById('trFrom').value, to = document.getElementById('trTo').value;
    var amt = r2(+document.getElementById('trAmt').value || 0);
    var date = document.getElementById('trDate').value || P.nowISO();
    var note = document.getElementById('trNote').value || 'تحويل بين الخزائن';
    if (from === to) return P.toast('اختار حسابين مختلفين', 'err');
    if (amt <= 0) return P.toast('اكتب مبلغ صحيح', 'err');
    if (amt > P.cashBal(from) + 0.01) return P.toast('الرصيد في الحساب المصدر مش كافي', 'err');
    try { P.assertOpen(date); } catch (e) { return; }
    var no = 'TR-' + P.pad(P.DB.entries.filter(function (e) { return e.source === 'transfer'; }).length + 1, 4);
    P.DB.entries.push({ id: 'E' + P.pad(P.DB.entries.length + 1, 4) + 'X', no: no, date: date, desc: note + ' — من ' + (P.acc(from) || {}).name + ' إلى ' + (P.acc(to) || {}).name, source: 'transfer', ref: '',
      lines: [{ acc: to, debit: amt, credit: 0 }, { acc: from, debit: 0, credit: amt }] });
    P.persist(); P.closeModal(); P.toast('تم التحويل', 'ok'); P.render();
  };
})(window.PROF);
