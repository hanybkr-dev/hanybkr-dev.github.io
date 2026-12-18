/* ===== نظام البروفسير — الضرائب والتقارير والإعدادات ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  /* ---------------- الضرائب ---------------- */
  views.taxes = function () {
    var p = P.period(), v = P.vatReport(p.from, p.to);
    var rows = v.rows.map(function (r) {
      return '<tr><td class="strong">' + esc(P.monthName(r.key)) + '</td><td class="t-left amt">' + fmt2(r.out) + '</td><td class="t-left amt">' + fmt2(r.in) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(r.due) + '</td><td class="t-left amt hide-sm">' + fmt2(r.paid) + '</td>' +
        '<td class="t-left amt ' + (Math.abs(r.left) > 0.5 ? 'neg' : 'pos') + '">' + fmt2(r.left) + '</td></tr>';
    }).join('');
    var vatEntries = P.DB.entries.filter(function (e) { return e.source === 'vat'; }).map(function (e) {
      var t = P.entryTotals(e);
      return '<tr><td class="tnum">' + esc(e.no) + '</td><td class="nowrap">' + dAr(e.date) + '</td><td>' + esc(e.desc) + '</td><td class="t-left amt">' + fmt2(t.d) + '</td></tr>';
    }).join('');
    var wht = P.dispBal('2103');
    var html = P.pageHead('الضرائب', 'ضريبة القيمة المضافة ' + (P.DB.settings.vatRate || 14) + '% — من ' + dAr(p.from) + ' إلى ' + dAr(p.to),
      '<button class="btn" onclick="App.etaVatPreview(\'' + p.from + '\',\'' + p.to + '\')">' + ic('download') + ' إقرار ETA</button>' +
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة الإقرار</button>');
    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'ضريبة المخرجات (مبيعات)', value: money(v.totalOut), color: 'k-green' }) +
      P.kpi({ label: 'ضريبة المدخلات (مشتريات)', value: money(v.totalIn), color: 'k-gold' }) +
      P.kpi({ label: 'الصافي المستحق', value: money(v.totalDue), color: 'k-red' }) +
      P.kpi({ label: 'المتبقي غير المسدد', value: money(v.totalLeft), color: Math.abs(v.totalLeft) > 1 ? 'k-red' : 'k-green' }) +
      '</div>';
    html += '<div class="card mb"><div class="card-head"><h3>الإقرار الشهري لضريبة القيمة المضافة</h3><div class="tools">' + chip('كل الأرقام من الفواتير والمرتجعات', 'gray') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th class="t-left">ضريبة المخرجات</th><th class="t-left">ضريبة المدخلات</th><th class="t-left">الصافي المستحق</th><th class="t-left hide-sm">المسدد</th><th class="t-left">المتبقي</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش حركة ضريبة في الفترة</td></tr>') +
      '<tr class="rep-tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(v.totalOut) + '</td><td class="t-left amt">' + fmt2(v.totalIn) + '</td><td class="t-left amt">' + fmt2(v.totalDue) + '</td><td class="t-left amt">' + fmt2(v.totalPaid) + '</td><td class="t-left amt">' + fmt2(v.totalLeft) + '</td></tr>' +
      '</tbody></table></div></div>';
    html += '<div class="grid g-2">' +
      P.card('قيود تسوية الضريبة', '<div class="table-wrap"><table class="tb"><thead><tr><th>القيد</th><th>التاريخ</th><th>البيان</th><th class="t-left">المبلغ</th></tr></thead><tbody>' + (vatEntries || '<tr><td colspan="4" class="tb-empty">مفيش تسويات</td></tr>') + '</tbody></table></div>') +
      P.card('ضريبة الخصم والإضافة', '<div class="card-body"><div class="kpi"><div class="lbl">رصيد مستحق للمصلحة</div><div class="val">' + fmt2(wht) + ' <span class="cur">ج.م</span></div><div class="foot">حساب 2103 — ضريبة الخصم والإضافة</div></div>' +
        '<div class="notice mt">' + ic('alert') + '<div>ضريبة القيمة المضافة في مصر ' + (P.DB.settings.vatRate || 14) + '%. البرنامج بيحسبها تلقائيًا على كل فاتورة بيع وشراء وعلى المرتجعات، وبيعمل قيد التسوية الشهري من شاشة القيود اليومية.</div></div></div>') +
      '</div>';
    return html;
  };

  /* ---------------- التقارير ---------------- */
  var REPORTS = [
    { k: 'trial', t: 'ميزان المراجعة', d: 'أرصدة كل الحسابات وحركتها' },
    { k: 'balance', t: 'الميزانية العمومية', d: 'الأصول والالتزامات وحقوق الملكية' },
    { k: 'income', t: 'قائمة الدخل', d: 'الإيرادات والمصروفات وصافي الربح' },
    { k: 'gl', t: 'دفتر الأستاذ العام', d: 'حركة كل الحسابات مجمّعة' },
    { k: 'statement', t: 'كشف حساب عميل', d: 'كل الحركات والرصيد الجاري' },
    { k: 'sales', t: 'تقرير المبيعات', d: 'فواتير البيع والضريبة في الفترة' },
    { k: 'purchases', t: 'تقرير المشتريات', d: 'فواتير الشراء والموردين' },
    { k: 'vat', t: 'تقرير ضريبة القيمة المضافة', d: 'مخرجات ومدخلات وصافي' },
    { k: 'expenses', t: 'تقرير المصروفات', d: 'المصروفات حسب الحساب' },
    { k: 'stock', t: 'تقرير المخزون والتقييم', d: 'كمية وقيمة كل صنف بالتكلفة' },
    { k: 'low', t: 'أصناف تحت الحد الأدنى', d: 'أصناف محتاجة تزويد' },
    { k: 'eta', t: 'ملخص الفاتورة الإلكترونية', d: 'مستندات ETA وأرقامها' }
  ];

  function buildReport(k, from, to, arg) {
    var DB = P.DB, body = '', csv = [], title = '', sub = 'من ' + dAr(from) + ' إلى ' + dAr(to);
    if (k === 'trial') {
      title = 'ميزان المراجعة';
      var rows = P.trialBalance(from, to);
      var td = P.sum(rows, function (r) { return r.d; }), tc = P.sum(rows, function (r) { return r.c; });
      var od = P.sum(rows, function (r) { return Math.max(0, r.op); }), oc = P.sum(rows, function (r) { return Math.max(0, -r.op); });
      var cd = P.sum(rows, function (r) { return Math.max(0, r.cl); }), cc = P.sum(rows, function (r) { return Math.max(0, -r.cl); });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th rowspan="2">الكود</th><th rowspan="2">الحساب</th><th colspan="2" class="t-center">أول المدة</th><th colspan="2" class="t-center">الحركة</th><th colspan="2" class="t-center">آخر المدة</th></tr>' +
        '<tr><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">مدين</th><th class="t-left">دائن</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td class="tnum">' + esc(r.code) + '</td><td>' + esc(r.name) + '</td><td class="t-left amt">' + (r.op > 0 ? fmt2(r.op) : '') + '</td><td class="t-left amt">' + (r.op < 0 ? fmt2(-r.op) : '') + '</td><td class="t-left amt">' + (r.d ? fmt2(r.d) : '') + '</td><td class="t-left amt">' + (r.c ? fmt2(r.c) : '') + '</td><td class="t-left amt">' + (r.cl > 0 ? fmt2(r.cl) : '') + '</td><td class="t-left amt">' + (r.cl < 0 ? fmt2(-r.cl) : '') + '</td></tr>';
        }).join('') +
        '<tr class="rep-tot"><td colspan="2">الإجمالي</td><td class="t-left amt">' + fmt2(od) + '</td><td class="t-left amt">' + fmt2(oc) + '</td><td class="t-left amt">' + fmt2(td) + '</td><td class="t-left amt">' + fmt2(tc) + '</td><td class="t-left amt">' + fmt2(cd) + '</td><td class="t-left amt">' + fmt2(cc) + '</td></tr>' +
        '</tbody></table></div>';
      csv = [['الكود', 'الحساب', 'مدين', 'دائن']].concat(rows.map(function (r) { return [r.code, r.name, r.d.toFixed(2), r.c.toFixed(2)]; }));
    } else if (k === 'balance') {
      title = 'الميزانية العمومية'; sub = 'في ' + dAr(to);
      var bs = P.balanceSheet(to);
      body = '<div class="bs-grid"><div class="bs-col"><h4>الأصول</h4><table><tbody>' + bs.assets.map(function (g) {
        return '<tr class="grp"><td>' + esc(g.name) + '</td><td class="t-left amt">' + fmt2(g.val) + '</td></tr>' + (g.sub || []).map(function (s) { return Math.abs(s.val) < 0.005 ? '' : '<tr><td class="rep-ind">' + esc(s.name) + '</td><td class="t-left amt">' + fmt2(s.val) + '</td></tr>'; }).join('');
      }).join('') + '<tr class="tot"><td>إجمالي الأصول</td><td class="t-left amt">' + fmt2(bs.totalAssets) + '</td></tr></tbody></table></div>' +
        '<div class="bs-col"><h4>الالتزامات وحقوق الملكية</h4><table><tbody>' + bs.liabs.map(function (g) {
          return '<tr class="grp"><td>' + esc(g.name) + '</td><td class="t-left amt">' + fmt2(g.val) + '</td></tr>' + (g.sub || []).map(function (s) { return Math.abs(s.val) < 0.005 ? '' : '<tr><td class="rep-ind">' + esc(s.name) + '</td><td class="t-left amt">' + fmt2(s.val) + '</td></tr>'; }).join('');
        }).join('') + '<tr class="grp"><td>حقوق الملكية</td><td class="t-left amt">' + fmt2(bs.totalEquity) + '</td></tr>' +
        bs.equity.map(function (e) { return '<tr><td class="rep-ind">' + esc(e.name) + '</td><td class="t-left amt">' + fmt2(e.val) + '</td></tr>'; }).join('') +
        '<tr class="tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(bs.totalLiabEq) + '</td></tr></tbody></table></div></div>';
      csv = [['البند', 'المبلغ']].concat(bs.assets.map(function (g) { return [g.name, g.val.toFixed(2)]; })).concat([['إجمالي الأصول', bs.totalAssets.toFixed(2)]]).concat(bs.liabs.map(function (g) { return [g.name, g.val.toFixed(2)]; })).concat([['إجمالي الالتزامات وحقوق الملكية', bs.totalLiabEq.toFixed(2)]]);
    } else if (k === 'income') {
      title = 'قائمة الدخل';
      var inc = P.incomeStatement(from, to);
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>البند</th><th class="t-left">المبلغ</th></tr></thead><tbody>' +
        '<tr class="grp"><td>الإيرادات</td><td class="t-left amt">' + fmt2(inc.totalRev) + '</td></tr>' +
        inc.revs.map(function (r) { return '<tr><td class="rep-ind">' + esc(r.name) + '</td><td class="t-left amt">' + fmt2(r.val) + '</td></tr>'; }).join('') +
        '<tr><td>تكلفة المبيعات</td><td class="t-left amt">(' + fmt2(inc.cogs) + ')</td></tr>' +
        '<tr class="rep-sub"><td>إجمالي الربح</td><td class="t-left amt">' + fmt2(inc.gross) + '</td></tr>' +
        inc.admin.map(function (r) { return '<tr><td class="rep-ind">' + esc(r.name) + '</td><td class="t-left amt">(' + fmt2(r.val) + ')</td></tr>'; }).join('') +
        inc.sell.map(function (r) { return '<tr><td class="rep-ind">' + esc(r.name) + '</td><td class="t-left amt">(' + fmt2(r.val) + ')</td></tr>'; }).join('') +
        inc.other.map(function (r) { return '<tr><td class="rep-ind">' + esc(r.name) + '</td><td class="t-left amt">(' + fmt2(r.val) + ')</td></tr>'; }).join('') +
        '<tr class="rep-tot"><td>' + (inc.net >= 0 ? 'صافي الربح' : 'صافي الخسارة') + '</td><td class="t-left amt">' + fmt2(inc.net) + '</td></tr></tbody></table></div>';
      csv = [['البند', 'المبلغ'], ['الإيرادات', inc.totalRev.toFixed(2)], ['تكلفة المبيعات', (-inc.cogs).toFixed(2)], ['إجمالي الربح', inc.gross.toFixed(2)], ['صافي الربح', inc.net.toFixed(2)]];
    } else if (k === 'gl') {
      title = 'دفتر الأستاذ العام';
      var rowsG = P.trialBalance(from, to);
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الحساب</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">الرصيد</th></tr></thead><tbody>' +
        rowsG.map(function (r) { return '<tr><td class="tnum">' + esc(r.code) + '</td><td>' + esc(r.name) + '</td><td class="t-left amt">' + fmt2(r.d) + '</td><td class="t-left amt">' + fmt2(r.c) + '</td><td class="t-left amt">' + fmt2(r.cl) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      csv = [['الكود', 'الحساب', 'مدين', 'دائن', 'الرصيد']].concat(rowsG.map(function (r) { return [r.code, r.name, r.d.toFixed(2), r.c.toFixed(2), r.cl.toFixed(2)]; }));
    } else if (k === 'statement') {
      var pid = arg || P.DB.customers[0].id;
      var led = P.partyLedger(pid);
      title = 'كشف حساب — ' + P.partyName(pid); sub = 'كل الحركات حتى ' + dAr(P.nowISO());
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th>المستند</th><th>البيان</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">الرصيد</th></tr></thead><tbody>' +
        '<tr class="rep-sub"><td colspan="5">رصيد افتتاحي</td><td class="t-left amt">' + fmt2(led.opening) + '</td></tr>' +
        led.rows.map(function (r) { return '<tr><td class="nowrap">' + dAr(r.date) + '</td><td class="tnum">' + esc(r.no) + '</td><td>' + esc(r.desc) + '</td><td class="t-left amt">' + (r.debit ? fmt2(r.debit) : '') + '</td><td class="t-left amt">' + (r.credit ? fmt2(r.credit) : '') + '</td><td class="t-left amt">' + fmt2(r.bal) + '</td></tr>'; }).join('') +
        '<tr class="rep-tot"><td colspan="5">الرصيد النهائي</td><td class="t-left amt">' + fmt2(led.closing) + '</td></tr></tbody></table></div>';
      csv = [['التاريخ', 'المستند', 'البيان', 'مدين', 'دائن', 'الرصيد']].concat(led.rows.map(function (r) { return [r.date, r.no, r.desc, r.debit.toFixed(2), r.credit.toFixed(2), r.bal.toFixed(2)]; }));
    } else if (k === 'sales' || k === 'purchases') {
      var type = k === 'sales' ? 'sale' : 'purchase';
      title = k === 'sales' ? 'تقرير المبيعات' : 'تقرير المشتريات';
      var list = DB.invoices.filter(function (i) { return i.type === type && i.date >= from && i.date <= to; });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>' + (type === 'sale' ? 'العميل' : 'المورد') + '</th><th class="t-left">قبل الضريبة</th><th class="t-left">الضريبة</th><th class="t-left">الإجمالي</th></tr></thead><tbody>' +
        list.map(function (i) { return '<tr><td class="tnum">' + esc(i.no) + '</td><td class="nowrap">' + dAr(i.date) + '</td><td>' + esc(P.partyName(i.partyId)) + '</td><td class="t-left amt">' + fmt2(i.net) + '</td><td class="t-left amt">' + fmt2(i.vat) + '</td><td class="t-left amt">' + fmt2(i.total) + '</td></tr>'; }).join('') +
        '<tr class="rep-tot"><td colspan="3">الإجمالي (' + list.length + ' فاتورة)</td><td class="t-left amt">' + fmt2(P.sum(list, function (i) { return i.net; })) + '</td><td class="t-left amt">' + fmt2(P.sum(list, function (i) { return i.vat; })) + '</td><td class="t-left amt">' + fmt2(P.sum(list, function (i) { return i.total; })) + '</td></tr></tbody></table></div>';
      csv = [['الفاتورة', 'التاريخ', 'الطرف', 'قبل الضريبة', 'الضريبة', 'الإجمالي']].concat(list.map(function (i) { return [i.no, i.date, P.partyName(i.partyId), i.net.toFixed(2), i.vat.toFixed(2), i.total.toFixed(2)]; }));
    } else if (k === 'vat') {
      title = 'تقرير ضريبة القيمة المضافة';
      var v = P.vatReport(from, to);
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th class="t-left">مخرجات</th><th class="t-left">مدخلات</th><th class="t-left">الصافي</th><th class="t-left">المسدد</th><th class="t-left">المتبقي</th></tr></thead><tbody>' +
        v.rows.map(function (r) { return '<tr><td>' + esc(P.monthName(r.key)) + '</td><td class="t-left amt">' + fmt2(r.out) + '</td><td class="t-left amt">' + fmt2(r.in) + '</td><td class="t-left amt">' + fmt2(r.due) + '</td><td class="t-left amt">' + fmt2(r.paid) + '</td><td class="t-left amt">' + fmt2(r.left) + '</td></tr>'; }).join('') +
        '<tr class="rep-tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(v.totalOut) + '</td><td class="t-left amt">' + fmt2(v.totalIn) + '</td><td class="t-left amt">' + fmt2(v.totalDue) + '</td><td class="t-left amt">' + fmt2(v.totalPaid) + '</td><td class="t-left amt">' + fmt2(v.totalLeft) + '</td></tr></tbody></table></div>';
      csv = [['الشهر', 'مخرجات', 'مدخلات', 'الصافي']].concat(v.rows.map(function (r) { return [r.key, r.out.toFixed(2), r.in.toFixed(2), r.due.toFixed(2)]; }));
    } else if (k === 'expenses') {
      title = 'تقرير المصروفات';
      var inc2 = P.incomeStatement(from, to);
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الحساب</th><th class="t-left">المبلغ</th><th class="t-left">% من المصروفات</th></tr></thead><tbody>' +
        inc2.exps.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td class="t-left amt">' + fmt2(r.val) + '</td><td class="t-left amt">' + (r.val / (inc2.totalExp || 1) * 100).toFixed(1) + '%</td></tr>'; }).join('') +
        '<tr class="rep-tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(inc2.totalExp) + '</td><td></td></tr></tbody></table></div>';
      csv = [['الحساب', 'المبلغ']].concat(inc2.exps.map(function (r) { return [r.name, r.val.toFixed(2)]; }));
    } else if (k === 'stock') {
      title = 'تقرير المخزون والتقييم';
      var items = P.DB.items.map(function (i) { var q = P.itemStock(i.id); return { i: i, q: q, v: P.r2(q * i.cost) }; });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الصنف</th><th class="t-center">الرصيد</th><th class="t-left">التكلفة</th><th class="t-left">القيمة</th><th class="t-left">سعر البيع</th><th class="t-left">قيمة البيع المتوقعة</th></tr></thead><tbody>' +
        items.map(function (x) {
          return '<tr><td class="tnum">' + esc(x.i.id) + '</td><td>' + esc(x.i.name) + '</td><td class="t-center amt">' + x.q + '</td><td class="t-left amt">' + fmt2(x.i.cost) + '</td><td class="t-left amt">' + fmt2(x.v) + '</td><td class="t-left amt">' + fmt2(x.i.price) + '</td><td class="t-left amt">' + fmt2(x.q * x.i.price) + '</td></tr>';
        }).join('') +
        '<tr class="rep-tot"><td colspan="2">الإجمالي</td><td class="t-center amt">' + P.sum(items, function (x) { return x.q; }) + '</td><td></td><td class="t-left amt">' + fmt2(P.sum(items, function (x) { return x.v; })) + '</td><td></td><td class="t-left amt">' + fmt2(P.sum(items, function (x) { return x.q * x.i.price; })) + '</td></tr></tbody></table></div>' +
        '<div class="rep-note">التقييم بالتكلفة. رصيد حساب المخزون ١١٠٤ = ' + fmt2(P.dispBal('1104')) + ' ج.م — الفرق عن تقييم الأصناف ' + fmt2(P.r2(P.sum(items, function (x) { return x.v; }) - P.dispBal('1104'))) + ' ج.م.</div>';
      csv = [['الكود', 'الصنف', 'الرصيد', 'التكلفة', 'القيمة']].concat(items.map(function (x) { return [x.i.id, x.i.name, x.q, x.i.cost.toFixed(2), x.v.toFixed(2)]; }));
    } else if (k === 'low') {
      title = 'أصناف تحت الحد الأدنى';
      var lows = P.DB.items.filter(function (i) { return P.itemStock(i.id) <= (i.min || 0); });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الصنف</th><th class="t-center">الرصيد</th><th class="t-center">الحد الأدنى</th><th class="t-center">النقص</th><th class="t-left">قيمة التزويد المقترح</th></tr></thead><tbody>' +
        (lows.length ? lows.map(function (i) {
          var q = P.itemStock(i.id), need = Math.max(0, (i.min || 0) - q);
          return '<tr><td class="tnum">' + esc(i.id) + '</td><td>' + esc(i.name) + '</td><td class="t-center amt">' + q + '</td><td class="t-center amt">' + (i.min || 0) + '</td><td class="t-center amt">' + need + '</td><td class="t-left amt">' + fmt2(need * i.cost) + '</td></tr>';
        }).join('') : '<tr><td colspan="6" class="tb-empty">كل الأصناف فوق الحد الأدنى</td></tr>') + '</tbody></table></div>';
      csv = [['الكود', 'الصنف', 'الرصيد', 'الحد الأدنى']].concat(lows.map(function (i) { return [i.id, i.name, P.itemStock(i.id), i.min || 0]; }));
    } else if (k === 'eta') {
      title = 'ملخص الفاتورة الإلكترونية';
      sub = 'مستندات جاهزة للإرسال — ' + dAr(P.nowISO());
      var docs = P.DB.invoices.filter(function (i) { return i.type === 'sale'; });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم المستند</th><th>المرجع</th><th>التاريخ</th><th>العميل</th><th class="t-left">الإجمالي</th><th>UUID</th></tr></thead><tbody>' +
        docs.slice(0, 60).map(function (inv) {
          if (P.ensureEta) P.ensureEta(inv);
          return '<tr><td class="tnum">' + esc(inv.docNo || '') + '</td><td class="tnum">' + esc(inv.no) + '</td><td class="nowrap">' + dAr(inv.date) + '</td><td>' + esc(P.partyName(inv.partyId)) + '</td><td class="t-left amt">' + fmt2(inv.total) + '</td><td class="tiny" style="direction:ltr">' + esc(String(inv.uuid || '').slice(0, 18)) + '…</td></tr>';
        }).join('') + '</tbody></table></div><div class="rep-note">الإرسال الفعلي للمنظومة في انتظار بيانات الاعتماد (TRN + Client ID/Secret + شهادة التوقيع).</div>';
      csv = [['رقم المستند', 'المرجع', 'التاريخ', 'الإجمالي', 'UUID']].concat(docs.map(function (inv) { return [inv.docNo || '', inv.no, inv.date, inv.total.toFixed(2), inv.uuid || '']; }));
    }
    return { title: title, sub: sub, body: body, csv: csv };
  }
  P.buildReport = buildReport;

  views.reports = function () {
    var p = P.period();
    var k = P.ST.args.report || 'trial';
    var from = P.ST.filter.rFrom || p.from, to = P.ST.filter.rTo || p.to;
    var arg = P.ST.args.stParty || (P.DB.customers[0] || {}).id;
    var cards = REPORTS.map(function (r) {
      return '<div class="rep-card ' + (r.k === k ? 'on' : '') + '" onclick="App.setReport(\'' + r.k + '\')"><b>' + r.t + '</b><span>' + r.d + '</span></div>';
    }).join('');
    var html = P.pageHead('التقارير والطباعة', 'اختار التقرير وحدد الفترة، وبعدها اطبع أو صدّر CSV',
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>' +
      '<button class="btn" onclick="App.exportReportCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb no-print"><div class="card-body"><div class="rep-cards">' + cards + '</div>' +
      '<div class="toolbar" style="border:0;padding:12px 0 0">' +
      '<div class="field"><label>من تاريخ</label><input type="date" value="' + from + '" onchange="App.setRFilter(\'rFrom\',this.value)"></div>' +
      '<div class="field"><label>إلى تاريخ</label><input type="date" value="' + to + '" onchange="App.setRFilter(\'rTo\',this.value)"></div>' +
      (k === 'statement' ? '<div class="field" style="min-width:240px"><label>العميل</label><select onchange="App.setStParty(this.value)">' + P.DB.customers.map(function (c) { return '<option value="' + c.id + '"' + (c.id === arg ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' : '') +
      '</div></div></div>';
    var rep = buildReport(k, from, to, arg);
    html += '<div class="rep-doc">' + P.repHead(rep.title, rep.sub) + rep.body +
      '<div class="rep-note">تقرير صادر من نظام البروفسير — ' + esc(P.DB.company.name) + ' — بتاريخ ' + dAr(P.nowISO()) + '.</div>' +
      '<div class="rep-sign"><div>المحاسب</div><div>المدير المالي</div><div>المدير العام</div></div></div>';
    return html;
  };
  App.setReport = function (k) { P.ST.args.report = k; P.render(); };
  App.setRFilter = function (k, v) { P.ST.filter[k] = v; P.render(); };
  App.setStParty = function (v) { P.ST.args.stParty = v; P.render(); };
  App.exportReportCSV = function () {
    var p = P.period(), k = P.ST.args.report || 'trial';
    var from = P.ST.filter.rFrom || p.from, to = P.ST.filter.rTo || p.to;
    var rep = buildReport(k, from, to, P.ST.args.stParty);
    P.csvDownload('report-' + k + '.csv', rep.csv);
  };

  /* ---------------- قفل الفترة ---------------- */
  App.lockPeriod = function () {
    var el = document.getElementById('lockDate');
    var v = el ? el.value : '';
    if (!v) return P.toast('اختار التاريخ اللي تتقفل عنده', 'err');
    var open = P.DB.entries.filter(function (e) { return e.date > v; }).length;
    P.modal('تأكيد قفل الفترة',
      '<div class="notice mb">' + ic('alert') + '<div>هتقفل كل الفترات لحد <b>' + dAr(v) + '</b>. بعد كده أي ترحيل بتاريخ جواها هيترفض.<br>في <b>' + open + '</b> قيد بعد التاريخ ده هيفضل قابل للترحيل عادي.</div></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.doLock(\'' + v + '\')">' + ic('check') + ' اقفل</button>');
  };
  App.doLock = function (v) {
    P.DB.settings.lockedThrough = v;
    P.persist(); P.closeModal(); P.toast('اتقفلت الفترة لحد ' + dAr(v), 'ok'); P.render();
  };
  App.unlockPeriod = function () {
    P.modal('فتح القفل',
      '<div class="notice mb">' + ic('alert') + '<div>هترجع الفترات المقفولة قابلة للتعديل. ده يفضل بعد ما تخلص المراجعة بس.</div></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-danger" onclick="App.doUnlock()">افتح القفل</button>');
  };
  App.doUnlock = function () {
    P.DB.settings.lockedThrough = '';
    P.persist(); P.closeModal(); P.toast('اتفتح القفل — كل الفترات قابلة للترحيل', 'ok'); P.render();
  };

  /* ---------------- الإعدادات ---------------- */
  views.settings = function () {
    var c = P.DB.company, s = window.LIC ? LIC.info() : null;
    var f = function (k, label, type) {
      return '<div class="field"><label>' + label + '</label><input id="st_' + k + '" value="' + esc(c[k] || '') + '"' + (type ? ' type="' + type + '"' : '') + ' onchange="App.setCompany(\'' + k + '\',this.value)"></div>';
    };
    var body = '<div class="card mb"><div class="card-head"><h3>بيانات التجربة</h3></div><div class="card-body" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. بيانات الشركة والإعدادات بيفضلوا زي ما هما.</div>' +
      '<button class="btn btn-danger" onclick="App.confirmWipe()">🗑 حذف البيانات الوهمية</button></div></div>' +
      P.card('قفل الفترة المالية', '<div class="card-body">' +
        '<div class="notice mb">' + ic('alert') + '<div>بعد ما تراجع الشهر، اقفله: مفيش قيد أو فاتورة أو تحصيل أو تسوية بتاريخ جوه الفترة المقفولة هيتسجّل، والبرنامج هيرفض ويقولك إن الفترة مقفولة. تقدر تفتحه تاني في أي وقت.</div></div>' +
        '<div class="form-grid c2">' +
        '<div class="field"><label>الفترة مقفولة لحد تاريخ</label><input type="date" id="lockDate" value="' + esc(P.lockedThrough() || '') + '"></div>' +
        '<div class="field"><label>الحالة</label><div style="padding:9px 0">' + (P.lockedThrough() ? chip('مقفولة لحد ' + dAr(P.lockedThrough()), 'gold') : chip('مفتوحة — كل الفترات قابلة للترحيل', 'green')) + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-pri" onclick="App.lockPeriod()">' + ic('check') + ' اقفل الفترة</button>' +
        (P.lockedThrough() ? '<button class="btn btn-danger" onclick="App.unlockPeriod()">' + ic('refresh') + ' افتح القفل</button>' : '') +
        '</div></div>', '', 'mb') +
      '<div class="grid g-2-1">' +
      P.card('بيانات الشركة', '<div class="card-body"><div class="form-grid c2">' +
        f('name', 'اسم الشركة') + f('activity', 'النشاط') + f('address', 'العنوان') + f('phone', 'التليفون') +
        f('email', 'الإيميل') + f('taxId', 'البطاقة الضريبية') + f('cr', 'السجل التجاري') + f('currency', 'العملة') +
        '<div class="field"><label>بداية الفترة المالية</label><input type="date" value="' + c.fiscalStart + '" onchange="App.setCompany(\'fiscalStart\',this.value)"></div>' +
        '<div class="field"><label>نهاية الفترة المالية</label><input type="date" value="' + c.fiscalEnd + '" onchange="App.setCompany(\'fiscalEnd\',this.value)"></div>' +
        '<div class="field"><label>نسبة ضريبة القيمة المضافة %</label><input type="number" value="' + (P.DB.settings.vatRate || 14) + '" onchange="App.setVat(this.value)"></div>' +
        '</div><div class="mt"><button class="btn btn-pri" onclick="App.saveSettings()">' + ic('check') + ' حفظ الإعدادات</button></div></div>') +
      P.card('النسخ الاحتياطي والترخيص', '<div class="card-body">' +
        '<div class="kpi mb"><div class="lbl">حالة النسخة</div><div class="val" style="font-size:15px">' + (s && s.mode === 'lic' ? 'مفعّلة — ' + (s.perp ? 'دائم' : 'لحد ' + LIC.dstr(s.exp)) : 'تجريبية — باقي ' + (s ? s.days : 0) + ' يوم') + '</div></div>' +
        '<div class="notice mb">' + ic('alert') + '<div>بياناتك محفوظة على المتصفح. خد نسخة احتياطية كل فترة — ملف واحد بترجع بيه كل حاجة على أي جهاز.</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" onclick="App.exportJSON()">' + ic('download') + ' تصدير نسخة</button>' +
        '<label class="btn" style="cursor:pointer">' + ic('upload') + ' استيراد نسخة<input type="file" accept=".json" style="display:none" onchange="App.importJSON(this)"></label>' +
        '<button class="btn btn-danger" onclick="App.confirmReset()">' + ic('refresh') + ' إرجاع البيانات التجريبية</button></div>' +
        '<div class="mt tiny muted">عدد القيود: ' + P.DB.entries.length + ' · الفواتير: ' + P.DB.invoices.length + ' · الحسابات: ' + P.DB.accounts.length + '</div></div>') +
      '</div>';
    var e = P.DB.settings.eta || (P.DB.settings.eta = { trn: '', activity: '4620', env: 'preprod', clientId: '' });
    var eField = function (k, label, ph, type) {
      return '<div class="field"><label>' + label + '</label><input id="eta_' + k + '" value="' + esc(e[k] || '') + '" placeholder="' + ph + '"' + (type ? ' style="direction:ltr"' : '') + ' onchange="App.setEta(\'' + k + '\',this.value)"></div>';
    };
    body += P.card('الفاتورة الإلكترونية (ETA)', '<div class="card-body"><div class="form-grid c2">' +
      eField('trn', 'رقم التسجيل الضريبي للمنشأة (TRN)', 'مثال: 542118976', true) +
      eField('activity', 'كود النشاط الضريبي', '4620', true) +
      '<div class="field"><label>بيئة الإرسال</label><select onchange="App.setEta(\'env\',this.value)">' +
      '<option value="preprod"' + (e.env !== 'production' ? ' selected' : '') + '>اختبار (Preprod)</option>' +
      '<option value="production"' + (e.env === 'production' ? ' selected' : '') + '>الإنتاج</option></select></div>' +
      eField('clientId', 'Client ID من بوابة المصلحة', 'يتضاف بعد التسجيل في البوابة', true) +
      '</div><div class="notice mb">' + ic('alert') + '<div>الإرسال الفعلي محتاج منك: رقم التسجيل الضريبي، وClient ID وSecret من بوابة مصلحة الضرائب، وشهادة التوقيع الإلكتروني. لحد ما يوصلوا البرنامج بيصدّر المستند بصيغة ETA جاهزة للتحميل (بدون إرسال).</div></div>' +
      '<button class="btn btn-pri" onclick="App.saveSettings()">' + ic('check') + ' حفظ بيانات المنشأة</button></div>', '', 'mt');
    var ps = window.PWA ? PWA.status() : { k: 'none', t: 'مش متاح' };
    var pBtn = (window.PWA && PWA.available()) ? '<button class="btn btn-gold" onclick="PWA.install()">' + ic('download') + ' تسطيب البرنامج الآن</button>' : '';
    body += P.card('تسطيب البرنامج (PWA)', '<div class="card-body"><div class="grid g-3 mb">' +
      '<div class="kpi"><div class="lbl">حالة التسطيب</div><div class="val" style="font-size:14px">' + (ps.k === 'ok' ? 'مسطّب' : ps.k === 'ready' ? 'جاهز للتسطيب' : 'غير مسطّب') + '</div></div>' +
      '<div class="kpi"><div class="lbl">التشغيل من غير نت</div><div class="val" style="font-size:14px">' + (('serviceWorker' in navigator) ? 'متاح' : 'المتصفح مش بيدعمه') + '</div></div>' +
      '<div class="kpi"><div class="lbl">طريقة الفتح</div><div class="val" style="font-size:14px">' + (window.PWA && PWA.installed() ? 'نافذة مستقلة' : 'داخل المتصفح') + '</div></div></div>' +
      '<div class="notice mb">' + ic('download') + '<div>' + esc(ps.t) + '</div></div>' + pBtn + '</div>', '', 'mt');
    body += '<div class="card mt"><div class="card-body" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' +
      '<img src="assets/hany.webp" alt="م. هاني بكر" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid var(--gold)">' +
      '<div><b style="font-size:14px">نظام البروفسير — برمجة مهندس / هاني بكر</b><div class="tiny muted">برنامج محاسبة عربي متكامل · يعمل على الموبايل والكمبيوتر · بياناتك على جهازك</div>' + P.waLinks() + '</div>' +
      '<div style="margin-inline-start:auto;text-align:center"><div class="tiny muted">للتفعيل والدعم</div><b style="direction:ltr;display:inline-block">0100 821 9417</b><br><b style="direction:ltr;display:inline-block">0122 290 3071</b></div></div></div>';
    return P.pageHead('الإعدادات والنسخ الاحتياطي', 'بيانات الشركة والضريبة والترخيص', '') + body;
  };
  App.setCompany = function (k, v) { P.DB.company[k] = v; };
  App.setEta = function (k, v) { P.DB.settings.eta = P.DB.settings.eta || {}; P.DB.settings.eta[k] = v; };
  App.setVat = function (v) { P.DB.settings.vatRate = +v || 14; };
  App.confirmWipe = function () {
    P.confirmModal('حذف البيانات الوهمية', 'هيتم مسح كل القيود والفواتير والعملاء والأصناف نهائي. بيانات الشركة والإعدادات بيفضلوا زي ما هما. متأكد؟', function () {
      P.wipeDemo();
    });
  };

  App.saveSettings = function () { P.persist(); P.toast('تم حفظ الإعدادات', 'ok'); P.render(); };
})(window.PROF);
