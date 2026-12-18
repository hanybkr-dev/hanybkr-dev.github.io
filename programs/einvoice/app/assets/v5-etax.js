/* ===== نظام الفاتورة الإلكترونية — مستند ETA بصيغة مصلحة الضرائب المصرية ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;

  function eta() { return P.DB.settings.eta || (P.DB.settings.eta = {}); }

  function seller() {
    var c = P.DB.company, e = eta();
    return {
      type: 'B',
      id: e.trn || c.taxId || 'PENDING_TRN',
      name: c.name,
      address: {
        country: 'EG',
        governate: c.gov || '',
        regionCity: c.city || '',
        street: c.address || '',
        buildingNumber: c.building || ''
      }
    };
  }
  function receiver(partyId) {
    var p = P.cust(partyId) || {};
    return {
      type: 'B',
      id: p.taxId || '',
      name: p.name || '',
      address: { country: 'EG', governate: p.gov || '', regionCity: p.gov || '', street: p.address || '', buildingNumber: '' }
    };
  }

  function linesFor(doc) {
    var t = P.totals(doc);
    return t.lines.map(function (x) {
      return {
        description: x.l.name,
        itemType: 'GS1',
        itemCode: x.l.code || '',
        unitType: 'EA',
        quantity: Number(x.l.qty) || 0,
        unitValue: { currencySold: P.DB.company.currency || 'EGP', amountEGP: Number(x.l.price) || 0 },
        salesTotal: x.net,
        total: x.net,
        valueDifference: 0,
        totalTaxableFees: 0,
        netTotal: x.net,
        itemsDiscount: 0,
        discount: { rate: 0, amount: 0 },
        taxableItems: [{ taxType: 'T1', amount: x.vat, subType: 'V009', rate: x.rate }]
      };
    });
  }

  P.etaDoc = function (inv) {
    P.ensureEta(inv);
    var t = P.totals(inv);
    return {
      issuer: seller(),
      receiver: receiver(inv.partyId),
      documentType: 'I',
      documentTypeVersion: '1.0',
      dateTimeIssued: (inv.date || '') + 'T09:00:00Z',
      taxpayerActivityCode: eta().activity || P.DB.company.activityCode || '4620',
      internalID: inv.no,
      invoiceLines: linesFor(inv),
      totalDiscountAmount: t.disc,
      totalSalesAmount: t.sub,
      netAmount: t.net,
      taxAmount: t.vat,
      totalAmount: t.total,
      taxTotals: [{ taxType: 'T1', amount: t.vat }],
      totalItemsDiscountAmount: 0,
      signatures: [{ type: 'I', value: 'PENDING_ETA_CREDENTIALS' }],
      uuid: inv.uuid,
      documentNumber: inv.docNo || inv.no
    };
  };

  P.etaCredit = function (cr) {
    P.ensureEta(cr);
    var t = P.totals(cr);
    var src = P.byId(P.DB.invoices, cr.invoiceId);
    if (src) P.ensureEta(src);
    return {
      issuer: seller(),
      receiver: receiver(cr.partyId),
      documentType: 'C',
      documentTypeVersion: '1.0',
      dateTimeIssued: (cr.date || '') + 'T09:00:00Z',
      taxpayerActivityCode: eta().activity || P.DB.company.activityCode || '4620',
      internalID: cr.no,
      invoiceLines: linesFor(cr),
      totalDiscountAmount: 0,
      totalSalesAmount: t.sub,
      netAmount: t.net,
      taxAmount: t.vat,
      totalAmount: t.total,
      taxTotals: [{ taxType: 'T1', amount: t.vat }],
      totalItemsDiscountAmount: 0,
      signatures: [{ type: 'I', value: 'PENDING_ETA_CREDENTIALS' }],
      uuid: cr.uuid,
      documentNumber: cr.docNo || cr.no,
      referenceDocumentGuid: src ? src.uuid : ''
    };
  };

  function payload(kind, id) {
    if (kind === 'credit') { var c = P.byId(P.DB.credits, id); return c ? { documents: [P.etaCredit(c)] } : null; }
    var i = P.byId(P.DB.invoices, id); return i ? { documents: [P.etaDoc(i)] } : null;
  }

  /* ---------- الشاشة ---------- */
  views.etax = function () {
    var e = eta(), c = P.DB.company;
    var docs = P.DB.invoices.length + P.DB.credits.length;
    var missingTrn = !(e.trn || c.taxId);
    var html = P.pageHead('الفاتورة الإلكترونية (ETA)', 'مستندات جاهزة بصيغة مصلحة الضرائب المصرية — الإرسال الفعلي محتاج بيانات اعتماد المنشأة',
      '<button class="btn" onclick="App.go(\'settings\')">' + ic('gear') + ' إعدادات المنشأة</button>' +
      '<button class="btn btn-pri" onclick="App.etaExportAll()">' + ic('download') + ' تصدير كل المستندات</button>');

    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'مستندات جاهزة', value: docs, icon: 'doc', sub: 'فواتير بيع + إشعارات دائن', color: 'k-blue' }) +
      P.kpi({ label: 'رقم التسجيل الضريبي', value: (e.trn || c.taxId) ? 'مسجل' : 'ناقص', icon: 'shield', sub: P.ltr(e.trn || c.taxId || '—'), color: (e.trn || c.taxId) ? 'k-green' : 'k-red' }) +
      P.kpi({ label: 'بيئة الإرسال', value: e.env === 'production' ? 'الإنتاج' : 'اختبار Preprod', icon: 'gear', sub: 'بتتغير من الإعدادات', color: 'k-gold' }) +
      P.kpi({ label: 'الربط بالمنظومة', value: e.clientId ? 'بيانات مسجلة' : 'لسه', icon: 'alert', sub: 'Client ID / Secret من المصلحة', color: e.clientId ? 'k-green' : 'k-amber' }) +
      '</div>';

    if (missingTrn || !e.clientId) {
      html += '<div class="notice warn mb">' + ic('alert') + '<div><b>الإرسال للمنظومة اختياري:</b> البرنامج شغال كبرنامج فواتير ومخزن عادي من غير أي تسجيل ضريبي. لو منشأتك مسجلة في المنظومة، محتاج تحط (١) رقم التسجيل الضريبي للمنشأة، (٢) Client ID و Client Secret من بوابة مصلحة الضرائب، (٣) شهادة التوقيع الإلكتروني. ولو مش مسجلة، البرنامج بيجهّز المستند بصيغة ETA كاملة وبيصدّره JSON جاهز للتحميل، وبيسجل رقم مستند متسلسل و UUID لكل فاتورة.</div></div>';
    }

    var rows = '';
    P.DB.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40).forEach(function (inv) {
      P.ensureEta(inv);
      rows += '<tr><td class="tnum strong nowrap">' + esc(inv.docNo || inv.no) + '</td><td class="nowrap">' + dAr(inv.date) + '</td>' +
        '<td>' + esc(P.partyName(inv.partyId)) + '</td><td class="t-left amt">' + fmt2(P.totals(inv).total) + '</td>' +
        '<td class="tnum tiny hide-sm" style="direction:ltr">' + esc(String(inv.uuid).slice(0, 13)) + '…</td>' +
        '<td class="t-center">' + chip('فاتورة I', 'green') + '</td>' +
        '<td class="t-center no-print nowrap"><button class="btn btn-sm" onclick="App.etaPreview(\'invoice\',\'' + inv.id + '\')">JSON</button> ' +
        '<button class="btn btn-sm" onclick="App.etaExport(\'invoice\',\'' + inv.id + '\')">تصدير</button></td></tr>';
    });
    P.DB.credits.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (cr) {
      P.ensureEta(cr);
      rows += '<tr><td class="tnum strong nowrap">' + esc(cr.docNo || cr.no) + '</td><td class="nowrap">' + dAr(cr.date) + '</td>' +
        '<td>' + esc(P.partyName(cr.partyId)) + '</td><td class="t-left amt">' + fmt2(P.totals(cr).total) + '</td>' +
        '<td class="tnum tiny hide-sm" style="direction:ltr">' + esc(String(cr.uuid).slice(0, 13)) + '…</td>' +
        '<td class="t-center">' + chip('إشعار دائن C', 'amber') + '</td>' +
        '<td class="t-center no-print nowrap"><button class="btn btn-sm" onclick="App.etaPreview(\'credit\',\'' + cr.id + '\')">JSON</button> ' +
        '<button class="btn btn-sm" onclick="App.etaExport(\'credit\',\'' + cr.id + '\')">تصدير</button></td></tr>';
    });

    html += '<div class="card"><div class="card-head"><h3>المستندات</h3><div class="tools">' + chip('صيغة ETA 1.0', 'blue') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم المستند</th><th>التاريخ</th><th>العميل</th><th class="t-left">الإجمالي</th><th class="hide-sm">UUID</th><th class="t-center">النوع</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش مستندات لسه</td></tr>') + '</tbody></table></div></div>';

    html += '<div class="card mt"><div class="card-head"><h3>اللي بيدخل في المستند</h3></div><div class="card-body">' +
      '<div class="dl"><dt>البائع</dt><dd>اسم المنشأة + رقم التسجيل الضريبي + العنوان + كود النشاط</dd>' +
      '<dt>المشتري</dt><dd>اسم العميل + رقمه الضريبي (لو مسجل) + عنوانه</dd>' +
      '<dt>السطور</dt><dd>كل سطر: كود الصنف، الوصف، الكمية، سعر الوحدة، الصافي، والضريبة بنسبتها على نفس السطر</dd>' +
      '<dt>الإجماليات</dt><dd>قبل الخصم، الخصم، الصافي، الضريبة، الإجمالي</dd>' +
      '<dt>التوقيع</dt><dd>معلّم <span class="mono">PENDING_ETA_CREDENTIALS</span> لحد ما شهادة التوقيع الإلكتروني تتضاف</dd>' +
      '<dt>الترقيم</dt><dd>رقم مستند متسلسل لكل سنة (INV-2026-0001) + UUID ثابت لكل مستند</dd></div>' +
      '<div class="notice mt">' + ic('doc') + '<div>الـ JSON بيطلع بنفس ترتيب حقول ETA عشان يتحمّل على المنظومة زي ما هو من غير تعديل. الملف بيتنزّل على جهازك — البرنامج مش بيبعت حاجة للسيرفر من نفسه.</div></div>' +
      '</div></div>';
    return html;
  };

  App.etaPreview = function (kind, id) {
    var p = payload(kind, id); if (!p) return;
    var json = JSON.stringify(p, null, 2);
    P.modal('مستند ETA — ' + esc(p.documents[0].internalID),
      '<div class="notice mb">' + ic('alert') + '<div>ده المستند اللي هيتحمّل على منظومة المصلحة. الإرسال الفعلي محتاج بيانات الاعتماد.</div></div>' +
      '<pre style="direction:ltr;text-align:left;background:#0f172a;color:#e2e8f0;padding:12px;border-radius:10px;overflow:auto;max-height:52vh;font-size:11.5px">' + esc(json) + '</pre>',
      '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn btn-pri" onclick="App.etaExport(\'' + kind + '\',\'' + id + '\')">' + ic('download') + ' تنزيل JSON</button>', 'wide');
  };

  App.etaExport = function (kind, id) {
    var p = payload(kind, id); if (!p) return;
    var d = p.documents[0];
    var blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'eta-' + (d.documentNumber || d.internalID) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    P.toast('تم تنزيل مستند ETA', 'ok');
  };

  App.etaExportAll = function () {
    var docs = [];
    P.DB.invoices.forEach(function (inv) { docs.push(P.etaDoc(inv)); });
    P.DB.credits.forEach(function (cr) { docs.push(P.etaCredit(cr)); });
    if (!docs.length) return P.toast('مفيش مستندات للتصدير', 'err');
    P.persist();
    var blob = new Blob([JSON.stringify({ documents: docs }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'eta-batch-' + P.nowISO() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    P.toast('تم تصدير ' + docs.length + ' مستند', 'ok');
  };
})(window.EINV);
