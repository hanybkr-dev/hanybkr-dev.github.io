/* ===== نظام الفاتورة الإلكترونية — العملاء والأصناف ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, fmt2 = P.fmt2;
  var App = P.App, views = P.views;

  /* ---------------- العملاء ---------------- */
  views.customers = function () {
    var q = (P.ST.filter.cust || '').trim();
    var list = P.DB.customers.filter(function (c) { return !q || c.name.indexOf(q) > -1 || String(c.taxId || '').indexOf(q) > -1 || String(c.phone || '').indexOf(q) > -1; });
    var rows = list.map(function (c) {
      var invs = P.DB.invoices.filter(function (i) { return i.partyId === c.id; });
      var tot = P.r2(P.sum(invs, function (i) { return P.totals(i).total; }));
      var due = P.r2(P.sum(invs, function (i) { return P.due(i); }));
      return '<tr><td class="strong">' + esc(c.name) + '<div class="tiny muted">' + esc(c.person || '') + '</div></td>' +
        '<td class="tnum nowrap">' + (c.taxId ? P.ltr(c.taxId) : chip('بدون رقم ضريبي', 'gray')) + '</td>' +
        '<td class="nowrap hide-sm">' + esc(c.phone || '—') + '</td>' +
        '<td class="hide-sm">' + esc(c.gov || '—') + '</td>' +
        '<td class="t-center hide-sm">' + invs.length + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(tot) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(due) + '</td>' +
        '<td class="t-center no-print nowrap">' +
        '<button class="btn btn-sm" onclick="App.statement(\'' + c.id + '\')">كشف حساب</button> ' +
        '<button class="btn btn-sm" onclick="App.editCustomer(\'' + c.id + '\')">تعديل</button> ' +
        '<button class="btn btn-sm btn-danger" onclick="App.delCustomer(\'' + c.id + '\')">حذف</button></td></tr>';
    }).join('');
    var html = P.pageHead('العملاء', P.DB.customers.length + ' عميل — الرقم الضريبي مطلوب في الفاتورة الإلكترونية',
      '<button class="btn" onclick="App.exportCustomersCSV()">' + ic('download') + ' CSV</button>' +
      '<button class="btn btn-pri" onclick="App.newCustomer()">' + ic('plus') + ' عميل جديد</button>');
    html += '<div class="card"><div class="toolbar no-print"><div class="field" style="max-width:280px">' +
      '<input placeholder="ابحث بالاسم أو الرقم الضريبي أو الموبايل" value="' + esc(q) + '" oninput="App.filterCust(this.value)"></div>' +
      '<div style="margin-inline-start:auto;font-size:12px;color:var(--muted)">عملاء برقم ضريبي: ' + P.DB.customers.filter(function (c) { return !!c.taxId; }).length + ' من ' + P.DB.customers.length + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>العميل</th><th>الرقم الضريبي</th><th class="hide-sm">الموبايل</th><th class="hide-sm">المحافظة</th><th class="t-center hide-sm">فواتير</th><th class="t-left hide-sm">إجمالي التعامل</th><th class="t-left">المستحق</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="tb-empty">مفيش عملاء — اضغط «عميل جديد»</td></tr>') + '</tbody></table></div></div>';
    return html;
  };
  App.filterCust = function (v) { P.ST.filter.cust = v; P.render(); };
  App.exportCustomersCSV = function () {
    var rows = [['الاسم', 'الرقم الضريبي', 'المسؤول', 'الموبايل', 'الإيميل', 'المحافظة', 'العنوان']];
    P.DB.customers.forEach(function (c) { rows.push([c.name, c.taxId || '', c.person || '', c.phone || '', c.email || '', c.gov || '', c.address || '']); });
    P.csvDownload('customers.csv', rows);
  };

  function customerForm(c) {
    c = c || { id: '', name: '', taxId: '', person: '', phone: '', email: '', gov: '', address: '' };
    return '<div class="form-grid c2">' +
      '<div class="field span2"><label>اسم العميل <span class="req">*</span></label><input id="cf_name" value="' + esc(c.name) + '" placeholder="شركة / محل / اسم الشخص"></div>' +
      '<div class="field"><label>الرقم الضريبي (TRN)</label><input id="cf_tax" value="' + esc(c.taxId) + '" placeholder="000-000-000" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>اسم المسؤول</label><input id="cf_person" value="' + esc(c.person || '') + '"></div>' +
      '<div class="field"><label>الموبايل</label><input id="cf_phone" value="' + esc(c.phone || '') + '" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>الإيميل</label><input id="cf_email" value="' + esc(c.email || '') + '" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>المحافظة</label><input id="cf_gov" value="' + esc(c.gov || '') + '"></div>' +
      '<div class="field"><label>العنوان</label><input id="cf_addr" value="' + esc(c.address || '') + '"></div>' +
      '</div><div class="notice mt">' + ic('alert') + '<div>العميل اللي مش مسجل رقم ضريبي (بيع لاستهلاك نهائي) الفاتورة بتطلع باسمه من غير TRN — وده مسموح، لكن العميل التجاري لازم رقمه الضريبي يظهر في المستند.</div></div>';
  }
  App.newCustomer = function () { P.ST.draft = { kind: 'customer' }; openCustomer(null); };
  App.editCustomer = function (id) { P.ST.draft = { kind: 'customer' }; openCustomer(P.cust(id)); };
  function openCustomer(c) {
    P.modal(c ? 'تعديل بيانات عميل' : 'عميل جديد', customerForm(c),
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.saveCustomer(' + (c ? '\'' + c.id + '\'' : 'null') + ')">حفظ</button>', 'wide');
  }
  App.saveCustomer = function (id) {
    var g = function (k) { var el = document.getElementById(k); return el ? el.value.trim() : ''; };
    var name = g('cf_name');
    if (!name) return P.toast('اسم العميل مطلوب', 'err');
    var rec = { name: name, taxId: g('cf_tax'), person: g('cf_person'), phone: g('cf_phone'), email: g('cf_email'), gov: g('cf_gov'), address: g('cf_addr') };
    if (id) { var c = P.cust(id); for (var k in rec) c[k] = rec[k]; }
    else {
      var nid = 'C' + (P.DB.customers.length + 1);
      while (P.cust(nid)) nid = 'C' + (parseInt(nid.slice(1), 10) + 1);
      rec.id = nid; P.DB.customers.push(rec);
    }
    P.persist(); P.closeModal(); P.render(); P.toast('تم حفظ بيانات العميل', 'ok');
  };
  App.delCustomer = function (id) {
    var used = P.DB.invoices.some(function (i) { return i.partyId === id; }) || P.DB.credits.some(function (c) { return c.partyId === id; });
    if (used) return P.toast('العميل ده عليه فواتير — مش هينفع يتحذف', 'err');
    P.confirmModal('حذف عميل', 'هتحذف «' + esc(P.partyName(id)) + '» نهائيًا. تحب تكمل؟', function () {
      P.DB.customers = P.DB.customers.filter(function (c) { return c.id !== id; });
      P.persist(); P.render(); P.toast('تم الحذف', 'ok');
    });
  };

  /* ---------------- الأصناف ---------------- */
  views.items = function () {
    var rows = P.DB.items.map(function (it) {
      var sold = P.r2(P.sum(P.DB.invoices, function (inv) {
        return P.sum(inv.items.filter(function (l) { return l.itemId === it.id; }), function (l) { return l.qty; });
      }));
      return '<tr><td class="tnum nowrap">' + esc(it.code) + '</td><td class="strong">' + esc(it.name) + '</td>' +
        '<td class="t-center">' + esc(it.unit) + '</td><td class="t-left amt">' + fmt2(it.price) + '</td>' +
        '<td class="t-center">' + it.vat + '%</td><td class="t-center hide-sm">' + (sold || '—') + '</td>' +
        '<td class="t-center no-print nowrap"><button class="btn btn-sm" onclick="App.editItem(\'' + it.id + '\')">تعديل</button> ' +
        '<button class="btn btn-sm btn-danger" onclick="App.delItem(\'' + it.id + '\')">حذف</button></td></tr>';
    }).join('');
    var html = P.pageHead('الأصناف والخدمات', P.DB.items.length + ' صنف — نسبة الضريبة بتتحدد لكل سطر في الفاتورة',
      '<button class="btn" onclick="App.exportItemsCSV()">' + ic('download') + ' CSV</button>' +
      '<button class="btn btn-pri" onclick="App.newItem()">' + ic('plus') + ' صنف جديد</button>');
    html += '<div class="card"><div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>الصنف / الخدمة</th><th class="t-center">الوحدة</th><th class="t-left">السعر</th><th class="t-center">الضريبة</th><th class="t-center hide-sm">الكمية المبيعة</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش أصناف — اضغط «صنف جديد»</td></tr>') + '</tbody></table></div></div>';
    return html;
  };
  App.exportItemsCSV = function () {
    var rows = [['الكود', 'الصنف', 'الوحدة', 'السعر', 'نسبة الضريبة']];
    P.DB.items.forEach(function (i) { rows.push([i.code, i.name, i.unit, i.price, i.vat]); });
    P.csvDownload('items.csv', rows);
  };
  App.newItem = function () { openItem(null); };
  App.editItem = function (id) { openItem(P.item(id)); };
  function openItem(it) {
    it = it || { id: '', code: '', name: '', unit: 'قطعة', price: 0, vat: P.DB.settings.vatRate || 14 };
    var body = '<div class="form-grid c2">' +
      '<div class="field span2"><label>اسم الصنف / الخدمة <span class="req">*</span></label><input id="it_name" value="' + esc(it.name) + '"></div>' +
      '<div class="field"><label>الكود (GS1)</label><input id="it_code" value="' + esc(it.code) + '" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>الوحدة</label><input id="it_unit" value="' + esc(it.unit) + '" placeholder="قطعة / كيلو / ساعة"></div>' +
      '<div class="field"><label>السعر قبل الضريبة</label><input id="it_price" type="number" step="0.01" value="' + it.price + '"></div>' +
      '<div class="field"><label>نسبة الضريبة %</label><input id="it_vat" type="number" step="0.5" value="' + it.vat + '"><span class="hint">١٤٪ للنسبة العامة — صفر للمعفى</span></div>' +
      '</div>';
    P.modal(it.id ? 'تعديل صنف' : 'صنف جديد', body,
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.saveItem(' + (it.id ? '\'' + it.id + '\'' : 'null') + ')">حفظ</button>', 'wide');
  }
  App.saveItem = function (id) {
    var g = function (k) { var el = document.getElementById(k); return el ? el.value.trim() : ''; };
    var name = g('it_name'); if (!name) return P.toast('اسم الصنف مطلوب', 'err');
    var rec = { name: name, code: g('it_code') || String(900000 + P.DB.items.length + 1), unit: g('it_unit') || 'قطعة', price: P.r2(g('it_price')), vat: Number(g('it_vat')) || 0 };
    if (id) { var it = P.item(id); for (var k in rec) it[k] = rec[k]; }
    else {
      var nid = 'I' + (P.DB.items.length + 1);
      while (P.item(nid)) nid = 'I' + (parseInt(nid.slice(1), 10) + 1);
      rec.id = nid; P.DB.items.push(rec);
    }
    P.persist(); P.closeModal(); P.render(); P.toast('تم حفظ الصنف', 'ok');
  };
  App.delItem = function (id) {
    var used = P.DB.invoices.some(function (i) { return i.items.some(function (l) { return l.itemId === id; }); });
    if (used) return P.toast('الصنف ده مستخدم في فواتير — مش هينفع يتحذف', 'err');
    P.confirmModal('حذف صنف', 'هتحذف «' + esc(P.item(id).name) + '» نهائيًا. تحب تكمل؟', function () {
      P.DB.items = P.DB.items.filter(function (i) { return i.id !== id; });
      P.persist(); P.render(); P.toast('تم الحذف', 'ok');
    });
  };
})(window.EINV);
