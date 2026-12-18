/* ===== نظام البروفسير — شاشة لوحة التحكم ودليل الحسابات ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, card = P.card, chip = P.chip, kpi = P.kpi, dAr = P.dAr, fmt = P.fmt;
  var App = P.App, views = P.views;

  /* ---------------- لوحة التحكم ---------------- */
  views.dashboard = function () {
    var DB = P.DB, p = P.period(), asOf = DB.settings.periodTo;
    var bs = P.balanceSheet(asOf), inc = P.incomeStatement(p.from, p.to), vat = P.vatReport(p.from, p.to);
    var cash = P.sum(P.cashAccounts(), function (a) { return P.cashBal(a.code); });
    var ar = P.dispBal('1103'), ap = P.dispBal('2101');
    var series = P.monthlySeries(6);
    var mx = Math.max.apply(null, series.map(function (x) { return Math.max(x.rev, x.exp); }).concat([1]));
    var bars = series.map(function (x) {
      return '<div class="col"><div class="pair">' +
        '<div class="bar" style="height:' + Math.max(3, Math.round(x.rev / mx * 100)) + '%" title="إيرادات: ' + fmt(x.rev) + '"><span>' + Math.round(x.rev / 1000) + 'k</span></div>' +
        '<div class="bar alt" style="height:' + Math.max(3, Math.round(x.exp / mx * 100)) + '%" title="مصروفات: ' + fmt(x.exp) + '"></div>' +
        '</div><div class="cap">' + x.label.split(' ')[0] + '</div></div>';
    }).join('');

    var expTop = inc.exps.slice().sort(function (a, b) { return b.val - a.val; }).slice(0, 4);
    var expTotal = P.sum(inc.exps, function (x) { return x.val; }) || 1;
    var colors = ['#0d6b5f', '#c79a3e', '#12558f', '#6b7c93'];
    var acc = 0, stops = [];
    expTop.forEach(function (x, i) {
      var pct = x.val / expTotal * 100;
      stops.push(colors[i] + ' ' + acc.toFixed(1) + '% ' + (acc + pct).toFixed(1) + '%');
      acc += pct;
    });
    if (acc < 100) stops.push('#e8eef6 ' + acc.toFixed(1) + '% 100%');
    var donutLegend = expTop.map(function (x, i) {
      return '<div style="display:flex;align-items:center;gap:7px;font-size:11.5px;margin-bottom:6px"><i style="width:9px;height:9px;border-radius:3px;background:' + colors[i] + ';display:inline-block"></i><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.name) + '</span><b class="tnum">' + fmt(x.val) + '</b></div>';
    }).join('');

    var last = DB.entries.slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.id < b.id ? 1 : -1); }).slice(0, 7);
    var lastRows = last.map(function (e) {
      var t = P.entryTotals(e);
      return '<tr class="clickable" onclick="App.viewEntry(\'' + e.id + '\')"><td class="strong">' + esc(e.no) + '</td><td>' + dAr(e.date) + '</td><td>' + esc(e.desc.length > 46 ? e.desc.slice(0, 45) + '…' : e.desc) + '</td><td class="t-center hide-sm">' + P.srcChip(e.source) + '</td><td class="t-left amt">' + money(t.d) + '</td></tr>';
    }).join('');

    var topCust = DB.customers.map(function (c) { return { c: c, bal: P.partyBalance(c.id) }; }).sort(function (a, b) { return b.bal - a.bal; }).slice(0, 5);
    var custRows = topCust.map(function (x) {
      return '<tr><td class="strong">' + esc(x.c.name) + '<div class="tiny muted">' + esc(x.c.phone) + '</div></td><td class="t-left amt">' + money(x.bal) + '</td><td><button class="btn btn-sm" onclick="App.statement(\'' + x.c.id + '\')">كشف</button></td></tr>';
    }).join('');

    var html = P.pageHead('أهلاً ' + esc(P.ST.user.split(' ')[0]), 'ملخص حسابات ' + esc(DB.company.name) + ' — الفترة من ' + dAr(p.from) + ' إلى ' + dAr(p.to),
      '<button class="btn" onclick="App.go(\'reports\')">' + ic('print') + ' التقارير</button>' +
      '<button class="btn btn-pri" onclick="App.newEntry()">' + ic('plus') + ' قيد جديد</button>');

    if (window.PWA && PWA.available()) {
      html += '<div class="install-banner no-print"><div class="ib-ic">' + ic('download') + '</div><div><b>سطّب نظام البروفسير على الجهاز</b><span>أيقونة على الشاشة الرئيسية، يفتح في نافذة لوحده، ويشتغل من غير نت — بياناتك بتفضل زي ما هي.</span></div><button class="btn btn-gold" onclick="PWA.install()">تسطيب البرنامج</button></div>';
    }
    html += '<div class="grid g-4 mb">' +
      kpi({ label: 'إجمالي الأصول', value: money(bs.totalAssets), icon: 'building', sub: 'ميزانية ' + dAr(asOf), color: 'k-green' }) +
      kpi({ label: 'صافي الربح (الفترة)', value: money(inc.net), icon: 'chart', sub: (inc.net >= 0 ? 'ربح' : 'خسارة') + ' من ' + dAr(p.from), color: inc.net >= 0 ? 'k-green' : 'k-red' }) +
      kpi({ label: 'إجمالي الإيرادات', value: money(inc.totalRev), icon: 'tag', sub: 'تكلفة المبيعات ' + fmt(inc.cogs), color: 'k-gold' }) +
      kpi({ label: 'النقدية والبنوك', value: money(cash), icon: 'wallet', sub: P.cashAccounts().length + ' خزينة وحساب بنكي' }) +
      '</div>';
    html += '<div class="grid g-4 mb">' +
      kpi({ label: 'مديونية العملاء', value: money(ar), icon: 'users', sub: DB.customers.length + ' عميل', color: 'k-amber' }) +
      kpi({ label: 'مستحقات الموردين', value: money(ap), icon: 'building', sub: DB.suppliers.length + ' مورد', color: 'k-red' }) +
      kpi({ label: 'ضريبة القيمة المضافة', value: money(vat.totalDue), icon: 'percent', sub: 'مسدد ' + fmt(vat.totalPaid) + ' · متبقي ' + fmt(vat.totalLeft), color: 'k-gold' }) +
      kpi({ label: 'قيود الفترة', value: fmt(DB.entries.length), icon: 'doc', sub: DB.invoices.length + ' فاتورة · ' + DB.returns.length + ' مرتجع' }) +
      '</div>';

    html += '<div class="grid g-2-1 mb">' +
      card('الإيرادات والمصروفات شهريًا', '<div class="card-body"><div class="legend mb"><span><i style="background:#12558f"></i>الإيرادات</span><span><i style="background:#c79a3e"></i>المصروفات</span></div><div class="bars">' + bars + '</div></div>') +
      card('توزيع المصروفات', '<div class="card-body"><div class="donut-wrap"><div class="donut" style="background:conic-gradient(' + stops.join(',') + ')"></div><div style="flex:1;min-width:130px">' + donutLegend + '</div></div></div>') +
      '</div>';

    html += '<div class="grid g-2-1">' +
      card('آخر القيود', '<div class="table-wrap"><table class="tb"><thead><tr><th>رقم القيد</th><th>التاريخ</th><th>البيان</th><th class="t-center hide-sm">النوع</th><th class="t-left">المبلغ</th></tr></thead><tbody>' + lastRows + '</tbody></table></div>',
        '<button class="btn btn-sm" onclick="App.go(\'journal\')">كل القيود</button>') +
      card('أكبر أرصدة العملاء', '<div class="table-wrap"><table class="tb"><thead><tr><th>العميل</th><th class="t-left">الرصيد</th><th></th></tr></thead><tbody>' + custRows + '</tbody></table></div>') +
      '</div>';

    html += '<div class="notice mt">' + ic('alert') + '<div>البيانات المعروضة تجريبية بالكامل لشركة «' + esc(DB.company.name) + '» — ٣ شهور حركات (سبتمبر إلى نوفمبر ٢٠٢٦) وكل الأرقام متوازنة. تقدر تعدّل أو تضيف قيودك الحقيقية من «القيود اليومية».</div></div>';
    return html;
  };

  /* ---------------- دليل الحسابات ---------------- */
  function treeRows(code, depth) {
    var a = P.acc(code); if (!a) return '';
    var ch = P.kids(code);
    var bal = P.dispBal(code);
    var cls = depth === 1 ? 'lv1' : depth === 2 ? 'lv2' : 'lv3';
    var ind = depth > 1 ? '<span class="ind"></span>' : '';
    var typeLabel = { asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' }[a.type] || '';
    var row = '<tr class="tree-row ' + cls + '">' +
      '<td><div class="nm">' + ind + '<span class="code">' + esc(a.code) + '</span><span>' + esc(a.name) + '</span>' +
      (a.note === 'cash' ? ' ' + chip('خزينة', 'green') : a.note === 'bank' ? ' ' + chip('بنك', 'blue') : '') +
      (a.note === 'customer' ? ' ' + chip('عملاء', 'amber') : a.note === 'supplier' ? ' ' + chip('موردون', 'amber') : '') +
      (a.note === 'contra' ? ' ' + chip('مجمع', 'gray') : '') +
      '</div></td>' +
      '<td class="t-center hide-sm">' + (depth === 1 ? chip(typeLabel, 'gray') : '') + '</td>' +
      '<td class="t-center tiny muted hide-sm">' + (ch.length ? ch.length + ' حساب' : 'حساب فرعي') + '</td>' +
      '<td class="t-left amt strong">' + money(bal) + '</td>' +
      '<td class="t-center no-print">' + (ch.length ? '' : '<button class="btn btn-sm" onclick="App.openLedger(\'' + a.code + '\')">حركة</button>') + '</td>' +
      '</tr>';
    ch.forEach(function (c) { row += treeRows(c.code, depth + 1); });
    return row;
  }

  views.accounts = function () {
    var q = (P.ST.filter.accQ || '').trim();
    var html = P.pageHead('دليل الحسابات', 'شجرة الحسابات — ' + P.DB.accounts.length + ' حساب · الأرصدة حتى ' + dAr(P.DB.settings.periodTo),
      '<button class="btn" onclick="App.go(\'trial\')">' + ic('scale') + ' ميزان المراجعة</button>' +
      '<button class="btn btn-pri" onclick="App.newAccount()">' + ic('plus') + ' حساب جديد</button>');
    html += '<div class="card mb"><div class="toolbar"><div class="field" style="min-width:260px"><label>بحث بالاسم أو الكود</label><input value="' + esc(q) + '" onchange="App.setFilter(\'accQ\',this.value)" placeholder="مثال: 1103 أو العملاء"></div>' +
      '<div class="field"><label>&nbsp;</label><button class="btn" onclick="App.setFilter(\'accQ\',\'\')">مسح البحث</button></div></div>';
    var body = '';
    if (q) {
      var hits = P.DB.accounts.filter(function (a) { return a.name.indexOf(q) > -1 || a.code.indexOf(q) > -1; });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الكود</th><th>اسم الحساب</th><th class="t-center hide-sm">النوع</th><th class="t-center hide-sm">المستوى</th><th class="t-left">الرصيد</th><th></th></tr></thead><tbody>' +
        (hits.length ? hits.map(function (a) {
          return '<tr><td class="tnum">' + esc(a.code) + '</td><td class="strong">' + esc(a.name) + '</td><td class="t-center hide-sm">' + chip(({ asset: 'أصول', liability: 'التزامات', equity: 'حقوق ملكية', revenue: 'إيرادات', expense: 'مصروفات' }[a.type] || ''), 'gray') + '</td><td class="t-center hide-sm">' + a.level + '</td><td class="t-left amt">' + money(P.dispBal(a.code)) + '</td><td class="t-center no-print"><button class="btn btn-sm" onclick="App.openLedger(\'' + a.code + '\')">حركة</button></td></tr>';
        }).join('') : '<tr><td colspan="6" class="tb-empty">مفيش حساب بالاسم ده</td></tr>') + '</tbody></table></div>';
    } else {
      var rows = '';
      P.kids('').forEach(function (a) { rows += treeRows(a.code, 1); });
      body = '<div class="table-wrap"><table class="tb"><thead><tr><th>الحساب</th><th class="t-center hide-sm">النوع</th><th class="t-center hide-sm">التفريع</th><th class="t-left">الرصيد</th><th class="t-center no-print"></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }
    html += body + '</div>';
    html += '<div class="notice">' + ic('alert') + '<div>الأرصدة بتتحسب من كل القيود لحد ' + dAr(P.DB.settings.periodTo) + '. الحسابات اللي عليها حركة مايصحّ حذفها — عشان كده بنمنع الحذف ونسمح بقيد عكسي بدلًا منه.</div></div>';
    return html;
  };

  App.setFilter = function (k, v) { P.ST.filter[k] = v; P.render(); };
  App.openLedger = function (code) { P.ST.args.acc = code; P.go('ledger'); };
  App.newAccount = function () {
    var groups = P.DB.accounts.filter(function (a) { return P.kids(a.code).length > 0; });
    var opts = groups.map(function (a) { return '<option value="' + a.code + '">' + esc(a.code + ' — ' + a.name) + '</option>'; }).join('');
    var body = '<div class="form-grid c2">' +
      '<div class="field"><label>الحساب الأب <span class="req">*</span></label><select id="acParent">' + opts + '</select></div>' +
      '<div class="field"><label>كود الحساب <span class="req">*</span></label><input id="acCode" placeholder="مثال: 5112" style="direction:ltr"></div>' +
      '<div class="field span2"><label>اسم الحساب <span class="req">*</span></label><input id="acName" placeholder="مثال: مصروف دعاية وإعلان"></div>' +
      '<div class="field span2"><label>ملاحظات</label><input id="acNote" placeholder="وصف مختصر (اختياري)"></div></div>' +
      '<div class="notice mt">' + ic('alert') + '<div>نوع الحساب بياخده من الحساب الأب تلقائيًا، والرصيد الافتتاحي بيتسجل بقيد افتتاحي من شاشة القيود اليومية.</div></div>';
    P.modal('حساب جديد', body, '<button class="btn" onclick="App.closeModal()">إلغاء</button><button class="btn btn-pri" onclick="App.saveAccount()">حفظ الحساب</button>');
  };
  App.saveAccount = function () {
    var parent = document.getElementById('acParent').value;
    var code = (document.getElementById('acCode').value || '').trim();
    var name = (document.getElementById('acName').value || '').trim();
    if (!/^\d{3,6}$/.test(code)) return P.toast('الكود لازم يكون أرقام فقط (٣ خانات على الأقل)', 'err');
    if (!name) return P.toast('اكتب اسم الحساب', 'err');
    if (P.acc(code)) return P.toast('الكود ده مستخدم بالفعل', 'err');
    var pa = P.acc(parent);
    P.DB.accounts.push({ code: code, name: name, type: pa.type, parent: parent, level: (pa.level || 1) + 1, note: document.getElementById('acNote').value || '' });
    P.persist(); P.closeModal(); P.toast('تم إضافة الحساب', 'ok'); P.render();
  };
})(window.PROF);
