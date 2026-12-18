/* ===== نظام الفاتورة الإلكترونية — الإعدادات والنسخ الاحتياطي ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip;
  var App = P.App, views = P.views;

  views.settings = function () {
    var c = P.DB.company, s = P.DB.settings, e = s.eta || {};
    var lic = window.LIC ? LIC.info() : null;
    var html = P.pageHead('الإعدادات', 'بيانات المنشأة اللي بتظهر في كل فاتورة ومستند ضريبي',
      '<button class="btn btn-pri" onclick="App.saveSettings()">' + ic('check') + ' حفظ الإعدادات</button>');

    html += '<div class="card mt"><div class="card-head"><h3>بيانات التجربة</h3></div><div class="card-body" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
      '<div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. بيانات المنشأة والإعدادات بيفضلوا زي ما هما.</div>' +
      '<button class="btn btn-danger" onclick="App.confirmWipe()">🗑 حذف البيانات الوهمية</button></div></div>';

    html += '<div class="grid g-2">' +
      P.card('بيانات المنشأة',
        '<div class="card-body"><div class="form-grid c2">' +
        '<div class="field span2"><label>اسم المنشأة <span class="req">*</span></label><input id="st_name" value="' + esc(c.name) + '"></div>' +
        '<div class="field span2"><label>النشاط</label><input id="st_activity" value="' + esc(c.activity) + '"></div>' +
        '<div class="field"><label>كود النشاط الضريبي</label><input id="st_actcode" value="' + esc(c.activityCode || '') + '" style="direction:ltr;text-align:left" placeholder="4663"></div>' +
        '<div class="field"><label>رقم التسجيل الضريبي (TRN)</label><input id="st_tax" value="' + esc(c.taxId) + '" style="direction:ltr;text-align:left" placeholder="000-000-000"></div>' +
        '<div class="field"><label>السجل التجاري</label><input id="st_cr" value="' + esc(c.cr) + '" style="direction:ltr;text-align:left"></div>' +
        '<div class="field"><label>الموبايل</label><input id="st_phone" value="' + esc(c.phone) + '" style="direction:ltr;text-align:left"></div>' +
        '<div class="field"><label>الإيميل</label><input id="st_email" value="' + esc(c.email || '') + '" style="direction:ltr;text-align:left"></div>' +
        '<div class="field"><label>المحافظة</label><input id="st_gov" value="' + esc(c.gov || '') + '"></div>' +
        '<div class="field"><label>المدينة / المركز</label><input id="st_city" value="' + esc(c.city || '') + '"></div>' +
        '<div class="field span2"><label>العنوان بالتفصيل</label><input id="st_addr" value="' + esc(c.address) + '"></div>' +
        '</div></div>', '') +

      P.card('الترقيم والضريبة',
        '<div class="card-body"><div class="form-grid c2">' +
        '<div class="field"><label>نسبة الضريبة الافتراضية %</label><input id="st_vat" type="number" step="0.5" value="' + (s.vatRate || 14) + '"><span class="hint">بتتطبق على السطور الجديدة</span></div>' +
        '<div class="field"><label>بادئة رقم الفاتورة</label><input id="st_invpre" value="' + esc(s.invPrefix || 'INV') + '" style="direction:ltr;text-align:left"></div>' +
        '<div class="field"><label>بادئة إشعار الدائن</label><input id="st_cnpre" value="' + esc(s.cnPrefix || 'CN') + '" style="direction:ltr;text-align:left"></div>' +
        '<div class="field"><label>العملة</label><input value="EGP — جنيه مصري" disabled></div>' +
        '<div class="field span2"><label>ملاحظة أسفل الفاتورة</label><input id="st_footer" value="' + esc(s.footerNote || '') + '"></div>' +
        '</div><div class="notice mt">' + ic('doc') + '<div>الترقيم تسلسلي لكل سنة مالية: <span class="mono">' + esc(P.nextNo('invoice', P.nowISO())) + '</span> — الرقم بيتولد وقت الحفظ وثابت بعد كده، وده اللي منظومة الضرائب بتطلبه.</div></div></div>', '') +
      '</div>';

    html += '<div class="card mt">' + '<div class="card-head"><h3>ربط منظومة الفاتورة الإلكترونية (ETA)</h3><div class="tools">' + chip(e.clientId ? 'بيانات مسجلة' : 'ناقص', e.clientId ? 'green' : 'amber') + '</div></div>' +
      '<div class="card-body"><div class="form-grid c2">' +
      '<div class="field"><label>رقم التسجيل الضريبي للمنشأة</label><input id="st_etatrn" value="' + esc(e.trn || '') + '" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>كود النشاط</label><input id="st_etaact" value="' + esc(e.activity || '') + '" style="direction:ltr;text-align:left"></div>' +
      '<div class="field"><label>بيئة الإرسال</label><select id="st_etaenv"><option value="preprod"' + (e.env !== 'production' ? ' selected' : '') + '>اختبار (Preprod)</option><option value="production"' + (e.env === 'production' ? ' selected' : '') + '>الإنتاج</option></select></div>' +
      '<div class="field"><label>Client ID</label><input id="st_etacid" value="' + esc(e.clientId || '') + '" style="direction:ltr;text-align:left" placeholder="من بوابة مصلحة الضرائب"></div>' +
      '<div class="field span2"><label>Client Secret</label><input id="st_etasecret" type="password" value="' + esc(e.clientSecret || '') + '" style="direction:ltr;text-align:left" placeholder="سيبها فاضية لو مش عايز تخزنها هنا"></div>' +
      '</div><div class="notice warn mt">' + ic('alert') + '<div><b>الربط ده اختياري:</b> البرنامج شغال كبرنامج فواتير ومخزن عادي من غير أي تسجيل ضريبي. لو منشأتك مسجلة في المنظومة، املأ البيانات دي عشان المستند يطلع كامل. الإرسال الفعلي على المنظومة محتاج كمان شهادة التوقيع الإلكتروني (USB token) وربط API معتمد باسم المنشأة. البيانات دي بتتحفظ على جهازك انت بس — مش بتتبعت لأي سيرفر.</div></div></div></div>';

    html += '<div class="grid g-2 mt">' +
      P.card('النسخة والترخيص',
        '<div class="card-body"><div class="dl">' +
        '<dt>حالة النسخة</dt><dd>' + (lic && lic.mode === 'lic' ? (lic.perp ? 'مفعّلة — دائم' : 'مفعّلة حتى ' + LIC.dstr(lic.exp)) : 'تجريبية — باقي ' + (lic ? lic.days : 0) + ' يوم') + '</dd>' +
        '<dt>رقم الجهاز</dt><dd><span class="mono">' + (window.LIC ? LIC.deviceFp().slice(0, 12).toUpperCase().replace(/(.{4})(?=.)/g, '$1-') : '—') + '</span></dd>' +
        '<dt>التسطيب</dt><dd>' + (window.PWA ? esc(PWA.status().t) : '—') + '</dd>' +
        '</div><div class="toolbar mt">' +
        (window.PWA && PWA.available() ? '<button class="btn btn-pri" onclick="PWA.install()">' + ic('download') + ' تسطيب على الجهاز</button>' : '') +
        '<button class="btn" onclick="App.licModal()">' + ic('shield') + ' إدخال كود التفعيل</button>' +
        '<button class="btn" onclick="App.trialHelp()">' + ic('alert') + ' تفاصيل التجربة</button>' +
        '</div></div>', '') +
      P.card('النسخ الاحتياطي',
        '<div class="card-body"><div class="notice mb">' + ic('alert') + '<div>البيانات محفوظة على المتصفح على الجهاز ده. اعمل نسخة احتياطية بانتظام — لو مسحت بيانات المتصفح بتروح معاها.</div></div>' +
        '<div class="toolbar">' +
        '<button class="btn btn-pri" onclick="App.exportJSON()">' + ic('download') + ' تصدير نسخة JSON</button>' +
        '<label class="btn" style="cursor:pointer">' + ic('upload') + ' استيراد نسخة<input type="file" accept=".json" style="display:none" onchange="App.importJSON(this)"></label>' +
        '<button class="btn btn-danger" onclick="App.confirmReset()">' + ic('refresh') + ' إرجاع البيانات التجريبية</button>' +
        '</div><div class="tiny muted mt">النسخة بتشمل المنشأة والعملاء والأصناف والفواتير وإشعارات الدائن وكل الأرقام الضريبية.</div></div>', '') +
      '</div>';
    return html;
  };

  App.saveSettings = function () {
    var g = function (k) { var el = document.getElementById(k); return el ? el.value.trim() : ''; };
    var c = P.DB.company, s = P.DB.settings;
    if (!g('st_name')) return P.toast('اسم المنشأة مطلوب', 'err');
    c.name = g('st_name'); c.activity = g('st_activity'); c.activityCode = g('st_actcode');
    c.taxId = g('st_tax'); c.cr = g('st_cr'); c.phone = g('st_phone'); c.email = g('st_email');
    c.gov = g('st_gov'); c.city = g('st_city'); c.address = g('st_addr');
    s.vatRate = Number(g('st_vat')) || 14;
    s.invPrefix = g('st_invpre') || 'INV';
    s.cnPrefix = g('st_cnpre') || 'CN';
    s.footerNote = g('st_footer');
    s.eta = s.eta || {};
    s.eta.trn = g('st_etatrn'); s.eta.activity = g('st_etaact');
    s.eta.env = g('st_etaenv') || 'preprod';
    s.eta.clientId = g('st_etacid'); s.eta.clientSecret = g('st_etasecret');
    P.persist(); P.render(); P.toast('تم حفظ الإعدادات', 'ok');
  };

  App.confirmWipe = function () {
    P.confirmModal('حذف البيانات الوهمية', 'هيتم مسح كل العملاء والأصناف والفواتير نهائي. بيانات المنشأة والإعدادات بيفضلوا زي ما هما. متأكد؟', function () {
      P.wipeDemo();
    });
  };

  App.licModal = function () {
    P.modal('تفعيل النسخة',
      '<div class="field"><label>كود التفعيل</label><input id="licInput" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" style="direction:ltr;text-align:left"></div>' +
      '<div id="licMsg" class="lock-msg"></div>' +
      '<div class="notice mt">' + ic('shield') + '<div>رقم الجهاز: <b class="mono">' + (window.LIC ? LIC.deviceFp().slice(0, 12).toUpperCase().replace(/(.{4})(?=.)/g, '$1-') : '') + '</b> — ابعت الرقم ده على واتساب 0100 821 9417 وتستلم الكود.</div></div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" id="licBtn" onclick="LIC.activate()">تفعيل</button>', 'narrow');
  };
})(window.EINV);
