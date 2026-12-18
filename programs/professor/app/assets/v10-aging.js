/* ===== نظام البروفسير — أعمار الديون (مين مدينك وكام يوم) ===== */
(function (P) {
  'use strict';
  var esc = P.esc, money = P.money, ic = P.ic, chip = P.chip, dAr = P.dAr, fmt2 = P.fmt2, r2 = P.r2;
  var App = P.App, views = P.views;
  var BUCKETS = [30, 60, 90];   // 0-30 / 31-60 / 61-90 / +90

  function today() { return P.nowISO().slice(0, 10); }
  function days(a, b) { return Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000)); }

  /* رصيد كل عميل موزّع على فواتيره الآجلة بالترتيب (FIFO):
     الفاتورة الأقدم تتسدد الأول — المرتجعات بتخصم من فاتورتها، والتحصيلات بتتوزع بالترتيب. */
  function aging() {
    var out = [];
    var custs = P.DB.customers || [];
    var t = today();
    custs.forEach(function (c) {
      var invs = (P.DB.invoices || []).filter(function (i) {
        return i.type === 'sale' && i.partyId === c.id && i.pay === 'credit';
      }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      if (!invs.length) return;
      // مرتجع بيع لكل فاتورة
      var retByInv = {};
      (P.DB.returns || []).forEach(function (rt) {
        if (rt.type !== 'sale') return;
        if (rt.invoiceId) retByInv[rt.invoiceId] = r2((retByInv[rt.invoiceId] || 0) + (+rt.total || 0));
      });
      // تحصيلات العميل (كلها بتتوزع بالترتيب)
      var paid = P.sum((P.DB.payments || []).filter(function (p) { return p.partyId === c.id; }), function (p) { return +p.amount || 0; });
      paid = r2(paid);
      var rows = [], total = 0;
      invs.forEach(function (i) {
        var due = r2((+i.total || 0) - (retByInv[i.id] || 0));
        if (due <= 0) { return; }
        var take = Math.min(paid, due);
        paid = r2(paid - take);
        var left = r2(due - take);
        if (left <= 0.005) return;
        rows.push({ id: i.id, no: i.no, date: i.date, total: r2(i.total), due: due, left: left, age: days(i.date, t) });
        total = r2(total + left);
      });
      if (!rows.length) return;
      var b = { d30: 0, d60: 0, d90: 0, d90p: 0 };
      rows.forEach(function (r) {
        if (r.age <= BUCKETS[0]) b.d30 = r2(b.d30 + r.left);
        else if (r.age <= BUCKETS[1]) b.d60 = r2(b.d60 + r.left);
        else if (r.age <= BUCKETS[2]) b.d90 = r2(b.d90 + r.left);
        else b.d90p = r2(b.d90p + r.left);
      });
      var opening = r2(((P.DB.partyOpening || {})[c.id]) || 0);
      out.push({ id: c.id, name: c.name, phone: c.phone || '', rows: rows, b: b, total: total, opening: opening, oldest: rows.length ? rows[0].age : 0 });
    });
    out.sort(function (a, b) { return b.total - a.total; });
    return out;
  }
  P.agingReport = aging;

  views.aging = function () {
    var data = aging();
    var tot = { d30: 0, d60: 0, d90: 0, d90p: 0, all: 0 };
    data.forEach(function (c) {
      tot.d30 = r2(tot.d30 + c.b.d30); tot.d60 = r2(tot.d60 + c.b.d60);
      tot.d90 = r2(tot.d90 + c.b.d90); tot.d90p = r2(tot.d90p + c.b.d90p);
      tot.all = r2(tot.all + c.total);
    });
    var html = P.pageHead('أعمار الديون', 'مين مدينك وكام يوم — من ' + data.length + ' عميل عندهم فواتير آجلة',
      '<button class="btn" onclick="App.printDoc()">' + ic('print') + ' طباعة</button>');

    html += '<div class="grid g-4 mb">' +
      P.kpi({ label: 'إجمالي المدين', value: money(tot.all), color: 'k-red' }) +
      P.kpi({ label: 'حتى 30 يوم', value: money(tot.d30), color: 'k-green' }) +
      P.kpi({ label: '31 – 60 يوم', value: money(tot.d60), color: 'k-gold' }) +
      P.kpi({ label: 'أكتر من 90 يوم', value: money(r2(tot.d90 + tot.d90p)), color: 'k-red' }) +
      '</div>';

    var rows = data.map(function (c) {
      return '<tr class="clickable" onclick="App.agingDetail(\'' + c.id + '\')">' +
        '<td class="strong">' + esc(c.name) + (c.phone ? '<div class="tiny muted" style="direction:ltr;text-align:right">' + esc(c.phone) + '</div>' : '') + '</td>' +
        '<td class="t-left amt">' + fmt2(c.b.d30) + '</td><td class="t-left amt">' + fmt2(c.b.d60) + '</td>' +
        '<td class="t-left amt hide-sm">' + fmt2(c.b.d90) + '</td><td class="t-left amt hide-sm ' + (c.b.d90p > 0 ? 'neg' : '') + '">' + fmt2(c.b.d90p) + '</td>' +
        '<td class="t-left amt strong">' + fmt2(c.total) + '</td>' +
        '<td class="t-center hide-sm">' + chip(c.oldest + ' يوم', c.oldest > 90 ? 'red' : c.oldest > 60 ? 'gold' : 'green') + '</td></tr>';
    }).join('');

    html += P.card('توزيع أرصدة العملاء',
      '<div class="table-wrap"><table class="tb"><thead><tr><th>العميل</th><th class="t-left">0-30</th><th class="t-left">31-60</th><th class="t-left hide-sm">61-90</th><th class="t-left hide-sm">+90</th><th class="t-left">الإجمالي</th><th class="t-center hide-sm">أقدم فاتورة</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="tb-empty">مفيش أرصدة آجلة — كل الفواتير مدفوعة أو مفيش فواتير آجلة</td></tr>') +
      (rows ? '<tr class="rep-tot"><td>الإجمالي</td><td class="t-left amt">' + fmt2(tot.d30) + '</td><td class="t-left amt">' + fmt2(tot.d60) + '</td><td class="t-left amt hide-sm">' + fmt2(tot.d90) + '</td><td class="t-left amt hide-sm">' + fmt2(tot.d90p) + '</td><td class="t-left amt">' + fmt2(tot.all) + '</td><td></td></tr>' : '') +
      '</tbody></table></div>' +
      '<div class="tiny muted" style="padding:10px 14px">الحساب: كل فاتورة آجلة تتسدد الأول بالأقدم، والمرتجعات بتخصم من فاتورتها، والتحصيلات بتتوزع بالترتيب. دوس على أي عميل تشوف فواتيره واحد واحد.</div>', '', 'mb');

    html += P.card('أكبر ٥ مدينين', '<div class="card-body">' +
      (data.slice(0, 5).map(function (c, i) {
        return '<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px solid rgba(0,0,0,.06)"><span>' + (i + 1) + '. ' + esc(c.name) + '</span><b>' + fmt2(c.total) + ' ج.م</b></div>';
      }).join('') || '<div class="muted">مفيش بيانات</div>') + '</div>');
    return html;
  };

  App.agingDetail = function (cid) {
    var c = P.byId(P.DB.customers || [], cid);
    if (!c) return;
    var d = aging().filter(function (x) { return x.id === cid; })[0];
    if (!d) return P.toast('مفيش أرصدة آجلة للعميل ده');
    var rows = d.rows.map(function (r) {
      return '<tr><td class="tnum strong">' + esc(r.no) + '</td><td class="nowrap">' + dAr(r.date) + '</td>' +
        '<td class="t-left amt">' + fmt2(r.total) + '</td><td class="t-left amt strong">' + fmt2(r.left) + '</td>' +
        '<td class="t-center">' + chip(r.age + ' يوم', r.age > 90 ? 'red' : r.age > 60 ? 'gold' : 'green') + '</td></tr>';
    }).join('');
    P.modal('أعمار ديون — ' + esc(c.name),
      '<div class="table-wrap"><table class="tb"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th class="t-left">الإجمالي</th><th class="t-left">المتبقي</th><th class="t-center">العمر</th></tr></thead><tbody>' + rows +
      '<tr class="rep-tot"><td colspan="3">الإجمالي المستحق</td><td class="t-left amt">' + fmt2(d.total) + '</td><td></td></tr></tbody></table></div>' +
      (d.opening ? '<div class="notice mt">' + ic('alert') + '<div>فيه رصيد افتتاحي للعميل ' + fmt2(d.opening) + ' ج.م مش داخل في الجدول (مش مربوط بفاتورة).</div></div>' : ''),
      '<button class="btn" onclick="App.closeModal()">إغلاق</button>', 'wide');
  };
})(window.PROF);
