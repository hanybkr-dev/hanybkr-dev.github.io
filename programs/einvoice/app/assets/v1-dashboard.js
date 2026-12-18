/* ===== نظام الفاتورة الإلكترونية — لوحة التحكم ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2;
  var App = P.App, views = P.views;

  function monthOf(iso) { return String(iso || '').slice(0, 7); }

  function series(n) {
    var out = [], now = new Date(), y = now.getFullYear(), m = now.getMonth();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(y, m - i, 1);
      out.push({ k: d.getFullYear() + '-' + P.pad(d.getMonth() + 1), label: P.monthName(d.getFullYear() + '-' + P.pad(d.getMonth() + 1)).split(' ')[0], net: 0, vat: 0 });
    }
    var keys = out.map(function (x) { return x.k; });
    P.DB.invoices.forEach(function (inv) {
      var i = keys.indexOf(monthOf(inv.date)); if (i < 0) return;
      var t = P.totals(inv); out[i].net = P.r2(out[i].net + t.net); out[i].vat = P.r2(out[i].vat + t.vat);
    });
    P.DB.credits.forEach(function (c) {
      var i = keys.indexOf(monthOf(c.date)); if (i < 0) return;
      var t = P.totals(c); out[i].net = P.r2(out[i].net - t.net); out[i].vat = P.r2(out[i].vat - t.vat);
    });
    return out;
  }
  P.salesSeries = series;

  views.dashboard = function () {
    var now = new Date(), mk = now.getFullYear() + '-' + P.pad(now.getMonth() + 1);
    var invM = P.DB.invoices.filter(function (i) { return monthOf(i.date) === mk; });
    var crM = P.DB.credits.filter(function (i) { return monthOf(i.date) === mk; });
    var netM = P.r2(P.sum(invM, function (i) { return P.totals(i).net; }) - P.sum(crM, function (i) { return P.totals(i).net; }));
    var vatM = P.r2(P.sum(invM, function (i) { return P.totals(i).vat; }) - P.sum(crM, function (i) { return P.totals(i).vat; }));
    var outstanding = P.r2(P.sum(P.DB.invoices, function (i) { return P.due(i); }));
    var docs = P.DB.invoices.length + P.DB.credits.length;
    var co = P.DB.company, e = P.DB.settings.eta || {};

    var html = P.pageHead('لوحة التحكم', 'شهر ' + P.monthName(mk) + ' — ' + esc(co.name),
      '<button class="btn" onclick="App.newCustomer()">' + ic('users') + ' عميل جديد</button>' +
      '<button class="btn btn-pri" onclick="App.newInvoice()">' + ic('plus') + ' فاتورة جديدة</button>');

    if (!co.taxId || !e.clientId) {
      html += '<div class="notice mb">' + ic('doc') + '<div><b>الإرسال لمنظومة الفاتورة الإلكترونية اختياري:</b> البرنامج شغال كبرنامج فواتير ومخزن عادي من غير أي تسجيل ضريبي. لو منشأتك مسجلة في المنظومة، ضيف رقم التسجيل الضريبي و Client ID / Client Secret من الإعدادات. ولو مش مسجلة، المستند بيتصدّر JSON جاهز وقت ما تحتاجه. <a href="#etax" style="font-weight:700">شوف شاشة الفاتورة الإلكترونية</a></div></div>';
    }

    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'مبيعات الشهر', value: fmt2(netM), icon: 'chart', sub: invM.length + ' فاتورة قبل الضريبة', color: 'k-green' }) +
      P.kpi({ label: 'ضريبة الشهر (مستحقة)', value: fmt2(vatM), icon: 'percent', sub: 'صافي مخرجات بعد إشعارات الدائن', color: 'k-gold' }) +
      P.kpi({ label: 'مستحق على العملاء', value: fmt2(outstanding), icon: 'wallet', sub: 'من كل الفواتير الآجلة', color: outstanding > 0 ? 'k-amber' : 'k-green' }) +
      P.kpi({ label: 'مستندات جاهزة للإرسال', value: docs, icon: 'doc', sub: 'فواتير + إشعارات دائن', color: 'k-blue' }) +
      '</div>';

    var s = series(6), maxNet = Math.max.apply(null, s.map(function (x) { return Math.max(x.net, x.vat); }).concat([1]));
    var bars = s.map(function (x) {
      return '<div class="col"><div class="pair">' +
        '<div class="bar" style="height:' + Math.max(3, Math.round(x.net / maxNet * 100)) + '%"><span>' + (x.net ? P.fmt(x.net) : '') + '</span></div>' +
        '<div class="bar alt" style="height:' + Math.max(2, Math.round(x.vat / maxNet * 100)) + '%"></div>' +
        '</div><div class="cap">' + esc(x.label) + '</div></div>';
    }).join('');
    html += '<div class="grid g-2-1 mb">' +
      P.card('المبيعات والضريبة — آخر ٦ شهور',
        '<div class="card-body"><div class="bars">' + bars + '</div>' +
        '<div class="legend" style="margin-top:10px"><span><i style="background:#12558f"></i>صافي المبيعات</span><span><i style="background:#c79a3e"></i>ضريبة القيمة المضافة</span></div></div>',
        chip('14% ض.ق.م', 'gold')) +
      P.card('أكبر العملاء', hbars(), '') +
      '</div>';

    var last = P.DB.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 6);
    var rows = last.map(function (inv) {
      var t = P.totals(inv);
      return '<tr class="clickable" onclick="App.go(\'invoice\',{id:\'' + inv.id + '\'})"><td class="strong tnum nowrap">' + esc(inv.no) + '</td>' +
        '<td class="nowrap">' + dAr(inv.date) + '</td><td>' + esc(P.partyName(inv.partyId)) + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(t.vat) + '</td><td class="t-left amt strong">' + fmt2(t.total) + '</td>' +
        '<td class="t-center">' + payChip(inv) + '</td></tr>';
    }).join('');
    html += '<div class="card"><div class="card-head"><h3>آخر الفواتير</h3><div class="tools"><button class="btn btn-sm" onclick="App.go(\'invoices\')">كل الفواتير</button></div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th class="t-left hide-sm">الضريبة</th><th class="t-left">الإجمالي</th><th class="t-center">الحالة</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="tb-empty">مفيش فواتير لسه</td></tr>') + '</tbody></table></div></div>';

    return html;
  };

  function payChip(inv) {
    var d = P.due(inv);
    if (d <= 0.5) return chip('مدفوعة', 'green');
    if (d < P.totals(inv).total - 0.5) return chip('مدفوع جزء', 'amber');
    return chip('آجلة', 'red');
  }
  P.payChip = payChip;

  function hbars() {
    var tot = {};
    P.DB.invoices.forEach(function (i) { tot[i.partyId] = P.r2((tot[i.partyId] || 0) + P.totals(i).net); });
    var arr = Object.keys(tot).map(function (k) { return { id: k, v: tot[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
    var max = Math.max.apply(null, arr.map(function (x) { return x.v; }).concat([1]));
    if (!arr.length) return '<div class="card-body muted small">مفيش مبيعات لسه</div>';
    return '<div class="card-body"><div class="hbar">' + arr.map(function (x) {
      return '<div class="row" style="grid-template-columns:132px 1fr 62px"><span class="nowrap" style="overflow:hidden;text-overflow:ellipsis;font-size:11.5px">' + esc(P.partyName(x.id)) + '</span>' +
        '<div class="track"><div class="fill" style="width:' + Math.round(x.v / max * 100) + '%"></div></div>' +
        '<span class="val">' + P.fmt(x.v) + '</span></div>';
    }).join('') + '</div></div>';
  }
})(window.EINV);
