/* ===== نظام الفاتورة الإلكترونية — التقارير وكشف الحساب ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  function period() {
    var f = P.ST.filter;
    if (!f.from) {
      var d = new Date();
      f.from = d.getFullYear() + '-' + P.pad(d.getMonth() + 1) + '-01';
      f.to = P.nowISO();
    }
    return { from: f.from, to: f.to };
  }
  function inRange(d, p) { return String(d || '') >= p.from && String(d || '') <= p.to; }

  views.reports = function () {
    var tab = P.ST.filter.rep || 'sales';
    var p = period();
    var html = P.pageHead('التقارير والطباعة', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to),
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>' +
      '<button class="btn" onclick="App.reportCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb no-print"><div class="toolbar">' +
      '<div class="seg"><button class="' + (tab === 'sales' ? 'on' : '') + '" onclick="App.repTab(\'sales\')">المبيعات</button>' +
      '<button class="' + (tab === 'vat' ? 'on' : '') + '" onclick="App.repTab(\'vat\')">ملخص الضريبة</button>' +
      '<button class="' + (tab === 'items' ? 'on' : '') + '" onclick="App.repTab(\'items\')">الأصناف</button>' +
      '<button class="' + (tab === 'statement' ? 'on' : '') + '" onclick="App.repTab(\'statement\')">كشف حساب عميل</button></div>' +
      '<div class="field"><label>من</label><input type="date" value="' + esc(p.from) + '" onchange="App.repDate(\'from\',this.value)"></div>' +
      '<div class="field"><label>إلى</label><input type="date" value="' + esc(p.to) + '" onchange="App.repDate(\'to\',this.value)"></div>' +
      (tab === 'statement' ? '<div class="field" style="min-width:220px"><label>العميل</label><select onchange="App.repCust(this.value)">' +
        P.DB.customers.map(function (c) { return '<option value="' + c.id + '"' + ((P.ST.filter.repcust || P.DB.customers[0].id) === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></div>' : '') +
      '</div></div>';
    if (tab === 'sales') html += salesReport(p);
    else if (tab === 'vat') html += vatReport(p);
    else if (tab === 'items') html += itemsReport(p);
    else html += statementBody(P.ST.filter.repcust || (P.DB.customers[0] || {}).id, p, true);
    return html;
  };
  App.repTab = function (t) { P.ST.filter.rep = t; P.render(); };
  App.repDate = function (k, v) { P.ST.filter[k] = v; P.render(); };
  App.repCust = function (v) { P.ST.filter.repcust = v; P.render(); };

  function salesReport(p) {
    var invs = P.DB.invoices.filter(function (i) { return inRange(i.date, p); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var crs = P.DB.credits.filter(function (c) { return inRange(c.date, p); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var net = r2(P.sum(invs, function (i) { return P.totals(i).net; }) - P.sum(crs, function (c) { return P.totals(c).net; }));
    var vat = r2(P.sum(invs, function (i) { return P.totals(i).vat; }) - P.sum(crs, function (c) { return P.totals(c).vat; }));
    var rows = invs.map(function (i) {
      var t = P.totals(i);
      return '<tr><td class="tnum strong nowrap">' + esc(i.no) + '</td><td class="nowrap">' + dAr(i.date) + '</td>' +
        '<td>' + esc(P.partyName(i.partyId)) + '</td><td class="t-left">' + fmt2(t.net) + '</td>' +
        '<td class="t-left">' + fmt2(t.vat) + '</td><td class="t-left strong">' + fmt2(t.total) + '</td>' +
        '<td class="t-center">' + P.payChip(i) + '</td></tr>';
    }).join('');
    var crRows = crs.map(function (c) {
      var t = P.totals(c);
      return '<tr><td class="tnum strong nowrap">' + esc(c.no) + '</td><td class="nowrap">' + dAr(c.date) + '</td>' +
        '<td>' + esc(P.partyName(c.partyId)) + '</td><td class="t-left">- ' + fmt2(t.net) + '</td>' +
        '<td class="t-left">- ' + fmt2(t.vat) + '</td><td class="t-left strong">- ' + fmt2(t.total) + '</td>' +
        '<td class="t-center">' + chip('إشعار دائن', 'amber') + '</td></tr>';
    }).join('');
    return P.repHead('تقرير المبيعات', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) +
      '<div class="grid g-4 mb">' +
      P.kpi({ label: 'فواتير', value: invs.length, icon: 'doc', sub: 'خلال الفترة', color: 'k-blue' }) +
      P.kpi({ label: 'صافي المبيعات', value: fmt2(net), icon: 'chart', sub: 'بعد خصم إشعارات الدائن', color: 'k-green' }) +
      P.kpi({ label: 'ضريبة القيمة المضافة', value: fmt2(vat), icon: 'percent', sub: 'مخرجات الفترة', color: 'k-gold' }) +
      P.kpi({ label: 'إجمالي التحصيل المطلوب', value: fmt2(r2(net + vat)), icon: 'wallet', sub: 'صافي + ضريبة', color: '' }) +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>فواتير البيع</h3><div class="tools">' + chip(invs.length + ' فاتورة', 'blue') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th class="t-left">قبل الضريبة</th><th class="t-left">الضريبة</th><th class="t-left">الإجمالي</th><th class="t-center">الحالة</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش فواتير في الفترة دي</td></tr>') + '</tbody></table></div></div>' +
      (crRows ? '<div class="card mt"><div class="card-head"><h3>إشعارات دائن (تُخصم)</h3></div><div class="table-wrap"><table class="tb"><thead><tr><th>رقم الإشعار</th><th>التاريخ</th><th>العميل</th><th class="t-left">قبل الضريبة</th><th class="t-left">الضريبة</th><th class="t-left">الإجمالي</th><th class="t-center">النوع</th></tr></thead><tbody>' + crRows + '</tbody></table></div></div>' : '');
  }

  function vatReport(p) {
    var months = {};
    function bucket(k) { if (!months[k]) months[k] = { k: k, count: 0, net: 0, vat: 0, crNet: 0, crVat: 0 }; return months[k]; }
    P.DB.invoices.forEach(function (i) {
      if (!inRange(i.date, p)) return;
      var b = bucket(String(i.date).slice(0, 7)), t = P.totals(i);
      b.count++; b.net = r2(b.net + t.net); b.vat = r2(b.vat + t.vat);
    });
    P.DB.credits.forEach(function (c) {
      if (!inRange(c.date, p)) return;
      var b = bucket(String(c.date).slice(0, 7)), t = P.totals(c);
      b.crNet = r2(b.crNet + t.net); b.crVat = r2(b.crVat + t.vat);
    });
    var keys = Object.keys(months).sort();
    var tot = { net: 0, vat: 0, crNet: 0, crVat: 0 };
    var rows = keys.map(function (k) {
      var b = months[k];
      tot.net = r2(tot.net + b.net); tot.vat = r2(tot.vat + b.vat); tot.crNet = r2(tot.crNet + b.crNet); tot.crVat = r2(tot.crVat + b.crVat);
      return '<tr><td class="strong nowrap">' + P.monthName(k) + '</td><td class="t-center">' + b.count + '</td>' +
        '<td class="t-left">' + fmt2(b.net) + '</td><td class="t-left">' + fmt2(b.vat) + '</td>' +
        '<td class="t-left">' + fmt2(b.crNet) + '</td><td class="t-left">' + fmt2(b.crVat) + '</td>' +
        '<td class="t-left strong">' + fmt2(r2(b.vat - b.crVat)) + '</td></tr>';
    }).join('');
    var payable = r2(tot.vat - tot.crVat);
    return P.repHead('ملخص ضريبة القيمة المضافة', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) +
      '<div class="grid g-4 mb">' +
      P.kpi({ label: 'ضريبة المخرجات', value: fmt2(tot.vat), icon: 'percent', sub: 'على فواتير البيع', color: 'k-gold' }) +
      P.kpi({ label: 'ضريبة إشعارات الدائن', value: fmt2(tot.crVat), icon: 'refresh', sub: 'مرتجعات', color: 'k-amber' }) +
      P.kpi({ label: 'صافي الضريبة المستحقة', value: fmt2(payable), icon: 'shield', sub: 'اللي بيتسدد للمصلحة', color: 'k-red' }) +
      P.kpi({ label: 'صافي المبيعات', value: fmt2(r2(tot.net - tot.crNet)), icon: 'chart', sub: 'قبل الضريبة', color: 'k-green' }) +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>الشهر بشهر</h3></div><div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th class="t-center">فواتير</th><th class="t-left">مبيعات</th><th class="t-left">ضريبة مخرجات</th><th class="t-left">مرتجعات</th><th class="t-left">ضريبة المرتجعات</th><th class="t-left">صافي الضريبة</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش حركة في الفترة دي</td></tr>') + '</tbody></table></div></div>' +
      '<div class="notice mt">' + ic('alert') + '<div>الملخص ده مبني على مستنداتك انت بس (ضريبة مخرجات). الإقرار الشهري الحقيقي بيخصم منه ضريبة المدخلات من مشترياتك — البرنامج ده للفواتير الصادرة، فلو محتاج الإقرار الكامل خُد الأرقام دي لمحاسبك مع فواتير المشتريات.</div></div>';
  }

  function itemsReport(p) {
    var agg = {};
    function add(l, sign) {
      if (!agg[l.itemId]) agg[l.itemId] = { id: l.itemId, code: l.code, name: l.name, unit: l.unit, qty: 0, net: 0, vat: 0 };
      var a = agg[l.itemId];
      a.qty = r2(a.qty + sign * l.qty); a.net = r2(a.net + sign * l.qty * l.price);
      a.vat = r2(a.vat + sign * l.qty * l.price * (l.vat == null ? 14 : l.vat) / 100);
    }
    P.DB.invoices.forEach(function (i) { if (inRange(i.date, p)) i.items.forEach(function (l) { add(l, 1); }); });
    P.DB.credits.forEach(function (c) { if (inRange(c.date, p)) c.items.forEach(function (l) { add(l, -1); }); });
    var arr = Object.keys(agg).map(function (k) { return agg[k]; }).sort(function (a, b) { return b.net - a.net; });
    var rows = arr.map(function (a) {
      return '<tr><td class="tnum nowrap">' + esc(a.code) + '</td><td class="strong">' + esc(a.name) + '</td>' +
        '<td class="t-center">' + a.qty + ' ' + esc(a.unit) + '</td><td class="t-left">' + fmt2(a.net) + '</td>' +
        '<td class="t-left">' + fmt2(a.vat) + '</td><td class="t-left strong">' + fmt2(r2(a.net + a.vat)) + '</td></tr>';
    }).join('');
    return P.repHead('تقرير الأصناف', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) +
      '<div class="card"><div class="card-head"><h3>الأصناف الأكثر بيعًا</h3><div class="tools">' + chip(arr.length + ' صنف', 'blue') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الصنف</th><th class="t-center">الكمية المبيعة</th><th class="t-left">قبل الضريبة</th><th class="t-left">الضريبة</th><th class="t-left">الإجمالي</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش مبيعات في الفترة دي</td></tr>') + '</tbody></table></div></div>';
  }

  /* ---------- كشف حساب عميل ---------- */
  function statementBody(custId, p, withHead) {
    var c = P.cust(custId);
    if (!c) return P.empty('اختار عميل');
    var invs = P.DB.invoices.filter(function (i) { return i.partyId === custId; });
    var crs = P.DB.credits.filter(function (x) { return x.partyId === custId; });
    var inP = invs.filter(function (i) { return inRange(i.date, p); });
    var crInP = crs.filter(function (x) { return inRange(x.date, p); });
    var totalInv = r2(P.sum(invs, function (i) { return P.totals(i).total; }));
    var totalCr = r2(P.sum(crs, function (x) { return P.totals(x).total; }));
    var paid = r2(P.sum(invs, function (i) { return Number(i.paid) || 0; }));
    var balance = r2(totalInv - totalCr - paid);
    var evts = [];
    inP.forEach(function (i) { evts.push({ d: i.date, t: 'inv', no: i.no, desc: 'فاتورة بيع — ' + i.items.length + ' صنف', debit: P.totals(i).total, credit: 0 }); });
    crInP.forEach(function (x) { evts.push({ d: x.date, t: 'cr', no: x.no, desc: 'إشعار دائن — ' + (x.reason || 'مرتجع'), debit: 0, credit: P.totals(x).total }); });
    evts.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    var run = 0;
    var rows = evts.map(function (e) {
      run = r2(run + e.debit - e.credit);
      return '<tr><td class="nowrap">' + dAr(e.d) + '</td><td class="tnum strong nowrap">' + esc(e.no) + '</td>' +
        '<td>' + esc(e.desc) + '</td><td class="t-left">' + (e.debit ? fmt2(e.debit) : '—') + '</td>' +
        '<td class="t-left">' + (e.credit ? fmt2(e.credit) : '—') + '</td><td class="t-left strong">' + fmt2(run) + '</td></tr>';
    }).join('');
    var head = withHead ? P.repHead('كشف حساب عميل', c.name + ' — من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) : '';
    return head +
      '<div class="grid g-4 mb">' +
      P.kpi({ label: 'إجمالي الفواتير', value: fmt2(totalInv), icon: 'doc', sub: invs.length + ' فاتورة (كل الفترات)', color: 'k-blue' }) +
      P.kpi({ label: 'إشعارات دائن', value: fmt2(totalCr), icon: 'refresh', sub: crs.length + ' إشعار', color: 'k-amber' }) +
      P.kpi({ label: 'المحصل', value: fmt2(paid), icon: 'cash', sub: 'مدفوعات مسجلة', color: 'k-green' }) +
      P.kpi({ label: 'الرصيد المستحق', value: fmt2(balance), icon: 'wallet', sub: balance > 0 ? 'على العميل' : 'مسدد', color: balance > 0 ? 'k-red' : 'k-green' }) +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>حركة الحساب في الفترة</h3><div class="tools">' +
      (c.taxId ? chip('TRN ' + P.ltr(c.taxId), 'gray') : chip('بدون رقم ضريبي', 'gray')) + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th>المستند</th><th>البيان</th><th class="t-left">مدين</th><th class="t-left">دائن</th><th class="t-left">الرصيد</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش حركة في الفترة دي</td></tr>') + '</tbody></table></div>' +
      '<div class="pager"><span>' + esc(c.address || '') + (c.phone ? ' · ' + esc(c.phone) : '') + '</span><span style="margin-inline-start:auto">الرصيد بعد الفترة: <b>' + fmt2(balance) + ' ج.م</b></span></div></div>';
  }

  views.statement = function () {
    var id = P.ST.args.id || (P.DB.customers[0] || {}).id;
    var p = period();
    var html = P.pageHead('كشف حساب', esc(P.partyName(id)), '<button class="btn" onclick="App.go(\'customers\')">رجوع للعملاء</button><button class="btn btn-pri" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>');
    return html + statementBody(id, p, true);
  };
  App.statement = function (id) { P.go('statement', { id: id }); };

  App.reportCSV = function () {
    var tab = P.ST.filter.rep || 'sales', p = period();
    var rows;
    if (tab === 'sales') {
      rows = [['رقم الفاتورة', 'التاريخ', 'العميل', 'قبل الضريبة', 'الضريبة', 'الإجمالي', 'الحالة']];
      P.DB.invoices.filter(function (i) { return inRange(i.date, p); }).forEach(function (i) {
        var t = P.totals(i); rows.push([i.no, i.date, P.partyName(i.partyId), t.net.toFixed(2), t.vat.toFixed(2), t.total.toFixed(2), P.due(i) > 0.5 ? 'عليها متبقي' : 'مدفوعة']);
      });
      P.DB.credits.filter(function (c) { return inRange(c.date, p); }).forEach(function (c) {
        var t = P.totals(c); rows.push([c.no, c.date, P.partyName(c.partyId), (-t.net).toFixed(2), (-t.vat).toFixed(2), (-t.total).toFixed(2), 'إشعار دائن']);
      });
    } else if (tab === 'items') {
      rows = [['الكود', 'الصنف', 'الكمية', 'قبل الضريبة', 'الضريبة']];
      var agg = {};
      P.DB.invoices.filter(function (i) { return inRange(i.date, p); }).forEach(function (i) { i.items.forEach(function (l) { agg[l.itemId] = r2((agg[l.itemId] || 0) + l.qty * l.price); }); });
      P.DB.items.forEach(function (it) { if (agg[it.id]) rows.push([it.code, it.name, '', agg[it.id].toFixed(2), (agg[it.id] * it.vat / 100).toFixed(2)]); });
    } else {
      rows = [['الشهر', 'مبيعات', 'ضريبة مخرجات']];
      var m = {};
      P.DB.invoices.filter(function (i) { return inRange(i.date, p); }).forEach(function (i) { var k = String(i.date).slice(0, 7), t = P.totals(i); m[k] = m[k] || { n: 0, v: 0 }; m[k].n = r2(m[k].n + t.net); m[k].v = r2(m[k].v + t.vat); });
      Object.keys(m).sort().forEach(function (k) { rows.push([k, m[k].n.toFixed(2), m[k].v.toFixed(2)]); });
    }
    P.csvDownload('report-' + tab + '.csv', rows);
  };
})(window.EINV);
