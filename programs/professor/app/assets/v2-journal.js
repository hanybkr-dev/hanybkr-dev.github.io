/* ===== نظام البروفسير — القيود اليومية ودفتر الأستاذ وميزان المراجعة ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, card = P.card, chip = P.chip, dAr = P.dAr, fmt = P.fmt;
  var App = P.App, views = P.views;

  /* ---------------- القيود اليومية ---------------- */
  views.journal = function () {
    var f = P.ST.filter, from = f.jFrom || P.DB.settings.periodFrom, to = f.jTo || P.DB.settings.periodTo, q = (f.q || '').trim();
    var list = P.DB.entries.filter(function (e) {
      if (e.date < from || e.date > to) return false;
      if (q && (e.desc.indexOf(q) < 0 && e.no.indexOf(q) < 0)) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1); });
    var per = 12, page = P.ST.page.journal || 1, total = list.length;
    var rows = list.slice((page - 1) * per, page * per).map(function (e) {
      var t = P.entryTotals(e);
      return '<tr class="clickable" onclick="App.viewEntry(\'' + e.id + '\')"><td class="strong tnum hide-sm">' + esc(e.no) + '</td><td class="nowrap">' + dAr(e.date) + '</td>' +
        '<td>' + esc(e.desc) + '</td><td class="t-center hide-sm">' + P.srcChip(e.source) + '</td>' +
        '<td class="t-center hide-sm">' + e.lines.length + '</td><td class="t-left amt">' + money(t.d) + '</td><td class="t-left amt">' + money(t.c) + '</td></tr>';
    }).join('');

    var html = P.pageHead('القيود اليومية', total + ' قيد في الفترة من ' + dAr(from) + ' إلى ' + dAr(to),
      '<button class="btn" onclick="App.exportJournalCSV()">' + ic('download') + ' تصدير CSV</button>' +
      '<button class="btn btn-pri" onclick="App.newEntry()">' + ic('plus') + ' قيد جديد</button>');
    html += '<div class="card"><div class="toolbar no-print">' +
      '<div class="field"><label>من تاريخ</label><input type="date" value="' + from + '" onchange="App.setJFilter(\'jFrom\',this.value)"></div>' +
      '<div class="field"><label>إلى تاريخ</label><input type="date" value="' + to + '" onchange="App.setJFilter(\'jTo\',this.value)"></div>' +
      '<div class="field" style="min-width:200px"><label>بحث</label><input value="' + esc(q) + '" placeholder="رقم القيد أو البيان" onchange="App.setJFilter(\'q\',this.value)"></div>' +
      '<div class="field"><label>&nbsp;</label><button class="btn" onclick="App.resetJFilter()">إعادة ضبط</button></div>' +
      '</div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th class="hide-sm">رقم القيد</th><th>التاريخ</th><th>البيان</th><th class="t-center hide-sm">النوع</th><th class="t-center hide-sm">سطور</th><th class="t-left">مدين</th><th class="t-left">دائن</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش قيود في الفترة دي</td></tr>') + '</tbody></table></div>';
    html += P.pager(total, page, per, 'journalPage') + '</div>';
    return html;
  };
  App.journalPage = function (p) { P.setPage('journal', p); };
  App.setJFilter = function (k, v) { P.ST.filter[k] = v; P.ST.page.journal = 1; P.render(); };
  App.resetJFilter = function () { delete P.ST.filter.jFrom; delete P.ST.filter.jTo; delete P.ST.filter.q; P.ST.page.journal = 1; P.render(); };
  App.exportJournalCSV = function () {
    var rows = [['رقم القيد', 'التاريخ', 'البيان', 'الحساب', 'مدين', 'دائن']];
    P.DB.entries.forEach(function (e) {
      e.lines.forEach(function (l) {
        rows.push([e.no, e.date, e.desc, (P.acc(l.acc) || {}).name || l.acc, (l.debit || 0).toFixed(2), (l.credit || 0).toFixed(2)]);
      });
    });
    P.csvDownload('journal-' + P.nowISO() + '.csv', rows);
  };

  /* ---------- قيد جديد ---------- */
  function accOptions(sel) {
    var types = [['asset', 'الأصول'], ['liability', 'الالتزامات'], ['equity', 'حقوق الملكية'], ['revenue', 'الإيرادات'], ['expense', 'المصروفات']];
    var out = '<option value="">— اختر الحساب —</option>';
    types.forEach(function (t) {
      var items = P.leaves().filter(function (a) { return a.type === t[0]; });
      if (!items.length) return;
      out += '<optgroup label="' + t[1] + '">';
      items.forEach(function (a) { out += '<option value="' + a.code + '"' + (sel === a.code ? ' selected' : '') + '>' + esc(a.code + ' — ' + a.name) + '</option>'; });
      out += '</optgroup>';
    });
    return out;
  }

  App.newEntry = function () {
    P.ST.draft = { date: P.nowISO(), desc: '', ref: '', lines: [{ acc: '', debit: '', credit: '', note: '' }, { acc: '', debit: '', credit: '', note: '' }] };
    openEntryModal();
  };
  function openEntryModal() {
    var d = P.ST.draft;
    var rows = d.lines.map(function (l, i) {
      return '<tr>' +
        '<td style="min-width:210px"><select onchange="App.jeSet(' + i + ',\'acc\',this.value)">' + accOptions(l.acc) + '</select></td>' +
        '<td style="width:110px"><input class="num-in" type="number" step="0.01" value="' + (l.debit === '' ? '' : l.debit) + '" onchange="App.jeSet(' + i + ',\'debit\',this.value)" placeholder="0.00"></td>' +
        '<td style="width:110px"><input class="num-in" type="number" step="0.01" value="' + (l.credit === '' ? '' : l.credit) + '" onchange="App.jeSet(' + i + ',\'credit\',this.value)" placeholder="0.00"></td>' +
        '<td><input value="' + esc(l.note || '') + '" onchange="App.jeSet(' + i + ',\'note\',this.value)" placeholder="ملاحظة السطر"></td>' +
        '<td style="width:34px"><button class="btn btn-sm btn-danger" onclick="App.jeRemove(' + i + ')" title="حذف السطر">×</button></td>' +
        '</tr>';
    }).join('');
    var td = P.sum(d.lines, function (l) { return +l.debit || 0; }), tc = P.sum(d.lines, function (l) { return +l.credit || 0; });
    var diff = P.r2(td - tc);
    var body = '<div class="form-grid c3">' +
      '<div class="field"><label>التاريخ <span class="req">*</span></label><input type="date" id="jeDate" value="' + d.date + '" onchange="App.jeField(\'date\',this.value)"></div>' +
      '<div class="field span2"><label>البيان <span class="req">*</span></label><input id="jeDesc" value="' + esc(d.desc) + '" placeholder="مثال: تحصيل من عميل / مصروف إيجار شهر أكتوبر" onchange="App.jeField(\'desc\',this.value)"></div>' +
      '<div class="field"><label>المستند / المرجع</label><input id="jeRef" value="' + esc(d.ref || '') + '" placeholder="اختياري" onchange="App.jeField(\'ref\',this.value)"></div></div>';
    body += '<div class="je-lines mt"><table><thead><tr><th>الحساب</th><th>مدين</th><th>دائن</th><th>ملاحظة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    body += '<div class="je-tot"><button class="btn btn-sm" onclick="App.jeAdd()">' + ic('plus') + ' سطر جديد</button>' +
      '<span>إجمالي مدين: <b class="tnum">' + fmt(td) + '</b></span><span>إجمالي دائن: <b class="tnum">' + fmt(tc) + '</b></span>' +
      '<span class="' + (Math.abs(diff) < 0.005 && td > 0 ? 'bal-ok' : 'bal-bad') + '">' + (Math.abs(diff) < 0.005 && td > 0 ? '✓ القيد متوازن' : 'غير متوازن — الفرق ' + fmt(diff)) + '</span></div>';
    P.modal('قيد يومية جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.jeSave()">حفظ القيد</button>', 'wide');
  }
  App.jeField = function (k, v) { P.ST.draft[k] = v; };
  App.jeSet = function (i, k, v) {
    var l = P.ST.draft.lines[i]; if (!l) return;
    if (k === 'debit') { l.debit = v === '' ? '' : +v; if (v !== '' && +v !== 0) l.credit = ''; }
    else if (k === 'credit') { l.credit = v === '' ? '' : +v; if (v !== '' && +v !== 0) l.debit = ''; }
    else l[k] = v;
    openEntryModal();
  };
  App.jeAdd = function () { P.ST.draft.lines.push({ acc: '', debit: '', credit: '', note: '' }); openEntryModal(); };
  App.jeRemove = function (i) { if (P.ST.draft.lines.length <= 2) return P.toast('القيد لازم سطرين على الأقل', 'err'); P.ST.draft.lines.splice(i, 1); openEntryModal(); };
  App.jeSave = function () {
    var d = P.ST.draft;
    if (!d.date) return P.toast('حدد تاريخ القيد', 'err');
    if (!d.desc || !d.desc.trim()) return P.toast('اكتب بيان القيد', 'err');
    var lines = d.lines.filter(function (l) { return l.acc && ((+l.debit || 0) > 0 || (+l.credit || 0) > 0); });
    if (lines.length < 2) return P.toast('القيد لازم سطرين بحسابات ومبالغ', 'err');
    var td = P.sum(lines, function (l) { return +l.debit || 0; }), tc = P.sum(lines, function (l) { return +l.credit || 0; });
    if (Math.abs(td - tc) > 0.005) return P.toast('القيد غير متوازن — المدين لازم يساوي الدائن', 'err');
    try { P.assertOpen(d.date); } catch (e) { return; }
    var no = 'JV-' + P.pad(P.DB.entries.filter(function (e) { return e.source === 'manual'; }).length + 1, 4);
    var e = { id: 'E' + P.pad(P.DB.entries.length + 1, 4) + 'M', no: no, date: d.date, desc: d.desc.trim(), source: 'manual', ref: d.ref || '',
      lines: lines.map(function (l) { var o = { acc: l.acc, debit: P.r2(+l.debit || 0), credit: P.r2(+l.credit || 0) }; if (l.note) o.note = l.note; return o; }) };
    P.DB.entries.push(e);
    P.persist(); P.closeModal(); P.toast('تم حفظ القيد ' + no, 'ok');
    P.ST.filter.jFrom = P.DB.settings.periodFrom; P.ST.filter.jTo = P.DB.settings.periodTo;
    P.render();
  };

  /* ---------- عرض قيد ---------- */
  App.viewEntry = function (id) {
    var e = P.byId(P.DB.entries, id); if (!e) return;
    var t = P.entryTotals(e);
    var rows = e.lines.map(function (l) {
      var a = P.acc(l.acc) || { name: l.acc, code: l.acc };
      return '<tr><td class="tnum">' + esc(a.code) + '</td><td class="strong">' + esc(a.name) + (l.party ? '<div class="tiny muted">' + esc(P.partyName(l.party)) + '</div>' : '') + '</td>' +
        '<td class="t-left amt">' + (l.debit ? money(l.debit) : '—') + '</td><td class="t-left amt">' + (l.credit ? money(l.credit) : '—') + '</td></tr>';
    }).join('');
    var body = '<div class="grid g-3 mb">' +
      '<div class="kpi"><div class="lbl">رقم القيد</div><div class="val" style="font-size:15px">' + esc(e.no) + '</div></div>' +
      '<div class="kpi"><div class="lbl">التاريخ</div><div class="val" style="font-size:15px">' + dAr(e.date) + '</div></div>' +
      '<div class="kpi"><div class="lbl">النوع</div><div class="val" style="font-size:14px">' + P.srcChip(e.source) + '</div></div></div>' +
      '<div class="notice mb">' + ic('doc') + '<div><b>' + esc(e.desc) + '</b>' + (e.ref ? '<div class="tiny muted">مرجع: ' + esc(e.ref) + '</div>' : '') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الحساب</th><th class="t-left">مدين</th><th class="t-left">دائن</th></tr></thead><tbody>' + rows +
      '<tr class="rep-tot"><td colspan="2">الإجمالي</td><td class="t-left amt">' + money(t.d) + '</td><td class="t-left amt">' + money(t.c) + '</td></tr></tbody></table></div>';
    var foot = '<button class="btn" onclick="App.closeModal()">إغلاق</button>';
    if (e.source === 'manual') foot += '<button class="btn btn-danger" onclick="App.deleteEntry(\'' + e.id + '\')">حذف القيد</button>';
    foot += '<button class="btn" onclick="App.reverseEntry(\'' + e.id + '\')">' + ic('refresh') + ' قيد عكسي</button>';
    P.modal('قيد ' + esc(e.no), body, foot, 'wide');
  };
  App.deleteEntry = function (id) {
    P.confirmModal('حذف القيد', 'هل تريد حذف هذا القيد نهائيًا؟ الأرصدة هتتعدل على طول.', function () {
      P.DB.entries = P.DB.entries.filter(function (x) { return x.id !== id; });
      P.persist(); P.closeModal(); P.toast('تم حذف القيد', 'ok'); P.render();
    });
  };
  App.reverseEntry = function (id) {
    var e = P.byId(P.DB.entries, id); if (!e) return;
    try { P.assertOpen(P.nowISO()); } catch (err) { return; }
    var no = 'JV-' + P.pad(P.DB.entries.filter(function (x) { return x.source === 'manual'; }).length + 1, 4);
    var rev = { id: 'E' + P.pad(P.DB.entries.length + 1, 4) + 'R', no: no, date: P.nowISO(), desc: 'قيد عكسي — ' + e.desc, source: 'manual', ref: e.no,
      lines: e.lines.map(function (l) { var o = { acc: l.acc, debit: P.r2(l.credit || 0), credit: P.r2(l.debit || 0) }; if (l.party) o.party = l.party; return o; }) };
    P.DB.entries.push(rev); P.persist(); P.closeModal(); P.toast('تم تسجيل القيد العكسي ' + no, 'ok'); P.render();
  };

  /* ---------------- دفتر الأستاذ ---------------- */
  views.ledger = function () {
    var f = P.ST.filter, code = P.ST.args.acc || '1101';
    var from = f.lFrom || P.DB.settings.periodFrom, to = f.lTo || P.DB.settings.periodTo;
    var a = P.acc(code) || P.DB.accounts[0];
    code = a.code;
    var codes = P.subcodes(code);
    var credit = P.isCreditType(a);
    var opening = P.r2(P.groupRaw(code, null, P.shiftDay(from, -1)));
    var rows = P.lines({ from: from, to: to }).filter(function (l) { return codes.indexOf(l.acc) > -1; });
    var run = opening, body = '', td = 0, tc = 0;
    rows.forEach(function (l) {
      run = P.r2(run + l.debit - l.credit); td += l.debit; tc += l.credit;
      body += '<tr><td class="nowrap">' + dAr(l.date) + '</td><td class="tnum hide-sm">' + esc(l.no) + '</td><td>' + esc(l.desc) + (l.party ? '<div class="tiny muted">' + esc(P.partyName(l.party)) + '</div>' : '') + '</td>' +
        '<td class="t-left amt">' + (l.debit ? money(l.debit) : '—') + '</td><td class="t-left amt">' + (l.credit ? money(l.credit) : '—') + '</td>' +
        '<td class="t-left amt">' + money(credit ? -run : run) + '</td></tr>';
    });
    var closing = P.r2(opening + td - tc);
    var opts = '';
    ['asset', 'liability', 'equity', 'revenue', 'expense'].forEach(function (t) {
      var items = P.DB.accounts.filter(function (x) { return x.type === t; });
      opts += '<optgroup label="' + ({ asset: 'الأصول', liability: 'الالتزامات', equity: 'حقوق الملكية', revenue: 'الإيرادات', expense: 'المصروفات' }[t]) + '">' +
        items.map(function (x) { return '<option value="' + x.code + '"' + (x.code === code ? ' selected' : '') + '>' + esc(x.code + ' — ' + x.name) + '</option>'; }).join('') + '</optgroup>';
    });

    var html = P.pageHead('دفتر الأستاذ', esc(a.name) + ' — من ' + dAr(from) + ' إلى ' + dAr(to),
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>' +
      '<button class="btn" onclick="App.exportLedgerCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb"><div class="toolbar no-print">' +
      '<div class="field" style="min-width:280px"><label>الحساب</label><select onchange="App.setLedgerAcc(this.value)">' + opts + '</select></div>' +
      '<div class="field"><label>من تاريخ</label><input type="date" value="' + from + '" onchange="App.setLFilter(\'lFrom\',this.value)"></div>' +
      '<div class="field"><label>إلى تاريخ</label><input type="date" value="' + to + '" onchange="App.setLFilter(\'lTo\',this.value)"></div></div>' +
      '<div class="card-body"><div class="grid g-4">' +
      P.kpi({ label: 'رصيد أول المدة', value: money(credit ? -opening : opening) }) +
      P.kpi({ label: 'إجمالي مدين', value: money(td), color: 'k-green' }) +
      P.kpi({ label: 'إجمالي دائن', value: money(tc), color: 'k-gold' }) +
      P.kpi({ label: 'رصيد آخر المدة', value: money(credit ? -closing : closing), color: 'k-green' }) +
      '</div></div></div>';
    html += '<div class="rep-doc">' + P.repHead('دفتر الأستاذ — ' + a.name, 'من ' + dAr(from) + ' إلى ' + dAr(to)) +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th class="hide-sm">المستند</th><th>البيان</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">الرصيد</th></tr></thead><tbody>' +
      '<tr class="rep-sub"><td colspan="5">رصيد أول المدة</td><td class="t-left amt">' + money(credit ? -opening : opening) + '</td></tr>' +
      (body || '<tr><td colspan="6" class="tb-empty">مفيش حركة على الحساب في الفترة دي</td></tr>') +
      '<tr class="rep-tot"><td colspan="3">الإجمالي</td><td class="t-left amt">' + money(td) + '</td><td class="t-left amt">' + money(tc) + '</td><td class="t-left amt">' + money(credit ? -closing : closing) + '</td></tr>' +
      '</tbody></table></div><div class="rep-note">الرصيد بيتحسب تراكمي من أول المدة. الحساب ده ' + (credit ? 'دائن بطبيعته' : 'مدين بطبيعته') + ' — الرصيد المعروض ' + (credit ? 'دائن' : 'مدين') + '.</div></div>';
    return html;
  };
  App.setLedgerAcc = function (c) { P.ST.args.acc = c; P.render(); };
  App.setLFilter = function (k, v) { P.ST.filter[k] = v; P.render(); };
  App.exportLedgerCSV = function () {
    var code = P.ST.args.acc || '1101', f = P.ST.filter;
    var from = f.lFrom || P.DB.settings.periodFrom, to = f.lTo || P.DB.settings.periodTo;
    var codes = P.subcodes(code), rows = [['التاريخ', 'المستند', 'البيان', 'مدين', 'دائن']];
    P.lines({ from: from, to: to }).forEach(function (l) {
      if (codes.indexOf(l.acc) > -1) rows.push([l.date, l.no, l.desc, l.debit.toFixed(2), l.credit.toFixed(2)]);
    });
    P.csvDownload('ledger-' + code + '.csv', rows);
  };

  /* ---------------- ميزان المراجعة ---------------- */
  views.trial = function () {
    var p = P.period();
    var rows = P.trialBalance(p.from, p.to);
    var td = P.sum(rows, function (r) { return r.d; }), tc = P.sum(rows, function (r) { return r.c; });
    var od = P.sum(rows, function (r) { return Math.max(0, r.op); }), oc = P.sum(rows, function (r) { return Math.max(0, -r.op); });
    var cd = P.sum(rows, function (r) { return Math.max(0, r.cl); }), cc = P.sum(rows, function (r) { return Math.max(0, -r.cl); });
    var ok = Math.abs(P.r2(td - tc)) < 0.01;
    var body = rows.map(function (r) {
      return '<tr><td class="tnum">' + esc(r.code) + '</td><td class="strong">' + esc(r.name) + '</td>' +
        '<td class="t-left amt">' + (r.op > 0 ? P.fmt2(r.op) : '') + '</td><td class="t-left amt">' + (r.op < 0 ? P.fmt2(-r.op) : '') + '</td>' +
        '<td class="t-left amt">' + (r.d ? P.fmt2(r.d) : '') + '</td><td class="t-left amt">' + (r.c ? P.fmt2(r.c) : '') + '</td>' +
        '<td class="t-left amt">' + (r.cl > 0 ? P.fmt2(r.cl) : '') + '</td><td class="t-left amt">' + (r.cl < 0 ? P.fmt2(-r.cl) : '') + '</td></tr>';
    }).join('');
    var html = P.pageHead('ميزان المراجعة', 'كل الحسابات من ' + dAr(p.from) + ' إلى ' + dAr(p.to),
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button><button class="btn" onclick="App.exportTrialCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb no-print"><div class="toolbar">' +
      '<div class="field"><label>من تاريخ</label><input type="date" value="' + p.from + '" onchange="App.setPeriod(\'from\',this.value)"></div>' +
      '<div class="field"><label>إلى تاريخ</label><input type="date" value="' + p.to + '" onchange="App.setPeriod(\'to\',this.value)"></div>' +
      '<div class="field"><label>&nbsp;</label><div style="padding-top:6px">' + (ok ? chip('الميزان متوازن ✓', 'green') : chip('فرق ' + P.fmt2(td - tc), 'red')) + '</div></div></div></div>';
    html += '<div class="rep-doc">' + P.repHead('ميزان المراجعة', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) +
      '<div class="table-wrap"><table class="tb"><thead><tr><th rowspan="2">الكود</th><th rowspan="2">اسم الحساب</th><th colspan="2" class="t-center">رصيد أول المدة</th><th colspan="2" class="t-center">حركة الفترة</th><th colspan="2" class="t-center">رصيد آخر المدة</th></tr>' +
      '<tr><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">مدين</th><th class="t-left">دائن</th></tr></thead><tbody>' +
      (body || '<tr><td colspan="8" class="tb-empty">مفيش حركة</td></tr>') +
      '<tr class="rep-tot"><td colspan="2">الإجمالي</td><td class="t-left amt">' + P.fmt2(od) + '</td><td class="t-left amt">' + P.fmt2(oc) + '</td><td class="t-left amt">' + P.fmt2(td) + '</td><td class="t-left amt">' + P.fmt2(tc) + '</td><td class="t-left amt">' + P.fmt2(cd) + '</td><td class="t-left amt">' + P.fmt2(cc) + '</td></tr>' +
      '</tbody></table></div><div class="rep-note">إجمالي المدين = إجمالي الدائن في كل عمود — ده دليل إن كل القيود متوازنة. المبالغ بالجنيه المصري.</div>' +
      '<div class="rep-sign"><div>المحاسب</div><div>المدير المالي</div><div>المراجع</div></div></div>';
    return html;
  };
  App.exportTrialCSV = function () {
    var p = P.period(), rows = [['الكود', 'الحساب', 'افتتاحي مدين', 'افتتاحي دائن', 'حركة مدين', 'حركة دائن', 'ختامي مدين', 'ختامي دائن']];
    P.trialBalance(p.from, p.to).forEach(function (r) {
      rows.push([r.code, r.name, r.op > 0 ? r.op.toFixed(2) : '', r.op < 0 ? (-r.op).toFixed(2) : '', r.d.toFixed(2), r.c.toFixed(2), r.cl > 0 ? r.cl.toFixed(2) : '', r.cl < 0 ? (-r.cl).toFixed(2) : '']);
    });
    P.csvDownload('trial-balance.csv', rows);
  };
  App.setPeriod = function (k, v) { P.ST.filter[k] = v; P.render(); };
})(window.PROF);
