/* ===== الجرد — شهري وسنوي — موديول مشترك =====
   بيتستخدم في كل برنامج فيه مخزن: بيقرأ الأصناف من البرنامج، بيحفظ الجرد في بيانات البرنامج نفسه،
   وبيطلع الفرق والقيمة وتقرير مطبوع. الحفظ جزئي: أي كمية تتكتب بتتحفظ فورًا والجرد يكمل بعدين. */
(function () {
  'use strict';
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var cfg = null, cur = null, draft = null;

  function esc(s) { return cfg && cfg.esc ? cfg.esc(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function money(n) { return cfg && cfg.money ? cfg.money(n) : (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US'); }
  function num(n) { return cfg && cfg.num ? cfg.num(n) : String(+n || 0); }
  function today() { return cfg && cfg.today ? cfg.today() : new Date().toISOString().slice(0, 10); }
  function dstr(ts) { return cfg && cfg.dstr ? cfg.dstr(ts) : new Date(ts).toLocaleDateString('en-GB'); }
  function save() { try { cfg.save(); } catch (e) {} }
  function store() { return cfg.getStore(); }
  function items() { return cfg.getItems() || []; }
  function byId(id) { return store().filter(function (x) { return x.id === id; })[0]; }
  function monthLabel(ym) { var p = String(ym || '').split('-'); return p.length > 1 ? AR_M[(+p[1] || 1) - 1] + ' ' + p[0] : (ym || ''); }
  function periodLabel(c) { return c.kind === 'annual' ? ('جرد سنوي ' + c.period) : ('جرد شهري ' + monthLabel(c.period)); }

  function totals(c) {
    var it = {}, items_ = items();
    items_.forEach(function (p) { it[p.id] = p; });
    var counted = 0, shortQ = 0, overQ = 0, shortV = 0, overV = 0;
    Object.keys(c.lines || {}).forEach(function (pid) {
      var p = it[pid]; if (!p) return;
      var v = c.lines[pid];
      if (v === '' || v == null || isNaN(+v)) return;
      counted++;
      var d = (+v) - (+p.qty || 0);
      var cost = +p.cost || 0;
      if (d < 0) { shortQ += d; shortV += d * cost; }
      else if (d > 0) { overQ += d; overV += d * cost; }
    });
    return { counted: counted, shortQ: shortQ, overQ: overQ, shortV: shortV, overV: overV, net: shortV + overV };
  }

  function listHtml() {
    var cs = store().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    var rows = cs.map(function (c) {
      var t = totals(c);
      var st = c.status === 'closed' ? '<span style="color:#b91c1c;font-weight:900">مقفول</span>' : '<span style="color:#15803d;font-weight:900">مفتوح</span>';
      return '<div class="item" style="align-items:flex-start"><div class="main"><b>' + esc(periodLabel(c)) + '</b>' +
        '<div class="sub">' + st + ' · ' + dstr(c.date) + (c.by ? ' · عدّه: ' + esc(c.by) : '') + ' · ' + t.counted + ' صنف</div>' +
        '<div class="sub">ناقص ' + money(-t.shortV) + ' · زايد ' + money(t.overV) + ' · الصافي ' + money(t.net) + ' ج.م</div></div>' +
        '<button class="btn sm" onclick="STOCKTAKE.openCount(\'' + c.id + '\')">' + (c.status === 'closed' ? 'اعرض' : 'كمّل') + '</button>' +
        '<button class="btn sm gray" onclick="STOCKTAKE.print(\'' + c.id + '\')">🖨</button>' +
        (c.status === 'closed' ? '' : '<button class="btn sm gray" onclick="STOCKTAKE.delCount(\'' + c.id + '\')">🗑</button>') +
        '</div>';
    }).join('');
    return '<div class="card" style="margin-bottom:10px"><b>الجرد</b>' +
      '<div class="sub">عدّ الأصناف بالكمية الفعلية، والبرنامج يطلع الفرق وقيمته، وتقفّل الجرد ويتحفظ بتقريره.</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      '<button class="btn" onclick="STOCKTAKE.newCount(\'monthly\')">+ جرد شهري</button>' +
      '<button class="btn gray" onclick="STOCKTAKE.newCount(\'annual\')">+ جرد سنوي</button></div></div>' +
      (draftHtml() || '') +
      '<div class="list">' + (rows || '<div class="empty">مفيش جرد لسه — ابدأ «+ جرد شهري» أو «+ جرد سنوي»</div>') + '</div>';
  }

  function draftHtml() {
    if (!draft) return '';
    var isY = draft.kind === 'annual';
    var y = new Date().getFullYear();
    return '<div class="card" style="margin-bottom:10px"><b>' + (isY ? 'جرد سنوي جديد' : 'جرد شهري جديد') + '</b>' +
      '<div class="field"><label>' + (isY ? 'السنة' : 'الشهر') + '</label>' +
      (isY ? '<input id="stPeriodY" inputmode="numeric" value="' + y + '">'
           : '<input type="month" id="stPeriodM" value="' + today().slice(0, 7) + '">') + '</div>' +
      '<div class="field"><label>مين بيعد؟</label><input id="stBy" value="' + esc(draft.by || '') + '" placeholder="اسم اللي بيعمل الجرد"></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn" onclick="STOCKTAKE.createCount()">ابدأ الجرد</button>' +
      '<button class="btn gray" onclick="STOCKTAKE.cancelDraft()">إلغاء</button></div></div>';
  }

  function countHtml() {
    var c = byId(cur); if (!c) { cur = null; return listHtml(); }
    var t = totals(c);
    var closed = c.status === 'closed';
    var rows = items().map(function (p) {
      var v = (c.lines || {})[p.id];
      var has = !(v === '' || v == null || isNaN(+v));
      var d = has ? (+v) - (+p.qty || 0) : 0;
      var val = d * (+p.cost || 0);
      var dTxt = !has ? '—' : (d === 0 ? 'مطابق' : (d < 0 ? 'ناقص ' + num(-d) : 'زايد ' + num(d)));
      var dCol = !has ? '#6b7280' : (d === 0 ? '#15803d' : (d < 0 ? '#b91c1c' : '#0f766e'));
      return '<tr><td>' + esc(p.name) + (p.unit ? ' <span class="sub">(' + esc(p.unit) + ')</span>' : '') + '</td>' +
        '<td style="text-align:center">' + num(p.qty) + '</td>' +
        '<td style="text-align:center"><input inputmode="decimal" value="' + (has ? esc(v) : '') + '" ' +
        (closed ? 'disabled' : 'oninput="STOCKTAKE.setVal(\'' + c.id + '\',\'' + p.id + '\',this.value)"') +
        ' style="width:78px;text-align:center;padding:6px;border-radius:8px;border:1px solid #cbd5e1"></td>' +
        '<td style="text-align:center;color:' + dCol + ';font-weight:800">' + dTxt + '</td>' +
        '<td style="text-align:center;color:' + dCol + '">' + (has ? money(val) : '—') + '</td></tr>';
    }).join('');
    return '<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
      '<b>' + esc(periodLabel(c)) + '</b><span class="sub">' + (closed ? 'مقفول ' + dstr(c.closedAt || c.date) : 'مفتوح — ' + dstr(c.date)) + (c.by ? ' · ' + esc(c.by) : '') + '</span></div>' +
      '<div class="sub" style="margin-top:6px">عدّيت <b>' + t.counted + '</b> من <b>' + items().length + '</b> صنف · ناقص <b>' + money(-t.shortV) + '</b> · زايد <b>' + money(t.overV) + '</b> · الصافي <b>' + money(t.net) + '</b> ج.م</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
      (closed ? '' : '<button class="btn" onclick="STOCKTAKE.closeCount(\'' + c.id + '\')">اقفل الجرد</button>') +
      '<button class="btn gray" onclick="STOCKTAKE.print(\'' + c.id + '\')">🖨 اطبع التقرير</button>' +
      '<button class="btn gray" onclick="STOCKTAKE.back()">رجوع للقائمة</button></div></div>' +
      '<div class="tablewrap" style="overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:13px">' +
      '<tr><th style="text-align:right;padding:6px">الصنف</th><th>رصيد الدفتر</th><th>الفعلي</th><th>الفرق</th><th>القيمة</th></tr>' +
      rows + '</table></div>' +
      '<div class="sub" style="margin-top:8px">الكمية اللي بتكتبها بتتحفظ لوحدها — تقدر تقفل وتكمّل بعدين.</div>';
  }

  function printHtml(c) {
    var shop = (cfg.shop && cfg.shop()) || {};
    var t = totals(c);
    var it = {}; items().forEach(function (p) { it[p.id] = p; });
    var rows = Object.keys(c.lines || {}).filter(function (pid) {
      var v = c.lines[pid]; return !(v === '' || v == null || isNaN(+v)) && it[pid];
    }).map(function (pid) {
      var p = it[pid], v = +c.lines[pid], d = v - (+p.qty || 0), val = d * (+p.cost || 0);
      return '<tr><td>' + esc(p.name) + '</td><td>' + num(p.qty) + '</td><td>' + num(v) + '</td><td>' +
        (d === 0 ? 'مطابق' : (d < 0 ? 'ناقص ' + num(-d) : 'زايد ' + num(d))) + '</td><td>' + money(val) + '</td></tr>';
    }).join('');
    return '<div style="width:100%;max-width:760px;margin:0 auto;color:#000;font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl">' +
      '<div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:10px">' +
      '<div style="font-size:20px;font-weight:900">' + esc(shop.name || '') + '</div>' +
      (shop.phone ? '<div style="font-size:13px">' + esc(shop.phone) + '</div>' : '') +
      '<div style="font-size:16px;font-weight:900;margin-top:6px">تقرير ' + esc(periodLabel(c)) + '</div>' +
      '<div style="font-size:12.5px">التاريخ: ' + dstr(c.date) + (c.by ? ' · اللي عدّه: ' + esc(c.by) : '') + (c.status === 'closed' ? ' · مقفول: ' + dstr(c.closedAt || c.date) : ' · مفتوح') + '</div></div>' +
      '<table style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#eee">' +
      '<th style="border:1px solid #999;padding:5px;text-align:right">الصنف</th><th style="border:1px solid #999;padding:5px">رصيد الدفتر</th>' +
      '<th style="border:1px solid #999;padding:5px">الفعلي</th><th style="border:1px solid #999;padding:5px">الفرق</th>' +
      '<th style="border:1px solid #999;padding:5px">قيمة الفرق</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="margin-top:10px;font-size:13px;font-weight:800">عدد الأصناف المعدودة: ' + t.counted + ' · إجمالي العجز: ' + money(-t.shortV) +
      ' · إجمالي الزيادة: ' + money(t.overV) + ' · الصافي: ' + money(t.net) + ' ج.م</div>' +
      '<div style="margin-top:26px;display:flex;justify-content:space-between;font-size:12.5px">' +
      '<div>توقيع اللي عدّ: ....................</div><div>توقيع المسؤول: ....................</div></div></div>';
  }

  function ensurePrintCss() {
    if (document.getElementById('stPrintCss')) return;
    var s = document.createElement('style'); s.id = 'stPrintCss';
    s.textContent = '#stPrint{display:none}' +
      '@media print{html body > *:not(#stPrint){display:none!important}#stPrint{display:block!important;position:static;padding:0}}';
    document.head.appendChild(s);
  }

  var API = {
    init: function (c) { cfg = c; return API; },
    view: function () { return cur ? countHtml() : listHtml(); },
    back: function () { cur = null; if (cfg.rerender) cfg.rerender(); },
    newCount: function (kind) { draft = { kind: kind, by: '' }; if (cfg.rerender) cfg.rerender(); },
    cancelDraft: function () { draft = null; if (cfg.rerender) cfg.rerender(); },
    createCount: function () {
      if (!draft) return;
      var period = draft.kind === 'annual'
        ? ((document.getElementById('stPeriodY') || {}).value || String(new Date().getFullYear())).trim()
        : ((document.getElementById('stPeriodM') || {}).value || today().slice(0, 7));
      var by = ((document.getElementById('stBy') || {}).value || '').trim();
      var c = { id: 'st' + Date.now().toString(36), kind: draft.kind, period: period, date: today(), by: by, status: 'open', lines: {}, createdAt: Date.now() };
      store().push(c); save();
      cur = c.id; draft = null;
      if (cfg.rerender) cfg.rerender();
      if (cfg.toast) cfg.toast('بدأنا ' + periodLabel(c) + ' — اكتب الكميات الفعلية');
    },
    openCount: function (id) { cur = id; if (cfg.rerender) cfg.rerender(); },
    setVal: function (id, pid, v) {
      var c = byId(id); if (!c || c.status === 'closed') return;
      c.lines = c.lines || {};
      if (v === '' || isNaN(+v)) delete c.lines[pid]; else c.lines[pid] = +v;
      save();
      if (cfg.rerender) cfg.rerender();
    },
    closeCount: function (id) {
      var c = byId(id); if (!c) return;
      var t = totals(c);
      if (!t.counted) { if (cfg.toast) cfg.toast('لسه مفيش كميات متكتبة', 'err'); return; }
      if (!confirm('تقفل ' + periodLabel(c) + '؟ بعد كده مينفعش تتعدل، والتقرير يتحفظ.')) return;
      c.status = 'closed'; c.closedAt = Date.now(); save();
      if (cfg.rerender) cfg.rerender();
      if (cfg.toast) cfg.toast('اتقفل — التقرير محفوظ', 'ok');
    },
    delCount: function (id) {
      var s = store(), i = -1;
      s.forEach(function (x, k) { if (x.id === id) i = k; });
      if (i < 0) return;
      if (!confirm('تحذف الجرد المفتوح ده؟')) return;
      s.splice(i, 1); save(); if (cur === id) cur = null;
      if (cfg.rerender) cfg.rerender();
    },
    print: function (id) {
      var c = byId(id); if (!c) return;
      ensurePrintCss();
      var host = document.getElementById('stPrint');
      if (!host) { host = document.createElement('div'); host.id = 'stPrint'; document.body.appendChild(host); }
      host.innerHTML = printHtml(c);
      window.print();
    }
  };
  window.STOCKTAKE = API;
})();
