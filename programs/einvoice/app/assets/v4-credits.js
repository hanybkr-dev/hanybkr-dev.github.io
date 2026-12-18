/* ===== نظام الفاتورة الإلكترونية — إشعارات الدائن (المرتجعات) ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  function creditedQty(invoiceId, itemId) {
    var q = 0;
    P.DB.credits.forEach(function (c) {
      if (c.invoiceId !== invoiceId) return;
      c.items.forEach(function (l) { if (l.itemId === itemId) q += Number(l.qty) || 0; });
    });
    return q;
  }

  views.credit = function () {
    var list = P.DB.credits.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var tot = r2(P.sum(list, function (c) { return P.totals(c).total; }));
    var rows = list.map(function (c) {
      var t = P.totals(c);
      var src = P.byId(P.DB.invoices, c.invoiceId);
      return '<tr class="clickable" onclick="App.go(\'invoice\',{id:\'' + c.id + '\'})">' +
        '<td class="strong tnum nowrap">' + esc(c.no) + '</td><td class="nowrap">' + dAr(c.date) + '</td>' +
        '<td class="tnum nowrap hide-sm">' + esc(src ? src.no : '—') + '</td>' +
        '<td>' + esc(P.partyName(c.partyId)) + '<div class="tiny muted">' + esc(c.reason || '') + '</div></td>' +
        '<td class="t-left amt hide-sm">' + fmt2(t.net) + '</td><td class="t-left amt hide-sm">' + fmt2(t.vat) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(t.total) + '</td>' +
        '<td class="t-center no-print"><button class="btn btn-sm btn-danger" onclick="event.stopPropagation();App.delCredit(\'' + c.id + '\')">حذف</button></td></tr>';
    }).join('');
    var html = P.pageHead('إشعارات الدائن', list.length + ' إشعار — إجمالي ' + fmt2(tot) + ' ج.م (بتخصم من ضريبة ومبيعات الشهر)',
      '<button class="btn btn-pri" onclick="App.newCredit()">' + ic('plus') + ' إشعار دائن جديد</button>');
    html += '<div class="notice mb">' + ic('doc') + '<div>الإشعار الدائن هو مستند المرتجع: بيرجع أصناف من فاتورة أصلية، وبيخصم قيمتها وضريبتها من حساب العميل ومن إقرار الضريبة. في منظومة ETA بيطلع بنوع مستند <b>C</b> وبيشاور على الفاتورة الأصلية بـ referenceDocumentGuid.</div></div>';
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>رقم الإشعار</th><th>التاريخ</th><th class="hide-sm">الفاتورة الأصلية</th><th>العميل / السبب</th><th class="t-left hide-sm">قبل الضريبة</th><th class="t-left hide-sm">الضريبة</th><th class="t-left">الإجمالي</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="tb-empty">مفيش إشعارات دائن — اضغط «إشعار دائن جديد»</td></tr>') + '</tbody></table></div></div>';
    return html;
  };

  App.newCredit = function () {
    var invs = P.DB.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (!invs.length) return P.toast('مفيش فواتير تعمل عليها مرتجع', 'err');
    P.ST.draft = { kind: 'credit', date: P.nowISO(), invoiceId: invs[0].id, partyId: invs[0].partyId, reason: '', items: [] };
    loadLines(invs[0]);
    openCredit();
  };
  function loadLines(inv) {
    var d = P.ST.draft;
    d.invoiceId = inv.id; d.partyId = inv.partyId;
    d.items = inv.items.map(function (l) {
      var rem = Math.max(0, (Number(l.qty) || 0) - creditedQty(inv.id, l.itemId));
      return { itemId: l.itemId, code: l.code, name: l.name, unit: l.unit, price: l.price, vat: l.vat, qty: 0, max: rem };
    });
  }
  function creditForm() {
    var d = P.ST.draft;
    var inv = P.byId(P.DB.invoices, d.invoiceId);
    var invOpts = P.DB.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (i) {
      return '<option value="' + i.id + '"' + (i.id === d.invoiceId ? ' selected' : '') + '>' + esc(i.no) + ' — ' + esc(P.partyName(i.partyId)) + ' — ' + fmt2(P.totals(i).total) + '</option>';
    }).join('');
    var t = P.calc({ items: d.items.filter(function (l) { return l.qty > 0; }), discount: 0 });
    var rows = d.items.map(function (l, n) {
      var net = r2(l.qty * l.price), vat = r2(net * l.vat / 100);
      return '<tr' + (l.max <= 0 ? ' style="opacity:.45"' : '') + '><td>' + esc(l.name) + '</td>' +
        '<td class="t-center nowrap">' + l.qty + ' / ' + l.max + ' ' + esc(l.unit || '') + '</td>' +
        '<td class="t-left">' + fmt2(l.price) + '</td>' +
        '<td style="width:90px"><input class="num-in" type="number" min="0" max="' + l.max + '" step="1" value="' + l.qty + '" onchange="App.crLine(' + n + ',this.value)"' + (l.max <= 0 ? ' disabled' : '') + '></td>' +
        '<td class="t-left amt">' + fmt2(net + vat) + '</td></tr>';
    }).join('');
    return '<div class="form-grid c2 mb">' +
      '<div class="field"><label>الفاتورة الأصلية</label><select onchange="App.crInvoice(this.value)">' + invOpts + '</select></div>' +
      '<div class="field"><label>تاريخ الإشعار</label><input type="date" value="' + esc(d.date) + '" onchange="App.crHead(\'date\',this.value)"></div>' +
      '<div class="field span2"><label>سبب المرتجع</label><input value="' + esc(d.reason) + '" onchange="App.crHead(\'reason\',this.value)" placeholder="مثال: بضاعة تالفة / مقاس غير مطابق / إلغاء جزء من الطلب"></div>' +
      '</div>' +
      (inv ? '<div class="notice mb">' + ic('doc') + '<div>العميل: <b>' + esc(P.partyName(inv.partyId)) + '</b> · الفاتورة ' + esc(inv.no) + ' بتاريخ ' + dAr(inv.date) + ' · إجماليها ' + fmt2(P.totals(inv).total) + ' ج.م. اكتب الكمية المرتجعة من كل سطر (الحد الأقصى هو المتبقي غير المرتجع).</div></div>' : '') +
      '<div class="table-wrap" style="border:1px solid var(--line);border-radius:10px"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">المرتجع / الأصلي</th><th class="t-left">السعر</th><th>كمية المرتجع</th><th class="t-left">الإجمالي</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="grid g-3 mt mb">' +
      P.kpi({ label: 'قبل الضريبة', value: fmt2(t.net), color: '' }) +
      P.kpi({ label: 'الضريبة', value: fmt2(t.vat), color: 'k-gold' }) +
      P.kpi({ label: 'إجمالي الإشعار', value: fmt2(t.total), color: 'k-red' }) +
      '</div>' +
      '<div class="tiny muted">' + esc(P.tafqit(t.total)) + '</div>';
  }
  function openCredit() {
    P.modal('إشعار دائن جديد', '<div id="crBody">' + creditForm() + '</div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.saveCredit()">حفظ الإشعار</button>', 'wide');
  }
  function refresh() { var el = document.getElementById('crBody'); if (el) el.innerHTML = creditForm(); }
  App.crHead = function (k, v) { P.ST.draft[k] = v; refresh(); };
  App.crInvoice = function (id) { var inv = P.byId(P.DB.invoices, id); if (inv) { loadLines(inv); refresh(); } };
  App.crLine = function (n, v) {
    var l = P.ST.draft.items[n]; if (!l) return;
    l.qty = Math.min(l.max, Math.max(0, Number(v) || 0));
    refresh();
  };
  App.saveCredit = function () {
    var d = P.ST.draft;
    var lines = d.items.filter(function (l) { return l.qty > 0; }).map(function (l) {
      return { itemId: l.itemId, code: l.code, name: l.name, unit: l.unit, qty: l.qty, price: l.price, vat: l.vat };
    });
    if (!lines.length) return P.toast('اكتب كمية مرتجعة في سطر واحد على الأقل', 'err');
    if (!d.reason.trim()) return P.toast('اكتب سبب المرتجع — مهم في المستند الضريبي', 'err');
    var t = P.calc({ items: lines, discount: 0 });
    var nid = 'CR' + (P.DB.credits.length + 1);
    while (P.byId(P.DB.credits, nid)) nid = 'CR' + (parseInt(nid.slice(2), 10) + 1);
    var no = P.nextNo('credit', d.date);
    P.DB.credits.push({
      id: nid, no: no, docNo: no, date: d.date, invoiceId: d.invoiceId, partyId: d.partyId, reason: d.reason,
      items: lines, discount: 0, subtotal: t.sub, net: t.net, vat: t.vat, total: t.total,
      uuid: P.uuid('einvoice|' + no + '|' + nid), etaStatus: 'ready'
    });
    P.persist(); P.closeModal(); P.toast('تم حفظ الإشعار ' + no, 'ok');
    P.go('invoice', { id: nid });
  };
  App.delCredit = function (id) {
    var c = P.byId(P.DB.credits, id); if (!c) return;
    P.confirmModal('حذف إشعار دائن', 'هتحذف الإشعار ' + esc(c.no) + ' نهائيًا وترجع الكميات للفاتورة الأصلية. تحب تكمل؟', function () {
      P.DB.credits = P.DB.credits.filter(function (x) { return x.id !== id; });
      P.persist(); P.render(); P.toast('تم حذف الإشعار', 'ok');
    });
  };
})(window.EINV);
