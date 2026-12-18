/* ===== نظام البروفسير — الأصناف والمخزون ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, card = P.card, dAr = P.dAr, fmt = P.fmt, fmt2 = P.fmt2;
  var App = P.App, views = P.views;

  /* ---------- محرك المخزون ---------- */
  function item(id) { return P.byId(P.DB.items, id); }
  function round(n) { return Math.round((Number(n) || 0) * 1000) / 1000; }

  function moves(itemId) {
    var out = [], it = item(itemId);
    if (!it) return out;
    out.push({ date: P.DB.settings.periodFrom, kind: 'opening', label: 'رصيد أول المدة', doc: '—', party: '', inQ: it.openQty || 0, outQ: 0 });
    P.DB.invoices.forEach(function (inv) {
      inv.items.forEach(function (l) {
        if (l.itemId !== itemId) return;
        out.push({ date: inv.date, kind: inv.type, label: inv.type === 'sale' ? 'فاتورة بيع' : 'فاتورة شراء', doc: inv.no, party: P.partyName(inv.partyId), inQ: inv.type === 'purchase' ? l.qty : 0, outQ: inv.type === 'sale' ? l.qty : 0, id: inv.id });
      });
    });
    P.DB.returns.forEach(function (rt) {
      rt.items.forEach(function (l) {
        if (l.itemId !== itemId) return;
        out.push({ date: rt.date, kind: 'return-' + rt.type, label: rt.type === 'sale' ? 'مرتجع بيع' : 'مرتجع شراء', doc: rt.no, party: P.partyName(rt.partyId), inQ: rt.type === 'sale' ? l.qty : 0, outQ: rt.type === 'purchase' ? l.qty : 0 });
      });
    });
    (P.DB.adjustments || []).forEach(function (a) {
      if (a.itemId !== itemId) return;
      out.push({ date: a.date, kind: 'adjust', label: 'تسوية جرد', doc: a.no, party: a.reason || '', inQ: a.qty > 0 ? a.qty : 0, outQ: a.qty < 0 ? -a.qty : 0 });
    });
    out.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var run = 0;
    out.forEach(function (r) { run = round(run + r.inQ - r.outQ); r.bal = run; });
    return out;
  }

  function stockOf(itemId) { var m = moves(itemId); return m.length ? m[m.length - 1].bal : 0; }
  function inQty(itemId) { return P.sum(moves(itemId), function (r) { return r.inQ; }) - ((item(itemId) || {}).openQty || 0); }
  function outQty(itemId) { return P.sum(moves(itemId), function (r) { return r.outQ; }); }
  function stockValue() { return P.sum(P.DB.items, function (i) { return round(stockOf(i.id) * i.cost); }); }
  function lowStock() { return P.DB.items.filter(function (i) { return stockOf(i.id) <= (i.min || 0); }); }
  P.item = item; P.itemMoves = moves; P.itemStock = stockOf; P.itemIn = inQty; P.itemOut = outQty;
  P.stockValue = stockValue; P.lowStockItems = lowStock;

  /* ---------- شاشة الأصناف ---------- */
  views.items = function () {
    var q = (P.ST.filter.itemQ || '').trim();
    var lowOnly = !!P.ST.filter.lowOnly;
    var list = P.DB.items.filter(function (i) {
      if (q && (i.name.indexOf(q) < 0 && i.id.indexOf(q) < 0)) return false;
      if (lowOnly && stockOf(i.id) > (i.min || 0)) return false;
      return true;
    });
    var val = stockValue(), low = lowStock().length;
    var invAcc = P.dispBal('1104');
    var diff = P.r2(val - invAcc);
    var rows = list.map(function (i) {
      var qty = stockOf(i.id), st = qty <= 0 ? chip('نفد', 'red') : qty <= (i.min || 0) ? chip('تحت الحد', 'amber') : chip('متاح', 'green');
      return '<tr><td class="tnum">' + esc(i.id) + '</td><td class="strong">' + esc(i.name) + '<div class="tiny muted">' + esc(i.unit || '') + '</div></td>' +
        '<td class="t-left amt hide-sm">' + fmt2(i.cost) + '</td><td class="t-left amt hide-sm">' + fmt2(i.price) + '</td>' +
        '<td class="t-center amt hide-sm">' + (i.openQty || 0) + '</td><td class="t-center amt pos hide-sm">' + inQty(i.id) + '</td><td class="t-center amt neg hide-sm">' + outQty(i.id) + '</td>' +
        '<td class="t-center amt strong">' + qty + '</td><td class="t-left amt hide-sm">' + fmt2(qty * i.cost) + '</td>' +
        '<td class="t-center hide-sm">' + (i.min || 0) + '</td><td class="t-center">' + st + '</td>' +
        '<td class="t-center no-print"><button class="btn btn-sm" onclick="App.itemCard(\'' + i.id + '\')">حركة</button> ' +
        '<button class="btn btn-sm" onclick="App.editItem(\'' + i.id + '\')">تعديل</button></td></tr>';
    }).join('');

    var html = P.pageHead('الأصناف والمخزون', P.DB.items.length + ' صنف — قيمة المخزون ' + fmt2(val) + ' ج.م' + (low ? ' · ' + low + ' صنف تحت الحد' : ''),
      '<button class="btn" onclick="App.adjustStock()">' + ic('refresh') + ' تسوية جرد</button>' +
      '<button class="btn btn-pri" onclick="App.newItem()">' + ic('plus') + ' صنف جديد</button>');
    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'عدد الأصناف', value: fmt(P.DB.items.length), icon: 'box', sub: P.sum(P.DB.items, function (i) { return stockOf(i.id); }) + ' وحدة في المخزن' }) +
      P.kpi({ label: 'قيمة المخزون بالتكلفة', value: money(val), icon: 'wallet', sub: 'آخر تحديث من الفواتير والتسويات', color: 'k-green' }) +
      P.kpi({ label: 'حساب المخزون ١١٠٤', value: money(invAcc), icon: 'book', sub: (Math.abs(diff) < 0.5 ? 'مطابق لقيمة المخزون ✓' : 'فرق ' + fmt2(diff) + ' ج.م'), color: Math.abs(diff) < 0.5 ? 'k-green' : 'k-red' }) +
      P.kpi({ label: 'أصناف تحت الحد الأدنى', value: fmt(low), icon: 'alert', sub: low ? 'محتاجة تزويد' : 'كل الأصناف فوق الحد', color: low ? 'k-amber' : 'k-green' }) +
      '</div>';
    if (Math.abs(diff) > 0.5) {
      html += '<div class="notice warn mb">' + ic('alert') + '<div><b>فرق بين قيمة المخزون وحساب ١١٠٤:</b> ' + fmt2(diff) + ' ج.م. راجع أرصدة أول المدة للأصناف أو قيود المخزون — الشاشة دي بتقارن الكميات × التكلفة برصيد الحساب.</div></div>';
    }
    html += '<div class="card"><div class="toolbar no-print">' +
      '<div class="field" style="min-width:240px"><label>بحث بالاسم أو الكود</label><input value="' + esc(q) + '" onchange="App.setFilter(\'itemQ\',this.value)" placeholder="مثال: ثلاجة أو IT02"></div>' +
      '<div class="field"><label>الفلتر</label><select onchange="App.setLowFilter(this.value)">' +
      '<option value=""' + (!lowOnly ? ' selected' : '') + '>كل الأصناف</option>' +
      '<option value="1"' + (lowOnly ? ' selected' : '') + '>الأصناف تحت الحد فقط</option></select></div>' +
      '<div class="field"><label>&nbsp;</label><button class="btn" onclick="App.exportItemsCSV()">' + ic('download') + ' CSV</button></div></div>';
    html += '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الصنف</th><th class="t-left hide-sm">التكلفة</th><th class="t-left hide-sm">سعر البيع</th><th class="t-center hide-sm">أول المدة</th><th class="t-center hide-sm">وارد</th><th class="t-center hide-sm">صادر</th><th class="t-center">الرصيد</th><th class="t-left hide-sm">القيمة</th><th class="t-center hide-sm">الحد</th><th class="t-center">الحالة</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="12" class="tb-empty">مفيش أصناف مطابقة</td></tr>') + '</tbody></table></div></div>';
    html += '<div class="notice mt">' + ic('alert') + '<div>المخزون بيتحرك تلقائيًا: فاتورة البيع بتخصم، فاتورة الشراء بتزوّد، مرتجع البيع بيرجّع، مرتجع الشراء بيخصم، وتسوية الجرد بتعدّل الفرق بقيد على حساب ١١٠٤. رصيد أول المدة بتحدده من «تعديل» على الصنف، وبيقابله قيد افتتاحي في القيود اليومية.</div></div>';
    return html;
  };
  App.setLowFilter = function (v) { P.ST.filter.lowOnly = !!v; P.render(); };
  App.exportItemsCSV = function () {
    var rows = [['الكود', 'الصنف', 'الوحدة', 'التكلفة', 'سعر البيع', 'أول المدة', 'وارد', 'صادر', 'الرصيد', 'القيمة', 'الحد الأدنى']];
    P.DB.items.forEach(function (i) {
      var q = P.itemStock(i.id);
      rows.push([i.id, i.name, i.unit || '', i.cost.toFixed(2), i.price.toFixed(2), i.openQty || 0, P.itemIn(i.id), P.itemOut(i.id), q, (q * i.cost).toFixed(2), i.min || 0]);
    });
    P.csvDownload('items-stock.csv', rows);
  };

  /* ---------- كارت الصنف ---------- */
  App.itemCard = function (id) {
    var i = item(id); if (!i) return;
    var ms = P.itemMoves(id), qty = P.itemStock(id);
    var rows = ms.map(function (r) {
      var kind = r.kind === 'opening' ? chip('أول المدة', 'gold') : r.kind === 'sale' ? chip('بيع', 'green') : r.kind === 'purchase' ? chip('شراء', 'blue') : r.kind === 'adjust' ? chip('تسوية', 'amber') : chip(r.kind === 'return-sale' ? 'مرتجع بيع' : 'مرتجع شراء', 'gray');
      return '<tr><td class="nowrap">' + dAr(r.date) + '</td><td>' + kind + '</td><td class="tnum">' + esc(r.doc) + '</td><td>' + esc(r.party || '') + '</td>' +
        '<td class="t-center amt pos">' + (r.inQ ? r.inQ : '') + '</td><td class="t-center amt neg">' + (r.outQ ? r.outQ : '') + '</td><td class="t-center amt strong">' + r.bal + '</td></tr>';
    }).join('');
    var body = '<div class="grid g-4 mb">' +
      '<div class="kpi"><div class="lbl">الرصيد الحالي</div><div class="val" style="font-size:17px">' + qty + ' ' + esc(i.unit || '') + '</div></div>' +
      '<div class="kpi"><div class="lbl">قيمة الرصيد</div><div class="val" style="font-size:17px">' + fmt2(qty * i.cost) + '</div></div>' +
      '<div class="kpi"><div class="lbl">التكلفة / سعر البيع</div><div class="val" style="font-size:15px">' + fmt2(i.cost) + ' / ' + fmt2(i.price) + '</div></div>' +
      '<div class="kpi"><div class="lbl">الحد الأدنى</div><div class="val" style="font-size:17px">' + (i.min || 0) + '</div></div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>التاريخ</th><th>الحركة</th><th>المستند</th><th>الطرف / البيان</th><th class="t-center">وارد</th><th class="t-center">صادر</th><th class="t-center">الرصيد</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    P.modal('حركة الصنف — ' + esc(i.name), body, '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn btn-pri" onclick="App.adjustStock(\'' + id + '\')">' + ic('refresh') + ' تسوية جرد</button>', 'wide');
  };

  /* ---------- صنف جديد / تعديل ---------- */
  function itemForm(it) {
    it = it || { id: '', name: '', unit: 'جهاز', cost: 0, price: 0, min: 0, openQty: 0 };
    return '<div class="form-grid c2">' +
      '<div class="field span2"><label>اسم الصنف <span class="req">*</span></label><input id="itName" value="' + esc(it.name) + '" placeholder="مثال: ثلاجة ١٦ قدم"></div>' +
      '<div class="field"><label>الوحدة</label><input id="itUnit" value="' + esc(it.unit) + '" placeholder="جهاز / قطعة / كرتونة"></div>' +
      '<div class="field"><label>الكود</label><input id="itId" value="' + esc(it.id) + '" ' + (it.id ? 'readonly' : 'placeholder="IT11 (اختياري)"') + ' style="direction:ltr"></div>' +
      '<div class="field"><label>تكلفة الشراء <span class="req">*</span></label><input id="itCost" type="number" step="0.01" value="' + it.cost + '"></div>' +
      '<div class="field"><label>سعر البيع <span class="req">*</span></label><input id="itPrice" type="number" step="0.01" value="' + it.price + '"></div>' +
      '<div class="field"><label>الحد الأدنى للتنبيه</label><input id="itMin" type="number" value="' + (it.min || 0) + '"></div>' +
      '<div class="field"><label>رصيد أول المدة (كمية)</label><input id="itOpen" type="number" value="' + (it.openQty || 0) + '"></div></div>' +
      '<div class="notice mt">' + ic('alert') + '<div>رصيد أول المدة بيتسجل ككمية على الصنف، وقيمته لازم تكون جوه قيد افتتاحي على حساب المخزون ١١٠٤ — شاشة الأصناف بتنبّهك لو فيه فرق بين قيمة المخزون ورصيد الحساب.</div></div>';
  }
  App.newItem = function () {
    var next = 'IT' + P.pad(P.DB.items.length + 1, 2);
    var body = itemForm({ id: '', name: '', unit: 'جهاز', cost: 0, price: 0, min: 0, openQty: 0 }).replace('placeholder="IT11 (اختياري)"', 'value="' + next + '"');
    P.modal('صنف جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveItem()">حفظ الصنف</button>');
  };
  App.editItem = function (id) {
    var it = item(id); if (!it) return;
    P.modal('تعديل صنف — ' + esc(it.name), itemForm(it), '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveItem(\'' + id + '\')">حفظ التعديل</button>');
  };
  App.saveItem = function (id) {
    var name = (document.getElementById('itName').value || '').trim();
    var cost = +document.getElementById('itCost').value || 0;
    var price = +document.getElementById('itPrice').value || 0;
    if (!name) return P.toast('اكتب اسم الصنف', 'err');
    if (cost <= 0 || price <= 0) return P.toast('التكلفة وسعر البيع لازم يكونوا أكبر من صفر', 'err');
    var obj = {
      id: id || (document.getElementById('itId').value || '').trim() || ('IT' + P.pad(P.DB.items.length + 1, 2)),
      name: name, unit: (document.getElementById('itUnit').value || '').trim() || 'قطعة',
      cost: P.r2(cost), price: P.r2(price), min: +document.getElementById('itMin').value || 0,
      openQty: +document.getElementById('itOpen').value || 0
    };
    if (!id && P.byId(P.DB.items, obj.id)) return P.toast('الكود مستخدم بالفعل', 'err');
    if (id) { var cur = item(id); for (var k in obj) cur[k] = obj[k]; }
    else P.DB.items.push(obj);
    P.persist(); P.closeModal(); P.toast(id ? 'تم تعديل الصنف' : 'تم إضافة الصنف', 'ok'); P.render();
  };

  /* ---------- تسوية جرد ---------- */
  App.adjustStock = function (preselect) {
    var opts = P.DB.items.map(function (i) { return '<option value="' + i.id + '"' + (preselect === i.id ? ' selected' : '') + '>' + esc(i.name) + ' (الرصيد ' + P.itemStock(i.id) + ')</option>'; }).join('');
    var body = '<div class="form-grid c2">' +
      '<div class="field span2"><label>الصنف <span class="req">*</span></label><select id="adItem">' + opts + '</select></div>' +
      '<div class="field"><label>نوع التسوية</label><select id="adType"><option value="1">زيادة (جرد فعلي أكبر)</option><option value="-1">نقص / تلف</option></select></div>' +
      '<div class="field"><label>الكمية <span class="req">*</span></label><input id="adQty" type="number" min="1" value="1"></div>' +
      '<div class="field"><label>التاريخ</label><input id="adDate" type="date" value="' + P.nowISO() + '"></div>' +
      '<div class="field"><label>السبب</label><input id="adReason" value="تسوية جرد"></div></div>' +
      '<div class="notice mt">' + ic('alert') + '<div>التسوية بتعمل قيد تلقائي: الزيادة مدين مخزون / دائن فروق جرد (٥١١٢)، والنقص العكس — عشان الحسابات تفضل متوازنة مع الكميات.</div></div>';
    P.modal('تسوية جرد مخزون', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveAdjust()">حفظ التسوية</button>');
  };
  App.saveAdjust = function () {
    var itemId = document.getElementById('adItem').value;
    var sign = +document.getElementById('adType').value;
    var qty = Math.max(1, +document.getElementById('adQty').value || 1) * sign;
    var date = document.getElementById('adDate').value || P.nowISO();
    var reason = document.getElementById('adReason').value || 'تسوية جرد';
    var it = item(itemId); if (!it) return;
    var val = P.r2(it.cost * Math.abs(qty));
    if (qty < 0 && P.itemStock(itemId) < Math.abs(qty)) return P.toast('الكمية أكبر من الرصيد المتاح', 'err');
    try { P.assertOpen(date); } catch (e) { return; }
    var no = 'ADJ-' + P.pad((P.DB.adjustments || []).length + 1, 4);
    var lines = qty > 0
      ? [{ acc: '1104', debit: val, credit: 0 }, { acc: '5112', debit: 0, credit: val }]
      : [{ acc: '5112', debit: val, credit: 0 }, { acc: '1104', debit: 0, credit: val }];
    var eid = 'E' + P.pad(P.DB.entries.length + 1, 4) + 'A';
    P.DB.entries.push({ id: eid, no: no, date: date, desc: 'تسوية جرد ' + no + ' — ' + it.name + ' (' + reason + ')', source: 'adjust', ref: '', lines: lines });
    P.DB.adjustments = P.DB.adjustments || [];
    P.DB.adjustments.push({ id: 'ADJ' + (P.DB.adjustments.length + 1), no: no, date: date, itemId: itemId, qty: qty, reason: reason, value: val, entryId: eid });
    P.persist(); P.closeModal(); P.toast('تم تسجيل التسوية ' + no, 'ok'); P.render();
  };
})(window.PROF);
