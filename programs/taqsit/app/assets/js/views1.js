/* ============================================================
   views1.js — الرئيسية + العقود + تفاصيل العقد
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
var Views = window.Views || {};
window.Views = Views;

(function () {
  'use strict';
  var L = Logic, S = Store, U = UI;

  /* ---------- أدوات مشتركة ---------- */
  function shopName() { return S.state().shop.name || 'محل الموبايلات'; }
  function cur() { return S.state().shop.currency || 'ج.م'; }
  function allRows() {
    return S.contracts().map(function (c) { return { c: c, t: S.totalsOf(c) }; });
  }
  function activeRows() {
    return allRows().filter(function (r) { return r.c.status !== 'cancelled'; });
  }
  function custName(id) { var c = S.customer(id); return c ? c.name : 'عميل محذوف'; }
  function devName(id) { return S.deviceLabel(S.device(id)); }

  function rowItem(o) {
    return '<div class="item" ' + (o.attrs || '') + '>' +
      (o.avatar ? '<div class="avatar">' + (String(o.avatar).charAt(0) === '<' ? o.avatar : U.esc(o.avatar)) + '</div>' : '') +
      '<div class="main">' +
        '<div class="t">' + o.title + (o.badge || '') + '</div>' +
        '<div class="s">' + (o.sub || '') + '</div>' +
        (o.extra || '') +
      '</div>' +
      (o.amount != null ? '<div class="end"><div class="amt">' + o.amount + '</div>' +
        (o.amountSub ? '<div class="tiny muted">' + o.amountSub + '</div>' : '') + '</div>' : '') +
    '</div>';
  }

  function emptyBox(o) {
    return '<div class="empty"><span class="ic">' + (o.icon ? U.icon(o.icon, 34) : U.icon('doc', 34)) + '</span>' +
      '<b>' + U.esc(o.title) + '</b>' +
      (o.text ? '<div class="small" style="margin-top:4px">' + U.esc(o.text) + '</div>' : '') +
      (o.action ? '<div style="margin-top:12px">' + o.action + '</div>' : '') + '</div>';
  }

  function contractCard(r) {
    var c = r.c, t = r.t;
    var late = t.statusKey === 'late';
    return rowItem({
      avatar: (custName(c.customerId) || '؟').trim().charAt(0),
      title: U.esc(custName(c.customerId)) + ' ' + U.statusBadge(t),
      sub: U.esc(devName(c.deviceId)) + ' · عقد ' + U.esc(c.code) +
        (t.next ? ' · القسط الجاي ' + L.fmtShort(t.next.due) : '') +
        (t.maxDaysLate ? ' · ' + L.daysLateText(t.maxDaysLate) : ''),
      extra: '<div class="bar"><i class="' + (t.progress >= 100 ? '' : late ? 'bad' : '') + '" style="width:' + t.progress + '%"></i></div>',
      amount: L.money(t.outstanding),
      amountSub: 'متبقي من ' + L.money(t.financed),
      attrs: 'data-action="go" data-route="contract/' + c.id + '"'
    });
  }

  /* ---------- الرئيسية ---------- */
  Views.home = function () {
    var st = S.state();
    var rows = activeRows();
    var active = rows.filter(function (r) { return r.t.statusKey !== 'closed'; });
    var totalOut = rows.reduce(function (a, r) { return a + r.t.outstanding; }, 0);
    var month = L.monthKey(L.todayISO());
    var collected = L.monthlyCollections(S.payments(), month).total;
    var overdueRows = rows.filter(function (r) { return r.t.overdueCount > 0; })
      .sort(function (a, b) { return b.t.maxDaysLate - a.t.maxDaysLate; });
    var overdueAmount = overdueRows.reduce(function (a, r) { return a + r.t.overdueAmount; }, 0);
    var soon = [];
    var today = L.todayISO();
    rows.forEach(function (r) {
      r.t.schedule.forEach(function (i) {
        if (i.remaining > 0 && i.due >= today && L.daysBetween(today, i.due) <= 7) {
          soon.push({ r: r, i: i });
        }
      });
    });
    soon.sort(function (a, b) { return a.i.due < b.i.due ? -1 : 1; });

    var h = '';
    h += '<section class="hero">' +
      '<h2>' + U.esc(shopName()) + '</h2>' +
      '<p>' + (st.shop.phone ? U.esc(st.shop.phone) + ' · ' : '') + 'إدارة تقسيط الموبايلات — شغّال بدون إنترنت</p>' +
      '<div class="hero-actions">' +
        '<button class="btn ghost" data-action="new-contract">' + U.icon('plus',17) + ' عقد تقسيط جديد</button>' +
        '<button class="btn ghost" data-action="new-customer">' + U.icon('plus',17) + ' عميل جديد</button>' +
      '</div>' +
    '</section>';

    h += '<div class="stats">' +
      '<div class="stat"><div class="k">عقود شغالة</div><div class="v">' + active.length + ' <small>عقد</small></div></div>' +
      '<div class="stat gold"><div class="k">إجمالي المتبقي</div><div class="v">' + L.money(totalOut) + ' <small>' + cur() + '</small></div></div>' +
      '<div class="stat good"><div class="k">محصل ' + L.fmtMonth(month) + '</div><div class="v">' + L.money(collected) + ' <small>' + cur() + '</small></div></div>' +
      '<div class="stat bad"><div class="k">متأخرات (' + overdueRows.length + ')</div><div class="v">' + L.money(overdueAmount) + ' <small>' + cur() + '</small></div></div>' +
    '</div>';

    if (!st.customers.length && !st.contracts.length) {
      h += emptyBox({
        icon: 'phone',
        title: 'لسه مفيش بيانات',
        text: 'ابدأ بإضافة عميل وجهاز، أو جرّب بيانات تجريبية تشوف البرنامج شغال إزاي.',
        action: '<div class="btn-row" style="max-width:420px;margin:0 auto">' +
          '<button class="btn" data-action="new-contract">' + U.icon('plus',17) + ' عقد جديد</button>' +
          '<a class="btn ghost" href="?demo=1">بيانات تجريبية</a></div>'
      });
      return h;
    }

    h += '<div class="card"><div class="card-h"><h2>' + U.icon('alert',17) + ' متأخرات محتاجة متابعة</h2>' +
      (overdueRows.length ? '<button class="btn sm ghost" data-action="go" data-route="overdue">الكل</button>' : '') + '</div>';
    if (!overdueRows.length) {
      h += '<div class="small muted">مفيش متأخرات النهارده. </div>';
    } else {
      h += '<div class="list">' + overdueRows.slice(0, 4).map(function (r) {
        return rowItem({
          avatar: custName(r.c.customerId).charAt(0),
          title: U.esc(custName(r.c.customerId)) + ' <span class="badge bad">' + L.daysLateText(r.t.maxDaysLate) + '</span>',
          sub: U.esc(devName(r.c.deviceId)) + ' · قسط ' + L.money(r.t.overdueAmount) + ' ' + cur(),
          amount: L.money(r.t.outstanding),
          amountSub: 'إجمالي المتبقي',
          attrs: 'data-action="go" data-route="contract/' + r.c.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';

    h += '<div class="card"><div class="card-h"><h2>' + U.icon('calendar',16) + ' أقساط مستحقة خلال 7 أيام</h2></div>';
    if (!soon.length) {
      h += '<div class="small muted">مفيش أقساط مستحقة الأسبوع ده.</div>';
    } else {
      h += '<div class="list">' + soon.slice(0, 6).map(function (x) {
        return rowItem({
          avatar: U.icon('calendar',16),
          title: U.esc(custName(x.r.c.customerId)),
          sub: L.fmtDateFull(x.i.due) + ' · قسط رقم ' + x.i.no + ' · ' + U.esc(devName(x.r.c.deviceId)),
          amount: L.money(x.i.remaining),
          amountSub: x.i.due === today ? 'مستحق النهارده' : 'بعد ' + L.daysBetween(today, x.i.due) + ' يوم',
          attrs: 'data-action="go" data-route="contract/' + x.r.c.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';

    h += '<div class="card"><div class="card-h"><h2>آخر التحصيلات</h2>' +
      '<button class="btn sm ghost" data-action="go" data-route="collect">التحصيل</button></div>';
    var last = S.payments().slice(0, 4);
    if (!last.length) h += '<div class="small muted">مفيش مدفوعات مسجلة لسه.</div>';
    else {
      h += '<div class="list">' + last.map(function (p) {
        var c = S.contract(p.contractId);
        return rowItem({
          avatar: U.icon('check',16),
          title: U.esc(c ? custName(c.customerId) : '—'),
          sub: L.fmtShort(p.date) + ' · ' + U.esc(p.method) + ' · إيصال ' + U.esc(p.receiptNo),
          amount: L.money(p.amount),
          amountSub: cur(),
          attrs: 'data-action="receipt" data-id="' + p.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';

    h += '<div class="card"><div class="card-h"><h2>اختصارات</h2></div><div class="btn-row">' +
      '<button class="btn ghost" data-action="go" data-route="devices">' + U.icon('box',17) + ' الأجهزة</button>' +
      '<button class="btn ghost" data-action="go" data-route="customers">' + U.icon('users',17) + ' العملاء</button>' +
      '<button class="btn ghost" data-action="go" data-route="reports">' + U.icon('chart',17) + ' التقارير</button>' +
      '<button class="btn ghost" data-action="go" data-route="lock">' + U.icon('lock',17) + ' قفل الجهاز</button>' +
    '</div></div>';
    return h;
  };

  /* ---------- قائمة العقود ---------- */
  Views.contracts = function (params) {
    var filter = (params && params.filter) || 'all';
    var rows = allRows();
    var counts = {
      all: rows.length,
      late: rows.filter(function (r) { return r.t.statusKey === 'late'; }).length,
      active: rows.filter(function (r) { return r.t.statusKey === 'active' || r.t.statusKey === 'due'; }).length,
      closed: rows.filter(function (r) { return r.t.statusKey === 'closed'; }).length
    };
    if (filter === 'late') rows = rows.filter(function (r) { return r.t.statusKey === 'late'; });
    else if (filter === 'active') rows = rows.filter(function (r) { return r.t.statusKey === 'active' || r.t.statusKey === 'due'; });
    else if (filter === 'closed') rows = rows.filter(function (r) { return r.t.statusKey === 'closed'; });
    rows.sort(function (a, b) {
      var rank = { late: 0, due: 1, active: 2, closed: 3, cancelled: 4 };
      var d = (rank[a.t.statusKey] || 9) - (rank[b.t.statusKey] || 9);
      return d !== 0 ? d : (b.c.createdAt || '').localeCompare(a.c.createdAt || '');
    });

    var h = '<div class="card"><div class="card-h"><h2>عقود التقسيط (' + rows.length + ')</h2>' +
      '<button class="btn sm" data-action="new-contract">' + U.icon('plus',17) + ' عقد جديد</button></div>' +
      '<div class="tabs" style="position:static;margin:0 0 10px;padding:0">' +
        chip('all', 'الكل', counts.all, filter) +
        chip('late', 'متأخر', counts.late, filter) +
        chip('active', 'منتظم', counts.active, filter) +
        chip('closed', 'مكتمل', counts.closed, filter) +
      '</div>';
    if (!rows.length) {
      h += emptyBox({ icon: 'doc', title: 'مفيش عقود هنا', text: 'اعمل عقد جديد واختار العميل والجهاز.', action: '<button class="btn" data-action="new-contract">' + U.icon('plus',17) + ' عقد جديد</button>' });
    } else {
      h += '<div class="list">' + rows.map(contractCard).join('') + '</div>';
    }
    h += '</div>';
    return h;

    function chip(key, label, n, cur2) {
      return '<button class="tab ' + (cur2 === key ? 'on' : '') + '" data-action="go" data-route="contracts/' + key + '">' +
        label + ' <span class="n" style="background:var(--line-2);color:var(--muted)">' + n + '</span></button>';
    }
  };

  /* ---------- تفاصيل العقد ---------- */
  Views.contractDetail = function (params) {
    var c = S.contract(params.id);
    if (!c) return emptyBox({ icon: 'search', title: 'العقد مش موجود', text: 'يمكن اتمسح. ارجع لقائمة العقود.', action: '<button class="btn" data-action="go" data-route="contracts">العقود</button>' });
    var t = S.totalsOf(c);
    var cu = S.customer(c.customerId);
    var dv = S.device(c.deviceId);
    var pays = S.paymentsOf(c.id);
    var nextNo = t.next ? t.next.no : null;
    var code = nextNo ? L.unlockCode(c.deviceSecret, nextNo) : '';
    var today = L.todayISO();

    var h = '';
    h += '<div class="row between" style="margin-bottom:8px">' +
      '<button class="btn sm ghost" data-action="go" data-route="contracts">' + U.icon('arrow',16) + ' العقود</button>' +
      '<span class="badge lg ' + (t.statusKey === 'late' ? 'bad' : t.statusKey === 'closed' ? 'brand' : 'ok') + '">' + U.esc(t.statusLabel) + '</span>' +
    '</div>';

    h += '<div class="card">' +
      '<div class="card-h"><div><h2 style="font-size:17px">' + U.esc(cu ? cu.name : 'عميل محذوف') + '</h2>' +
      '<div class="small muted">عقد ' + U.esc(c.code) + ' · ' + L.fmtShort(c.createdAt) + '</div></div>' +
      (cu ? '<button class="btn sm ghost" data-action="call" data-phone="' + U.attr(cu.phone) + '">' + U.icon('phone',17) + '</button>' : '') +
      '</div>' +
      '<div class="stats" style="grid-template-columns:1fr 1fr;margin-bottom:0">' +
        '<div class="stat gold"><div class="k">المتبقي</div><div class="v">' + L.money(t.outstanding) + ' <small>' + cur() + '</small></div></div>' +
        '<div class="stat ' + (t.overdueCount ? 'bad' : 'good') + '"><div class="k">' + (t.overdueCount ? 'متأخر (' + L.daysLateText(t.maxDaysLate) + ')' : 'المحصّل') + '</div>' +
        '<div class="v">' + L.money(t.overdueCount ? t.overdueAmount : t.paid) + ' <small>' + cur() + '</small></div></div>' +
      '</div>' +
      '<div class="bar" style="margin-top:10px"><i class="' + (t.overdueCount ? 'bad' : '') + '" style="width:' + t.progress + '%"></i></div>' +
      '<div class="tiny muted" style="margin-top:4px">اتدفع ' + L.money(t.paid) + ' من ' + L.money(t.financed) + ' (' + t.progress + '%) — ' + t.paidCount + ' من ' + t.months + ' قسط</div>' +
    '</div>';

    h += '<div class="card"><div class="card-h"><h2>' + U.icon('cash',17) + ' تسجيل دفعة</h2></div>' +
      '<div class="btn-row">' +
      (t.next ? '<button class="btn ok" data-action="pay" data-id="' + c.id + '">تحصيل ' + L.money(t.next.remaining) + ' ' + cur() + '</button>' : '') +
      '<button class="btn ghost" data-action="pay" data-id="' + c.id + '" data-other="1">مبلغ آخر</button>' +
      (cu && cu.phone ? '<a class="btn ghost" target="_blank" rel="noopener" href="' + U.attr(reminderLink()) + '">' + U.icon('chat',17) + ' واتساب تذكير</a>' : '') +
      '</div></div>';

    /* لوحة القفل */
    h += '<div class="card" style="border-color:var(--gold)">' +
      '<div class="card-h"><h2>' + U.icon('lock',17) + ' قفل الجهاز</h2>' +
        U.badge(c.lockState === 'locked' ? 'locked' : c.lockState === 'unlocked' ? 'unlocked' : 'unknown',
          c.lockState === 'locked' ? 'مقفول' : c.lockState === 'unlocked' ? 'مفتوح' : 'غير محدد') +
      '</div>';
    if (c.status === 'cancelled') {
      h += '<div class="small muted">العقد ملغي — القفل مش مستخدم.</div>';
    } else if (!nextNo) {
      h += '<div class="note">العقد خلص — الجهاز المفروض يكون مفتوح. لو مقفول، استخدم كود آخر قسط.</div>';
    } else {
      h += '<div class="small muted" style="margin-bottom:8px">كود فتح القفل للقسط رقم <b>' + nextNo + '</b> (اللي مستحق ' + L.fmtShort(t.next.due) + '):</div>' +
        '<div class="code-box"><span class="c" id="codeVal">' + code + '</span>' +
        '<button class="btn sm gold" data-action="copy-code" data-code="' + code + '">نسخ الكود</button></div>' +
        '<div class="tiny muted" style="margin-top:6px">الكود بيتولد من سر الجهاز (' + U.esc(c.deviceSecret) + ') ورقم القسط — نفس الكود لازم يطلع في تطبيق القفل على الموبايل.</div>' +
        '<div class="btn-row" style="margin-top:10px">' +
          '<button class="btn sm ghost" data-action="lock-state" data-id="' + c.id + '" data-state="locked">سجّل: اتقفل</button>' +
          '<button class="btn sm ghost" data-action="lock-state" data-id="' + c.id + '" data-state="unlocked">سجّل: اتفك</button>' +
          '<button class="btn sm ghost" data-action="go" data-route="lock">دليل القفل</button>' +
        '</div>';
    }
    h += '</div>';

    /* بيانات العقد */
    h += '<div class="card"><div class="card-h"><h2>بيانات العقد</h2>' +
      '<button class="btn sm ghost" data-action="edit-contract" data-id="' + c.id + '">تعديل</button></div>' +
      '<dl class="kv">' +
        kv('إجمالي التقسيط', L.money(c.total) + ' ' + cur()) +
        kv('المقدم', L.money(c.down) + ' ' + cur()) +
        kv('الممول (الباقي)', L.money(t.financed) + ' ' + cur()) +
        kv('عدد الأقساط', c.months + ' قسط') +
        kv('قيمة القسط', (t.months ? L.money(t.schedule[0].amount) : '—') + ' ' + cur()) +
        kv('أول قسط', L.fmtDate(c.firstDue)) +
        kv('يوم الاستحقاق', 'يوم ' + (L.parseISO(c.firstDue) ? L.parseISO(c.firstDue).getUTCDate() : '—') + ' من كل شهر') +
        kv('أيام السماح', (c.graceDays || 0) + ' يوم') +
        kv('سعر الجهاز نقدي', c.cashPrice ? L.money(c.cashPrice) + ' ' + cur() : '—') +
        kv('ربح العقد', L.money(c.total - (dv ? L.num(dv.cost) : 0)) + ' ' + cur()) +
        (c.notes ? kv('ملاحظات', c.notes) : '') +
      '</dl>' +
      '<div class="sep"></div>' +
      '<div class="btn-row">' +
        '<button class="btn sm ghost" data-action="print-statement" data-id="' + c.id + '">' + U.icon('print',17) + ' كشف حساب</button>' +
        '<button class="btn sm ghost" data-action="print-contract" data-id="' + c.id + '">' + U.icon('doc',17) + ' طباعة العقد</button>' +
        (c.status !== 'cancelled' ? '<button class="btn sm ghost" data-action="cancel-contract" data-id="' + c.id + '" style="color:var(--danger)">إلغاء العقد</button>' : '') +
      '</div>' +
    '</div>';

    /* العميل والجهاز */
    h += '<div class="card"><div class="card-h"><h2>العميل</h2>' +
      (cu ? '<button class="btn sm ghost" data-action="go" data-route="customer/' + cu.id + '">ملفه</button>' : '') + '</div>';
    if (cu) {
      var ni = L.nidCheck(cu.nid);
      h += '<dl class="kv">' +
        kv('الاسم', cu.name) +
        kv('الموبايل', cu.phone ? '<a href="tel:' + U.attr(cu.phone) + '">' + U.esc(cu.phone) + '</a>' : '—') +
        kv('الرقم القومي', cu.nid ? U.esc(cu.nid) + (ni.ok ? ' <span class="badge ok">سليم</span>' : ni.empty ? '' : ' <span class="badge warn">راجعه</span>') : '—') +
        (ni.ok ? kv('تاريخ الميلاد', L.fmtDate(ni.birth)) : '') +
        (cu.address ? kv('العنوان', cu.address) : '') +
      '</dl>';
    } else h += '<div class="small muted">العميل مش موجود في قاعدة البيانات.</div>';
    h += '</div>';

    h += '<div class="card"><div class="card-h"><h2>الجهاز</h2>' +
      (dv ? '<button class="btn sm ghost" data-action="edit-device" data-id="' + dv.id + '">تعديل</button>' : '') + '</div>';
    if (dv) {
      h += '<dl class="kv">' +
        kv('الموديل', S.deviceLabel(dv)) +
        kv('IMEI', dv.imei ? '<span class="mono" dir="ltr">' + U.esc(dv.imei) + '</span>' : '—') +
        kv('السيريال', dv.serial || '—') +
        kv('اللون', dv.color || '—') +
        kv('تكلفة الجهاز', L.money(dv.cost) + ' ' + cur()) +
        kv('سر القفل', '<span class="mono">' + U.esc(c.deviceSecret) + '</span>') +
      '</dl>';
    } else h += '<div class="small muted">الجهاز مش موجود في المخزن.</div>';
    h += '</div>';

    /* جدول الأقساط */
    h += '<div class="card"><div class="card-h"><h2>جدول الأقساط</h2><span class="hint">' + t.paidCount + '/' + t.months + '</span></div><div class="sched">';
    t.schedule.forEach(function (i) {
      var cls = i.status === 'paid' ? 'paid' : i.status === 'late' ? 'late' : '';
      var isNext = t.next && i.no === t.next.no;
      var label = i.status === 'paid' ? 'مدفوع' : i.status === 'late' ? L.daysLateText(i.daysLate) :
        i.due === today ? 'النهارده' : L.fmtShort(i.due);
      h += '<div class="row-i ' + cls + (isNext ? ' next' : '') + '">' +
        '<div class="n">' + i.no + '</div>' +
        '<div class="d"><b>' + L.fmtShort(i.due) + '</b> <span class="tiny muted">' + label + '</span>' +
        (i.applied > 0 && i.remaining > 0 ? '<div class="tiny muted">اتدفع منه ' + L.money(i.applied) + '</div>' : '') + '</div>' +
        '<div class="a">' + L.money(i.remaining > 0 ? i.remaining : i.amount) + '</div>' +
        (i.remaining > 0 && c.status !== 'cancelled' ? '<button class="btn sm ghost" data-action="pay" data-id="' + c.id + '" data-amount="' + i.remaining + '">دفع</button>' : '') +
      '</div>';
    });
    h += '</div></div>';

    /* المدفوعات */
    h += '<div class="card"><div class="card-h"><h2>المدفوعات (' + pays.length + ')</h2></div>';
    if (!pays.length) h += '<div class="small muted">مفيش دفعات مسجلة.</div>';
    else {
      h += '<div class="list">' + pays.slice().reverse().map(function (p) {
        return rowItem({
          avatar: U.icon('check',16),
          title: L.money(p.amount) + ' ' + cur() + ' <span class="badge">' + U.esc(p.method) + '</span>',
          sub: L.fmtDate(p.date) + ' · إيصال ' + U.esc(p.receiptNo) + (p.note ? ' · ' + U.esc(p.note) : ''),
          attrs: 'data-action="receipt" data-id="' + p.id + '"'
        });
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;

    function kv(k, v) { return '<dt>' + k + '</dt><dd>' + v + '</dd>'; }
    function reminderLink() {
      var kind = t.overdueCount ? 'late' : 'due';
      var text = L.reminderText({
        kind: kind, shopName: shopName(), shopPhone: S.state().shop.phone,
        customerName: cu.name, deviceName: devName(c.deviceId),
        daysLate: t.maxDaysLate, amount: t.overdueCount ? t.overdueAmount : (t.next ? t.next.remaining : 0),
        due: t.overdueCount ? t.schedule.filter(function (x) { return x.status === 'late'; })[0].due : (t.next ? t.next.due : today),
        outstanding: t.outstanding
      });
      return L.waLink(cu.phone, text);
    }
  };

  Views._helpers = { shopName: shopName, cur: cur, allRows: allRows, activeRows: activeRows, custName: custName, devName: devName, rowItem: rowItem, emptyBox: emptyBox, contractCard: contractCard };
})();
