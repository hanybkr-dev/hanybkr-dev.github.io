/* ===== حزمة المميزات المشتركة (تتركّب في كل برنامج) =====
   1) فاتورة إلكترونية بصيغة ETA   2) تقرير ذكي (راكد + توقع النفاد)
   3) واتساب من موبايل صاحب المحل   4) نسخة على السيرفر واسترجاع
   5) صلاحيات الموظفين
   البرنامج بيدّي بياناته للدوال دي، والحزمة بتبني الشاشات والملفات.
   مفيش تغيير في شكل تخزين أي برنامج. */
(function (global) {
  'use strict';
  var P = {};
  function r2(n) { return Math.round((+n || 0) * 100) / 100; }
  function digits(v) { return String(v || '').replace(/[^0-9]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  /* ---------- واتساب ---------- */
  P.intl = function (v) {
    var d = digits(v);
    if (!d) return '';
    if (d.indexOf('00') === 0) return d.slice(2);
    if (d.length === 11 && d.charAt(0) === '0') return '20' + d.slice(1);
    if (d.length === 10 && d.charAt(0) === '1') return '20' + d;
    return d;
  };
  P.wa = function (text, phone) {
    var p = P.intl(phone);
    var url = 'https://wa.me/' + (p || '') + '?text=' + encodeURIComponent(String(text || ''));
    try { window.open(url, '_blank', 'noopener'); } catch (e) {}
    return url;
  };

  /* ---------- 1) مستند ETA ----------
     inv = {id, no, date(ms|iso), lines:[{name,qty,unitPrice,total}], discount, total, customer, customerPhone, method} */
  P.eta = function (inv, shop, rate) {
    shop = shop || {}; rate = +rate || 0;
    var lines = (inv.lines || []).map(function (it, i) {
      var lineTotal = r2((+it.total != null ? it.total : (+it.unitPrice || 0) * (+it.qty || 0)));
      var tax = rate ? r2(lineTotal * rate / (100 + rate)) : 0;
      var net = r2(lineTotal - tax);
      return { lineNumber: i + 1, description: it.name || '', itemCode: String(it.code || it.id || ''), quantity: +it.qty || 0,
        unitType: 'EA', unitPrice: it.qty ? r2(net / it.qty) : net, salesTotal: net, discount: 0, taxAmount: tax, total: lineTotal };
    });
    var salesTotal = r2(lines.reduce(function (a, l) { return a + l.salesTotal; }, 0));
    var taxTotal = r2(lines.reduce(function (a, l) { return a + l.taxAmount; }, 0));
    var when = inv.date ? new Date(inv.date) : new Date();
    return {
      documentType: 'I', documentVersion: '1.0',
      internalID: String(inv.id || ('DOC-' + (inv.no || ''))),
      dateTimeIssued: when.toISOString().slice(0, 19) + 'Z',
      issuer: { type: 'B', id: digits(shop.taxId || shop.trn || ''), name: shop.name || '',
        address: { country: 'EG', regionCity: shop.addr || '', street: shop.addr || '', buildingNumber: '' } },
      receiver: { type: 'B', id: '', name: inv.customer || 'عميل نقدي',
        address: { country: 'EG', regionCity: '', street: '', buildingNumber: '' } },
      invoiceLines: lines,
      totalDiscountAmount: r2(inv.discount || 0),
      totalSalesAmount: salesTotal, netAmount: salesTotal,
      totalTaxAmount: taxTotal, totalAmount: r2(salesTotal + taxTotal),
      taxTotals: rate ? [{ taxType: 'T1', amount: taxTotal, rate: rate }] : [],
      payment: { method: inv.method || '', paid: r2(inv.paid), change: r2(inv.change) }
    };
  };
  P.download = function (name, text) {
    var b = new Blob([text], { type: 'application/json' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 700);
  };
  P.etaText = function (inv, shop, rate) { return JSON.stringify(P.eta(inv, shop, rate), null, 2); };
  P.etaSave = function (inv, shop, rate) {
    P.download('eta-' + (inv.no || inv.id || 'doc') + '.json', P.etaText(inv, shop, rate));
  };
  P.etaSaveAll = function (invs, shop, rate, name) {
    var docs = (invs || []).map(function (i) { return P.eta(i, shop, rate); });
    if (!docs.length) return false;
    P.download((name || 'eta-batch') + '-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ documents: docs }, null, 2));
    return docs.length;
  };

  /* ---------- 2) التقرير الذكي ----------
     products = [{id,name,qty,buy,price}]   soldMap = {pid: qty}   */
  P.smart = function (products, soldMap, days) {
    days = days || 30;
    var rows = (products || []).map(function (p) {
      var q = (+soldMap[p.id] || 0), vel = q / days;
      var cover = vel > 0 ? ((+p.qty || 0) / vel) : null;
      return { p: p, sold: q, vel: vel, cover: cover, outAt: cover != null ? Date.now() + cover * 86400000 : null };
    });
    return {
      rows: rows,
      dead: rows.filter(function (r) { return r.sold === 0 && (+r.p.qty || 0) > 0; })
        .sort(function (a, b) { return ((b.p.qty || 0) * (b.p.buy || 0)) - ((a.p.qty || 0) * (a.p.buy || 0)); }),
      soon: rows.filter(function (r) { return r.vel > 0 && r.cover != null && r.cover <= 21; })
        .sort(function (a, b) { return a.cover - b.cover; })
    };
  };
  P.soldMap = function (sales, days, pick) {
    var since = Date.now() - (days || 30) * 86400000, m = {};
    (sales || []).forEach(function (s) {
      var ts = typeof s.ts === 'number' ? s.ts : new Date(s.date || 0).getTime();
      if (s.voided || ts < since) return;
      (pick ? pick(s) : (s.items || [])).forEach(function (i) {
        var id = i.pid || i.id || i.itemId;
        m[id] = (m[id] || 0) + (+i.qty || 0);
      });
    });
    return m;
  };
  P.smartHtml = function (d, days, fmt) {
    fmt = fmt || function (v) { return String(Math.round(+v || 0)); };
    var deadVal = d.dead.reduce(function (a, r) { return a + (+r.p.qty || 0) * (+r.p.buy || 0); }, 0);
    var dead = d.dead.slice(0, 8).map(function (r) {
      return '<div class="item"><div class="main"><b>' + esc(r.p.name) + '</b><div class="sub">' + fmt(r.p.qty) + ' في المخزن · مفيش مبيعات ' + days + ' يوم</div></div><div class="side">' + fmt((+r.p.qty || 0) * (+r.p.buy || 0)) + '</div></div>';
    }).join('');
    var soon = d.soon.slice(0, 8).map(function (r) {
      var dd = Math.max(0, Math.round(r.cover));
      var dt = new Date(r.outAt), ds = dt.getDate() + '/' + (dt.getMonth() + 1);
      return '<div class="item"><div class="main"><b>' + esc(r.p.name) + '</b><div class="sub">بيتباع ' + fmt(r2(r.vel)) + ' في اليوم · فاضل ' + fmt(r.p.qty) + '</div></div><div class="side"><span class="badge ' + (dd <= 3 ? 'out' : 'low') + '">' + dd + ' يوم · ' + ds + '</span></div></div>';
    }).join('');
    return '<div class="sect"><h3>التقرير الذكي</h3><span class="muted">آخر ' + days + ' يوم</span></div>' +
      '<div class="stats">' +
      '<div class="stat r"><div class="k">أصناف راكدة</div><div class="v">' + d.dead.length + '</div></div>' +
      '<div class="stat"><div class="k">فلوس متحبّسة فيها</div><div class="v">' + fmt(deadVal) + '</div></div>' +
      '<div class="stat ' + (d.soon.length ? 'r' : 'g') + '"><div class="k">هتخلص خلال 21 يوم</div><div class="v">' + d.soon.length + '</div></div>' +
      '</div>' +
      '<div class="sect"><h3>أصناف مش بتتحرك</h3><span class="muted">مش بتتباع خالص</span></div>' +
      '<div class="list">' + (dead || '<div class="empty">مفيش — كل الأصناف بتتحرك</div>') + '</div>' +
      '<div class="sect"><h3>توقع نفاد المخزون</h3><span class="muted">على معدل البيع الحالي</span></div>' +
      '<div class="list">' + (soon || '<div class="empty">مفيش أصناف قربت تخلص</div>') + '</div>';
  };

  /* ---------- 4) نسخة على السيرفر ---------- */
  P.syncState = function () { return (global.APPSBRIDGE && APPSBRIDGE.syncInfo) ? APPSBRIDGE.syncInfo() : null; };
  P.syncHtml = function () {
    var info = P.syncState();
    var st = info ? info.state : 'off';
    var label = { online: 'متزامن مع السيرفر', syncing: 'بيزامن…', offline: 'أوفلاين — هيحفظ لما النت يرجع', error: 'فيه مشكلة', locked: 'التجربة خلصت', off: 'مش متاح' }[st] || st;
    return '<div class="card"><h3 style="margin-bottom:10px">نسخة على السيرفر</h3>' +
      '<div class="small muted" style="margin-bottom:10px">بياناتك بتتحفظ على السيرفر لوحدها، وترجع على أي جهاز بنفس هوية الجهاز أو بكود الترخيص.</div>' +
      '<div class="row wrap" style="gap:8px"><span class="badge ' + (st === 'online' ? '' : 'low') + '">' + esc(label) + '</span>' +
      (info ? '<span class="badge">نسخة ' + info.version + '</span>' : '') + '</div>' +
      '<div class="row wrap" style="gap:8px;margin-top:10px">' +
      '<button class="btn" onclick="PROPACK.syncNow()">⬆ احفظ نسخة على السيرفر دلوقتي</button>' +
      '<button class="btn gray" onclick="PROPACK.restoreNow()">⬇ استرجع أحدث نسخة من السيرفر</button></div></div>';
  };
  P.syncNow = function (toast) {
    if (!global.APPSBRIDGE || !APPSBRIDGE.pushNow) { if (toast) toast('السيرفر مش متاح دلوقتي'); return false; }
    APPSBRIDGE.pushNow(); if (toast) toast('بيبعت نسختك للسيرفر…'); return true;
  };
  P.restoreNow = function (confirmBox, toast) {
    if (!global.APPSBRIDGE || !APPSBRIDGE.pullNow) { if (toast) toast('السيرفر مش متاح دلوقتي'); return false; }
    var go = function () { APPSBRIDGE.pushNow(); setTimeout(function () { location.reload(); }, 900); };
    if (confirmBox) confirmBox('استرجاع من السيرفر', 'هنحمّل أحدث نسخة من السيرفر. اللي عندك هيتساب في نسخة على الجهاز الأول.', go);
    else if (window.confirm('استرجاع أحدث نسخة من السيرفر؟')) go();
    return true;
  };

  /* ---------- 5) صلاحيات الموظفين ---------- */
  P.roleApply = function (role, css) {
    var cashier = role === 'cashier';
    document.documentElement.setAttribute('data-role', cashier ? 'cashier' : 'manager');
    var st = document.getElementById('ppRoleCss');
    if (!st) { st = document.createElement('style'); st.id = 'ppRoleCss'; document.head.appendChild(st); }
    st.textContent = cashier ? (css || '') : '';
    return cashier;
  };
  P.roleHtml = function (role, hasPin) {
    var cashier = role === 'cashier';
    return '<div class="card"><h3 style="margin-bottom:10px">صلاحيات الموظفين</h3>' +
      '<div class="small muted" style="margin-bottom:10px">وضع الموظف بيخفي التقارير والأرباح — يشتغل بس. الرجوع لوضع المدير بيطلب رمز PIN لو محدد.</div>' +
      '<div class="row wrap" style="gap:8px"><span class="badge ' + (cashier ? 'low' : '') + '">' + (cashier ? 'موظف' : 'مدير') + '</span>' +
      '<button class="btn ' + (cashier ? 'gray' : '') + '" onclick="PROPACK.setRole(\'cashier\')">وضع موظف</button>' +
      '<button class="btn ' + (!cashier ? 'gray' : '') + '" onclick="PROPACK.setRole(\'manager\')">وضع مدير</button></div>' +
      (hasPin ? '' : '<div class="small" style="margin-top:8px;color:#b45309">⚠ مفيش رمز PIN محدد — أي حد يقدر يرجع لوضع المدير.</div>') +
      '</div>';
  };

  global.PROPACK = P;
})(window);
