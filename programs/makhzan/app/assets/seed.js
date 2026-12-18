/* ===== بيانات تجريبية لنظام إدارة المخازن — شركة مدار للتجارة والتوزيع ===== */
(function () {
  'use strict';

  var CATS = ['مواد غذائية', 'معلبات وألبان', 'مشروبات', 'منظفات', 'عناية شخصية'];

  /* الاسم، الفئة، الوحدة، سعر الشراء، سعر البيع، الحد الأدنى، رصيد افتتاحي بالمخزن الرئيسي */
  var ITEMS = [
    ['أرز مصري فاخر 5 كجم', 'مواد غذائية', 'شيكارة', 145, 168, 40, 120],
    ['أرز هندي 1 كجم', 'مواد غذائية', 'كرتونة', 420, 485, 15, 44],
    ['سكر ناعم 1 كجم', 'مواد غذائية', 'كرتونة', 330, 365, 20, 60],
    ['سكر معبأ 5 كجم', 'مواد غذائية', 'شيكارة', 160, 180, 30, 80],
    ['زيت عافية 1 لتر', 'مواد غذائية', 'كرتونة', 780, 860, 12, 36],
    ['زيت خليط 5 لتر', 'مواد غذائية', 'عبوة', 290, 325, 15, 40],
    ['مكرونة إيطالية 400 جم', 'مواد غذائية', 'كرتونة', 340, 385, 18, 52],
    ['مكرونة اسباجتي 1 كجم', 'مواد غذائية', 'كرتونة', 300, 340, 18, 50],
    ['دقيق فاخر 1 كجم', 'مواد غذائية', 'كرتونة', 220, 245, 25, 70],
    ['شاي العروسة 250 جم', 'مواد غذائية', 'كرتونة', 720, 800, 10, 28],
    ['نسكافيه 200 جم', 'مواد غذائية', 'عبوة', 165, 195, 20, 55],
    ['بن تركي محوج 250 جم', 'مواد غذائية', 'عبوة', 95, 120, 24, 60],
    ['صلصة طماطم 320 جم', 'مواد غذائية', 'كرتونة', 265, 300, 20, 55],
    ['فول مدمس 400 جم', 'مواد غذائية', 'كرتونة', 430, 480, 15, 40],
    ['عدس أصفر 1 كجم', 'مواد غذائية', 'كرتونة', 380, 420, 12, 30],
    ['لوبيا بيضاء 1 كجم', 'مواد غذائية', 'كرتونة', 400, 445, 12, 28],
    ['سمن نباتي 2 كجم', 'مواد غذائية', 'عبوة', 175, 205, 18, 45],
    ['حلاوة طحينية 500 جم', 'مواد غذائية', 'عبوة', 65, 85, 24, 60],
    ['عسل نحل 500 جم', 'مواد غذائية', 'عبوة', 140, 175, 12, 30],
    ['دبس رمان 1 لتر', 'مواد غذائية', 'عبوة', 85, 110, 12, 26],
    ['تونة قطع 140 جم', 'معلبات وألبان', 'كرتونة', 980, 1100, 8, 22],
    ['جبنة رومي كجم', 'معلبات وألبان', 'كرتونة', 620, 720, 10, 24],
    ['جبنة بيضاء 900 جم', 'معلبات وألبان', 'عبوة', 95, 115, 30, 70],
    ['لبن مجفف 400 جم', 'معلبات وألبان', 'عبوة', 130, 155, 20, 48],
    ['حليب معلب 400 جم', 'معلبات وألبان', 'كرتونة', 640, 710, 12, 32],
    ['مربى مشمش 450 جم', 'معلبات وألبان', 'عبوة', 55, 72, 24, 55],
    ['مايونيز 500 مل', 'معلبات وألبان', 'عبوة', 48, 62, 24, 60],
    ['كاتشب 500 جم', 'معلبات وألبان', 'عبوة', 45, 58, 24, 58],
    ['مياه معدنية 1.5 لتر', 'مشروبات', 'شيكارة', 30, 40, 40, 110],
    ['مياه معدنية 600 مل', 'مشروبات', 'كرتونة', 45, 60, 40, 100],
    ['عصير مانجو 1 لتر', 'مشروبات', 'كرتونة', 240, 285, 15, 40],
    ['بيبسي 1 لتر', 'مشروبات', 'كرتونة', 130, 160, 20, 55],
    ['شاي فتلة 100 فتلة', 'مشروبات', 'عبوة', 120, 145, 18, 45],
    ['صابون غسيل 5 كجم', 'منظفات', 'عبوة', 165, 195, 15, 40],
    ['مسحوق غسيل أوتوماتيك 4 كجم', 'منظفات', 'عبوة', 240, 280, 15, 38],
    ['كلور 1 لتر', 'منظفات', 'كرتونة', 180, 215, 20, 52],
    ['سائل أطباق 1 لتر', 'منظفات', 'كرتونة', 320, 375, 15, 40],
    ['منظف أرضيات 1 لتر', 'منظفات', 'كرتونة', 290, 340, 15, 36],
    ['صابون تواليت 120 جم', 'منظفات', 'كرتونة', 260, 305, 18, 44],
    ['معطر جو 300 مل', 'منظفات', 'كرتونة', 210, 250, 15, 36],
    ['مطهر ديتول 500 مل', 'منظفات', 'عبوة', 78, 95, 20, 50],
    ['سلك مواعين', 'منظفات', 'كرتونة', 120, 150, 20, 48],
    ['شامبو 400 مل', 'عناية شخصية', 'كرتونة', 540, 625, 12, 28],
    ['معجون أسنان 100 مل', 'عناية شخصية', 'كرتونة', 480, 560, 12, 30],
    ['فرش أسنان', 'عناية شخصية', 'كرتونة', 240, 300, 12, 30],
    ['مناديل ورقية', 'عناية شخصية', 'كرتونة', 300, 360, 15, 36],
    ['حفاضات أطفال', 'عناية شخصية', 'بالة', 420, 495, 10, 22],
    ['مناديل مبللة 100', 'عناية شخصية', 'عبوة', 65, 85, 24, 55],
    ['صابون استحمام 170 جم', 'عناية شخصية', 'كرتونة', 180, 215, 15, 36],
    ['مزيل عرق', 'عناية شخصية', 'كرتونة', 240, 290, 12, 26]
  ];

  var SUPPLIERS = [
    ['شركة مدار للتوزيع', 'محمد سعيد', '01001234567', 'العبور - القليوبية'],
    ['مؤسسة الأمانة للتجارة', 'أحمد عبد الله', '01112345678', 'السيدة زينب - القاهرة'],
    ['شركة الدلتا للأغذية', 'حسام الشافعي', '01223456789', 'المحلة - الغربية'],
    ['مصنع الصفا للمنظفات', 'إيهاب رشاد', '01098765432', 'العاشر من رمضان'],
    ['شركة الرياض للمعلبات', 'طارق منير', '01187654321', 'المنصورة - الدقهلية'],
    ['الوفاء للتوريدات', 'سامي جابر', '01276543210', 'شبرا الخيمة'],
    ['مجموعة الجيزة التجارية', 'نادر فؤاد', '01065432109', 'الهرم - الجيزة'],
    ['شركة النيل للمشروبات', 'عمرو صبري', '01154321098', 'طنطا - الغربية']
  ];

  var WAREHOUSES = [
    ['W1', 'مخزن العبور الرئيسي', 'محمود عبد العال', 'المنطقة الصناعية - العبور'],
    ['W2', 'مخزن الجيزة', 'سيد إبراهيم', 'فيصل - الجيزة'],
    ['W3', 'مخزن الإسكندرية', 'أحمد فتحي', 'العامرية - الإسكندرية']
  ];

  var ISSUE_TO = ['فرع العبور', 'فرع الجيزة', 'فرع سموحة', 'مندوب الجملة', 'تالف ومكسور', 'استخدام داخلي', 'عينة للعميل'];

  function lcg(seed) {
    var s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length) % arr.length]; }
  function ri(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function pad(n, l) { return String(n).padStart(l || 2, '0'); }

  window.MAKHZAN_SEED = function () {
    var r = lcg(20261212);
    var today = new Date(); today.setHours(12, 0, 0, 0);
    var start = new Date(today.getTime() - 90 * 86400000);

    var items = ITEMS.map(function (a, i) {
      return {
        id: 'I' + pad(i + 1, 2),
        sku: 'SKU-' + pad(i + 1, 3),
        name: a[0], cat: a[1], unit: a[2],
        cost: a[3], price: a[4], min: a[5], open: a[6]
      };
    });
    var warehouses = WAREHOUSES.map(function (w) { return { id: w[0], name: w[1], keeper: w[2], addr: w[3] }; });
    var suppliers = SUPPLIERS.map(function (s, i) { return { id: 'S' + pad(i + 1, 2), name: s[0], contact: s[1], phone: s[2], addr: s[3] }; });

    var opening = [];   // رصيد افتتاحي قبل بداية الفترة
    var receipts = [], issues = [], transfers = [], counts = [];

    /* الرصيد الافتتاحي: الرئيسي كامل، والفرعان بجزء منه */
    items.forEach(function (it) {
      opening.push({ itemId: it.id, wh: 'W1', qty: it.open });
      opening.push({ itemId: it.id, wh: 'W2', qty: Math.round(it.open * 0.35) });
      opening.push({ itemId: it.id, wh: 'W3', qty: Math.round(it.open * 0.22) });
    });

    var stock = {};
    function key(w, i) { return w + '|' + i; }
    opening.forEach(function (o) { stock[key(o.wh, o.itemId)] = (stock[key(o.wh, o.itemId)] || 0) + o.qty; });
    function qty(w, i) { return stock[key(w, i)] || 0; }
    function add(w, i, n) { stock[key(w, i)] = (stock[key(w, i)] || 0) + n; }

    function whByWeight() {
      var x = r();
      return x < 0.62 ? 'W1' : (x < 0.85 ? 'W2' : 'W3');
    }

    var seqS = 0, seqR = 0, seqT = 0;

    for (var d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      var day = new Date(d);
      var dow = day.getDay(); // 5 = الجمعة
      var dateStr = iso(day);

      /* استلام: 0-2 يومياً، الجمعة أهدأ */
      var nRec = r() < (dow === 5 ? 0.15 : 0.72) ? ri(r, 1, 2) : 0;
      for (var k = 0; k < nRec; k++) {
        seqS++;
        var sup = pick(r, suppliers);
        var wh = r() < 0.78 ? 'W1' : (r() < 0.6 ? 'W2' : 'W3');
        var lines = [], total = 0, nLines = ri(r, 2, 5), used = {};
        for (var l = 0; l < nLines; l++) {
          var it = pick(r, items); if (used[it.id]) continue; used[it.id] = 1;
          var q = ri(r, 6, 60) + Math.round(it.min * (0.4 + r()));
          var cost = Math.round(it.cost * (0.97 + r() * 0.06));
          lines.push({ itemId: it.id, qty: q, cost: cost });
          add(wh, it.id, q);
          total += q * cost;
        }
        if (!lines.length) continue;
        receipts.push({ id: 'ST' + pad(seqS, 4), no: 'ST-' + pad(seqS, 4), date: dateStr, supplierId: sup.id, wh: wh, items: lines, total: total, note: r() < 0.25 ? 'توريد أسبوعي' : '' });
      }

      /* صرف: 0-3 يومياً */
      var nIss = r() < (dow === 5 ? 0.25 : 0.9) ? ri(r, 1, 3) : 0;
      for (var m = 0; m < nIss; m++) {
        var wh2 = whByWeight();
        var to = r() < 0.72 ? pick(r, ISSUE_TO.slice(0, 4)) : pick(r, ISSUE_TO);
        var lines2 = [], tot2 = 0, nL2 = ri(r, 2, 6), used2 = {};
        for (var l2 = 0; l2 < nL2; l2++) {
          var it2 = pick(r, items); if (used2[it2.id]) continue; used2[it2.id] = 1;
          var have = qty(wh2, it2.id);
          if (have < 6) continue;
          var maxq = Math.min(have, Math.max(6, Math.round(it2.min * 0.8)));
          var q2 = ri(r, 3, maxq);
          if (q2 < 1) continue;
          lines2.push({ itemId: it2.id, qty: q2, cost: it2.cost });
          add(wh2, it2.id, -q2);
          tot2 += q2 * it2.cost;
        }
        if (!lines2.length) continue;
        seqR++;
        issues.push({ id: 'SR' + pad(seqR, 4), no: 'SR-' + pad(seqR, 4), date: dateStr, wh: wh2, to: to, items: lines2, total: tot2, note: to === 'تالف ومكسور' ? 'تالف أثناء التخزين' : '' });
      }

      /* تحويل بين المخازن: كل ٥ أيام تقريباً */
      if (r() < 0.2) {
        seqT++;
        var from = 'W1', toW = r() < 0.55 ? 'W2' : 'W3';
        var lines3 = [], nL3 = ri(r, 1, 4), used3 = {};
        for (var l3 = 0; l3 < nL3; l3++) {
          var it3 = pick(r, items); if (used3[it3.id]) continue; used3[it3.id] = 1;
          var have3 = qty(from, it3.id);
          if (have3 < 10) continue;
          var q3 = ri(r, 5, Math.min(have3, 45));
          lines3.push({ itemId: it3.id, qty: q3 });
          add(from, it3.id, -q3); add(toW, it3.id, q3);
        }
        if (lines3.length) transfers.push({ id: 'TR' + pad(seqT, 3), no: 'TR-' + pad(seqT, 3), date: dateStr, from: from, to: toW, items: lines3, note: 'تغذية فرع' });
      }
    }

    /* الجرد: ٣ جلسات في آخر ٤٥ يوم */
    var cSeq = 0;
    [['W1', 38], ['W2', 22], ['W3', 9]].forEach(function (cw) {
      cSeq++;
      var cday = new Date(today.getTime() - cw[1] * 86400000);
      var lines4 = [], picked = {};
      for (var j = 0; j < 14; j++) {
        var it4 = pick(r, items); if (picked[it4.id]) continue; picked[it4.id] = 1;
        var book = qty(cw[0], it4.id);
        var diff = ri(r, -3, 2);
        var actual = Math.max(0, book + diff);
        lines4.push({ itemId: it4.id, book: book, actual: actual });
        add(cw[0], it4.id, actual - book);
      }
      counts.push({ id: 'JD' + pad(cSeq, 3), no: 'JD-' + pad(cSeq, 3), date: iso(cday), wh: cw[0], items: lines4, status: 'معتمد', by: 'هاني بكر' });
    });

    /* أصناف نفدت فعلاً (صرف أخير كبير) — عشان التنبيهات والصفارة يبقى ليها معنى */
    function totalQty(iid) { var t = 0; warehouses.forEach(function (w) { t += qty(w.id, iid); }); return t; }
    ['I11', 'I30', 'I47'].forEach(function (iid, k) {
      var it0 = items.filter(function (x) { return x.id === iid; })[0];
      if (!it0) return;
      var dd = iso(new Date(today.getTime() - (3 + k) * 86400000));
      warehouses.forEach(function (w) {
        var have = qty(w.id, iid);
        if (have <= 0) return;
        seqR++;
        issues.push({ id: 'SR' + pad(seqR, 4), no: 'SR-' + pad(seqR, 4), date: dd, wh: w.id, to: 'مندوب الجملة', items: [{ itemId: iid, qty: have, cost: it0.cost }], total: have * it0.cost, note: 'تصفية رصيد' });
        add(w.id, iid, -have);
      });
    });

    /* حدود النقص: نسبة من الرصيد الحالي — بتسيب شوية أصناف تحت الحد وشوية قريبين منه */
    var factors = [0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 0.46, 0.5, 0.55, 0.6, 0.65, 0.7, 0.78, 0.85, 0.95, 1.05, 1.15, 1.3];
    items.forEach(function (it, i) {
      var q = totalQty(it.id);
      var f = factors[i % factors.length];
      it.min = Math.max(4, Math.round(q * f));
    });

    return {
      v: 1,
      company: { name: 'شركة مدار للتجارة والتوزيع', short: 'مدار', phone: '0224478900', addr: 'المنطقة الصناعية - العبور، القليوبية', tax: '٥٤٢-١٨٧-٣٩٠' },
      categories: CATS,
      warehouses: warehouses,
      suppliers: suppliers,
      items: items,
      opening: opening,
      receipts: receipts,
      issues: issues,
      transfers: transfers,
      counts: counts,
      settings: { sound: true, volume: 0.7 },
      users: [
        { id: 'U1', name: 'هاني بكر', role: 'admin', title: 'مدير النظام', phone: '01008219417', active: true, last: 'اليوم' },
        { id: 'U2', name: 'محمود عبد العال', role: 'keeper', title: 'أمين مخزن العبور', phone: '01123456789', active: true, last: 'أمس' },
        { id: 'U3', name: 'سيد إبراهيم', role: 'keeper', title: 'أمين مخزن الجيزة', phone: '01234567890', active: true, last: 'من ٣ أيام' },
        { id: 'U4', name: 'أحمد فتحي', role: 'keeper', title: 'أمين مخزن الإسكندرية', phone: '01098765432', active: true, last: 'من ٥ أيام' },
        { id: 'U5', name: 'منى صابر', role: 'accountant', title: 'محاسبة مخازن', phone: '01276543210', active: true, last: 'اليوم' },
        { id: 'U6', name: 'كريم مصطفى', role: 'viewer', title: 'مراجع مخازن', phone: '01154321098', active: false, last: 'من شهر' }
      ],
      invites: []
    };
  };
})();
