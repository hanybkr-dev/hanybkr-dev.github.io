/* ===== نظام البروفسير — الجرد (شهري وسنوي) =====
   جرد الأصناف بالكمية الفعلية: الفرق وقيمته، حفظ جزئي (المسودة تتحفظ لوحدها)،
   تقفيل السجل باسم اللي عدّه وتاريخه، وتقرير مطبوع. */
(function (P) {
  'use strict';
  var esc = P.esc, fmt2 = P.fmt2, ic = P.ic, chip = P.chip, dAr = P.dAr, r2 = P.r2;
  var App = P.App, views = P.views;
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  function today() { return P.nowISO().slice(0, 10); }
  function counts() { P.DB.stocktakes = P.DB.stocktakes || []; return P.DB.stocktakes; }
  function byId(id) { return P.byId(counts(), id); }
  function items() { return P.DB.items || []; }
  function costOf(it) { return +((it || {}).cost) || 0; }
  function periodLabel(c) {
    var per = String(c.period || (c.date || '').slice(0, 7));
    if ((c.kind || 'monthly') === 'annual') return 'جرد سنوي ' + per.slice(0, 4);
    var p2 = per.split('-');
    return 'جرد شهري ' + (AR_M[(+p2[1] || 1) - 1] || '') + ' ' + (p2[0] || '');
  }
  function totals(c) {
    var s = 0, o = 0, n = 0;
    items().forEach(function (it) {
      var v = (c.lines || {})[it.id];
      if (v === undefined || v === '' || v === null || isNaN(+v)) return;
      n++;
      var d = (+v) - P.itemStock(it.id);
      var val = d * costOf(it);
      if (val < 0) s += val; else o += val;
    });
    return { counted: n, short: r2(s), over: r2(o), net: r2(s + o) };
  }

  function listView() {
    var list = counts().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var rows = list.map(function (c) {
      var t = totals(c);
      var closed = c.status === 'closed';
      return '<tr><td class="strong">' + esc(c.no || '') + '</td><td>' + esc(periodLabel(c)) + '</td>' +
        '<td class="nowrap">' + dAr(c.date) + '</td><td>' + esc(c.by || '—') + '</td>' +
        '<td class="t-center">' + t.counted + '</td>' +
        '<td class="t-left amt">' + (t.short ? fmt2(t.short) : '—') + '</td>' +
        '<td class="t-left amt">' + (t.over ? fmt2(t.over) : '—') + '</td>' +
        '<td class="t-center">' + (closed ? chip('مقفول', 'green') : chip('مفتوح', 'gold')) + '</td>' +
        '<td class="t-center nowrap">' +
        (closed ? '<button class="btn btn-sm" onclick="App.stOpen(\'' + c.id + '\')">اعرض</button>'
                : '<button class="btn btn-sm btn-pri" onclick="App.stOpen(\'' + c.id + '\')">كمّل</button>') +
        ' <button class="btn btn-sm" onclick="App.stPrint(\'' + c.id + '\')">🖨</button>' +
        (closed ? '' : ' <button class="btn btn-sm" onclick="App.stDel(\'' + c.id + '\')">🗑</button>') + '</td></tr>';
    }).join('');
    var draft = P.DB.stockDraft;
    var draftBar = draft ? ('<div class="notice mt">' + ic('alert') + '<div>فيه جرد مفتوح: <b>' + esc(periodLabel(draft)) +
      '</b> — عدّيت ' + Object.keys(draft.lines || {}).length + ' صنف. ' +
      '<button class="btn btn-sm btn-pri" style="margin-inline-start:8px" onclick="App.stOpen(\'' + (draft.id || '') + '\')">كمّل الجرد</button></div></div>') : '';
    return P.pageHead('الجرد', counts().length + ' جرد · شهري وسنوي',
      '<button class="btn" onclick="App.stNew(\'annual\')">' + ic('scale') + ' جرد سنوي</button>' +
      '<button class="btn btn-pri" onclick="App.stNew(\'monthly\')">' + ic('scale') + ' جرد شهري</button>') +
      draftBar +
      P.card('سجلات الجرد', '<div class="table-wrap"><table class="tb"><thead><tr><th>الرقم</th><th>النوع</th><th>التاريخ</th><th>اللي عدّه</th>' +
        '<th class="t-center">أصناف</th><th class="t-left">العجز</th><th class="t-left">الزيادة</th><th class="t-center">الحالة</th><th></th></tr></thead><tbody>' +
        (rows || '<tr><td colspan="9" class="muted">مفيش جرد لسه — اضغط «جرد شهري» أو «جرد سنوي»</td></tr>') + '</tbody></table></div>');
  }

  function countView() {
    var c = byId(P.ST.stId);
    if (!c) return listView();
    var closed = c.status === 'closed';
    var t = totals(c);
    var rows = items().map(function (it) {
      var book = P.itemStock(it.id);
      var v = (c.lines || {})[it.id];
      var has = !(v === undefined || v === '' || v === null);
      var d = has ? (+v) - book : 0;
      var val = d * costOf(it);
      var dTxt = !has ? '—' : (d === 0 ? 'مطابق' : (d < 0 ? 'ناقص ' + fmt2(-d) : 'زايد ' + fmt2(d)));
      var col = !has ? 'muted' : (d === 0 ? '#15803d' : (d < 0 ? '#b91c1c' : '#0f766e'));
      return '<tr><td class="strong">' + esc(it.name) + '</td><td class="t-center">' + esc(it.unit || '') + '</td>' +
        '<td class="t-center tnum">' + fmt2(book) + '</td>' +
        '<td class="t-center"><input type="number" min="0" style="max-width:110px" value="' + (has ? esc(v) : '') + '" ' +
        (closed ? 'disabled' : 'onchange="App.stSet(\'' + it.id + '\',this.value)"') + '></td>' +
        '<td class="t-center" style="color:' + col + ';font-weight:800">' + dTxt + '</td>' +
        '<td class="t-left amt" style="color:' + col + '">' + (has ? fmt2(val) : '—') + '</td></tr>';
    }).join('');
    return P.pageHead(periodLabel(c), (closed ? 'مقفول ' + dAr(c.closedAt || c.date) : 'مفتوح — ' + dAr(c.date)) + (c.by ? ' · اللي عدّه: ' + c.by : ''),
      '<button class="btn" onclick="App.stPrint(\'' + c.id + '\')">🖨 اطبع التقرير</button>' +
      (closed ? '' : '<button class="btn btn-pri" onclick="App.stClose(\'' + c.id + '\')">اقفل الجرد</button>') +
      '<button class="btn" onclick="App.stBack()">رجوع</button>') +
      '<div class="grid-kpi">' +
      P.kpi({ label: 'اتعدّ', value: t.counted + ' / ' + items().length, icon: 'box', sub: 'صنف' }) +
      P.kpi({ label: 'إجمالي العجز', value: fmt2(t.short), icon: 'alert', sub: 'ج.م' }) +
      P.kpi({ label: 'إجمالي الزيادة', value: fmt2(t.over), icon: 'chart', sub: 'ج.م' }) +
      P.kpi({ label: 'الصافي', value: fmt2(t.net), icon: 'scale', sub: 'ج.م' }) +
      '</div>' +
      P.card('عدّ الأصناف', '<div class="table-wrap"><table class="tb"><thead><tr><th>الصنف</th><th class="t-center">الوحدة</th>' +
        '<th class="t-center">رصيد الدفتر</th><th class="t-center">الكمية الفعلية</th><th class="t-center">الفرق</th><th class="t-left">قيمة الفرق</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>' +
        (closed ? '' : '<div class="notice mt">' + ic('alert') + '<div>الكمية اللي بتكتبها بتتحفظ لوحدها — تقدر تقفل وتكمّل بعدين.</div></div>'));
  }

  views.stocktake = function () { return P.ST.stId ? countView() : listView(); };

  App.stNew = function (kind) {
    var per = kind === 'annual' ? String(new Date().getFullYear()) : today().slice(0, 7);
    P.modal('جرد جديد — ' + (kind === 'annual' ? 'سنوي' : 'شهري'),
      '<div class="form-grid c2">' +
      '<div class="field"><label>' + (kind === 'annual' ? 'السنة' : 'الشهر') + '</label>' +
      (kind === 'annual' ? '<input id="stPer" inputmode="numeric" value="' + per + '">'
                         : '<input id="stPer" type="month" value="' + per + '">') + '</div>' +
      '<div class="field"><label>مين بيعد؟</label><input id="stBy" placeholder="اسم اللي بيعمل الجرد"></div>' +
      '</div>',
      '<button class="btn" onclick="App.closeModal()">إلغاء</button>' +
      '<button class="btn btn-pri" onclick="App.stCreate(\'' + kind + '\')">ابدأ الجرد</button>');
  };
  App.stCreate = function (kind) {
    var per = ((document.getElementById('stPer') || {}).value || '').trim();
    var by = ((document.getElementById('stBy') || {}).value || '').trim();
    if (!per) return P.toast('اكتب الشهر أو السنة', 'err');
    var seq = counts().length + 1;
    var c = { id: 'ST' + Date.now().toString(36), no: 'ST-' + P.pad(seq, 3), kind: kind, period: per, date: today(), by: by, status: 'open', lines: {}, createdAt: Date.now() };
    counts().push(c);
    P.DB.stockDraft = c;
    P.ST.stId = c.id;
    P.persist(); P.closeModal(); P.render();
    P.toast('بدأنا ' + periodLabel(c), 'ok');
  };
  App.stOpen = function (id) { P.ST.stId = id; P.render(); };
  App.stBack = function () { P.ST.stId = null; P.render(); };
  App.stSet = function (itemId, v) {
    var c = byId(P.ST.stId); if (!c || c.status === 'closed') return;
    c.lines = c.lines || {};
    if (v === '' || isNaN(+v)) delete c.lines[itemId]; else c.lines[itemId] = +v;
    P.DB.stockDraft = c.status === 'closed' ? P.DB.stockDraft : c;
    P.persist(); P.render();
  };
  App.stClose = function (id) {
    var c = byId(id); if (!c) return;
    var t = totals(c);
    if (!t.counted) return P.toast('لسه مفيش كميات متكتبة', 'err');
    if (!confirm('تقفل ' + periodLabel(c) + '؟ بعد كده ميتعدلش.')) return;
    c.status = 'closed'; c.closedAt = P.nowISO();
    P.DB.stockDraft = null;
    P.persist(); P.render();
    P.toast('اتقفل — التقرير محفوظ', 'ok');
  };
  App.stDel = function (id) {
    var arr = counts(), i = -1;
    arr.forEach(function (x, k) { if (x.id === id) i = k; });
    if (i < 0) return;
    if (!confirm('تحذف الجرد المفتوح ده؟')) return;
    arr.splice(i, 1);
    if (P.DB.stockDraft && P.DB.stockDraft.id === id) P.DB.stockDraft = null;
    if (P.ST.stId === id) P.ST.stId = null;
    P.persist(); P.render();
  };
  App.stPrint = function (id) {
    var c = byId(id); if (!c) return;
    var co = (P.DB.company || P.DB.setup || {});
    var t = totals(c);
    var rows = items().filter(function (it) { var v = (c.lines || {})[it.id]; return !(v === undefined || v === '' || v === null); })
      .map(function (it) {
        var book = P.itemStock(it.id), v = +c.lines[it.id], d = v - book, val = d * costOf(it);
        return '<tr><td>' + esc(it.name) + '</td><td>' + fmt2(book) + '</td><td>' + fmt2(v) + '</td><td>' +
          (d === 0 ? 'مطابق' : (d < 0 ? 'ناقص ' + fmt2(-d) : 'زايد ' + fmt2(d))) + '</td><td>' + fmt2(val) + '</td></tr>';
      }).join('');
    var html = '<div style="max-width:760px;margin:0 auto;color:#000;font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl">' +
      '<div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px">' +
      '<div style="font-size:20px;font-weight:900">' + esc(co.name || '') + '</div>' +
      (co.phone ? '<div style="font-size:13px">' + esc(co.phone) + '</div>' : '') +
      '<div style="font-size:16px;font-weight:900;margin-top:6px">تقرير ' + esc(periodLabel(c)) + ' — ' + esc(c.no || '') + '</div>' +
      '<div style="font-size:12.5px">التاريخ: ' + esc(c.date) + (c.by ? ' · اللي عدّه: ' + esc(c.by) : '') + (c.status === 'closed' ? ' · مقفول' : ' · مفتوح') + '</div></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#eee">' +
      '<th style="border:1px solid #999;padding:5px;text-align:right">الصنف</th><th style="border:1px solid #999;padding:5px">رصيد الدفتر</th>' +
      '<th style="border:1px solid #999;padding:5px">الفعلي</th><th style="border:1px solid #999;padding:5px">الفرق</th>' +
      '<th style="border:1px solid #999;padding:5px">قيمة الفرق</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="margin-top:10px;font-size:13px;font-weight:800">عدد الأصناف المعدودة: ' + t.counted +
      ' · إجمالي العجز: ' + fmt2(t.short) + ' · إجمالي الزيادة: ' + fmt2(t.over) + ' · الصافي: ' + fmt2(t.net) + ' ج.م</div>' +
      '<div style="margin-top:26px;display:flex;justify-content:space-between;font-size:12.5px">' +
      '<div>توقيع اللي عدّ: ....................</div><div>توقيع المسؤول: ....................</div></div></div>';
    var st = document.getElementById('stPrintCss');
    if (!st) {
      st = document.createElement('style'); st.id = 'stPrintCss';
      st.textContent = '#stPrint{display:none}@media print{html body > *:not(#stPrint){display:none!important}#stPrint{display:block!important;position:static;padding:0}@page{size:A4;margin:12mm}}';
      document.head.appendChild(st);
    }
    var host = document.getElementById('stPrint');
    if (!host) { host = document.createElement('div'); host.id = 'stPrint'; document.body.appendChild(host); }
    host.innerHTML = html;
    window.print();
  };

  P.ST = P.ST || {};
  P.ST.stId = null;
})(window.PROF);
