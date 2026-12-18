/* ===== نظام الفاتورة الإلكترونية — فواتير البيع ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  /* ---------- تفقيط المبلغ ---------- */
  function tafqit(num) {
    var ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
    var teens = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
    var tens = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
    var hund = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];
    function under100(n) {
      if (n === 0) return '';
      if (n < 10) return ones[n];
      if (n < 20) return teens[n - 10];
      var t = Math.floor(n / 10), u = n % 10;
      return u ? ones[u] + ' و' + tens[t] : tens[t];
    }
    function under1000(n) {
      if (n === 0) return '';
      var h = Math.floor(n / 100), rr = n % 100, out = [];
      if (h) out.push(hund[h]);
      if (rr) out.push(under100(rr));
      return out.join(' و');
    }
    function group(n, one, two, many) {
      if (n === 0) return '';
      if (n === 1) return one;
      if (n === 2) return two;
      if (n >= 3 && n <= 10) return under1000(n) + ' ' + many;
      return under1000(n) + ' ' + one;
    }
    var n0 = Math.round((Number(num) || 0) * 100);
    var int = Math.floor(Math.abs(n0) / 100), frac = Math.abs(n0) % 100;
    var mill = Math.floor(int / 1000000), thou = Math.floor((int % 1000000) / 1000), rest = int % 1000;
    var parts = [];
    if (mill) parts.push(group(mill, 'مليون', 'مليونان', 'ملايين'));
    if (thou) parts.push(group(thou, 'ألف', 'ألفان', 'آلاف'));
    if (rest) parts.push(under1000(rest));
    var words = parts.join(' و'), out;
    if (int === 0) out = 'فقط صفر جنيه مصري';
    else if (int === 1) out = 'فقط جنيه واحد مصري';
    else if (int === 2) out = 'فقط جنيهان مصريان';
    else out = 'فقط ' + words + (int <= 10 ? ' جنيهات مصرية' : ' جنيه مصري');
    if (frac) {
      out += ' و' + (frac === 1 ? 'قرش واحد' : frac === 2 ? 'قرشان' : (frac <= 10 ? under100(frac) + ' قروش' : under100(frac) + ' قرشًا'));
    }
    return out + ' لا غير';
  }
  P.tafqit = tafqit;

  /* ---------- قائمة الفواتير ---------- */
  views.invoices = function () {
    var f = P.ST.filter;
    var q = (f.invq || '').trim();
    var m = f.invmonth || '';
    var st = f.invstatus || '';
    var list = P.DB.invoices.slice().filter(function (i) {
      if (q && String(i.no).indexOf(q) < 0 && P.partyName(i.partyId).indexOf(q) < 0) return false;
      if (m && String(i.date).slice(0, 7) !== m) return false;
      if (st === 'paid' && P.due(i) > 0.5) return false;
      if (st === 'due' && P.due(i) <= 0.5) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var per = 10, page = P.ST.page.invoices || 1;
    var pageRows = list.slice((page - 1) * per, page * per);
    var totNet = r2(P.sum(list, function (i) { return P.totals(i).net; }));
    var totVat = r2(P.sum(list, function (i) { return P.totals(i).vat; }));
    var totAll = r2(P.sum(list, function (i) { return P.totals(i).total; }));
    var totDue = r2(P.sum(list, function (i) { return P.due(i); }));

    var rows = pageRows.map(function (inv) {
      var t = P.totals(inv);
      return '<tr class="clickable" onclick="App.go(\'invoice\',{id:\'' + inv.id + '\'})">' +
        '<td class="strong tnum nowrap">' + esc(inv.no) + '</td>' +
        '<td class="nowrap">' + dAr(inv.date) + '</td>' +
        '<td>' + esc(P.partyName(inv.partyId)) + '<div class="tiny muted">' + (P.cust(inv.partyId) && P.cust(inv.partyId).taxId ? 'TRN ' + P.ltr(P.cust(inv.partyId).taxId) : 'بدون رقم ضريبي') + '</div></td>' +
        '<td class="t-center hide-sm">' + inv.items.length + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(t.net) + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(t.vat) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(t.total) + '</td>' +
        '<td class="t-center">' + P.payChip(inv) + '</td></tr>';
    }).join('');

    var months = {};
    P.DB.invoices.forEach(function (i) { months[String(i.date).slice(0, 7)] = 1; });
    var mOpts = '<option value="">كل الشهور</option>' + Object.keys(months).sort().reverse().map(function (k) {
      return '<option value="' + k + '"' + (m === k ? ' selected' : '') + '>' + P.monthName(k) + '</option>';
    }).join('');

    var html = P.pageHead('فواتير البيع', list.length + ' فاتورة — إجمالي ' + fmt2(totAll) + ' ج.م · ضريبة ' + fmt2(totVat),
      '<button class="btn" onclick="App.exportInvoicesCSV()">' + ic('download') + ' CSV</button>' +
      '<button class="btn btn-pri" onclick="App.newInvoice()">' + ic('plus') + ' فاتورة جديدة</button>');

    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'صافي المبيعات', value: fmt2(totNet), icon: 'chart', sub: 'قبل الضريبة', color: 'k-green' }) +
      P.kpi({ label: 'ضريبة القيمة المضافة', value: fmt2(totVat), icon: 'percent', sub: 'محصلة على الفواتير', color: 'k-gold' }) +
      P.kpi({ label: 'إجمالي الفواتير', value: fmt2(totAll), icon: 'doc', sub: list.length + ' فاتورة', color: 'k-blue' }) +
      P.kpi({ label: 'متبقي على العملاء', value: fmt2(totDue), icon: 'wallet', sub: 'من الفواتير المعروضة', color: totDue > 0 ? 'k-amber' : 'k-green' }) +
      '</div>';

    html += '<div class="card"><div class="toolbar no-print">' +
      '<div class="field" style="max-width:230px"><input placeholder="رقم الفاتورة أو العميل" value="' + esc(q) + '" oninput="App.filterInv(\'invq\',this.value)"></div>' +
      '<div class="field"><select onchange="App.filterInv(\'invmonth\',this.value)">' + mOpts + '</select></div>' +
      '<div class="seg"><button class="' + (!st ? 'on' : '') + '" onclick="App.filterInv(\'invstatus\',\'\')">الكل</button>' +
      '<button class="' + (st === 'due' ? 'on' : '') + '" onclick="App.filterInv(\'invstatus\',\'due\')">عليها متبقي</button>' +
      '<button class="' + (st === 'paid' ? 'on' : '') + '" onclick="App.filterInv(\'invstatus\',\'paid\')">مدفوعة</button></div>' +
      '</div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>العميل</th><th class="t-center hide-sm">أصناف</th><th class="t-left hide-sm">قبل الضريبة</th><th class="t-left hide-sm">الضريبة</th><th class="t-left">الإجمالي</th><th class="t-center">الحالة</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="tb-empty">مفيش فواتير — اضغط «فاتورة جديدة»</td></tr>') + '</tbody></table></div>' +
      P.pager(list.length, page, per, 'invoicesPage') + '</div>';
    return html;
  };
  App.invoicesPage = function (p) { P.setPage('invoices', p); };
  App.filterInv = function (k, v) { P.ST.filter[k] = v; P.ST.page.invoices = 1; P.render(); };
  App.exportInvoicesCSV = function () {
    var rows = [['رقم الفاتورة', 'التاريخ', 'العميل', 'الرقم الضريبي', 'قبل الضريبة', 'الضريبة', 'الإجمالي', 'المدفوع', 'المتبقي', 'طريقة الدفع']];
    P.DB.invoices.forEach(function (i) {
      var t = P.totals(i), c = P.cust(i.partyId) || {};
      rows.push([i.no, i.date, P.partyName(i.partyId), c.taxId || '', t.net.toFixed(2), t.vat.toFixed(2), t.total.toFixed(2), (i.paid || 0).toFixed(2), P.due(i).toFixed(2), i.pay]);
    });
    P.csvDownload('invoices.csv', rows);
  };

  /* ---------- مستند الفاتورة (شاشة العرض والطباعة) ---------- */
  function payLabel(pay) { return pay === 'cash' ? 'نقدي' : pay === 'bank' ? 'تحويل بنكي' : 'آجل'; }

  P.invoiceSheet = function (doc, kind) {
    var c = P.DB.company, t = P.totals(doc), isCredit = kind === 'credit';
    var cust = P.cust(doc.partyId) || {};
    var src = isCredit ? P.byId(P.DB.invoices, doc.invoiceId) : null;
    var rows = doc.items.map(function (l, n) {
      var gross = r2(l.qty * l.price);
      var factor = t.sub > 0 ? (t.sub - t.disc) / t.sub : 0;
      var net = r2(gross * factor), vat = r2(net * (l.vat == null ? 14 : l.vat) / 100);
      return '<tr><td class="t-center">' + (n + 1) + '</td><td class="tnum tiny" style="direction:ltr;text-align:center">' + esc(l.code || '') + '</td>' +
        '<td>' + esc(l.name) + '</td><td class="t-center nowrap">' + l.qty + ' ' + esc(l.unit || '') + '</td>' +
        '<td class="t-left">' + fmt2(l.price) + '</td><td class="t-center">' + (l.vat == null ? 14 : l.vat) + '%</td>' +
        '<td class="t-left">' + fmt2(net) + '</td><td class="t-left">' + fmt2(vat) + '</td><td class="t-left strong">' + fmt2(r2(net + vat)) + '</td></tr>';
    }).join('');
    var paid = Number(doc.paid) || 0;
    var due = r2(t.total - paid);

    var doc_ = '<div class="inv-doc">' +
      '<div class="inv-top"><div class="inv-logo" style="background:linear-gradient(140deg,#0d6b5f,#0f8a76)">ف</div>' +
      '<div class="inv-co"><b>' + esc(c.name) + '</b><div>' + esc(c.activity) + '</div><div>' + esc(c.address) + '</div>' +
      '<div>' + esc(c.phone) + (c.email ? ' · ' + esc(c.email) : '') + '</div>' +
      '<div>س.ت ' + P.ltr(c.cr) + ' · رقم التسجيل الضريبي ' + P.ltr(c.taxId || '—') + '</div></div>' +
      '<div class="inv-meta"><b>' + (isCredit ? 'إشعار دائن' : 'فاتورة ضريبية') + '</b>' +
      '<div>رقم المستند: <span class="mono">' + esc(doc.docNo || doc.no) + '</span></div>' +
      '<div>التاريخ: ' + dAr(doc.date) + '</div>' +
      '<div>' + (isCredit ? 'مرجع الفاتورة: ' + esc(src ? src.no : '—') : 'طريقة الدفع: ' + payLabel(doc.pay)) + '</div>' +
      '<div class="tiny" style="direction:ltr;text-align:left;margin-top:3px">UUID: ' + esc(String(doc.uuid || '').slice(0, 13)) + '…</div></div></div>' +

      '<div class="inv-parties">' +
      '<div class="inv-box"><h4>' + (isCredit ? 'العميل (المُرتَجع له)' : 'العميل') + '</h4>' +
      '<b>' + esc(cust.name || '—') + '</b>' +
      '<div>' + (cust.taxId ? 'الرقم الضريبي: ' + P.ltr(cust.taxId) : 'بدون رقم ضريبي (بيع لاستهلاك نهائي)') + '</div>' +
      '<div>' + esc(cust.address || '') + '</div>' +
      '<div>' + esc(cust.phone || '') + '</div></div>' +
      '<div class="inv-box"><h4>بيانات المستند</h4>' +
      '<div>العملة: ' + esc(c.currency || 'EGP') + ' — الجنيه المصري</div>' +
      '<div>ضريبة القيمة المضافة: ' + P.ltr((P.DB.settings.vatRate || 14) + '%') + ' على كل سطر</div>' +
      '<div>كود النشاط: <span class="mono">' + esc((P.DB.settings.eta || {}).activity || c.activityCode || '') + '</span></div>' +
      (isCredit ? '<div>السبب: ' + esc(doc.reason || '') + '</div>' : (doc.notes ? '<div>ملاحظات: ' + esc(doc.notes) + '</div>' : '')) +
      '</div></div>' +

      '<div class="inv-scroll"><table class="inv-tb"><thead><tr><th class="t-center">م</th><th class="t-center">الكود</th><th>الصنف / الخدمة</th><th class="t-center">الكمية</th><th class="t-left">السعر</th><th class="t-center">ض.ق.م</th><th class="t-left">قبل الضريبة</th><th class="t-left">الضريبة</th><th class="t-left">الإجمالي</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +

      '<div class="inv-tot"><table>' +
      (t.disc ? '<tr><td>الإجمالي قبل الخصم</td><td class="t-left amt">' + fmt2(t.sub) + '</td></tr>' +
        '<tr><td>الخصم</td><td class="t-left amt">- ' + fmt2(t.disc) + '</td></tr>' : '') +
      '<tr><td>' + (t.disc ? 'الصافي قبل الضريبة' : 'الإجمالي قبل الضريبة') + '</td><td class="t-left amt">' + fmt2(t.net) + '</td></tr>' +
      '<tr><td>ضريبة القيمة المضافة</td><td class="t-left amt">' + fmt2(t.vat) + '</td></tr>' +
      '<tr class="tot"><td>الإجمالي المستحق</td><td class="t-left amt">' + fmt2(t.total) + ' ج.م</td></tr>' +
      (paid ? '<tr><td>المدفوع</td><td class="t-left amt">' + fmt2(paid) + '</td></tr><tr><td>المتبقي</td><td class="t-left amt">' + fmt2(due) + '</td></tr>' : '') +
      '</table></div>' +
      '<div class="tiny" style="margin-top:6px;color:#42536b">' + esc(tafqit(t.total)) + '</div>' +
      '<div class="inv-foot" style="border-top:1px dashed #dbe3ec;margin-top:12px"><span>مستند إلكتروني — ' + esc(doc.docNo || doc.no) + ' · جاهز للتصدير بصيغة ETA</span><span>' + esc(P.DB.settings.footerNote || '') + '</span></div>' +
      '<div class="inv-foot"><span>برمجة مهندس / هاني بكر — 0100 821 9417 · 0122 290 3071</span><span>توقيع المستلم: ....................</span></div>' +
      '<div class="inv-sign"><div>المحاسب</div><div>المدير</div><div>العميل</div></div>' +
      '</div>';
    return doc_;
  };

  views.invoice = function () {
    var id = P.ST.args.id;
    var doc = P.byId(P.DB.invoices, id) || P.byId(P.DB.credits, id);
    if (!doc) return P.empty('الفاتورة مش موجودة') + '<div class="t-center"><button class="btn" onclick="App.go(\'invoices\')">رجوع للفواتير</button></div>';
    var isCredit = !!P.byId(P.DB.credits, id);
    P.ensureEta(doc);
    var html = '<div class="page-head no-print"><div><h1>' + (isCredit ? 'إشعار دائن ' : 'فاتورة ') + esc(doc.no) + '</h1>' +
      '<p>' + esc(P.partyName(doc.partyId)) + ' — ' + dAr(doc.date) + '</p></div><div class="page-actions">' +
      '<button class="btn" onclick="App.go(\'' + (isCredit ? 'credit' : 'invoices') + '\')">رجوع</button>' +
      '<button class="btn" onclick="App.etaPreview(\'' + (isCredit ? 'credit' : 'invoice') + '\',\'' + doc.id + '\')">' + ic('doc') + ' مستند ETA (JSON)</button>' +
      (!isCredit ? '<button class="btn" onclick="App.payInvoice(\'' + doc.id + '\')">' + ic('cash') + ' تسجيل دفعة</button>' : '') +
      '<button class="btn" onclick="App.editInvoice(\'' + doc.id + '\')">' + ic('gear') + ' تعديل</button>' +
      '<button class="btn btn-pri" onclick="App.printInvoice()">' + ic('print') + ' طباعة</button>' +
      '</div></div>';
    html += P.invoiceSheet(doc, isCredit ? 'credit' : 'invoice');
    return html;
  };

  /* ---------- إنشاء / تعديل فاتورة ---------- */
  function blank() {
    var it = P.DB.items[0] || { id: '', code: '', name: '', unit: 'قطعة', price: 0, vat: 14 };
    return {
      kind: 'invoice', id: null, date: P.nowISO(), partyId: (P.DB.customers[0] || {}).id,
      pay: 'credit', discount: 0, notes: '', paid: 0,
      items: [{ itemId: it.id, code: it.code, name: it.name, unit: it.unit, qty: 1, price: it.price, vat: it.vat }]
    };
  }
  App.newInvoice = function () { P.ST.draft = blank(); openInvoice(); };
  App.editInvoice = function (id) {
    var inv = P.byId(P.DB.invoices, id); if (!inv) return;
    P.ST.draft = JSON.parse(JSON.stringify(inv)); P.ST.draft.kind = 'invoice'; P.ST.draft.id = inv.id;
    openInvoice();
  };

  function draftTotals() {
    var d = P.ST.draft;
    var t = P.calc({ items: d.items, discount: d.discount });
    return t;
  }

  function invoiceForm() {
    var d = P.ST.draft, t = draftTotals();
    var cOpts = P.DB.customers.map(function (c) { return '<option value="' + c.id + '"' + (c.id === d.partyId ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var iOpts = P.DB.items.map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + '</option>'; }).join('');
    var rows = d.items.map(function (l, n) {
      return '<tr>' +
        '<td style="min-width:200px"><select onchange="App.invLine(' + n + ',\'itemId\',this.value)">' +
        P.DB.items.map(function (i) { return '<option value="' + i.id + '"' + (i.id === l.itemId ? ' selected' : '') + '>' + esc(i.name) + '</option>'; }).join('') + '</select></td>' +
        '<td style="width:74px"><input class="num-in" type="number" min="0" step="1" value="' + l.qty + '" onchange="App.invLine(' + n + ',\'qty\',this.value)"></td>' +
        '<td style="width:104px"><input class="num-in" type="number" min="0" step="0.01" value="' + l.price + '" onchange="App.invLine(' + n + ',\'price\',this.value)"></td>' +
        '<td style="width:78px"><input class="num-in" type="number" min="0" max="100" step="0.5" value="' + (l.vat == null ? 14 : l.vat) + '" onchange="App.invLine(' + n + ',\'vat\',this.value)"></td>' +
        '<td class="t-left amt nowrap">' + fmt2(t.lines[n] ? t.lines[n].total : l.qty * l.price) + '</td>' +
        '<td style="width:34px"><button class="btn btn-sm btn-danger" onclick="App.invRm(' + n + ')">×</button></td></tr>';
    }).join('');

    return '<div class="form-grid c2 mb">' +
      '<div class="field"><label>العميل <span class="req">*</span></label><select onchange="App.invHead(\'partyId\',this.value)">' + cOpts + '</select></div>' +
      '<div class="field"><label>التاريخ</label><input type="date" value="' + esc(d.date) + '" onchange="App.invHead(\'date\',this.value)"></div>' +
      '<div class="field"><label>طريقة الدفع</label><select onchange="App.invHead(\'pay\',this.value)">' +
      '<option value="credit"' + (d.pay === 'credit' ? ' selected' : '') + '>آجل (على الحساب)</option>' +
      '<option value="cash"' + (d.pay === 'cash' ? ' selected' : '') + '>نقدي</option>' +
      '<option value="bank"' + (d.pay === 'bank' ? ' selected' : '') + '>تحويل بنكي</option></select></div>' +
      '<div class="field"><label>رقم المستند</label><input value="' + esc(d.id ? (d.docNo || d.no) : P.nextNo('invoice', d.date)) + '" disabled></div>' +
      '</div>' +
      '<div class="table-wrap" style="border:1px solid var(--line);border-radius:10px"><table class="tb"><thead><tr><th>الصنف / الخدمة</th><th>الكمية</th><th>السعر</th><th>ض.ق.م %</th><th class="t-left">الإجمالي</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="toolbar" style="padding:10px 0"><button class="btn btn-sm" onclick="App.invAdd()">' + ic('plus') + ' إضافة سطر</button>' +
      '<div style="margin-inline-start:auto;display:flex;align-items:center;gap:8px"><span class="small muted">خصم على الفاتورة</span>' +
      '<input class="num-in" style="width:110px;border:1px solid #d7e0ec;border-radius:9px;padding:6px 10px" type="number" min="0" step="0.01" value="' + (d.discount || 0) + '" onchange="App.invHead(\'discount\',this.value)"></div></div>' +
      '<div class="grid g-4 mb">' +
      P.kpi({ label: 'قبل الخصم', value: fmt2(t.sub), color: '' }) +
      P.kpi({ label: 'الخصم', value: fmt2(t.disc), color: 'k-amber' }) +
      P.kpi({ label: 'الضريبة', value: fmt2(t.vat), color: 'k-gold' }) +
      P.kpi({ label: 'الإجمالي', value: fmt2(t.total), color: 'k-green' }) +
      '</div>' +
      '<div class="field"><label>ملاحظات على الفاتورة</label><input value="' + esc(d.notes || '') + '" onchange="App.invHead(\'notes\',this.value)" placeholder="أمر شراء، مندوب، ملاحظة للعميل..."></div>' +
      '<div class="tiny muted mt">' + esc(tafqit(t.total)) + '</div>';
  }

  function openInvoice() {
    var isEdit = !!P.ST.draft.id;
    P.modal(isEdit ? 'تعديل فاتورة ' + esc(P.ST.draft.no) : 'فاتورة بيع جديدة',
      '<div id="invBody">' + invoiceForm() + '</div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.saveInvoice()">' + (isEdit ? 'حفظ التعديلات' : 'حفظ الفاتورة') + '</button>', 'wide');
  }
  function refreshForm() {
    var el = document.getElementById('invBody');
    if (el) el.innerHTML = invoiceForm();
  }
  App.invHead = function (k, v) {
    var d = P.ST.draft;
    if (k === 'discount') d.discount = Number(v) || 0;
    else d[k] = v;
    refreshForm();
  };
  App.invLine = function (i, k, v) {
    var d = P.ST.draft, l = d.items[i]; if (!l) return;
    if (k === 'itemId') {
      var it = P.item(v);
      if (it) { l.itemId = it.id; l.code = it.code; l.name = it.name; l.unit = it.unit; l.price = it.price; l.vat = it.vat; }
    } else if (k === 'qty') l.qty = Math.max(0, Number(v) || 0);
    else if (k === 'price') l.price = Math.max(0, Number(v) || 0);
    else if (k === 'vat') l.vat = Math.max(0, Number(v) || 0);
    refreshForm();
  };
  App.invAdd = function () {
    var it = P.DB.items[0];
    P.ST.draft.items.push({ itemId: it.id, code: it.code, name: it.name, unit: it.unit, qty: 1, price: it.price, vat: it.vat });
    refreshForm();
  };
  App.invRm = function (i) {
    if (P.ST.draft.items.length <= 1) return P.toast('الفاتورة لازم يكون فيها سطر واحد على الأقل', 'err');
    P.ST.draft.items.splice(i, 1); refreshForm();
  };
  App.saveInvoice = function () {
    var d = P.ST.draft;
    if (!d.partyId) return P.toast('اختار العميل', 'err');
    if (!d.items.length) return P.toast('ضيف سطر واحد على الأقل', 'err');
    var bad = d.items.some(function (l) { return !(l.qty > 0); });
    if (bad) return P.toast('فيه سطر كمية صفر — عدّله أو امسحه', 'err');
    var t = draftTotals();
    var rec = {
      date: d.date, partyId: d.partyId, pay: d.pay, notes: d.notes || '',
      items: d.items, discount: t.disc, subtotal: t.sub, net: t.net, vat: t.vat, total: t.total
    };
    if (d.id) {
      var inv = P.byId(P.DB.invoices, d.id);
      for (var k in rec) inv[k] = rec[k];
      inv.uuid = inv.uuid || P.uuid('einvoice|' + inv.no + '|' + inv.id);
      inv.docNo = inv.docNo || inv.no;
      P.toast('تم حفظ التعديلات', 'ok');
      P.persist(); P.closeModal(); P.ST.args.id = inv.id; P.go('invoice', { id: inv.id });
      return;
    }
    var nid = 'IV' + (P.DB.invoices.length + 1);
    while (P.byId(P.DB.invoices, nid)) nid = 'IV' + (parseInt(nid.slice(2), 10) + 1);
    var no = P.nextNo('invoice', rec.date);
    rec.id = nid; rec.no = no; rec.docNo = no; rec.paid = Number(d.paid) || 0;
    rec.uuid = P.uuid('einvoice|' + no + '|' + nid); rec.etaStatus = 'ready';
    P.DB.invoices.push(rec);
    P.persist(); P.closeModal();
    P.toast('تم حفظ الفاتورة ' + no, 'ok');
    P.go('invoice', { id: nid });
  };
  App.delInvoice = function (id) {
    var inv = P.byId(P.DB.invoices, id); if (!inv) return;
    P.confirmModal('حذف فاتورة', 'هتحذف الفاتورة ' + esc(inv.no) + ' نهائيًا (مش هينفع ترجع). الأفضل تعمل إشعار دائن بدل الحذف لو الفاتورة اتسجلت عند العميل. تحب تكمل؟', function () {
      P.DB.invoices = P.DB.invoices.filter(function (i) { return i.id !== id; });
      P.DB.credits = P.DB.credits.map(function (c) { if (c.invoiceId === id) c.invoiceId = ''; return c; });
      P.persist(); P.go('invoices'); P.toast('تم حذف الفاتورة', 'ok');
    });
  };

  /* ---------- تسجيل دفعة ---------- */
  App.payInvoice = function (id) {
    var inv = P.byId(P.DB.invoices, id); if (!inv) return;
    var t = P.totals(inv), due = P.due(inv);
    P.modal('تسجيل دفعة — ' + esc(inv.no),
      '<div class="grid g-3 mb">' +
      '<div class="kpi"><div class="lbl">إجمالي الفاتورة</div><div class="val num" style="font-size:16px">' + fmt2(t.total) + '</div></div>' +
      '<div class="kpi k-amber"><div class="lbl">المدفوع</div><div class="val num" style="font-size:16px">' + fmt2(inv.paid || 0) + '</div></div>' +
      '<div class="kpi k-red"><div class="lbl">المتبقي</div><div class="val num" style="font-size:16px">' + fmt2(due) + '</div></div></div>' +
      '<div class="field"><label>المبلغ المحصل الآن</label><input id="payAmt" type="number" step="0.01" value="' + due + '"><span class="hint">لو العميل دفع جزء، اكتب المبلغ الفعلي</span></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.savePay(\'' + id + '\')">حفظ الدفعة</button>', 'narrow');
  };
  App.savePay = function (id) {
    var inv = P.byId(P.DB.invoices, id); if (!inv) return;
    var el = document.getElementById('payAmt'), v = Number(el && el.value) || 0;
    if (v <= 0) return P.toast('اكتب مبلغ صحيح', 'err');
    inv.paid = r2(Math.min(P.totals(inv).total, (Number(inv.paid) || 0) + v));
    P.persist(); P.closeModal(); P.render(); P.toast('تم تسجيل الدفعة', 'ok');
  };
})(window.EINV);
