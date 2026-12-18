/* ===== نظام البروفسير — الميزانية العمومية وقائمة الدخل ===== */
(function (P) {
  'use strict';
  var esc = P.esc, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2;
  var App = P.App, views = P.views;

  /* ---------------- الميزانية العمومية ---------------- */
  views.balance = function () {
    var asOf = P.ST.filter.bAsOf || P.DB.settings.periodTo;
    var bs = P.balanceSheet(asOf);
    function col(title, arr, total, totalLabel) {
      var rows = '';
      arr.forEach(function (g) {
        rows += '<tr class="grp"><td>' + esc(g.code + ' — ' + g.name) + '</td><td class="t-left amt">' + fmt2(g.val) + '</td></tr>';
        (g.sub || []).forEach(function (s) {
          if (Math.abs(s.val) < 0.005) return;
          rows += '<tr><td class="rep-ind">' + esc(s.name) + '</td><td class="t-left amt">' + fmt2(s.val) + '</td></tr>';
        });
      });
      return '<div class="bs-col"><h4>' + title + '</h4><table><tbody>' + rows +
        '<tr class="tot"><td>' + totalLabel + '</td><td class="t-left amt">' + fmt2(total) + '</td></tr></tbody></table></div>';
    }
    var assets = col('الأصول', bs.assets, bs.totalAssets, 'إجمالي الأصول');
    var equityRows = bs.equity.map(function (e) {
      return '<tr' + (e.profit ? ' class="grp"' : '') + '><td>' + esc(e.name) + '</td><td class="t-left amt">' + fmt2(e.val) + '</td></tr>';
    }).join('');
    var liabRows = '';
    bs.liabs.forEach(function (g) {
      liabRows += '<tr class="grp"><td>' + esc(g.code + ' — ' + g.name) + '</td><td class="t-left amt">' + fmt2(g.val) + '</td></tr>';
      (g.sub || []).forEach(function (s) { if (Math.abs(s.val) < 0.005) return; liabRows += '<tr><td class="rep-ind">' + esc(s.name) + '</td><td class="t-left amt">' + fmt2(s.val) + '</td></tr>'; });
    });
    var right = '<div class="bs-col"><h4>الالتزامات وحقوق الملكية</h4><table><tbody>' +
      '<tr class="grp"><td>الالتزامات</td><td class="t-left amt">' + fmt2(bs.totalLiab) + '</td></tr>' + liabRows +
      '<tr class="grp"><td>حقوق الملكية</td><td class="t-left amt">' + fmt2(bs.totalEquity) + '</td></tr>' + equityRows +
      '<tr class="tot"><td>إجمالي الالتزامات وحقوق الملكية</td><td class="t-left amt">' + fmt2(bs.totalLiabEq) + '</td></tr></tbody></table></div>';
    var ok = Math.abs(bs.diff) < 0.01;
    var html = P.pageHead('الميزانية العمومية', 'مركز مالي في ' + dAr(asOf),
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button><button class="btn" onclick="App.exportBalanceCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb no-print"><div class="toolbar">' +
      '<div class="field"><label>الميزانية في تاريخ</label><input type="date" value="' + asOf + '" onchange="App.setFilter(\'bAsOf\',this.value)"></div>' +
      '<div class="field"><label>&nbsp;</label><div style="padding-top:6px">' + (ok ? chip('الأصول = الالتزامات + حقوق الملكية ✓', 'green') : chip('فرق ' + fmt2(bs.diff), 'red')) + '</div></div></div></div>';
    html += '<div class="rep-doc">' + P.repHead('الميزانية العمومية', 'في ' + dAr(asOf)) +
      '<div class="bs-grid">' + assets + right + '</div>' +
      '<div class="rep-note">الأرقام بالجنيه المصري. صافي ربح الفترة محسوب من الإيرادات ناقص المصروفات من أول المدة لحد تاريخ الميزانية، وبيظهر داخل حقوق الملكية لحد ما يتقفل في نهاية السنة المالية.</div>' +
      '<div class="rep-sign"><div>المحاسب</div><div>المدير المالي</div><div>رئيس مجلس الإدارة</div></div></div>';
    return html;
  };
  App.exportBalanceCSV = function () {
    var asOf = P.ST.filter.bAsOf || P.DB.settings.periodTo, bs = P.balanceSheet(asOf);
    var rows = [['البند', 'المبلغ']];
    bs.assets.forEach(function (g) { rows.push([g.code + ' — ' + g.name, g.val.toFixed(2)]); (g.sub || []).forEach(function (s) { rows.push(['   ' + s.name, s.val.toFixed(2)]); }); });
    rows.push(['إجمالي الأصول', bs.totalAssets.toFixed(2)]);
    bs.liabs.forEach(function (g) { rows.push([g.code + ' — ' + g.name, g.val.toFixed(2)]); (g.sub || []).forEach(function (s) { rows.push(['   ' + s.name, s.val.toFixed(2)]); }); });
    rows.push(['إجمالي الالتزامات', bs.totalLiab.toFixed(2)]);
    bs.equity.forEach(function (e) { rows.push([e.name, e.val.toFixed(2)]); });
    rows.push(['إجمالي حقوق الملكية', bs.totalEquity.toFixed(2)], ['الإجمالي', bs.totalLiabEq.toFixed(2)]);
    P.csvDownload('balance-sheet.csv', rows);
  };

  /* ---------------- قائمة الدخل ---------------- */
  views.income = function () {
    var p = P.period(), inc = P.incomeStatement(p.from, p.to);
    var base = inc.totalRev || 1;
    function line(label, val, cls, indent) {
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td' + (indent ? ' class="rep-ind"' : '') + '>' + esc(label) + '</td><td class="t-left amt">' + fmt2(val) + '</td><td class="t-left amt muted">' + (val / base * 100).toFixed(1) + '%</td></tr>';
    }
    var body = '';
    body += line('الإيرادات', inc.totalRev, 'grp');
    inc.revs.forEach(function (r) { body += line(r.name, r.val, '', true); });
    body += line('تكلفة المبيعات', -inc.cogs, 'grp');
    body += line('إجمالي الربح', inc.gross, 'rep-sub');
    body += line('المصروفات العمومية والإدارية', -inc.totalAdmin, 'grp');
    inc.admin.forEach(function (r) { body += line(r.name, -r.val, '', true); });
    if (inc.sell.length) {
      body += line('مصروفات البيع والتوزيع', -inc.totalSell, 'grp');
      inc.sell.forEach(function (r) { body += line(r.name, -r.val, '', true); });
    }
    if (inc.other.length) {
      body += line('مصروفات أخرى', -inc.totalOther, 'grp');
      inc.other.forEach(function (r) { body += line(r.name, -r.val, '', true); });
    }
    body += line('إجمالي المصروفات', -inc.totalExp, 'rep-sub');
    body += '<tr class="rep-tot"><td>' + (inc.net >= 0 ? 'صافي الربح' : 'صافي الخسارة') + '</td><td class="t-left amt">' + fmt2(inc.net) + '</td><td class="t-left amt muted">' + (inc.net / base * 100).toFixed(1) + '%</td></tr>';

    var html = P.pageHead('قائمة الدخل', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to),
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button><button class="btn" onclick="App.exportIncomeCSV()">' + ic('download') + ' CSV</button>');
    html += '<div class="card mb no-print"><div class="toolbar">' +
      '<div class="field"><label>من تاريخ</label><input type="date" value="' + p.from + '" onchange="App.setPeriod(\'from\',this.value)"></div>' +
      '<div class="field"><label>إلى تاريخ</label><input type="date" value="' + p.to + '" onchange="App.setPeriod(\'to\',this.value)"></div>' +
      '<div class="field"><label>&nbsp;</label><div style="padding-top:6px">' + (inc.net >= 0 ? chip('ربح ' + fmt2(inc.net) + ' ج.م', 'green') : chip('خسارة ' + fmt2(-inc.net) + ' ج.م', 'red')) + '</div></div></div></div>';
    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'الإيرادات', value: P.money(inc.totalRev), color: 'k-green' }) +
      P.kpi({ label: 'تكلفة المبيعات', value: P.money(inc.cogs), color: 'k-gold' }) +
      P.kpi({ label: 'إجمالي الربح', value: P.money(inc.gross), sub: 'هامش ' + (inc.gross / base * 100).toFixed(1) + '%', color: 'k-green' }) +
      P.kpi({ label: 'صافي الربح', value: P.money(inc.net), sub: 'هامش ' + (inc.net / base * 100).toFixed(1) + '%', color: inc.net >= 0 ? 'k-green' : 'k-red' }) + '</div>';
    html += '<div class="rep-doc">' + P.repHead('قائمة الدخل', 'من ' + dAr(p.from) + ' إلى ' + dAr(p.to)) +
      '<div class="table-wrap"><table class="tb"><thead><tr><th>البند</th><th class="t-left">المبلغ (ج.م)</th><th class="t-left">% من الإيرادات</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="rep-note">مردودات المبيعات والخصم المسموح به بيخصموا من الإيرادات تلقائيًا. الأرقام من القيود المسجلة في الفترة المحددة.</div>' +
      '<div class="rep-sign"><div>المحاسب</div><div>المدير المالي</div></div></div>';
    return html;
  };
  App.exportIncomeCSV = function () {
    var p = P.period(), inc = P.incomeStatement(p.from, p.to), rows = [['البند', 'المبلغ']];
    rows.push(['الإيرادات', inc.totalRev.toFixed(2)]);
    inc.revs.forEach(function (r) { rows.push(['   ' + r.name, r.val.toFixed(2)]); });
    rows.push(['تكلفة المبيعات', (-inc.cogs).toFixed(2)], ['إجمالي الربح', inc.gross.toFixed(2)]);
    inc.admin.forEach(function (r) { rows.push(['   ' + r.name, (-r.val).toFixed(2)]); });
    inc.sell.forEach(function (r) { rows.push(['   ' + r.name, (-r.val).toFixed(2)]); });
    inc.other.forEach(function (r) { rows.push(['   ' + r.name, (-r.val).toFixed(2)]); });
    rows.push(['إجمالي المصروفات', (-inc.totalExp).toFixed(2)], ['صافي الربح', inc.net.toFixed(2)]);
    P.csvDownload('income-statement.csv', rows);
  };
})(window.PROF);
