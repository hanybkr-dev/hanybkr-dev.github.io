/* ============================================================
   views2.js — العملاء + الأجهزة + التحصيل + المتأخرات + التقارير + القفل + الإعدادات
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
(function () {
  'use strict';
  var L = Logic, S = Store, U = UI, H = Views._helpers;
  var cur = H.cur, custName = H.custName, devName = H.devName, rowItem = H.rowItem, emptyBox = H.emptyBox;

  /* ---------- العملاء ---------- */
  Views.customers = function () {
    var list = S.customers();
    var h = '<div class="card"><div class="card-h"><h2>العملاء (' + list.length + ')</h2>' +
      '<button class="btn sm" data-action="new-customer">' + U.icon('plus',17) + ' عميل جديد</button></div>' +
      '<div class="field"><input type="search" id="cusSearch" placeholder="دور بالاسم أو الموبايل أو الرقم القومي…" data-live="cus-search"></div>' +
      '<div id="cusList" style="margin-top:10px">';
    if (!list.length) {
      h += emptyBox({ icon: 'users', title: 'مفيش عملاء لسه', text: 'ضيف أول عميل بالاسم والموبايل والرقم القومي.', action: '<button class="btn" data-action="new-customer">' + U.icon('plus',17) + ' عميل جديد</button>' });
    } else {
      h += render(list);
    }
    h += '</div></div>';
    return h;

    function render(arr) {
      if (!arr.length) return '<div class="small muted center" style="padding:14px">مفيش نتايج</div>';
      return '<div class="list">' + arr.map(function (c) {
        var cons = S.contracts().filter(function (k) { return k.customerId === c.id; });
        var out = cons.reduce(function (a, k) { return a + S.totalsOf(k).outstanding; }, 0);
        var late = cons.some(function (k) { return S.totalsOf(k).statusKey === 'late'; });
        return rowItem({
          avatar: c.name.trim().charAt(0),
          title: U.esc(c.name) + (late ? ' <span class="badge bad">متأخر</span>' : ''),
          sub: U.esc(c.phone || 'بدون رقم') + ' · ' + cons.length + ' عقد' + (out ? ' · متبقي ' + L.money(out) + ' ' + cur() : ''),
          amount: out ? L.money(out) : '—',
          amountSub: out ? cur() : '',
          attrs: 'data-action="go" data-route="customer/' + c.id + '"'
        });
      }).join('') + '</div>';
    }
    Views._cusRender = render;
  };

  Views.customerDetail = function (params) {
    var c = S.customer(params.id);
    if (!c) return emptyBox({ icon: 'search', title: 'العميل مش موجود', action: '<button class="btn" data-action="go" data-route="customers">العملاء</button>' });
    var ni = L.nidCheck(c.nid);
    var cons = S.contracts().filter(function (k) { return k.customerId === c.id; });
    var out = cons.reduce(function (a, k) { return a + S.totalsOf(k).outstanding; }, 0);
    var paidAll = cons.reduce(function (a, k) { return a + S.totalsOf(k).paid; }, 0);

    var h = '<div class="row between" style="margin-bottom:8px">' +
      '<button class="btn sm ghost" data-action="go" data-route="customers">' + U.icon('arrow',16) + ' العملاء</button>' +
      '<button class="btn sm ghost" data-action="edit-customer" data-id="' + c.id + '">تعديل</button></div>';

    h += '<div class="card"><div class="row" style="gap:12px;align-items:center">' +
      '<div class="avatar" style="width:52px;height:52px;border-radius:14px;background:var(--brand-l);color:var(--brand-d);display:grid;place-items:center;font-weight:800;font-size:20px">' + U.esc(c.name.trim().charAt(0)) + '</div>' +
      '<div class="grow"><h2 style="font-size:17px">' + U.esc(c.name) + '</h2>' +
      '<div class="small muted">' + U.esc(c.phone || 'بدون رقم') + (c.job ? ' · ' + U.esc(c.job) : '') + '</div></div></div>' +
      '<div class="sep"></div><dl class="kv">' +
        '<dt>الرقم القومي</dt><dd>' + (c.nid ? '<span class="mono" dir="ltr">' + U.esc(c.nid) + '</span> ' + (ni.ok ? '<span class="badge ok">سليم</span>' : '<span class="badge warn">راجعه</span>') : '—') + '</dd>' +
        (ni.ok ? '<dt>ميلاد / محافظة</dt><dd>' + L.fmtShort(ni.birth) + ' · ' + U.esc(ni.gov) + '</dd>' : '') +
        '<dt>موبايل تاني</dt><dd>' + U.esc(c.phone2 || '—') + '</dd>' +
        '<dt>العنوان</dt><dd>' + U.esc(c.address || '—') + '</dd>' +
        (c.notes ? '<dt>ملاحظات</dt><dd>' + U.esc(c.notes) + '</dd>' : '') +
        '<dt>إجمالي المتبقي</dt><dd><b>' + L.money(out) + ' ' + cur() + '</b></dd>' +
        '<dt>إجمالي المسدد</dt><dd>' + L.money(paidAll) + ' ' + cur() + '</dd>' +
      '</dl><div class="btn-row" style="margin-top:12px">' +
        (c.phone ? '<a class="btn sm ghost" href="tel:' + U.attr(c.phone) + '">' + U.icon('phone',17) + ' اتصال</a>' : '') +
        (c.phone ? '<a class="btn sm ghost" target="_blank" rel="noopener" href="' + U.attr(L.waLink(c.phone, 'السلام عليكم ' + c.name + '،')) + '">' + U.icon('chat',17) + ' واتساب</a>' : '') +
        '<button class="btn sm" data-action="new-contract" data-customer="' + c.id + '">' + U.icon('plus',17) + ' عقد جديد</button>' +
      '</div></div>';

    h += '<div class="card"><div class="card-h"><h2>عقود العميل (' + cons.length + ')</h2></div>';
    if (!cons.length) h += '<div class="small muted">مفيش عقود.</div>';
    else h += '<div class="list">' + cons.map(function (k) { return H.contractCard({ c: k, t: S.totalsOf(k) }); }).join('') + '</div>';
    h += '</div>';
    return h;
  };

  /* ---------- الأجهزة ---------- */
  Views.devices = function () {
    var list = S.devices();
    var stock = list.filter(function (d) { return d.status !== 'sold'; });
    var sold = list.filter(function (d) { return d.status === 'sold'; });
    var stockValue = stock.reduce(function (a, d) { return a + L.num(d.cost); }, 0);

    var h = '<div class="card"><div class="card-h"><h2>الأجهزة (' + list.length + ')</h2>' +
      '<button class="btn sm" data-action="new-device">' + U.icon('plus',17) + ' جهاز جديد</button></div>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr;margin-bottom:10px">' +
        '<div class="stat"><div class="k">في المخزن</div><div class="v">' + stock.length + ' <small>جهاز</small></div></div>' +
        '<div class="stat gold"><div class="k">تكلفة المخزن</div><div class="v">' + L.money(stockValue) + ' <small>' + cur() + '</small></div></div>' +
      '</div>';

    if (!list.length) {
      h += emptyBox({ icon: 'box', title: 'مفيش أجهزة', text: 'سجّل الأجهزة اللي بتطلعها بالتقسيط مع الـ IMEI والتكلفة.', action: '<button class="btn" data-action="new-device">' + U.icon('plus',17) + ' جهاز جديد</button>' });
    } else {
      var groups = [['في المخزن', stock], ['مبيعة بعقد', sold]];
      groups.forEach(function (g) {
        if (!g[1].length) return;
        h += '<h3 style="font-size:13.5px;margin:12px 0 8px;color:var(--muted)">' + g[0] + ' (' + g[1].length + ')</h3>';
        h += '<div class="list">' + g[1].map(function (d) {
          var con = S.contracts().filter(function (k) { return k.deviceId === d.id && k.status !== 'cancelled'; })[0];
          var im = L.imeiCheck(d.imei);
          return rowItem({
            avatar: U.icon('phone',16),
            title: U.esc(S.deviceLabel(d)) + ' ' + (d.status === 'sold' ? '<span class="badge brand">مبيع</span>' : '<span class="badge ok">متاح</span>') +
              (d.imei && !im.ok ? ' <span class="badge warn">IMEI؟</span>' : ''),
            sub: (d.imei ? '<span class="mono" dir="ltr">' + U.esc(d.imei) + '</span>' : 'بدون IMEI') +
              (con ? ' · ' + U.esc(custName(con.customerId)) : '') + (d.color ? ' · ' + U.esc(d.color) : ''),
            amount: L.money(d.cost),
            amountSub: 'تكلفة · ' + (d.cashPrice ? 'نقدي ' + L.money(d.cashPrice) : ''),
            attrs: 'data-action="edit-device" data-id="' + d.id + '"'
          });
        }).join('') + '</div>';
      });
    }
    h += '</div>';
    return h;
  };

  /* ---------- التحصيل ---------- */
  Views.collect = function () {
    var month = L.monthKey(L.todayISO());
    var mc = L.monthlyCollections(S.payments(), month);
    var rows = H.activeRows().filter(function (r) { return r.t.statusKey !== 'closed'; })
      .sort(function (a, b) {
        var da = a.t.next ? a.t.next.due : '9999', db = b.t.next ? b.t.next.due : '9999';
        return da < db ? -1 : 1;
      });
    var h = '<div class="card"><div class="card-h"><h2>التحصيل</h2><span class="hint">' + L.fmtMonth(month) + '</span></div>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr;margin-bottom:0">' +
        '<div class="stat good"><div class="k">محصل الشهر</div><div class="v">' + L.money(mc.total) + ' <small>' + cur() + '</small></div></div>' +
        '<div class="stat"><div class="k">عدد الدفعات</div><div class="v">' + mc.count + '</div></div>' +
      '</div></div>';

    h += '<div class="card"><div class="card-h"><h2>عقود عليها أقساط</h2><span class="hint">' + rows.length + '</span></div>';
    if (!rows.length) h += '<div class="small muted">مفيش عقود شغالة.</div>';
    else {
      h += '<div class="list">' + rows.map(function (r) {
        var n = r.t.next;
        return rowItem({
          avatar: custName(r.c.customerId).charAt(0),
          title: U.esc(custName(r.c.customerId)) + ' ' + U.statusBadge(r.t),
          sub: U.esc(devName(r.c.deviceId)) + ' · ' + (n ? 'قسط ' + n.no + ' في ' + L.fmtShort(n.due) + ' (' + L.money(n.remaining) + ')' : 'خلص'),
          amount: n ? L.money(n.remaining) : '—',
          amountSub: n && n.due < L.todayISO() ? L.daysLateText(L.daysBetween(n.due, L.todayISO())) : 'مستحق',
          attrs: 'data-action="pay" data-id="' + r.c.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';

    h += '<div class="card"><div class="card-h"><h2>آخر الإيصالات</h2></div>';
    var pays = S.payments().slice(0, 20);
    if (!pays.length) h += '<div class="small muted">مفيش دفعات.</div>';
    else {
      h += '<div class="list">' + pays.map(function (p) {
        var c = S.contract(p.contractId);
        return rowItem({
          avatar: U.icon('doc',16),
          title: L.money(p.amount) + ' ' + cur() + ' <span class="badge">' + U.esc(p.method) + '</span>',
          sub: (c ? U.esc(custName(c.customerId)) : '—') + ' · ' + L.fmtShort(p.date) + ' · ' + U.esc(p.receiptNo),
          attrs: 'data-action="receipt" data-id="' + p.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  };

  /* ---------- المتأخرات ---------- */
  Views.overdue = function () {
    var rows = H.activeRows().filter(function (r) { return r.t.overdueCount > 0; })
      .sort(function (a, b) { return b.t.maxDaysLate - a.t.maxDaysLate; });
    var total = rows.reduce(function (a, r) { return a + r.t.overdueAmount; }, 0);
    var h = '<div class="card"><div class="card-h"><h2>المتأخرات (' + rows.length + ')</h2></div>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr;margin-bottom:0">' +
        '<div class="stat bad"><div class="k">إجمالي المتأخر</div><div class="v">' + L.money(total) + ' <small>' + cur() + '</small></div></div>' +
        '<div class="stat bad"><div class="k">أطول تأخير</div><div class="v">' + (rows.length ? rows[0].t.maxDaysLate : 0) + ' <small>يوم</small></div></div>' +
      '</div></div>';

    h += '<div class="card"><div class="card-h"><h2>قائمة المتابعة</h2>' +
      (rows.length ? '<button class="btn sm ghost" data-action="copy-reminders">نسخ كل التذكيرات</button>' : '') + '</div>';
    if (!rows.length) {
      h += emptyBox({ icon: 'check', title: 'مفيش متأخرات', text: 'كل العملاء منتظمين في السداد.' });
    } else {
      h += '<div class="list">' + rows.map(function (r) {
        var cu = S.customer(r.c.customerId);
        var lateInst = r.t.schedule.filter(function (x) { return x.status === 'late'; });
        var phone = cu && cu.phone;
        return '<div class="item static" style="flex-wrap:wrap">' +
          '<div class="avatar" style="background:var(--danger-l);color:var(--danger)">' + U.esc((cu ? cu.name : '؟').charAt(0)) + '</div>' +
          '<div class="main">' +
            '<div class="t">' + U.esc(cu ? cu.name : '—') + ' <span class="badge bad">' + L.daysLateText(r.t.maxDaysLate) + '</span>' +
            (r.c.lockState === 'locked' ? ' <span class="badge bad">الجهاز مقفول</span>' : '') + '</div>' +
            '<div class="s">' + U.esc(devName(r.c.deviceId)) + ' · ' + lateInst.length + ' قسط متأخر · ' +
              (phone ? '<a href="tel:' + U.attr(phone) + '">' + U.esc(phone) + '</a>' : 'بدون رقم') + '</div>' +
            '<div class="s">إجمالي المتبقي: ' + L.money(r.t.outstanding) + ' ' + cur() + '</div>' +
            '<div class="btn-row" style="margin-top:8px">' +
              '<button class="btn sm" data-action="pay" data-id="' + r.c.id + '" data-amount="' + r.t.overdueAmount + '">تحصيل ' + L.money(r.t.overdueAmount) + '</button>' +
              (phone ? '<a class="btn sm ok" target="_blank" rel="noopener" href="' + U.attr(L.waLink(phone, L.reminderText({
                kind: 'late', shopName: H.shopName(), shopPhone: S.state().shop.phone, customerName: cu.name,
                deviceName: devName(r.c.deviceId), daysLate: r.t.maxDaysLate, amount: r.t.overdueAmount,
                due: lateInst[0].due, outstanding: r.t.outstanding
              }))) + '">' + U.icon('chat',17) + ' تذكير واتساب</a>' : '') +
              '<button class="btn sm ghost" data-action="go" data-route="contract/' + r.c.id + '">العقد</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  };

  /* ---------- التقارير ---------- */
  Views.reports = function (params) {
    var month = (params && params.month) || L.monthKey(L.todayISO());
    var mc = L.monthlyCollections(S.payments(), month);
    var methods = L.byMethod(S.payments(), month);
    var rows = H.activeRows();
    var totalOut = rows.reduce(function (a, r) { return a + r.t.outstanding; }, 0);
    var totalOver = rows.reduce(function (a, r) { return a + r.t.overdueAmount; }, 0);
    var maxDay = mc.days.reduce(function (a, d) { return Math.max(a, d.amount); }, 0);

    var h = '<div class="card"><div class="card-h"><h2>التقارير</h2></div>' +
      '<div class="field"><label for="repMonth">الشهر</label><input type="month" id="repMonth" value="' + U.attr(month) + '" data-change="rep-month"></div>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr;margin:10px 0 0">' +
        '<div class="stat good"><div class="k">محصل ' + L.fmtMonth(month) + '</div><div class="v">' + L.money(mc.total) + ' <small>' + cur() + '</small></div></div>' +
        '<div class="stat"><div class="k">دفعات</div><div class="v">' + mc.count + '</div></div>' +
        '<div class="stat gold"><div class="k">إجمالي المتبقي (كل العقود)</div><div class="v">' + L.money(totalOut) + ' <small>' + cur() + '</small></div></div>' +
        '<div class="stat bad"><div class="k">متأخرات</div><div class="v">' + L.money(totalOver) + ' <small>' + cur() + '</small></div></div>' +
      '</div></div>';

    h += '<div class="card"><div class="card-h"><h2>التحصيل يوم بيوم</h2>' +
      '<button class="btn sm ghost" data-action="export-csv" data-kind="collections" data-month="' + U.attr(month) + '">CSV</button></div>';
    if (!mc.days.length) h += '<div class="small muted">مفيش تحصيل في الشهر ده.</div>';
    else {
      h += '<div class="list">' + mc.days.map(function (d) {
        var w = maxDay ? Math.round((d.amount / maxDay) * 100) : 0;
        return '<div class="item static"><div class="main"><div class="t">' + L.fmtDateFull(d.date) + '</div>' +
          '<div class="bar" style="margin-top:5px"><i style="width:' + w + '%"></i></div></div>' +
          '<div class="end"><div class="amt">' + L.money(d.amount) + '</div><div class="tiny muted">' + cur() + '</div></div></div>';
      }).join('') + '</div>';
    }
    h += '</div>';

    if (methods.length) {
      h += '<div class="card"><div class="card-h"><h2>حسب طريقة الدفع</h2></div><dl class="kv">' +
        methods.map(function (m) { return '<dt>' + U.esc(m.method) + '</dt><dd>' + L.money(m.amount) + ' ' + cur() + '</dd>'; }).join('') +
        '</dl></div>';
    }

    h += '<div class="card"><div class="card-h"><h2>ربح الأجهزة</h2>' +
      '<button class="btn sm ghost" data-action="export-csv" data-kind="profit">CSV</button></div>';
    var totProfit = 0, totCost = 0, totCollected = 0, totOut = 0;
    if (!rows.length) h += '<div class="small muted">مفيش عقود.</div>';
    else {
      h += '<div class="list">' + rows.map(function (r) {
        var dv = S.device(r.c.deviceId);
        var cost = dv ? L.num(dv.cost) : 0;
        var profit = L.round2(L.num(r.c.total) - cost);
        totProfit += profit; totCost += cost;
        totCollected += (r.t.paid + r.t.down); totOut += r.t.outstanding;
        return rowItem({
          avatar: U.icon('box', 16),
          title: U.esc(custName(r.c.customerId)) + ' <span class="badge ' + (profit > 0 ? 'ok' : 'bad') + '">ربح ' + L.money(profit) + '</span>',
          sub: U.esc(devName(r.c.deviceId)) + ' · تكلفة ' + L.money(cost) + ' · العقد ' + L.money(r.c.total) +
            ' · محصل ' + L.money(r.t.paid + r.t.down),
          amount: L.money(profit),
          amountSub: 'ربح'
        });
      }).join('') + '</div>';
      h += '<div class="sep"></div><dl class="kv">' +
        '<dt>إجمالي التكلفة</dt><dd>' + L.money(totCost) + ' ' + cur() + '</dd>' +
        '<dt>إجمالي الربح المتوقع</dt><dd><b>' + L.money(totProfit) + ' ' + cur() + '</b></dd>' +
        '<dt>محصل فعلاً (مع المقدم)</dt><dd>' + L.money(totCollected) + ' ' + cur() + '</dd>' +
        '<dt>لسه متبقي</dt><dd>' + L.money(totOut) + ' ' + cur() + '</dd>' +
      '</dl>';
    }
    h += '</div>';
    return h;
  };

  /* صندوق أمر بيتنسخ بضغطة */
  function cmdBlock(cmd) {
    return '<div style="margin:8px 0"><div class="code-box" style="justify-content:space-between;gap:8px">' +
      '<span class="c mono" dir="ltr" style="font-size:11.5px;text-align:left;overflow:auto">' + U.esc(cmd) + '</span>' +
      '<button class="btn sm gold" data-action="copy-code" data-code="' + U.attr(cmd) + '">نسخ</button></div></div>';
  }

  /* ---------- دليل قفل الجهاز ---------- */
  Views.lock = function () {
    var h = '';

    /* ---------- تطبيق القفل: التنزيل + كود الفتح ---------- */
    var APK = '/files/apk-f3f145eac3e5bbf8/InstallmentLock-1.0.apk';
    var act = S.contracts().filter(function (c) { return c.status !== 'cancelled'; });
    h += '<div class="card" style="border-color:var(--brand)">' +
      '<div class="card-h"><h2>' + U.icon('download',17) + ' تطبيق القفل — نزّله على موبايل العميل</h2></div>' +
      '<div class="note">تطبيق أندرويد صغير بيتسطّب على موبايل العميل وقت التسليم. وظيفته إنه يقفل الشاشة على شاشة الدفع لو القسط اتأخر، ' +
      'وبيتفتح بكود ٨ أرقام بتطلّعه من هنا. <b>مش بيقرا رسايل ولا صور ولا بيعمل أي حاجة غير شاشة القفل.</b></div>' +
      '<div class="btn-row" style="margin-top:12px">' +
        '<a class="btn gold" href="' + APK + '" download>' + U.icon('download',17) + ' نزّل تطبيق القفل (APK)</a>' +
      '</div>' +
      '<div class="tiny muted" style="margin-top:8px">أندرويد ٨ وأحدث · حجمه ٦٣٦ كيلوبايت · بيتوزّع APK مباشرة للمحل (مش على جوجل بلاي).</div>' +
      '<div class="note warn" style="margin-top:10px"><b>محتاج كمبيوتر فيه أداة adb — مرة واحدة لكل جهاز.</b> أندرويد بس، والموبايل لازم يكون جديد أو معمول له فورمات.</div>' +
      '<div class="note" style="margin-top:10px;background:#fff6f5;border-color:#f3c9c4"><b>قبل ما تستخدمه مع أي عميل:</b> القفل بيتم في إطار <b>عقد موقّع</b> مكتوب فيه شرط القفل صريح، والعميل <b>بيتبلّغ قبل القفل</b> بوقت كافي. التطبيق <b>مش بيلمس بيانات العميل</b> — لا صور ولا رسايل ولا ملفات ولا اتصالات: هو بيقفل الشاشة على شاشة الدفع بس. والتطبيق لسه محتاج <b>تجربة على جهاز حقيقي</b> قبل أول استخدام مع عميل.</div>' +
      '<h3 style="margin:16px 0 8px;font-size:15px">خطوات التسطيب بالترتيب</h3>' +
      '<ol class="steps">' +
        '<li><b>خد نسخة من أي حاجة على الموبايل</b> (صور، واتساب، جهات اتصال) — الفورمات بيمسح كل حاجة.</li>' +
        '<li><b>اعمل فورمات (Reset Factory)</b> من إعدادات الموبايل. وأول ما يفتح <b>متدخلش بأي حساب جوجل</b> — فوّت خطوة الحساب وكمّل من غيرها.</li>' +
        '<li><b>فعّل خيارات المطور:</b> الإعدادات ← «حول الموبايل» ← اضغط «رقم البناء» <b>٧ مرات</b> ← ارجع ← «خيارات المطور» ← فعّل <b>«تصحيح أخطاء USB»</b>.</li>' +
        '<li><b>وصّل الموبايل بالكمبيوتر</b> وثبّت أداة adb، وبعدها ثبّت التطبيق بالأمر ده:' +
          cmdBlock('adb install InstallmentLock-1.0.apk') + '</li>' +
        '<li><b>فعّله كمدير جهاز (Device Owner)</b> بالأمر ده بالظبط:' +
          cmdBlock('adb shell dpm set-device-owner eg.hanybakr.installmentlock/.LockAdminReceiver') + '</li>' +
        '<li><b>لو ظهر Success</b> (فيه سطر فيه <span class="mono tiny" dir="ltr">AdminSetDeviceOwnerReceiver</span>) يبقى التطبيق اتفعّل. <b>لو ظهر إن فيه حسابات</b> (<span class="mono tiny" dir="ltr">already set-up</span> أو <span class="mono tiny" dir="ltr">accounts exist</span>) معناها إن فيه حساب جوجل مسجّل — اعمل فورمات تاني ومتدخلش بحساب.</li>' +
        '<li><b>بعد كده:</b> سجّل العقد والسر في التطبيق على الموبايل. لما القسط يتأخر، الجهاز بيدخل وضع القفل لوحده. ولما العميل يدفع، تاخد <b>كود فتح القفل</b> من تحت وتدخله في الموبايل فالجهاز يتفتح والقفل بيتأجل للقسط الجاي.</li>' +
      '</ol>' +
    '</div>';

    if (act.length) {
      h += '<div class="card"><div class="card-h"><h2>' + U.icon('lock',17) + ' كود فتح القفل</h2></div>' +
        '<div class="small muted" style="margin-bottom:8px">كل عقد وكوده للقسط الجاي. العميل بيدخّل الكود في تطبيق القفل فالجهاز بيتفتح.</div>';
      act.slice(0, 12).forEach(function (c) {
        var t = S.totalsOf(c), cu = S.customer(c.customerId);
        if (!t.next) return;
        var code = L.unlockCode(c.deviceSecret, t.next.no);
        h += '<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px">' +
          '<div class="small"><b>' + U.esc(cu ? cu.name : 'عميل محذوف') + '</b> · قسط ' + t.next.no + ' من ' + t.months +
          ' · مستحق ' + L.fmtShort(t.next.due) + '</div>' +
          '<div class="code-box" style="margin-top:6px"><span class="c">' + code + '</span>' +
          '<button class="btn sm gold" data-action="copy-code" data-code="' + code + '">نسخ الكود</button></div>' +
        '</div>';
      });
      if (act.length > 12) h += '<div class="tiny muted" style="margin-top:8px">فيه ' + (act.length - 12) + ' عقد كمان — كود كل عقد موجود في صفحة العقد نفسه.</div>';
      h += '</div>';
    }

    h += '<div class="card"><div class="card-h"><h2>' + U.icon('lock',17) + ' قفل جهاز العميل: إيه اللي بيحصل بالظبط</h2></div>' +
      '<div class="note">الجزء ده بيتقفل بـ <b>تطبيق أندرويد</b> بيتسطّب على موبايل العميل كـ <b>Device Owner</b> (مدير جهاز). ' +
      'مش بيخترق الموبايل ومش بيقرا رسايل ولا صور — بيقفل الشاشة على شاشة الدفع لحد ما يتدفع القسط.</div>' +
      '<ol class="steps" style="margin-top:12px">' +
        '<li>قبل التسليم، الموبايل بيتعمل له <b>فورمات (Reset Factory)</b> مرة واحدة، والتطبيق بيتسطّب وقت الإعداد الأول كـ Device Owner.</li>' +
        '<li>وقت التعاقد بتدخل في التطبيق: اسم العميل، القسط، تاريخ أول قسط، عدد الأيام المسموح بيها بعد الاستحقاق، وسر الجهاز.</li>' +
        '<li>لما القسط يتأخر عن المدة المسموح بيها، التطبيق بيدخل <b>وضع القفل</b> (Kiosk): الشاشة بتاعة التطبيق بس اللي بتشتغل، والعميل مش قادر يفتح البرامج التانية.</li>' +
        '<li>لما العميل يدفع، البرنامج هنا بيطلّع <b>كود 8 أرقام</b> للقسط ده، بتدخله في التطبيق على الموبايل فالجهاز بيتفتح والقفل بيتأجل للقسط الجاي.</li>' +
        '<li>الكود بيتولد من سر الجهاز + رقم القسط، فمحدش يقدر يخمّنه. السر ده بيتكتب في التطبيق وقت التعاقد ومحدش يشوفه غيرك.</li>' +
      '</ol></div>';

    h += '<div class="card"><div class="card-h"><h2>خطوات التسليم (للمحل)</h2></div>' +
      '<ol class="steps">' +
        '<li>سجّل العميل والعقد هنا في البرنامج، وسجّل الـ IMEI والسر.</li>' +
        '<li>اعمل فورمات للموبايل الجديد (قبل ما تديه للعميل).</li>' +
        '<li>سطّب تطبيق القفل على الموبايل، وفعّله كـ Device Owner بأمر واحد من الكمبيوتر: <span class="mono tiny" dir="ltr">adb shell dpm set-device-owner eg.hanybakr.installmentlock/.LockAdminReceiver</span></li>' +
        '<li>افتح التطبيق واكتب بيانات العقد والسر، وورّي العميل الشاشة وهو موافق، ووضّح له إن القفل هيشتغل لو اتأخر عن القسط.</li>' +
        '<li>وقت كل دفعة: سجّل الدفعة هنا، وخد كود الفتح ودخّله في موبايل العميل.</li>' +
      '</ol>' +
      '<div class="note warn" style="margin-top:12px">الفورمات شرط أساسي: التطبيق <b>مش بيتسطّب</b> كـ Device Owner على موبايل فيه بيانات وشغّال. لازم يتفعّل وقت الإعداد الأول.</div>' +
    '</div>';

    h += '<div class="card"><div class="card-h"><h2>حدود لازم تعرفها قبل ما تبيع</h2></div>' +
      '<details class="acc" open><summary>الموبايل لازم يتعمل له فورمات مرة واحدة</summary>' +
      '<p>ده شرط أندرويد نفسه: صلاحية Device Owner بتاخد وقت إعداد الجهاز بس. لو العميل استلم الموبايل وعليه بياناته، مش هينفع نفعّلها إلا بفورمات.</p></details>' +
      '<details class="acc"><summary>العميل شايف التطبيق وعارف إنه مقفول</summary>' +
      '<p>مفيش تخفي. فيه أيقونة تطبيق باسم المحل، وشاشة قفل بتقول القسط المطلوب ورقم المحل. ده مطلوب قانونياً وأخلاقياً كمان.</p></details>' +
      '<details class="acc"><summary>الفورمات من الريكفري بيفك القفل</summary>' +
      '<p>لو العميل عمل فورمات من وضع الريكفري (مش من الإعدادات)، الـ Device Owner بيتمسح. الحل العملي: قفل حساب جوجل (FRP) + متابعة الحساب، مش القفل لوحده.</p></details>' +
      '<details class="acc"><summary>جوجل بلاي مش هيقبل التطبيق</summary>' +
      '<p>سياسات جوجل بلاي بتمنع تطبيقات قفل الأجهزة للتحصيل. التطبيق بيتوزّع كـ APK مباشرة للمحل، مش على المتجر.</p></details>' +
      '<details class="acc"><summary>القفل بيشتغل من غير إنترنت</summary>' +
      '<p>التحقق من تاريخ القسط بيحصل على الموبايل نفسه، فمش محتاج نت. عشان كده تغيير تاريخ الموبايل بيتحسب: التطبيق بيسجّل آخر تاريخ معروف وما بيرجعش لورا.</p></details>' +
      '<details class="acc"><summary>قانونياً</summary>' +
      '<p>القفل لازم يكون في عقد مكتوب وموقّع من العميل، وبيتبعت تذكير قبل القفل، وممنوع الوصول لبيانات العميل أو حجب الـ IMEI. راجع صيغة العقد مع محامي قبل التطبيق الفعلي.</p></details>' +
    '</div>';
    return h;
  };


  /* ---------- دليل التشغيل داخل البرنامج ---------- */
  Views.guide = function (params) {
    var list = window.TQ_GUIDE || [];
    var cur = (location.hash.split('sec=')[1] || '').split('&')[0] || (params && params.id) || '';
    var h = '<div class="card"><div class="card-h"><h2>' + U.icon('doc',17) + ' دليل التشغيل</h2>' +
      '<span class="badge">' + list.length + ' قسم</span></div>' +
      '<div class="note">كل قسم بيفتح بالضغط عليه. فيه زرار «؟ شرح الشاشة» في أول كل شاشة بيوديك على شرحها على طول — والدليل ده جوه البرنامج، بيفتح من غير نت.</div></div>';
    h += '<div class="card">' + list.map(function (sec) {
      var open = sec.id === cur;
      return '<details class="acc" ' + (open ? 'open' : '') + '><summary>' + U.esc(sec.title) + '</summary>' +
        '<ol class="steps" style="margin-top:8px">' + sec.steps.map(function (t) { return '<li>' + U.esc(t) + '</li>'; }).join('') + '</ol></details>';
    }).join('') + '</div>';
    return h;
  };

  /* ---------- الإعدادات ---------- */
  Views.settings = function () {
    var st = S.state();
    var h = '<div class="card"><div class="card-h"><h2>بيانات المحل</h2></div>' +
      '<form data-form="shop" class="form-grid two">' +
        U.field({ name: 'name', label: 'اسم المحل', value: st.shop.name, placeholder: 'محل النور للموبايلات' }) +
        U.field({ name: 'phone', label: 'تليفون المحل', value: st.shop.phone, inputmode: 'tel' }) +
        U.field({ name: 'phone2', label: 'رقم تاني (اختياري)', value: st.shop.phone2, inputmode: 'tel' }) +
        U.field({ name: 'address', label: 'العنوان', value: st.shop.address }) +
        U.field({ name: 'currency', label: 'العملة', value: st.shop.currency || 'ج.م' }) +
        U.field({ name: 'graceDays', label: 'أيام السماح الافتراضية', type: 'number', value: st.settings.graceDays, min: 0, help: 'بعد كده بيتقفل الجهاز' }) +
        '<div style="grid-column:1/-1"><button class="btn" type="submit">حفظ</button></div>' +
      '</form></div>';

    h += (typeof Lic !== 'undefined' ? Lic.cardHTML() : '');

    h += '<div class="card"><div class="card-h"><h2>النسخ الاحتياطي</h2></div>' +
      '<div class="note">كل البيانات محفوظة <b>على الجهاز ده بس</b>. لو مسحت بيانات المتصفح أو غيّرت الموبايل من غير نسخة احتياطية، البيانات بتضيع. نزّل نسخة كل فترة.</div>' +
      '<div class="btn-row" style="margin-top:10px">' +
        '<button class="btn" data-action="export-json">' + U.icon('download',17) + ' تنزيل نسخة احتياطية</button>' +
        '<button class="btn ghost" data-action="import-json">' + U.icon('upload',17) + ' استرجاع نسخة</button>' +
      '</div>' +
      '<div class="small muted" style="margin-top:8px">حجم البيانات الحالي: ' + S.sizeKB() + ' كيلوبايت · ' +
        S.customers().length + ' عميل · ' + S.devices().length + ' جهاز · ' + S.contracts().length + ' عقد · ' + S.payments().length + ' دفعة</div>' +
    '</div>';

    h += '<div class="card"><div class="card-h"><h2>بيانات تجريبية / تصفير</h2></div>' +
      '<div class="btn-row">' +
        '<button class="btn ghost" data-action="seed-demo">تحميل بيانات تجريبية</button>' +
        '<button class="btn ghost" data-action="wipe" style="color:var(--danger)">مسح كل البيانات</button>' +
      '</div>' +
      '<div class="small muted" style="margin-top:8px">البيانات التجريبية بتستبدل كل اللي موجود. اعمل نسخة احتياطية الأول لو محتاج.</div>' +
    '</div>';

    h += '<div class="card"><div class="card-h"><h2>عن البرنامج</h2></div>' +
      '<dl class="kv"><dt>البرنامج</dt><dd>نظام تقسيط الموبايلات — نسخة 1.0</dd>' +
      '<dt>الإعداد والبرمجة</dt><dd>هاني بكر — 01008219417</dd>' +
      '<dt>بيانات تانية</dt><dd>01222903071</dd>' +
      '<dt>الوضع</dt><dd>' + (st.settings.theme === 'dark' ? 'ليلي' : 'نهاري') + '</dd></dl>' +
      '<div class="btn-row" style="margin-top:10px">' +
        '<a class="btn sm ghost" href="https://wa.me/201008219417" target="_blank" rel="noopener">واتساب الدعم</a>' +
        '<button class="btn sm ghost" data-action="toggle-theme">تبديل الوضع</button>' +
      '</div></div>';
    return h;
  };

  Views._helpers2 = { cur: cur };
})();
