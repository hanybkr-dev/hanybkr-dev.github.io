/* ============================================================
   app.js — الراوتر والأحداث والنماذج
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
(function () {
  'use strict';
  var L = Logic, S = Store, U = UI, V = Views;

  var TABS = [
    { route: 'home', label: 'الرئيسية', icon: 'home' },
    { route: 'contracts', label: 'العقود', icon: 'doc' },
    { route: 'customers', label: 'العملاء', icon: 'users' },
    { route: 'devices', label: 'الأجهزة', icon: 'box' },
    { route: 'collect', label: 'التحصيل', icon: 'cash' },
    { route: 'overdue', label: 'المتأخرات', icon: 'alert', badge: true },
    { route: 'reports', label: 'التقارير', icon: 'chart' },
    { route: 'lock', label: 'القفل', icon: 'lock' },
    { route: 'guide', label: 'الدليل', icon: 'doc' },
    { route: 'settings', label: 'الإعدادات', icon: 'gear' }
  ];

  /* ---------------- الراوتر ---------------- */
  function parseHash() {
    var raw = (location.hash || '#/home').replace(/^#\/?/, '');
    var parts = raw.split('/');
    return { name: parts[0] || 'home', params: { id: parts[1] || '', filter: parts[1] || '', month: parts[1] || '' } };
  }

  function go(route) { location.hash = '#/' + route; }

  function renderTabs(active) {
    var overdueCount = S.contracts().filter(function (c) {
      return c.status !== 'cancelled' && S.totalsOf(c).statusKey === 'late';
    }).length;
    document.getElementById('tabs').innerHTML = TABS.map(function (t) {
      var on = active === t.route || (t.route === 'contracts' && active === 'contract') ||
        (t.route === 'customers' && active === 'customer');
      return '<button class="tab ' + (on ? 'on' : '') + '" data-action="go" data-route="' + t.route + '">' +
        U.icon(t.icon, 16) + '<span>' + t.label + '</span>' + (t.badge && overdueCount ? '<span class="n">' + overdueCount + '</span>' : '') + '</button>';
    }).join('');
  }

  function render() {
    var r = parseHash();
    var view = document.getElementById('view');
    var html = '';
    switch (r.name) {
      case 'home': html = V.home(); break;
      case 'contracts': html = V.contracts(r.params); break;
      case 'contract': html = V.contractDetail({ id: r.params.id }); break;
      case 'customers': html = V.customers(); break;
      case 'customer': html = V.customerDetail({ id: r.params.id }); break;
      case 'devices': html = V.devices(); break;
      case 'collect': html = V.collect(); break;
      case 'overdue': html = V.overdue(); break;
      case 'reports': html = V.reports({ month: r.params.month }); break;
      case 'lock': html = V.lock(); break;
      case 'guide': html = V.guide(r.params); break;
      case 'settings': html = V.settings(); break;
      default: html = V.home();
    }
    var SEC = { home: 'start', contracts: 'contract', contract: 'contract', customers: 'customers', customer: 'customers',
      devices: 'devices', collect: 'collect', overdue: 'overdue', reports: 'reports', lock: 'lock', settings: 'setup' }[r.name];
    if (SEC) {
      html = '<div class="btn-row" style="margin-bottom:8px"><a class="btn sm ghost" href="#/guide?sec=' + SEC + '">؟ شرح الشاشة</a></div>' + html;
    }
    view.innerHTML = html;
    renderTabs(r.name);
    updateShopLine();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function updateShopLine() {
    var st = S.state();
    var el = document.getElementById('shopLine');
    if (!el) return;
    el.textContent = st.shop.name
      ? st.shop.name + (st.shop.phone ? ' · ' + st.shop.phone : '')
      : 'إعداد وبرمجة م. هاني بكر';
    document.title = (st.shop.name ? st.shop.name + ' — ' : '') + 'نظام تقسيط الموبايلات';
  }

  function applyTheme() {
    var theme = S.state().settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('themeBtn');
    if (btn) btn.innerHTML = U.icon(theme === 'dark' ? 'sun' : 'moon', 18);
  }

  /* ---------------- نماذج ---------------- */
  function customerModal(id) {
    var c = id ? S.customer(id) : null;
    var body = '<form data-form="customer" data-id="' + U.attr(id || '') + '" class="form-grid two">' +
      U.field({ name: 'name', label: 'الاسم بالكامل *', value: c ? c.name : '', required: true, wide: true }) +
      U.field({ name: 'phone', label: 'الموبايل *', value: c ? c.phone : '', inputmode: 'tel', required: true, placeholder: '01xxxxxxxxx' }) +
      U.field({ name: 'phone2', label: 'موبايل تاني', value: c ? c.phone2 : '', inputmode: 'tel' }) +
      U.field({ name: 'nid', label: 'الرقم القومي (14 رقم)', value: c ? c.nid : '', inputmode: 'numeric', help: 'بيتأكد من تاريخ الميلاد والمحافظة' }) +
      U.field({ name: 'job', label: 'الوظيفة', value: c ? c.job : '' }) +
      U.field({ name: 'address', label: 'العنوان', value: c ? c.address : '', wide: true }) +
      U.field({ name: 'notes', label: 'ملاحظات', type: 'textarea', value: c ? c.notes : '', wide: true }) +
      '<div style="grid-column:1/-1" class="btn-row">' +
        (c ? '<button type="button" class="btn ghost" data-action="delete-customer" data-id="' + c.id + '" style="color:var(--danger)">حذف</button>' : '') +
        '<button type="submit" class="btn">حفظ</button>' +
      '</div></form>';
    U.openModal({ title: c ? 'تعديل عميل' : 'عميل جديد', body: body, footer: false });
  }

  function deviceModal(id) {
    var d = id ? S.device(id) : null;
    var brands = ['سامسونج', 'شاومي', 'أوبو', 'ريلمي', 'إنفينكس', 'تكنو', 'فيفو', 'هونر', 'آيفون', 'نوكيا', 'أخرى'];
    var body = '<form data-form="device" data-id="' + U.attr(id || '') + '" class="form-grid two">' +
      U.field({ name: 'brand', label: 'الماركة', type: 'select', value: d ? d.brand : 'سامسونج', options: brands }) +
      U.field({ name: 'model', label: 'الموديل *', value: d ? d.model : '', required: true, placeholder: 'Galaxy A15' }) +
      U.field({ name: 'storage', label: 'الذاكرة', value: d ? d.storage : '', placeholder: '128 جيجا' }) +
      U.field({ name: 'color', label: 'اللون', value: d ? d.color : '' }) +
      U.field({ name: 'imei', label: 'IMEI (15 رقم)', value: d ? d.imei : '', inputmode: 'numeric', help: 'بيتأكد من الرقم' }) +
      U.field({ name: 'serial', label: 'السيريال', value: d ? d.serial : '' }) +
      U.field({ name: 'cost', label: 'تكلفة الجهاز (عليك) *', type: 'number', value: d ? d.cost : '', inputmode: 'decimal', required: true }) +
      U.field({ name: 'cashPrice', label: 'سعر البيع نقدي', type: 'number', value: d ? d.cashPrice : '', inputmode: 'decimal' }) +
      U.field({ name: 'supplier', label: 'المورد', value: d ? d.supplier : '' }) +
      U.field({ name: 'status', label: 'الحالة', type: 'select', value: d ? d.status : 'stock', options: [{ value: 'stock', label: 'في المخزن' }, { value: 'sold', label: 'مبيع بعقد' }] }) +
      U.field({ name: 'notes', label: 'ملاحظات', type: 'textarea', value: d ? d.notes : '', wide: true }) +
      '<div style="grid-column:1/-1" class="btn-row">' +
        (d ? '<button type="button" class="btn ghost" data-action="delete-device" data-id="' + d.id + '" style="color:var(--danger)">حذف</button>' : '') +
        '<button type="submit" class="btn">حفظ</button>' +
      '</div></form>';
    U.openModal({ title: d ? 'تعديل جهاز' : 'جهاز جديد', body: body, footer: false });
  }

  function contractModal(id, presets) {
    var c = id ? S.contract(id) : null;
    var presetCustomer = presets && presets.customerId;
    var customers = S.customers();
    var stock = S.devices().filter(function (d) { return d.status !== 'sold' || (c && d.id === c.deviceId); });
    var defGrace = S.state().settings.graceDays || 3;
    var defMonths = S.state().settings.defaultMonths || 12;

    if (!customers.length) {
      U.toast('ضيف عميل الأول', 'warn');
      customerModal();
      return;
    }
    if (!stock.length) {
      U.toast('مفيش أجهزة متاحة — ضيف الجهاز الأول', 'warn');
      deviceModal();
      return;
    }

    var cusOpts = customers.map(function (x) { return { value: x.id, label: x.name + ' — ' + (x.phone || 'بدون رقم') }; });
    var devOpts = stock.map(function (x) {
      return { value: x.id, label: S.deviceLabel(x) + (x.imei ? ' — ' + x.imei : '') };
    });

    var body = '<form data-form="contract" data-id="' + U.attr(id || '') + '" class="form-grid two">' +
      U.field({ name: 'customerId', label: 'العميل *', type: 'select', value: c ? c.customerId : (presetCustomer || customers[0].id), options: cusOpts, wide: true }) +
      U.field({ name: 'deviceId', label: 'الجهاز *', type: 'select', value: c ? c.deviceId : stock[0].id, options: devOpts, wide: true }) +
      U.field({ name: 'cashPrice', label: 'سعر الجهاز نقدي', type: 'number', value: c ? c.cashPrice : '', inputmode: 'decimal' }) +
      U.field({ name: 'total', label: 'إجمالي التقسيط *', type: 'number', value: c ? c.total : '', inputmode: 'decimal', required: true }) +
      U.field({ name: 'down', label: 'المقدم *', type: 'number', value: c ? c.down : 0, inputmode: 'decimal' }) +
      U.field({ name: 'months', label: 'عدد الشهور *', type: 'number', value: c ? c.months : defMonths, min: 1, max: 60, inputmode: 'numeric' }) +
      U.field({ name: 'firstDue', label: 'تاريخ أول قسط *', type: 'date', value: c ? c.firstDue : L.addMonthsISO(L.todayISO(), 1) }) +
      U.field({ name: 'graceDays', label: 'أيام السماح بعد الاستحقاق', type: 'number', value: c ? c.graceDays : defGrace, min: 0, max: 30 }) +
      U.field({ name: 'deviceSecret', label: 'سر جهاز القفل', value: c ? c.deviceSecret : L.randomSecret(10), help: 'بيتكتب في تطبيق القفل — متغيّرهوش بعد كده' }) +
      U.field({ name: 'notes', label: 'ملاحظات', value: c ? c.notes : '', wide: true }) +
      '<div style="grid-column:1/-1"><div class="note" id="conPreview">…</div></div>' +
      '<div style="grid-column:1/-1" class="btn-row"><button type="submit" class="btn">' + (c ? 'حفظ التعديلات' : 'إنشاء العقد') + '</button></div>' +
      '</form>';

    U.openModal({
      title: c ? 'تعديل عقد ' + c.code : 'عقد تقسيط جديد',
      body: body,
      footer: false,
      onMount: function (root) {
        var form = root.querySelector('form');
        function refresh() {
          var d = U.formData(form);
          var total = L.num(d.total), down = L.num(d.down), months = Math.max(1, L.round2(L.num(d.months, 1)));
          var fin = Math.max(0, total - down);
          var monthly = months ? fin / months : 0;
          var dv = S.device(d.deviceId);
          var profit = total - (dv ? L.num(dv.cost) : 0);
          var prev = form.querySelector('#conPreview');
          prev.innerHTML = total <= 0
            ? 'اكتب إجمالي التقسيط عشان تشوف الحساب.'
            : 'الممول: <b>' + L.money(fin) + '</b> ' + S.state().shop.currency +
              ' · القسط الشهري: <b>' + L.money(monthly) + '</b>' +
              ' · الربح المتوقع: <b>' + L.money(profit) + '</b>' +
              (down >= total ? ' <span style="color:var(--danger)">— المقدم أكبر من الإجمالي!</span>' : '');
        }
        form.addEventListener('input', refresh);
        form.addEventListener('change', function (e) {
          if (e.target.name === 'deviceId') {
            var dv = S.device(e.target.value);
            var cp = form.querySelector('[name="cashPrice"]');
            if (dv && cp && !cp.value) cp.value = dv.cashPrice || '';
            if (dv && !form.querySelector('[name="total"]').value) {
              var cash = L.num(dv.cashPrice || dv.cost);
              form.querySelector('[name="total"]').value = Math.round(cash * 1.18 / 10) * 10;
            }
          }
          refresh();
        });
        refresh();
      }
    });
  }

  function paymentModal(contractId, presetAmount) {
    var c = S.contract(contractId);
    if (!c) return;
    var t = S.totalsOf(c);
    if (t.outstanding <= 0) { U.toast('العقد خلص خلاص', 'ok'); return; }
    var def = presetAmount != null ? L.num(presetAmount) : (t.next ? t.next.remaining : t.outstanding);
    var body = '<form data-form="payment" data-id="' + c.id + '" class="form-grid two">' +
      '<div style="grid-column:1/-1" class="note">' + U.esc(H2.custName(c.customerId)) + ' · ' + U.esc(H2.devName(c.deviceId)) +
        '<br>المتبقي قبل الدفعة: <b>' + L.money(t.outstanding) + ' ' + cur() + '</b>' +
        (t.next ? ' · القسط الجاي: ' + L.money(t.next.remaining) + ' في ' + L.fmtShort(t.next.due) : '') + '</div>' +
      U.field({ name: 'amount', label: 'المبلغ المدفوع *', type: 'number', value: L.round2(def), inputmode: 'decimal', required: true }) +
      U.field({ name: 'date', label: 'التاريخ *', type: 'date', value: L.todayISO() }) +
      U.field({ name: 'method', label: 'طريقة الدفع', type: 'select', value: 'كاش', options: ['كاش', 'فودافون كاش', 'انستاباي', 'تحويل بنكي', 'محفظة إلكترونية'] }) +
      U.field({ name: 'note', label: 'ملاحظة', value: '' }) +
      '<div style="grid-column:1/-1" class="btn-row"><button type="submit" class="btn ok">تسجيل الدفعة</button></div>' +
      '</form>';
    U.openModal({ title: 'تحصيل دفعة — ' + c.code, body: body, footer: false });
  }

  var H2 = V._helpers;

  /* ---------------- إيصالات وكشوف ---------------- */
  function receiptHTML(p) {
    var st = S.state(), c = S.contract(p.contractId);
    var cu = c ? S.customer(c.customerId) : null;
    var dv = c ? S.device(c.deviceId) : null;
    var t = c ? S.totalsOf(c) : null;
    return '<div class="receipt"><div class="r-head"><h2>' + U.esc(st.shop.name || 'محل الموبايلات') + '</h2>' +
      '<div>' + U.esc(st.shop.address || '') + (st.shop.phone ? ' — ت: ' + U.esc(st.shop.phone) : '') + '</div>' +
      '<div style="font-weight:800;margin-top:6px">إيصال استلام نقدية</div></div>' +
      '<table><tbody>' +
        '<tr><th>رقم الإيصال</th><td>' + U.esc(p.receiptNo) + '</td><th>التاريخ</th><td>' + L.fmtShort(p.date) + '</td></tr>' +
        '<tr><th>العميل</th><td colspan="3">' + U.esc(cu ? cu.name : '—') + (cu && cu.phone ? ' — ' + U.esc(cu.phone) : '') + '</td></tr>' +
        '<tr><th>الجهاز</th><td colspan="3">' + U.esc(dv ? S.deviceLabel(dv) : '—') + (dv && dv.imei ? ' — IMEI: ' + U.esc(dv.imei) : '') + '</td></tr>' +
        '<tr><th>عقد رقم</th><td>' + U.esc(c ? c.code : '—') + '</td><th>طريقة الدفع</th><td>' + U.esc(p.method) + '</td></tr>' +
      '</tbody></table>' +
      '<div class="tot"><span>المبلغ المدفوع</span><span>' + L.money(p.amount) + ' ' + U.esc(st.shop.currency || 'ج.م') + '</span></div>' +
      (t ? '<div class="tot" style="font-size:13px;font-weight:600"><span>المتبقي بعد الدفعة</span><span>' + L.money(t.outstanding) + ' ' + U.esc(st.shop.currency || 'ج.م') + '</span></div>' : '') +
      (p.note ? '<div style="margin-top:6px;font-size:12px">ملاحظة: ' + U.esc(p.note) + '</div>' : '') +
      '<div class="sign"><span>توقيع المستلم: ....................</span><span>الختم</span></div>' +
      '<div style="text-align:center;margin-top:18px;font-size:11px">إعداد وبرمجة هاني بكر — 01008219417</div></div>';
  }

  function statementHTML(contractId) {
    var st = S.state(), c = S.contract(contractId), cu = S.customer(c.customerId);
    var t = S.totalsOf(c), pays = S.paymentsOf(c.id);
    var rows = t.schedule.map(function (i) {
      return '<tr><td>' + i.no + '</td><td>' + L.fmtShort(i.due) + '</td><td>' + L.money(i.amount) + '</td>' +
        '<td>' + L.money(i.applied) + '</td><td>' + L.money(i.remaining) + '</td><td>' +
        (i.status === 'paid' ? 'مدفوع' : i.status === 'late' ? 'متأخر ' + i.daysLate + ' يوم' : i.status === 'due' ? 'مستحق' : 'لم يحن') + '</td></tr>';
    }).join('');
    var payRows = pays.map(function (p) {
      return '<tr><td>' + L.fmtShort(p.date) + '</td><td>' + U.esc(p.receiptNo) + '</td><td>' + U.esc(p.method) + '</td><td>' + L.money(p.amount) + '</td></tr>';
    }).join('');
    return '<div class="receipt"><div class="r-head"><h2>' + U.esc(st.shop.name || 'محل الموبايلات') + '</h2>' +
      '<div>كشف حساب — عقد ' + U.esc(c.code) + ' — ' + L.fmtShort(L.todayISO()) + '</div></div>' +
      '<table><tbody>' +
        '<tr><th>العميل</th><td>' + U.esc(cu ? cu.name : '—') + '</td><th>الموبايل</th><td>' + U.esc(cu ? cu.phone : '—') + '</td></tr>' +
        '<tr><th>الجهاز</th><td colspan="3">' + U.esc(H2.devName(c.deviceId)) + '</td></tr>' +
        '<tr><th>إجمالي التقسيط</th><td>' + L.money(c.total) + '</td><th>المقدم</th><td>' + L.money(c.down) + '</td></tr>' +
        '<tr><th>المسدد</th><td>' + L.money(t.paid) + '</td><th>المتبقي</th><td><b>' + L.money(t.outstanding) + '</b></td></tr>' +
      '</tbody></table>' +
      '<h3 style="font-size:14px;margin:12px 0 6px">جدول الأقساط</h3>' +
      '<table><thead><tr><th>#</th><th>الاستحقاق</th><th>القسط</th><th>مدفوع</th><th>متبقي</th><th>الحالة</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<h3 style="font-size:14px;margin:12px 0 6px">المدفوعات</h3>' +
      (payRows ? '<table><thead><tr><th>التاريخ</th><th>الإيصال</th><th>الطريقة</th><th>المبلغ</th></tr></thead><tbody>' + payRows + '</tbody></table>' : '<div style="font-size:12px">لا توجد مدفوعات.</div>') +
      '<div class="sign"><span>توقيع المحل</span><span>توقيع العميل</span></div>' +
      '<div style="text-align:center;margin-top:16px;font-size:11px">إعداد وبرمجة هاني بكر — 01008219417</div></div>';
  }

  function contractPrintHTML(contractId) {
    var st = S.state(), c = S.contract(contractId), cu = S.customer(c.customerId), dv = S.device(c.deviceId);
    var t = S.totalsOf(c);
    var rows = t.schedule.map(function (i) {
      return '<tr><td>' + i.no + '</td><td>' + L.fmtShort(i.due) + '</td><td>' + L.money(i.amount) + '</td></tr>';
    }).join('');
    return '<div class="receipt"><div class="r-head"><h2>عقد بيع بالتقسيط</h2><div>رقم ' + U.esc(c.code) + ' — تاريخ ' + L.fmtShort(c.createdAt) + '</div></div>' +
      '<p style="font-size:13px;line-height:1.9">تم الاتفاق بين <b>' + U.esc(st.shop.name || 'المحل') + '</b> (الطرف الأول — البائع) وعنوانه ' + U.esc(st.shop.address || '—') +
      ' وبين <b>' + U.esc(cu ? cu.name : '—') + '</b> (الطرف الثاني — المشتري) حامل الرقم القومي <b>' + U.esc(cu ? cu.nid || '—' : '—') + '</b> ' +
      'والموبايل ' + U.esc(cu ? cu.phone || '—' : '—') + ' على ما يلي:</p>' +
      '<table><tbody>' +
        '<tr><th>الجهاز</th><td>' + U.esc(dv ? S.deviceLabel(dv) : '—') + '</td></tr>' +
        '<tr><th>IMEI</th><td>' + U.esc(dv ? dv.imei || '—' : '—') + '</td></tr>' +
        '<tr><th>سعر البيع نقدي</th><td>' + L.money(c.cashPrice || 0) + ' ج.م</td></tr>' +
        '<tr><th>إجمالي التقسيط</th><td>' + L.money(c.total) + ' ج.م</td></tr>' +
        '<tr><th>المقدم المدفوع</th><td>' + L.money(c.down) + ' ج.م</td></tr>' +
        '<tr><th>عدد الأقساط</th><td>' + c.months + ' قسط × ' + L.money(t.schedule[0] ? t.schedule[0].amount : 0) + ' ج.م تقريباً</td></tr>' +
      '</tbody></table>' +
      '<h3 style="font-size:13px;margin:10px 0 5px">جدول الأقساط</h3>' +
      '<table><thead><tr><th>القسط</th><th>تاريخ الاستحقاق</th><th>المبلغ</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="font-size:12px;line-height:1.9;margin-top:10px">' +
        '<b>الشروط:</b><br>' +
        '1) يلتزم المشتري بسداد كل قسط في تاريخ استحقاقه، ويُمنح مهلة ' + (c.graceDays || 0) + ' يوم بعد الاستحقاق.<br>' +
        '2) في حالة التأخر عن المهلة يحق للبائع تعطيل استخدام الجهاز عن طريق تطبيق حماية مثبّت على الجهاز، مع إبلاغ المشتري قبل التعطيل، ويُعاد تشغيله فوراً بعد السداد.<br>' +
        '3) الجهاز يظل ملكاً للبائع حتى سداد كامل الأقساط، وتنتقل الملكية للمشتري بعد آخر قسط.<br>' +
        '4) لا يحق للمشتري بيع الجهاز أو التصرف فيه قبل سداد كامل الثمن.<br>' +
        '5) المشتري على علم بوجود تطبيق الحماية على الجهاز وموافق على تشغيله وفق الشروط.<br>' +
        '6) أي نزاع يُحل ودياً، وإلا فالمحكمة المختصة.<br>' +
      '</div>' +
      '<div class="sign"><span>توقيع البائع</span><span>توقيع المشتري</span></div>' +
      '<div style="text-align:center;margin-top:16px;font-size:11px">إعداد وبرمجة هاني بكر — 01008219417</div></div>';
  }

  /* ---------------- الإجراءات ---------------- */
  function handleAction(action, el) {
    var id = el.getAttribute('data-id');
    switch (action) {
      case 'go': go(el.getAttribute('data-route')); break;
      case 'close-modal': U.closeModal(); break;
      case 'lic-open': Lic.openActivate(); break;
      case 'lic-activate':
        Lic.doActivate(document.getElementById('licIn') ? 'licIn' : 'licLockIn',
          document.getElementById('licMsg') ? 'licMsg' : 'licLockMsg', el);
        break;
      case 'toggle-theme':
        S.setSettings({ theme: S.state().settings.theme === 'dark' ? 'light' : 'dark' });
        applyTheme(); render(); break;
      case 'new-customer': customerModal(); break;
      case 'edit-customer': customerModal(id); break;
      case 'new-device': deviceModal(); break;
      case 'edit-device': deviceModal(id); break;
      case 'new-contract': contractModal(null, { customerId: el.getAttribute('data-customer') }); break;
      case 'edit-contract': contractModal(id); break;
      case 'pay': paymentModal(id, el.getAttribute('data-amount')); break;
      case 'receipt': {
        var p = S.payment(id);
        if (!p) return;
        U.openModal({
          title: 'إيصال ' + p.receiptNo,
          body: '<div class="note">راجع الإيصال، وبعدين اطبعه أو ابعت صورة للعميل.</div>',
          footer: '<button class="btn ghost" data-action="close-modal">إغلاق</button>' +
            '<button class="btn" data-action="print-receipt" data-id="' + p.id + '">' + U.icon('print',17) + ' طباعة</button>' +
            '<button class="btn ok" data-action="wa-receipt" data-id="' + p.id + '">واتساب</button>'
        });
        break;
      }
      case 'print-receipt': { var pp = S.payment(id); if (pp) U.print(receiptHTML(pp)); break; }
      case 'wa-receipt': {
        var p2 = S.payment(id), c2 = p2 && S.contract(p2.contractId);
        var cu2 = c2 && S.customer(c2.customerId);
        if (!cu2 || !cu2.phone) { U.toast('مفيش رقم للعميل', 'warn'); return; }
        var t2 = S.totalsOf(c2);
        var txt = 'تم استلام ' + L.money(p2.amount) + ' ' + cur() + ' من قسط جهاز ' + H2.devName(c2.deviceId) +
          '.\nالمتبقي: ' + L.money(t2.outstanding) + ' ' + cur() + '.\nإيصال رقم ' + p2.receiptNo + '.\n' +
          (S.state().shop.name || '');
        window.open(L.waLink(cu2.phone, txt), '_blank');
        break;
      }
      case 'print-statement': U.print(statementHTML(id)); break;
      case 'print-contract': U.print(contractPrintHTML(id)); break;
      case 'copy-code': U.copy(el.getAttribute('data-code')); break;
      case 'call': location.href = 'tel:' + el.getAttribute('data-phone'); break;
      case 'lock-state': {
        var c3 = S.contract(id);
        if (!c3) return;
        S.saveContract({ id: id, lockState: el.getAttribute('data-state'), lockAt: new Date().toISOString() });
        U.toast('اتسجل حالة القفل', 'ok'); render(); break;
      }
      case 'cancel-contract': {
        var c4 = S.contract(id);
        U.confirm({
          title: 'إلغاء العقد',
          message: 'متأكد إنك عايز تلغي عقد ' + (c4 ? c4.code : '') + '؟',
          detail: 'الجهاز هيرجع للمخزن، والدفعات اللي اتسجلت هتفضل في السجل.',
          danger: true, okText: 'إلغاء العقد'
        }).then(function (ok) {
          if (!ok) return;
          S.cancelContract(id); U.toast('العقد اتلغى', 'ok'); render();
        });
        break;
      }
      case 'delete-customer': {
        var cusId = id;
        U.confirm({ title: 'حذف عميل', message: 'حذف العميل نهائي؟', danger: true, okText: 'حذف' }).then(function (ok) {
          if (!ok) return;
          if (S.deleteCustomer(cusId)) { U.closeModal(); U.toast('اتحذف', 'ok'); render(); }
          else U.toast('مش هينفع تحذف عميل عليه عقود', 'bad');
        });
        break;
      }
      case 'delete-device': {
        var devId = id;
        U.confirm({ title: 'حذف جهاز', message: 'حذف الجهاز نهائي؟', danger: true, okText: 'حذف' }).then(function (ok) {
          if (!ok) return;
          if (S.deleteDevice(devId)) { U.closeModal(); U.toast('اتحذف', 'ok'); render(); }
          else U.toast('مش هينفع تحذف جهاز عليه عقد', 'bad');
        });
        break;
      }
      case 'copy-reminders': {
        var texts = [];
        S.contracts().forEach(function (c) {
          var t = S.totalsOf(c);
          if (t.statusKey !== 'late') return;
          var cu = S.customer(c.customerId);
          var late = t.schedule.filter(function (x) { return x.status === 'late'; })[0];
          texts.push('— ' + (cu ? cu.name : '') + ' (' + (cu ? cu.phone : '') + ')\n' + L.reminderText({
            kind: 'late', shopName: H2.shopName(), shopPhone: S.state().shop.phone,
            customerName: cu ? cu.name : '', deviceName: H2.devName(c.deviceId),
            daysLate: t.maxDaysLate, amount: t.overdueAmount, due: late.due, outstanding: t.outstanding
          }));
        });
        if (!texts.length) { U.toast('مفيش متأخرات', 'ok'); return; }
        U.copy(texts.join('\n\n'));
        break;
      }
      case 'seed-demo': {
        U.confirm({ title: 'بيانات تجريبية', message: 'هيتم استبدال كل البيانات الحالية ببيانات تجريبية. متأكد؟', danger: true, okText: 'تحميل' })
          .then(function (ok) { if (!ok) return; S.seedDemo(); U.toast('اتحمّلت بيانات تجريبية', 'ok'); go('home'); render(); });
        break;
      }
      case 'wipe': {
        U.confirm({ title: 'مسح كل البيانات', message: 'هيتم مسح كل العملاء والعقود والدفعات نهائياً. متأكد؟', danger: true, okText: 'امسح' })
          .then(function (ok) { if (!ok) return; S.wipe(); U.toast('اتمسح', 'ok'); go('home'); render(); });
        break;
      }
      case 'export-json': {
        U.download('installments-backup-' + L.todayISO() + '.json', S.exportJSON(), 'application/json');
        U.toast('اتنزلت النسخة الاحتياطية', 'ok');
        break;
      }
      case 'import-json': {
        U.pickFile('.json').then(function (file) {
          if (!file) return;
          U.confirm({ title: 'استرجاع نسخة', message: 'هيتم استبدال البيانات الحالية بالنسخة: ' + file.name, danger: true, okText: 'استرجاع' })
            .then(function (ok) {
              if (!ok) return;
              try { S.importJSON(file.text); U.toast('اتسترجعت', 'ok'); go('home'); render(); }
              catch (e) { U.toast('الملف مش صالح: ' + e.message, 'bad'); }
            });
        });
        break;
      }
      case 'export-csv': {
        var kind = el.getAttribute('data-kind');
        var month = el.getAttribute('data-month') || L.monthKey(L.todayISO());
        if (kind === 'collections') {
          var rows = [['التاريخ', 'الإيصال', 'العميل', 'الجهاز', 'الطريقة', 'المبلغ']];
          S.payments().forEach(function (p) {
            if (L.monthKey(p.date) !== month) return;
            var c = S.contract(p.contractId);
            rows.push([p.date, p.receiptNo, c ? H2.custName(c.customerId) : '', c ? H2.devName(c.deviceId) : '', p.method, p.amount]);
          });
          U.download('collections-' + month + '.csv', L.toCSV(rows), 'text/csv');
        } else {
          var rows2 = [['العميل', 'الموبايل', 'الجهاز', 'IMEI', 'التكلفة', 'إجمالي العقد', 'الربح', 'المدفوع', 'المتبقي']];
          S.contracts().forEach(function (c) {
            if (c.status === 'cancelled') return;
            var cu = S.customer(c.customerId), dv = S.device(c.deviceId), t = S.totalsOf(c);
            rows2.push([cu ? cu.name : '', cu ? cu.phone : '', H2.devName(c.deviceId), dv ? dv.imei : '',
              dv ? dv.cost : 0, c.total, L.round2(c.total - (dv ? L.num(dv.cost) : 0)), t.paid + t.down, t.outstanding]);
          });
          U.download('profit-report.csv', L.toCSV(rows2), 'text/csv');
        }
        U.toast('اتنزل ملف CSV', 'ok');
        break;
      }
    }
  }

  function cur() { return S.state().shop.currency || 'ج.م'; }

  /* ---------------- النماذج ---------------- */
  function handleSubmit(e) {
    var form = e.target;
    var type = form.getAttribute('data-form');
    if (!type) return;
    e.preventDefault();
    U.clearErrors(form);
    var d = U.formData(form);
    var id = form.getAttribute('data-id') || '';

    if (type === 'shop') {
      S.setShop({ name: d.name.trim(), phone: d.phone.trim(), phone2: d.phone2.trim(), address: d.address.trim(), currency: d.currency.trim() || 'ج.م' });
      S.setSettings({ graceDays: Math.max(0, L.num(d.graceDays, 3)) });
      U.toast('اتحفظت بيانات المحل', 'ok');
      updateShopLine(); render();
      return;
    }

    if (type === 'customer') {
      if (!d.name.trim()) return U.markError(form, 'name', 'اكتب الاسم');
      if (!d.phone.trim()) return U.markError(form, 'phone', 'اكتب رقم الموبايل');
      var ni = L.nidCheck(d.nid);
      if (d.nid && !ni.ok) {
        U.toast('الرقم القومي: ' + ni.msg, 'warn', 3200);
      }
      var data = {
        id: id || undefined, name: d.name.trim(), phone: L.normPhone(d.phone), phone2: L.normPhone(d.phone2),
        nid: d.nid.replace(/\D/g, ''), job: d.job.trim(), address: d.address.trim(), notes: d.notes.trim()
      };
      var saved = S.saveCustomer(data);
      U.closeModal();
      U.toast(id ? 'اتعدّل' : 'اتضاف العميل', 'ok');
      if (!id && !location.hash.match(/customer/)) go('customer/' + saved.id);
      else render();
      return;
    }

    if (type === 'device') {
      if (!d.model.trim()) return U.markError(form, 'model', 'اكتب الموديل');
      if (d.cost === '' || L.num(d.cost) <= 0) return U.markError(form, 'cost', 'اكتب تكلفة الجهاز');
      var im = L.imeiCheck(d.imei);
      if (d.imei && !im.ok) {
        return U.confirm({
          title: 'IMEI مش مطابق',
          message: im.msg,
          detail: 'تحفظه زي ما هو؟ (الأفضل تراجع الرقم من على علبة الجهاز)',
          okText: 'احفظ برضه'
        }).then(function (ok) { if (ok) saveDevice(d, id, form); });
      }
      saveDevice(d, id, form);
      return;
    }

    if (type === 'contract') {
      if (!d.customerId) return U.markError(form, 'customerId', 'اختار العميل');
      if (!d.deviceId) return U.markError(form, 'deviceId', 'اختار الجهاز');
      var total = L.num(d.total), down = L.num(d.down), months = Math.round(L.num(d.months));
      if (total <= 0) return U.markError(form, 'total', 'اكتب إجمالي التقسيط');
      if (down < 0 || down >= total) return U.markError(form, 'down', 'المقدم لازم يكون أقل من الإجمالي');
      if (months < 1 || months > 60) return U.markError(form, 'months', 'عدد الشهور من 1 لـ 60');
      if (!d.firstDue) return U.markError(form, 'firstDue', 'اختار تاريخ أول قسط');
      if (!d.deviceSecret || d.deviceSecret.length < 4) return U.markError(form, 'deviceSecret', 'السر 4 حروف على الأقل');
      var payload = {
        id: id || undefined, customerId: d.customerId, deviceId: d.deviceId,
        cashPrice: L.num(d.cashPrice), total: total, down: down, months: months,
        firstDue: d.firstDue, graceDays: Math.max(0, L.num(d.graceDays)),
        deviceSecret: d.deviceSecret.trim(), notes: d.notes.trim()
      };
      var saved2 = S.saveContract(payload);
      U.closeModal();
      U.toast(id ? 'اتعدّل العقد' : 'اتعمل العقد ' + saved2.code, 'ok');
      go('contract/' + saved2.id);
      render();
      return;
    }

    if (type === 'payment') {
      var c = S.contract(id);
      if (!c) return;
      var amt = L.num(d.amount), t = S.totalsOf(c);
      if (amt <= 0) return U.markError(form, 'amount', 'اكتب مبلغ صحيح');
      if (amt > t.outstanding + 0.5) return U.markError(form, 'amount', 'المبلغ أكبر من المتبقي (' + L.money(t.outstanding) + ')');
      var p = S.addPayment({ contractId: id, amount: amt, date: d.date || L.todayISO(), method: d.method, note: d.note.trim() });
      U.closeModal();
      var after = S.totalsOf(c);
      U.toast(after.outstanding <= 0 ? 'العقد خلص بالكامل' : 'اتسجلت الدفعة — المتبقي ' + L.money(after.outstanding), 'ok', 3200);
      render();
      setTimeout(function () {
        U.openModal({
          title: 'تم تسجيل ' + L.money(p.amount) + ' ' + cur(),
          body: '<div class="note">إيصال رقم <b>' + U.esc(p.receiptNo) + '</b>. تحب تطبعه أو تبعته للعميل؟</div>',
          footer: '<button class="btn ghost" data-action="close-modal">إغلاق</button>' +
            '<button class="btn" data-action="print-receipt" data-id="' + p.id + '">' + U.icon('print',17) + ' طباعة</button>' +
            '<button class="btn ok" data-action="wa-receipt" data-id="' + p.id + '">واتساب</button>'
        });
      }, 220);
      return;
    }
  }

  function saveDevice(d, id, form) {
    var data = {
      id: id || undefined, brand: d.brand, model: d.model.trim(), storage: d.storage.trim(), color: d.color.trim(),
      imei: d.imei.replace(/\s/g, ''), serial: d.serial.trim(), cost: L.num(d.cost), cashPrice: L.num(d.cashPrice),
      supplier: d.supplier.trim(), status: d.status || 'stock', notes: d.notes.trim()
    };
    S.saveDevice(data);
    U.closeModal();
    U.toast(id ? 'اتعدّل الجهاز' : 'اتضاف الجهاز', 'ok');
    render();
  }

  /* ---------------- الأحداث ---------------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'go' && el.tagName === 'BUTTON') e.preventDefault();
    handleAction(action, el);
  });

  document.addEventListener('submit', handleSubmit);

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.getAttribute('data-live') === 'cus-search') {
      var q = el.value.trim().toLowerCase();
      var list = S.customers().filter(function (c) {
        return !q || (c.name || '').toLowerCase().indexOf(q) > -1 ||
          (c.phone || '').indexOf(q) > -1 || (c.nid || '').indexOf(q) > -1;
      });
      var box = document.getElementById('cusList');
      if (box && Views._cusRender) box.innerHTML = Views._cusRender(list);
    }
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute('data-change') === 'rep-month') {
      go('reports/' + (el.value || L.monthKey(L.todayISO())));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') U.closeModal();
  });

  window.addEventListener('hashchange', render);

  /* ---------------- التشغيل ---------------- */
  S.load();
  if (window.TAQSIT_DEMO && !S.state().shop.name && !S.customers().length && !S.devices().length && !S.contracts().length) S.seedDemo();
  applyTheme();
  if (typeof Lic !== 'undefined') Lic.boot();
  if (!location.hash) location.hash = '#/home';
  render();
  window.__app = {
    Store: S, Logic: L, UI: U, Views: V, render: render,
    receiptHTML: receiptHTML, statementHTML: statementHTML, contractPrintHTML: contractPrintHTML
  };
})();
