/* ===== نظام البروفسير — فواتير البيع والشراء والمرتجعات ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;
  var VAT = function () { return (P.DB.settings.vatRate || 14) / 100; };

  /* ---------------- قائمة الفواتير ---------------- */
  views.invoices = function () {
    var tab = P.ST.args.tab === 'purchase' ? 'purchase' : 'sale';
    var list = P.DB.invoices.filter(function (i) { return i.type === tab; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var per = 10, page = P.ST.page.invoices || 1;
    var rows = list.slice((page - 1) * per, page * per).map(function (i) {
      var pay = i.pay === 'credit' ? chip('آجل', 'amber') : i.pay === 'cash' ? chip('نقدي', 'green') : chip('بنك', 'blue');
      return '<tr class="clickable" onclick="App.viewInvoice(\'' + i.id + '\')"><td class="strong tnum nowrap">' + esc(i.no) + '</td><td class="nowrap">' + dAr(i.date) + '</td><td>' + esc(P.partyName(i.partyId)) + '</td>' +
        '<td class="t-center hide-sm">' + i.items.length + '</td><td class="t-left amt hide-sm">' + fmt2(i.net) + '</td><td class="t-left amt hide-sm">' + fmt2(i.vat) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(i.total) + '</td><td class="t-center">' + pay + '</td>' +
        '<td class="t-center no-print hide-sm"><button class="btn btn-sm" onclick="event.stopPropagation();App.viewInvoice(\'' + i.id + '\')">عرض</button></td></tr>';
    }).join('');
    var tot = P.sum(list, function (i) { return i.total; }), totVat = P.sum(list, function (i) { return i.vat; });
    var html = P.pageHead(tab === 'sale' ? 'فواتير البيع' : 'فواتير الشراء', list.length + ' فاتورة — إجمالي ' + fmt2(tot) + ' ج.م',
      '<button class="btn" onclick="App.exportInvoicesCSV(\'' + tab + '\')">' + ic('download') + ' CSV</button>' +
      '<button class="btn btn-pri" onclick="App.newInvoice(\'' + tab + '\')">' + ic('plus') + (tab === 'sale' ? ' فاتورة بيع' : ' فاتورة شراء') + '</button>');
    html += '<div class="card"><div class="toolbar no-print"><div class="seg">' +
      '<button class="' + (tab === 'sale' ? 'on' : '') + '" onclick="App.setInvTab(\'sale\')">فواتير البيع</button>' +
      '<button class="' + (tab === 'purchase' ? 'on' : '') + '" onclick="App.setInvTab(\'purchase\')">فواتير الشراء</button></div>' +
      '<div style="margin-inline-start:auto;font-size:12px;color:var(--muted)">ضريبة القيمة المضافة ' + (P.DB.settings.vatRate || 14) + '% · قبل الضريبة ' + fmt2(P.sum(list, function (i) { return i.net; })) + ' · ضريبة ' + fmt2(totVat) + '</div></div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم الفاتورة</th><th>التاريخ</th><th>' + (tab === 'sale' ? 'العميل' : 'المورد') + '</th><th class="t-center hide-sm">أصناف</th><th class="t-left hide-sm">قبل الضريبة</th><th class="t-left hide-sm">الضريبة</th><th class="t-left">الإجمالي</th><th class="t-center">الدفع</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="9" class="tb-empty">مفيش فواتير لسه — اضغط «فاتورة جديدة»</td></tr>') + '</tbody></table></div>';
    html += P.pager(list.length, page, per, 'invoicesPage') + '</div>';
    return html;
  };
  App.invoicesPage = function (p) { P.setPage('invoices', p); };
  App.setInvTab = function (t) { P.ST.args.tab = t; P.ST.page.invoices = 1; P.render(); };
  App.exportInvoicesCSV = function (tab) {
    var rows = [['رقم الفاتورة', 'التاريخ', 'الطرف', 'قبل الضريبة', 'الضريبة', 'الإجمالي', 'الدفع']];
    P.DB.invoices.filter(function (i) { return i.type === tab; }).forEach(function (i) {
      rows.push([i.no, i.date, P.partyName(i.partyId), i.net.toFixed(2), i.vat.toFixed(2), i.total.toFixed(2), i.pay]);
    });
    P.csvDownload('invoices-' + tab + '.csv', rows);
  };

  /* ---------------- فاتورة جديدة ---------------- */
  App.newInvoice = function (type) {
    var parties = type === 'sale' ? P.DB.customers : P.DB.suppliers;
    P.ST.draft = { kind: 'invoice', type: type, date: P.nowISO(), partyId: parties[0].id, pay: 'credit', discount: 0, items: [{ itemId: P.DB.items[0].id, qty: 1, price: type === 'sale' ? P.DB.items[0].price : P.DB.items[0].cost }] };
    openInvoiceModal();
  };
  function openInvoiceModal() {
    var d = P.ST.draft, type = d.type;
    var parties = type === 'sale' ? P.DB.customers : P.DB.suppliers;
    var partyOpts = parties.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.partyId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('');
    var rows = d.items.map(function (it, i) {
      var price = it.price;
      return '<tr>' +
        '<td style="min-width:190px"><select onchange="App.invItem(' + i + ',\'itemId\',this.value)">' + P.DB.items.map(function (x) { return '<option value="' + x.id + '"' + (x.id === it.itemId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></td>' +
        '<td style="width:80px"><input class="num-in" type="number" min="1" value="' + it.qty + '" onchange="App.invItem(' + i + ',\'qty\',this.value)"></td>' +
        '<td style="width:110px"><input class="num-in" type="number" step="0.01" value="' + price + '" onchange="App.invItem(' + i + ',\'price\',this.value)"></td>' +
        '<td class="t-left amt" style="width:110px">' + fmt2(it.qty * price) + '</td>' +
        '<td style="width:34px"><button class="btn btn-sm btn-danger" onclick="App.invRemove(' + i + ')">×</button></td></tr>';
    }).join('');
    var sub = P.sum(d.items, function (i) { return i.qty * i.price; });
    var disc = r2(sub * (d.discount || 0) / 100), net = r2(sub - disc), vat = r2(net * VAT()), total = r2(net + vat);
    var body = '<div class="form-grid c3">' +
      '<div class="field"><label>' + (type === 'sale' ? 'العميل' : 'المورد') + ' <span class="req">*</span></label><select id="ivParty" onchange="App.invField(\'partyId\',this.value)">' + partyOpts + '</select></div>' +
      '<div class="field"><label>التاريخ</label><input type="date" id="ivDate" value="' + d.date + '" onchange="App.invField(\'date\',this.value)"></div>' +
      '<div class="field"><label>طريقة الدفع</label><select id="ivPay" onchange="App.invField(\'pay\',this.value)">' +
      '<option value="credit"' + (d.pay === 'credit' ? ' selected' : '') + '>آجل (على الحساب)</option>' +
      '<option value="cash"' + (d.pay === 'cash' ? ' selected' : '') + '>نقدي من الخزينة</option>' +
      '<option value="bank"' + (d.pay === 'bank' ? ' selected' : '') + '>تحويل بنكي</option></select></div>' +
      '<div class="field"><label>خصم %</label><input type="number" min="0" max="50" step="0.5" value="' + (d.discount || 0) + '" onchange="App.invField(\'discount\',this.value)"></div>' +
      '<div class="field span2"><label>&nbsp;</label><div style="font-size:12px;color:var(--muted);padding-top:8px">الضريبة بتتحسب تلقائيًا (' + (P.DB.settings.vatRate || 14) + '%) — وكل فاتورة بتتسجل بقيدها في القيود اليومية.</div></div></div>';
    body += '<div class="je-lines mt"><table><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th><th class="t-left">الإجمالي</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    body += '<div class="je-tot"><button class="btn btn-sm" onclick="App.invAdd()">' + ic('plus') + ' صنف</button>' +
      '<span>قبل الضريبة: <b class="tnum">' + fmt2(sub) + '</b></span>' +
      (disc ? '<span>خصم: <b class="tnum">' + fmt2(disc) + '</b></span>' : '') +
      '<span>الضريبة: <b class="tnum">' + fmt2(vat) + '</b></span>' +
      '<span class="bal-ok">الإجمالي: <b class="tnum">' + fmt2(total) + ' ج.م</b></span></div>';
    P.modal(type === 'sale' ? 'فاتورة بيع جديدة' : 'فاتورة شراء جديدة', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveInvoice()">حفظ الفاتورة</button>', 'wide');
  }
  App.invField = function (k, v) { P.ST.draft[k] = k === 'discount' ? +v : v; openInvoiceModal(); };
  App.invItem = function (i, k, v) {
    var it = P.ST.draft.items[i]; if (!it) return;
    if (k === 'itemId') { var item = P.byId(P.DB.items, v); it.itemId = v; it.price = P.ST.draft.type === 'sale' ? item.price : item.cost; }
    else it[k] = +v;
    openInvoiceModal();
  };
  App.invAdd = function () { var it = P.DB.items[0]; P.ST.draft.items.push({ itemId: it.id, qty: 1, price: P.ST.draft.type === 'sale' ? it.price : it.cost }); openInvoiceModal(); };
  App.invRemove = function (i) { if (P.ST.draft.items.length <= 1) return P.toast('الفاتورة لازم صنف واحد على الأقل', 'err'); P.ST.draft.items.splice(i, 1); openInvoiceModal(); };

  App.saveInvoice = function () {
    var d = P.ST.draft, type = d.type;
    if (!d.date) return P.toast('حدد تاريخ الفاتورة', 'err');
    if (!d.partyId) return P.toast('اختر الطرف', 'err');
    var its = d.items.filter(function (i) { return i.qty > 0 && i.price >= 0; });
    if (!its.length) return P.toast('أضف صنف واحد على الأقل', 'err');
    var sub = P.sum(its, function (i) { return i.qty * i.price; });
    var disc = r2(sub * (d.discount || 0) / 100), net = r2(sub - disc), vat = r2(net * VAT()), total = r2(net + vat);
    var box = d.pay === 'cash' ? '1101' : '1102';
    var party = P.partyName(d.partyId);
    var items = its.map(function (i) {
      var it = P.byId(P.DB.items, i.itemId);
      return { itemId: i.itemId, name: it.name, unit: it.unit, qty: i.qty, price: i.price, cost: it.cost };
    });
    var lines, no, eid, inv;
    if (type === 'sale') {
      no = 'S-' + P.pad(P.DB.invoices.filter(function (x) { return x.type === 'sale'; }).length + 1, 4);
      var cogs = r2(P.sum(items, function (i) { return i.cost * i.qty; }));
      lines = [{ acc: d.pay === 'credit' ? '1103' : box, debit: total, credit: 0 }];
      if (d.pay === 'credit') lines[0].party = d.partyId;
      lines.push({ acc: '4101', debit: 0, credit: disc ? sub : net });
      if (disc) lines.push({ acc: '4104', debit: disc, credit: 0 });
      lines.push({ acc: '2102', debit: 0, credit: vat });
      lines.push({ acc: '5101', debit: cogs, credit: 0 }, { acc: '1104', debit: 0, credit: cogs });
    } else {
      no = 'P-' + P.pad(P.DB.invoices.filter(function (x) { return x.type === 'purchase'; }).length + 1, 4);
      lines = [{ acc: '1104', debit: net, credit: 0 }, { acc: '1107', debit: vat, credit: 0 }];
      var cr = { acc: d.pay === 'credit' ? '2101' : box, debit: 0, credit: total };
      if (d.pay === 'credit') cr.party = d.partyId;
      lines.push(cr);
    }
    try { P.assertOpen(d.date); } catch (e2) { return; }
    eid = 'E' + P.pad(P.DB.entries.length + 1, 4) + 'I';
    P.DB.entries.push({ id: eid, no: no, date: d.date, desc: (type === 'sale' ? 'فاتورة بيع ' : 'فاتورة شراء ') + no + ' — ' + party, source: type, ref: '', lines: lines });
    inv = { id: 'I' + no.replace('-', ''), no: no, type: type, date: d.date, partyId: d.partyId, items: items, subtotal: r2(sub), discount: disc, net: net, vat: vat, total: total, pay: d.pay, box: box, entryId: eid };
    P.DB.invoices.push(inv);
    if (P.ensureEta) P.ensureEta(inv);
    if (P.ensurePeriod) P.ensurePeriod(d.date); P.persist(); P.closeModal(); P.toast('تم حفظ الفاتورة ' + no, 'ok'); P.render();
  };

  /* ---------------- عرض / طباعة فاتورة ---------------- */
  App.viewInvoice = function (id) {
    var i = P.byId(P.DB.invoices, id); if (!i) return;
    if (P.ensureEta) P.ensureEta(i);
    var c = P.DB.company;
    var rows = i.items.map(function (x, n) {
      return '<tr><td class="t-center">' + (n + 1) + '</td><td>' + esc(x.name) + '</td><td class="t-center">' + x.qty + ' ' + esc(x.unit || '') + '</td><td class="t-left">' + fmt2(x.price) + '</td><td class="t-left">' + fmt2(x.qty * x.price) + '</td></tr>';
    }).join('');
    var doc = '<div class="inv-doc"><div class="inv-top"><div class="inv-logo" style="background:linear-gradient(140deg,#0d6b5f,#0f8a76)">ن</div>' +
      '<div class="inv-co"><b>' + esc(c.name) + '</b><div>' + esc(c.activity) + '</div><div>' + esc(c.address) + '</div><div>' + esc(c.phone) + ' · ' + esc(c.email) + '</div><div>س.ت ' + esc(c.cr) + ' · ض.ر ' + esc(c.taxId) + '</div></div>' +
      '<div class="inv-meta"><b>' + (i.type === 'sale' ? 'فاتورة بيع' : 'فاتورة شراء') + '</b><div>رقم: ' + esc(i.no) + '</div><div>التاريخ: ' + dAr(i.date) + '</div><div>' + (i.pay === 'credit' ? 'الدفع: آجل' : i.pay === 'cash' ? 'الدفع: نقدي' : 'الدفع: تحويل بنكي') + '</div></div></div>' +
      '<div class="inv-parties"><div class="inv-box"><h4>' + (i.type === 'sale' ? 'العميل' : 'المورد') + '</h4><b>' + esc(P.partyName(i.partyId)) + '</b></div>' +
      '<div class="inv-box"><h4>بيانات الفاتورة</h4><b>' + esc(c.currency) + '</b> · ضريبة قيمة مضافة ' + (P.DB.settings.vatRate || 14) + '%</div></div>' +
      '<table class="inv-tb"><thead><tr><th class="t-center">م</th><th>الصنف</th><th class="t-center">الكمية</th><th class="t-left">السعر</th><th class="t-left">الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="inv-tot"><table>' +
      '<tr><td>الإجمالي قبل الضريبة</td><td class="t-left amt">' + fmt2(i.subtotal) + '</td></tr>' +
      (i.discount ? '<tr><td>الخصم</td><td class="t-left amt">- ' + fmt2(i.discount) + '</td></tr>' : '') +
      '<tr><td>ضريبة القيمة المضافة</td><td class="t-left amt">' + fmt2(i.vat) + '</td></tr>' +
      '<tr class="tot"><td>الإجمالي المستحق</td><td class="t-left amt">' + fmt2(i.total) + ' ج.م</td></tr></table></div>' +
      (i.uuid ? '<div class="inv-foot" style="border-top:1px dashed #dbe3ec"><span>مستند إلكتروني: ' + esc(i.docNo || '') + ' · UUID: ' + esc(String(i.uuid).slice(0, 18)) + '…</span><span>جاهز للإرسال لمنظومة ETA</span></div>' : '') +
      '<div class="inv-foot"><span>برمجة مهندس / هاني بكر — 0100 821 9417 · 0122 290 3071</span><span>توقيع المستلم: ....................</span></div>' +
      '<div class="inv-sign"><div>المحاسب</div><div>المدير</div><div>العميل</div></div></div>';
    var foot = '<button class="btn" onclick="App.closeModal()">إغلاق</button>';
    if (i.type === 'sale' && typeof App.etaPreview === 'function') foot += '<button class="btn" onclick="App.etaPreview(\'invoice\',\'' + i.id + '\')">' + ic('doc') + ' مستند ETA</button>';
    foot += '<button class="btn btn-pri" onclick="App.printInvoice()">' + ic('print') + ' طباعة</button>';
    P.modal('فاتورة ' + esc(i.no), doc, foot, 'wide');
  };
  App.printInvoice = function () { App.printDoc(); };

  /* ---------------- المرتجعات ---------------- */
  views.returns = function () {
    var tab = P.ST.args.rtab === 'purchase' ? 'purchase' : 'sale';
    var list = P.DB.returns.filter(function (r) { return r.type === tab; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var rows = list.map(function (r) {
      return '<tr><td class="strong tnum">' + esc(r.no) + '</td><td class="nowrap">' + dAr(r.date) + '</td><td class="tnum hide-sm">' + esc(r.invoiceNo) + '</td><td>' + esc(P.partyName(r.partyId)) + '</td>' +
        '<td>' + esc(r.items[0] ? r.items[0].name : '') + ' × ' + (r.items[0] ? r.items[0].qty : 0) + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(r.vat) + '</td><td class="t-left amt strong">' + fmt2(r.total) + '</td><td class="muted hide-sm">' + esc(r.reason || '') + '</td></tr>';
    }).join('');
    var total = P.sum(list, function (r) { return r.total; });
    var html = P.pageHead('المرتجعات', list.length + ' مرتجع — إجمالي ' + fmt2(total) + ' ج.م',
      '<button class="btn btn-pri" onclick="App.newReturn(\'' + tab + '\')">' + ic('plus') + ' مرتجع جديد</button>');
    html += '<div class="card"><div class="toolbar no-print"><div class="seg">' +
      '<button class="' + (tab === 'sale' ? 'on' : '') + '" onclick="App.setRetTab(\'sale\')">مرتجع بيع</button>' +
      '<button class="' + (tab === 'purchase' ? 'on' : '') + '" onclick="App.setRetTab(\'purchase\')">مرتجع شراء</button></div></div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم المرتجع</th><th>التاريخ</th><th class="hide-sm">الفاتورة</th><th>' + (tab === 'sale' ? 'العميل' : 'المورد') + '</th><th>الصنف</th><th class="t-left hide-sm">الضريبة</th><th class="t-left">الإجمالي</th><th class="hide-sm">السبب</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="tb-empty">مفيش مرتجعات</td></tr>') + '</tbody></table></div></div>';
    html += '<div class="notice mt">' + ic('alert') + '<div>كل مرتجع بيعمل قيد عكسي تلقائي: مردودات المبيعات بتتخصم من الإيرادات، والضريبة بتتعدّل، والبضاعة بترجع للمخزن بتكلفتها.</div></div>';
    return html;
  };
  App.setRetTab = function (t) { P.ST.args.rtab = t; P.render(); };
  App.newReturn = function (type) {
    var invs = P.DB.invoices.filter(function (i) { return i.type === type; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40);
    if (!invs.length) return P.toast('مفيش فواتير تعمل عليها مرتجع', 'err');
    var opts = invs.map(function (i) { return '<option value="' + i.id + '">' + esc(i.no + ' — ' + P.partyName(i.partyId) + ' — ' + fmt2(i.total) + ' ج.م') + '</option>'; }).join('');
    var body = '<div class="form-grid c2">' +
      '<div class="field span2"><label>الفاتورة <span class="req">*</span></label><select id="rtInv">' + opts + '</select></div>' +
      '<div class="field"><label>الكمية المرتجعة</label><input id="rtQty" type="number" min="1" value="1"></div>' +
      '<div class="field"><label>التاريخ</label><input id="rtDate" type="date" value="' + P.nowISO() + '"></div>' +
      '<div class="field span2"><label>سبب الإرجاع</label><input id="rtReason" value="عيب صناعة"></div></div>' +
      '<div class="notice mt">' + ic('alert') + '<div>المرتجع بيتحسب على أول صنف في الفاتورة بالكمية اللي تحددها، وبيتسجل بقيد عكسي في نفس اليوم.</div></div>';
    P.modal(type === 'sale' ? 'مرتجع بيع جديد' : 'مرتجع شراء جديد', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveReturn(\'' + type + '\')">تسجيل المرتجع</button>');
  };
  App.saveReturn = function (type) {
    var inv = P.byId(P.DB.invoices, document.getElementById('rtInv').value); if (!inv) return;
    var qty = Math.max(1, +document.getElementById('rtQty').value || 1);
    var date = document.getElementById('rtDate').value || P.nowISO();
    var reason = document.getElementById('rtReason').value || '';
    var it = inv.items[0];
    var sub = r2(it.price * qty), vat = r2(sub * VAT()), total = r2(sub + vat), cost = r2(it.cost * qty);
    var no = (type === 'sale' ? 'RS-' : 'RP-') + P.pad(P.DB.returns.filter(function (r) { return r.type === type; }).length + 1, 4);
    try { P.assertOpen(date); } catch (e2) { return; }
    var lines, eid = 'E' + P.pad(P.DB.entries.length + 1, 4) + 'T';
    if (type === 'sale') {
      lines = [{ acc: '4103', debit: sub, credit: 0 }, { acc: '2102', debit: vat, credit: 0 },
        { acc: inv.pay === 'credit' ? '1103' : inv.box, debit: 0, credit: total }, { acc: '1104', debit: cost, credit: 0 }, { acc: '5101', debit: 0, credit: cost }];
      if (inv.pay === 'credit') lines[2].party = inv.partyId;
    } else {
      lines = [{ acc: inv.pay === 'credit' ? '2101' : '1102', debit: total, credit: 0 }, { acc: '1104', debit: 0, credit: sub }, { acc: '1107', debit: 0, credit: vat }];
      if (inv.pay === 'credit') lines[0].party = inv.partyId;
    }
    P.DB.entries.push({ id: eid, no: no, date: date, desc: (type === 'sale' ? 'مرتجع بيع ' : 'مرتجع شراء ') + no + ' — ' + inv.no, source: 'return', ref: inv.no, lines: lines });
    P.DB.returns.push({ id: 'R' + no.replace('-', ''), no: no, type: type, date: date, invoiceId: inv.id, invoiceNo: inv.no, partyId: inv.partyId, items: [{ itemId: it.itemId, name: it.name, qty: qty, price: it.price }], net: sub, vat: vat, total: total, reason: reason, entryId: eid });
    P.persist(); P.closeModal(); P.toast('تم تسجيل المرتجع ' + no, 'ok'); P.render();
  };
})(window.PROF);
