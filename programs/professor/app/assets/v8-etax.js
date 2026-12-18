/* ===== نظام البروفسير — الفاتورة الإلكترونية (صيغة مصلحة الضرائب المصرية) ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2;
  var App = P.App, views = P.views;

  function eta() { return P.DB.settings.eta || (P.DB.settings.eta = {}); }
  function vatRate() { return P.DB.settings.vatRate || 14; }

  /* UUID ثابت لكل مستند (مشتق من رقمه الداخلي) */
  function uuidFor(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    var hex = '';
    var x = h >>> 0;
    for (var k = 0; k < 4; k++) { x = Math.imul(x ^ (x >>> 13), 2654435761) >>> 0; hex += ('00000000' + x.toString(16)).slice(-8); }
    hex = hex.slice(0, 32);
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-4' + hex.slice(13, 16) + '-a' + hex.slice(17, 20) + '-' + hex.slice(20, 32);
  }
  function docNo(inv) {
    var year = (inv.date || '').slice(0, 4) || '2026';
    var same = P.DB.invoices.filter(function (x) { return x.type === inv.type && (x.date || '').slice(0, 4) === year; });
    same.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : (a.no < b.no ? -1 : 1); });
    var idx = same.map(function (x) { return x.id; }).indexOf(inv.id) + 1;
    return (inv.type === 'sale' ? 'INV' : 'PUR') + '-' + year + '-' + P.pad(idx, 4);
  }
  function ensureEta(inv) {
    if (!inv.uuid) inv.uuid = uuidFor('prof|' + inv.id + '|' + inv.no);
    if (!inv.docNo) inv.docNo = docNo(inv);
    if (!inv.etaStatus) inv.etaStatus = 'ready';
    return inv;
  }
  P.ensureEta = ensureEta;
  P.etaUuid = uuidFor;

  function seller() {
    var c = P.DB.company, e = eta();
    return {
      type: 'B', id: e.trn || 'PENDING_TRN', name: c.name,
      address: { country: 'EG', governate: 'القليوبية', regionCity: 'العبور', street: c.address || '', buildingNumber: '27' }
    };
  }
  function receiver(pid) {
    var p = P.byId(P.DB.customers, pid) || P.byId(P.DB.suppliers, pid) || {};
    return { type: 'B', id: p.taxId || '', name: p.name || '', address: { country: 'EG', governate: '', regionCity: p.address || '', street: '', buildingNumber: '' } };
  }

  P.etaDoc = function (inv) {
    ensureEta(inv);
    var e = eta(), rate = vatRate();
    var lines = inv.items.map(function (l) {
      var net = P.r2(l.qty * l.price), vat = P.r2(net * rate / 100);
      return {
        description: l.name, itemType: 'GS1', itemCode: l.itemId, unitType: 'EA',
        quantity: l.qty, unitValue: { currencySold: 'EGP', amountEGP: l.price },
        salesTotal: net, total: net, valueDifference: 0, totalTaxableFees: 0, netTotal: net,
        itemsDiscount: 0, discount: { rate: 0, amount: 0 },
        taxableItems: [{ taxType: 'T1', amount: vat, subType: 'V009', rate: rate }]
      };
    });
    return {
      issuer: seller(),
      receiver: receiver(inv.partyId),
      documentType: inv.type === 'sale' ? 'I' : 'P',
      documentTypeVersion: '1.0',
      dateTimeIssued: (inv.date || '') + 'T09:00:00Z',
      taxpayerActivityCode: e.activity || '4620',
      internalID: inv.no,
      invoiceLines: lines,
      totalDiscountAmount: P.r2(inv.discount || 0),
      totalSalesAmount: P.r2(inv.subtotal || inv.net),
      netAmount: P.r2(inv.net),
      taxAmount: P.r2(inv.vat),
      totalAmount: P.r2(inv.total),
      taxTotals: [{ taxType: 'T1', amount: P.r2(inv.vat) }],
      totalItemsDiscountAmount: 0,
      signatures: [{ type: 'I', value: 'PENDING_ETA_CREDENTIALS' }],
      uuid: inv.uuid,
      documentNumber: inv.docNo
    };
  };

  /* إشعار دائن من مرتجع بيع */
  function creditNoteDoc(rt) {
    var inv = P.byId(P.DB.invoices, rt.invoiceId) || {};
    var rate = vatRate();
    var lines = rt.items.map(function (l) {
      var net = P.r2(l.qty * l.price), vat = P.r2(net * rate / 100);
      return {
        description: l.name + ' (مرتجع)', itemType: 'GS1', itemCode: l.itemId, unitType: 'EA',
        quantity: l.qty, unitValue: { currencySold: 'EGP', amountEGP: l.price },
        salesTotal: net, total: net, valueDifference: 0, totalTaxableFees: 0, netTotal: net,
        itemsDiscount: 0, discount: { rate: 0, amount: 0 },
        taxableItems: [{ taxType: 'T1', amount: vat, subType: 'V009', rate: rate }]
      };
    });
    var seed = 'cn|' + rt.id + '|' + rt.no;
    return {
      issuer: seller(), receiver: receiver(rt.partyId),
      documentType: 'C', documentTypeVersion: '1.0',
      dateTimeIssued: (rt.date || '') + 'T09:00:00Z',
      taxpayerActivityCode: eta().activity || '4620',
      internalID: rt.no, invoiceLines: lines,
      totalDiscountAmount: 0, totalSalesAmount: P.r2(rt.net), netAmount: P.r2(rt.net),
      taxAmount: P.r2(rt.vat), totalAmount: P.r2(rt.total),
      taxTotals: [{ taxType: 'T1', amount: P.r2(rt.vat) }],
      totalItemsDiscountAmount: 0,
      signatures: [{ type: 'I', value: 'PENDING_ETA_CREDENTIALS' }],
      uuid: P.etaUuid(seed), documentNumber: 'CN-' + (rt.date || '').slice(0, 4) + '-' + rt.no.replace(/[^0-9]/g, '').slice(-4),
      referenceDocumentGuid: inv.uuid || ''
    };
  }
  P.etaCreditNote = creditNoteDoc;

  /* ---------- شاشة الفاتورة الإلكترونية ---------- */
  views.etax = function () {
    var e = eta();
    var ready = P.DB.invoices.filter(function (i) { return i.type === 'sale'; }).length + P.DB.returns.filter(function (r) { return r.type === 'sale'; }).length;
    var missingTrn = !e.trn;
    var html = P.pageHead('الفاتورة الإلكترونية (ETA)', 'مستندات جاهزة بصيغة مصلحة الضرائب المصرية — الإرسال الفعلي في انتظار بيانات الاعتماد',
      '<button class="btn" onclick="App.go(\'settings\')">' + ic('gear') + ' إعدادات المنشأة</button>' +
      '<button class="btn btn-pri" onclick="App.etaExportAll()">' + ic('download') + ' تصدير كل المستندات</button>');
    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'مستندات جاهزة', value: ready, icon: 'doc', sub: 'فواتير بيع + إشعارات دائن' }) +
      P.kpi({ label: 'رقم التسجيل الضريبي للمنشأة', value: e.trn ? 'مسجل' : 'ناقص', icon: 'shield', sub: e.trn ? esc(e.trn) : 'محتاج يتضاف من الإعدادات', color: e.trn ? 'k-green' : 'k-amber' }) +
      P.kpi({ label: 'بيئة الإرسال', value: (e.env === 'production' ? 'الإنتاج' : 'اختبار Preprod'), icon: 'gear', sub: 'بتتغير من الإعدادات', color: 'k-gold' }) +
      P.kpi({ label: 'حالة الربط بالمنظومة', value: e.clientId ? 'بيانات مسجلة' : 'لسه', icon: 'alert', sub: 'محتاج Client ID / Secret من المصلحة', color: e.clientId ? 'k-green' : 'k-amber' }) +
      '</div>';
    if (missingTrn || !e.clientId) {
      html += '<div class="notice mb">' + ic('shield') + '<div><b>الإرسال الرسمي لمنظومة الضرائب (ETA) محتاج تسجيل ضريبي كامل:</b> ' +
        'رقم التسجيل الضريبي للمنشأة (TRN) + بيانات الربط من بوابة المصلحة (Client ID و Client Secret) + شهادة التوقيع الإلكتروني.<br>' +
        'لحد ما التلاتة دول يكونوا متاحين، البرنامج بيجهّز مستند كل فاتورة بصيغة ETA كاملة، بيسجّل له رقم مستند متسلسل و UUID، وبيحفظه على الجهاز — وتقدر تصدّره JSON في أي وقت. ' +
        'وأول ما البيانات تبقى متاحة، المستندات المحفوظة دي هي اللي هتتبعت زي ما هي من غير ما تعيد إدخال أي فاتورة.</div></div>';
    } else {
      html += '<div class="notice ok mb">' + ic('check') + '<div><b>بيانات الاعتماد مسجلة:</b> المستندات جاهزة للإرسال على منظومة المصلحة. البرنامج بيحفظ نسخة من كل مستند على الجهاز قبل الإرسال.</div></div>';
    }
    var rows = '';
    P.DB.invoices.filter(function (i) { return i.type === 'sale'; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40).forEach(function (inv) {
      ensureEta(inv);
      rows += '<tr><td class="tnum strong">' + esc(inv.docNo) + '</td><td class="tnum hide-sm">' + esc(inv.no) + '</td><td class="nowrap">' + dAr(inv.date) + '</td>' +
        '<td>' + esc(P.partyName(inv.partyId)) + '</td><td class="t-left amt">' + fmt2(inv.total) + '</td>' +
        '<td class="tnum tiny hide-sm" style="direction:ltr">' + inv.uuid.slice(0, 13) + '…</td>' +
        '<td class="t-center">' + chip('جاهزة للإرسال', 'amber') + '</td>' +
        '<td class="t-center no-print"><button class="btn btn-sm" onclick="App.etaPreview(\'invoice\',\'' + inv.id + '\')">JSON</button> ' +
        '<button class="btn btn-sm" onclick="App.etaExport(\'invoice\',\'' + inv.id + '\')">تصدير</button></td></tr>';
    });
    P.DB.returns.filter(function (r) { return r.type === 'sale'; }).slice(0, 20).forEach(function (rt) {
      rows += '<tr><td class="tnum strong">CN-' + esc(rt.no) + '</td><td class="tnum">' + esc(rt.no) + '</td><td class="nowrap">' + dAr(rt.date) + '</td>' +
        '<td>' + esc(P.partyName(rt.partyId)) + '</td><td class="t-left amt">' + fmt2(rt.total) + '</td>' +
        '<td class="tnum tiny hide-sm" style="direction:ltr">' + P.etaUuid('cn|' + rt.id + '|' + rt.no).slice(0, 13) + '…</td>' +
        '<td class="t-center">' + chip('إشعار دائن', 'gray') + '</td>' +
        '<td class="t-center no-print"><button class="btn btn-sm" onclick="App.etaPreview(\'credit\',\'' + rt.id + '\')">JSON</button> ' +
        '<button class="btn btn-sm" onclick="App.etaExport(\'credit\',\'' + rt.id + '\')">تصدير</button></td></tr>';
    });
    html += '<div class="card"><div class="card-head"><h3>المستندات</h3><div class="tools">' + chip('صيغة ETA 1.0', 'blue') + '</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم المستند</th><th class="hide-sm">المرجع الداخلي</th><th>التاريخ</th><th>العميل</th><th class="t-left">الإجمالي</th><th class="hide-sm">UUID</th><th class="t-center">الحالة</th><th class="no-print"></th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8" class="tb-empty">مفيش فواتير بيع لسه</td></tr>') + '</tbody></table></div></div>';
    html += '<div class="notice mt">' + ic('doc') + '<div><b>اللي بيدخل في المستند:</b> بيانات البائع والمشتري بالرقم الضريبي، كود النشاط، سطور الفواتير بضريبة كل سطر، إجماليات المستند (قبل/بعد الضريبة)، توقيع إلكتروني (معلّم كـ PENDING لحد شهادة التوقيع)، ورقم مستند متسلسل + UUID. الـJSON بيطلع بنفس ترتيب حقول ETA عشان يتحمّل على المنظومة زي ما هو.</div></div>';
    return html;
  };

  function payload(kind, id) {
    if (kind === 'credit') { var rt = P.byId(P.DB.returns, id); return rt ? { documents: [creditNoteDoc(rt)] } : null; }
    var inv = P.byId(P.DB.invoices, id); return inv ? { documents: [P.etaDoc(inv)] } : null;
  }
  App.etaPreview = function (kind, id) {
    var p = payload(kind, id); if (!p) return;
    var json = JSON.stringify(p, null, 2);
    P.modal('مستند ETA — ' + esc(p.documents[0].internalID),
      '<div class="notice mb">' + ic('alert') + '<div>ده مستند الفاتورة بصيغة منظومة الضرائب. الإرسال الرسمي بيتم بعد استكمال التسجيل الضريبي وبيانات الربط — والمستند محفوظ وجاهز للتصدير في أي وقت.</div></div>' +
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

  /* ===== إقرار ضريبة القيمة المضافة بصيغة ETA =====
     بيجمع نفس مستندات الفاتورة الإلكترونية اللي في البرنامج + ملخص شهري،
     وينزّلهم ملف واحد جاهز للمراجعة والتصدير. */
  P.vatReturnDoc = function (from, to) {
    var v = P.vatReport(from, to);
    var docs = [];
    P.DB.invoices.forEach(function (inv) {
      if (inv.type !== 'sale') return;
      if (inv.date < from || inv.date > to) return;
      P.ensureEta(inv);
      docs.push(P.etaDoc(inv));
    });
    P.DB.returns.forEach(function (rt) {
      if (rt.type !== 'sale') return;
      if (rt.date < from || rt.date > to) return;
      docs.push(creditNoteDoc(rt));
    });
    return {
      returnType: 'VAT',
      returnVersion: '1.0',
      generatedAt: new Date().toISOString(),
      taxpayer: {
        name: (P.DB.company && P.DB.company.name) || '',
        trn: (eta().trn || ''),
        vatRate: vatRate()
      },
      period: { from: from, to: to },
      months: (v.rows || []).map(function (r) {
        return { month: r.key, outputVat: P.r2(r.out), inputVat: P.r2(r.in), netDue: P.r2(r.due) };
      }),
      totals: {
        outputVat: P.r2(v.totalOut), inputVat: P.r2(v.totalIn),
        netDue: P.r2(v.totalDue), paid: P.r2(v.totalPaid), remaining: P.r2(v.totalLeft),
        documents: docs.length
      },
      documents: docs
    };
  };

  App.etaVatExport = function (from, to) {
    var ret = P.vatReturnDoc(from, to);
    var blob = new Blob([JSON.stringify(ret, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'vat-return-' + (ret.period.from || '') + '_' + (ret.period.to || '') + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    P.toast('تم تصدير الإقرار — ' + ret.totals.documents + ' مستند', 'ok');
    return ret;
  };

  App.etaVatPreview = function (from, to) {
    var ret = P.vatReturnDoc(from, to);
    var months = ret.months.map(function (m) {
      return '<tr><td class="strong">' + esc(P.monthName ? P.monthName(m.month) : m.month) + '</td><td class="t-left amt">' + fmt2(m.outputVat) + '</td><td class="t-left amt">' + fmt2(m.inputVat) + '</td><td class="t-left amt strong">' + fmt2(m.netDue) + '</td></tr>';
    }).join('');
    P.modal('إقرار القيمة المضافة — صيغة ETA',
      '<div class="notice mb">' + ic('alert') + '<div>الملف ده فيه ملخص الإقرار شهري + نفس مستندات الفاتورة الإلكترونية للفترة (' + ret.totals.documents + ' مستند). الأرقام متطابقة مع شاشة الضرائب لأنها من نفس المصدر.</div></div>' +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الشهر</th><th class="t-left">ضريبة المخرجات</th><th class="t-left">ضريبة المدخلات</th><th class="t-left">الصافي</th></tr></thead><tbody>' +
      (months || '<tr><td colspan="4" class="tb-empty">مفيش حركة في الفترة</td></tr>') +
      '<tr class="rep-tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(ret.totals.outputVat) + '</td><td class="t-left amt">' + fmt2(ret.totals.inputVat) + '</td><td class="t-left amt">' + fmt2(ret.totals.netDue) + '</td></tr>' +
      '</tbody></table></div>',
      '<button class="btn" onclick="App.closeModal()">إغلاق</button><button class="btn btn-pri" onclick="App.etaVatExport(\'' + from + '\',\'' + to + '\')">' + ic('download') + ' تنزيل ملف الإقرار</button>', 'wide');
    return ret;
  };

  App.etaExportAll = function () {
    var docs = [];
    P.DB.invoices.filter(function (i) { return i.type === 'sale'; }).forEach(function (inv) { docs.push(P.etaDoc(inv)); });
    P.DB.returns.filter(function (r) { return r.type === 'sale'; }).forEach(function (rt) { docs.push(creditNoteDoc(rt)); });
    if (!docs.length) return P.toast('مفيش مستندات جاهزة للتصدير لحد دلوقتي');
    P.persist();
    var blob = new Blob([JSON.stringify({ documents: docs }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'eta-batch-' + P.nowISO() + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    P.toast('تم تصدير ' + docs.length + ' مستند', 'ok');
  };
})(window.PROF);
