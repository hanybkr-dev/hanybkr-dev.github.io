/* بيانات تجريبية لنظام إدارة المبيعات والمشتريات والمخزون — م. هاني بكر
   مولّدة بشكل ثابت (seed) عشان الأرقام متتغيرش مع كل فتحة. */
(function () {
  'use strict';
  var SEED = 20261214;
  function rnd() { SEED = (SEED * 1103515245 + 12345) % 2147483648; return SEED / 2147483648; }
  function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function pick(a) { return a[ri(0, a.length - 1)]; }
  function d(y, m, day) { return new Date(y, m - 1, day).toISOString().slice(0, 10); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  var WH = [
    { id: 'w1', name: 'المخزن الرئيسي', city: 'العبور' },
    { id: 'w2', name: 'فرع المعادي', city: 'القاهرة' },
    { id: 'w3', name: 'مخزن التوزيع', city: '٦ أكتوبر' }
  ];

  var CATS = ['مواد غذائية', 'مشروبات', 'منظفات', 'أدوات منزلية', 'عناية شخصية'];
  var NAMES = [
    ['زيت عافية ١ لتر', 'مواد غذائية', 'زجاجة', 62, 78],
    ['أرز مصري ٥ كيلو', 'مواد غذائية', 'شيكارة', 118, 145],
    ['سكر ١ كيلو', 'مواد غذائية', 'كيس', 26, 33],
    ['مكرونة ٤٠٠ جم', 'مواد غذائية', 'كيس', 9, 13],
    ['شاي العروسة ٢٥٠ جم', 'مواد غذائية', 'علبة', 42, 55],
    ['نسكافيه ١٠٠ جم', 'مشروبات', 'برطمان', 96, 125],
    ['مياه معدنية ١.٥ لتر', 'مشروبات', 'زجاجة', 4, 6],
    ['عصير مانجو ١ لتر', 'مشروبات', 'كرتونة', 18, 25],
    ['بيبسي ١ لتر', 'مشروبات', 'زجاجة', 14, 19],
    ['مسحوق غسيل ٣ كيلو', 'منظفات', 'علبة', 118, 152],
    ['صابون سائل ١ لتر', 'منظفات', 'زجاجة', 32, 45],
    ['كلور ١ لتر', 'منظفات', 'زجاجة', 12, 18],
    ['معطر أرضيات ٢ لتر', 'منظفات', 'زجاجة', 28, 39],
    ['أطباق بلاستيك ٥٠ قطعة', 'أدوات منزلية', 'باكو', 22, 32],
    ['أكياس قمامة كبيرة', 'أدوات منزلية', 'لفة', 16, 24],
    ['مناديل مطبخ', 'أدوات منزلية', 'لفة', 21, 30],
    ['شامبو ٤٠٠ مل', 'عناية شخصية', 'زجاجة', 54, 72],
    ['معجون أسنان', 'عناية شخصية', 'أنبوب', 18, 27],
    ['صابون تواليت', 'عناية شخصية', 'قطعة', 7, 11],
    ['كريم يدين', 'عناية شخصية', 'أنبوب', 24, 36],
    ['شوفان ٥٠٠ جم', 'مواد غذائية', 'علبة', 34, 46],
    ['عسل ٥٠٠ جم', 'مواد غذائية', 'برطمان', 78, 105],
    ['جبنة رومي كيلو', 'مواد غذائية', 'كيلو', 190, 245],
    ['لبن معلب ١ لتر', 'مواد غذائية', 'علبة', 26, 34]
  ];

  var ITEMS = NAMES.map(function (n, i) {
    return {
      id: 'i' + pad(i + 1), name: n[0], cat: n[1], unit: n[2],
      cost: n[3], price: n[4],
      reorder: ri(8, 40), wh: pick(WH).id
    };
  });

  var CUSTOMERS = [
    'سوبر ماركت النور', 'بقالة الأمانة', 'ميني ماركت الصفا', 'ماركت الهدى', 'بقالة أبو خالد',
    'سوبر ماركت المدينة', 'ماركت الرحمة', 'بقالة الفتح', 'سوبر ماركت الأسرة', 'ماركت البركة',
    'بقالة السلام', 'ماركت النخيل'
  ].map(function (n, i) { return { id: 'c' + pad(i + 1), name: n, phone: '0100' + ri(1000000, 9999999), area: pick(['العبور', 'المعادي', 'مدينة نصر', '٦ أكتوبر', 'شبرا']) }; });

  var SUPPLIERS = [
    'شركة الدلتا للتوزيع', 'مصنع النيل للمياه', 'مجموعة الأهرام للتجارة', 'شركة الوفاء للمنظفات',
    'مؤسسة الشرق للأغذية', 'شركة الرياض للمشروبات', 'مصنع العروبة للشاي', 'شركة النور للعناية'
  ].map(function (n, i) { return { id: 's' + pad(i + 1), name: n, phone: '0111' + ri(1000000, 9999999) }; });

  /* آخر ٦ شهور */
  var months = [];
  var base = new Date(2026, 11, 1);
  for (var k = 5; k >= 0; k--) {
    var dt = new Date(base.getFullYear(), base.getMonth() - k, 1);
    months.push({ y: dt.getFullYear(), m: dt.getMonth() + 1 });
  }
  function daysIn(y, m) { return new Date(y, m, 0).getDate(); }

  var invoices = [], purchases = [], returns = [];
  var invNo = 1001, poNo = 501, retNo = 71;

  months.forEach(function (mo, mi) {
    var growth = 1 + mi * 0.06;
    var count = Math.round((26 + rnd() * 10) * growth);
    for (var n = 0; n < count; n++) {
      var day = ri(1, daysIn(mo.y, mo.m));
      var cust = pick(CUSTOMERS);
      var lines = [];
      var nl = ri(1, 4);
      var used = {};
      for (var l = 0; l < nl; l++) {
        var it = pick(ITEMS);
        if (used[it.id]) continue;
        used[it.id] = 1;
        var qty = ri(2, 18);
        lines.push({ item: it.id, qty: qty, price: it.price, disc: rnd() < 0.25 ? ri(1, 5) : 0 });
      }
      if (!lines.length) continue;
      var total = 0;
      lines.forEach(function (ln) { total += ln.qty * ln.price * (1 - ln.disc / 100); });
      invoices.push({
        id: 'inv' + (invNo++), no: 'INV-' + invNo, date: d(mo.y, mo.m, day),
        customer: cust.id, lines: lines, total: Math.round(total),
        paid: rnd() < 0.72 ? Math.round(total) : (rnd() < 0.5 ? 0 : Math.round(total * 0.5)),
        status: 'done'
      });
    }
    var pcount = Math.round(6 + rnd() * 4);
    for (var p = 0; p < pcount; p++) {
      var sup = pick(SUPPLIERS);
      var plines = [], tot = 0;
      var pn = ri(1, 3), pused = {};
      for (var q = 0; q < pn; q++) {
        var pit = pick(ITEMS);
        if (pused[pit.id]) continue;
        pused[pit.id] = 1;
        var pq = ri(20, 120);
        plines.push({ item: pit.id, qty: pq, cost: pit.cost });
        tot += pq * pit.cost;
      }
      if (!plines.length) continue;
      purchases.push({
        id: 'po' + (poNo++), no: 'PO-' + poNo, date: d(mo.y, mo.m, ri(1, daysIn(mo.y, mo.m))),
        supplier: sup.id, lines: plines, total: Math.round(tot),
        received: rnd() < 0.85, paid: rnd() < 0.6
      });
    }
  });

  for (var r = 0; r < 9; r++) {
    var ri0 = pick(invoices);
    var ln = pick(ri0.lines);
    returns.push({
      id: 'ret' + (retNo++), no: 'RET-' + retNo, date: ri0.date,
      invoice: ri0.id, customer: ri0.customer, item: ln.item,
      qty: ri(1, 3), price: ln.price, reason: pick(['بضاعة تالفة', 'طلب العميل', 'خطأ في الطلب', 'قرب انتهاء الصلاحية'])
    });
  }

  /* حركات المخزون: مشتريات مستلمة + مبيعات - مرتجعات + رصيد افتتاحي + تسويات */
  var moves = [];
  ITEMS.forEach(function (it) {
    moves.push({ id: 'm0' + it.id, date: d(months[0].y, months[0].m, 1), item: it.id, wh: it.wh, qty: ri(120, 320), type: 'open', ref: 'رصيد افتتاحي' });
  });
  purchases.forEach(function (po) {
    if (!po.received) return;
    po.lines.forEach(function (ln) {
      var it = ITEMS.filter(function (x) { return x.id === ln.item; })[0];
      moves.push({ id: 'm' + moves.length, date: po.date, item: ln.item, wh: it.wh, qty: ln.qty, type: 'in', ref: po.no });
    });
  });
  invoices.forEach(function (iv) {
    iv.lines.forEach(function (ln) {
      var it = ITEMS.filter(function (x) { return x.id === ln.item; })[0];
      moves.push({ id: 'm' + moves.length, date: iv.date, item: ln.item, wh: it.wh, qty: -ln.qty, type: 'out', ref: iv.no });
    });
  });
  returns.forEach(function (rt) {
    var it = ITEMS.filter(function (x) { return x.id === rt.item; })[0];
    moves.push({ id: 'm' + moves.length, date: rt.date, item: rt.item, wh: it.wh, qty: rt.qty, type: 'ret', ref: rt.no });
  });
  /* تسويات جرد بسيطة */
  for (var a = 0; a < 6; a++) {
    var ait = pick(ITEMS);
    moves.push({ id: 'm' + moves.length, date: d(months[4].y, months[4].m, ri(1, 20)), item: ait.id, wh: ait.wh, qty: -ri(1, 4), type: 'adj', ref: 'تسوية جرد' });
  }

  /* ضمان إن مفيش صنف برصيد سالب في البيانات التجريبية */
  var bal = {};
  moves.forEach(function (m) { bal[m.item] = (bal[m.item] || 0) + m.qty; });
  ITEMS.forEach(function (it) {
    var b = bal[it.id] || 0;
    if (b < 60) {
      moves.push({ id: 'mfix' + it.id, date: d(months[0].y, months[0].m, 1), item: it.id, wh: it.wh, qty: (60 - b) + ri(20, 90), type: 'open', ref: 'رصيد افتتاحي' });
    }
  });

  /* نخلي كام صنف تحت حد الطلب عشان تنبيهات النظام الذكي تبان */
  var balF = {};
  moves.forEach(function (m) { balF[m.item] = (balF[m.item] || 0) + m.qty; });
  var low = ['i03', 'i07', 'i12', 'i15', 'i19', 'i24'];
  low.forEach(function (id) {
    var x = ITEMS.filter(function (y) { return y.id === id; })[0];
    if (!x) return;
    var b = balF[id] || 0;
    x.reorder = Math.max(5, b + ri(6, 28));
  });


  var MON = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  /* ===== التسويق ===== */
  var CHANNELS = ['فيسبوك', 'جوجل', 'واتساب', 'مندوبين', 'تيك توك'];
  var campaigns = [];
  var cpNo = 1;
  months.forEach(function (mo, mi) {
    var perMonth = 3 + (mi % 2);
    for (var c = 0; c < perMonth; c++) {
      var ch = CHANNELS[(mi + c) % CHANNELS.length];
      var budget = [4000, 6000, 9000, 12000][ri(0, 3)];
      var spend = Math.round(budget * (0.55 + rnd() * 0.5));
      var leads = ri(35, 180);
      var orders = Math.max(3, Math.round(leads * (0.08 + rnd() * 0.22)));
      var aov = ri(450, 1600);
      campaigns.push({
        id: 'cmp' + (cpNo++), name: 'حملة ' + ch + ' — ' + MON[mo.m - 1],
        channel: ch, date: d(mo.y, mo.m, ri(1, 26)),
        budget: budget, spend: spend, leads: leads, orders: orders,
        revenue: orders * aov
      });
    }
  });

  /* ===== الجودة ===== */
  var CHECKPOINTS = ['الوزن', 'التغليف', 'تاريخ الإنتاج', 'المطابقة للمواصفات'];
  var DEFECTS = ['تلف تغليف', 'وزن ناقص', 'تاريخ إنتاج غير واضح', 'تسريب', 'لون مختلف'];
  var inspections = [], defects = [];
  var inNo = 1, dfNo = 1;
  months.forEach(function (mo) {
    for (var k = 0; k < 9; k++) {
      var it2 = pick(ITEMS);
      var sample = ri(20, 120);
      var failed = Math.round(sample * (rnd() * 0.06));
      inspections.push({
        id: 'ins' + (inNo++), date: d(mo.y, mo.m, ri(1, 27)), item: it2.id,
        line: 'خط ' + ri(1, 3), checkpoint: pick(CHECKPOINTS),
        sample: sample, failed: failed, passed: sample - failed
      });
      if (failed > 0 && rnd() < 0.75) {
        defects.push({
          id: 'df' + (dfNo++), date: d(mo.y, mo.m, ri(1, 27)), item: it2.id,
          line: 'خط ' + ri(1, 3), type: pick(DEFECTS), qty: failed,
          action: pick(['إعادة تصنيع', 'خصم على المورد', 'إعدام']),
          status: rnd() < 0.7 ? 'مغلق' : 'مفتوح'
        });
      }
    }
  });

  /* ===== الإنتاج ===== */
  var LINES = ['خط ١ — تعبئة', 'خط ٢ — تغليف', 'خط ٣ — خلط'];
  var production = [];
  var po2 = 1;
  months.forEach(function (mo, mi) {
    for (var q2 = 0; q2 < 5; q2++) {
      var pit2 = pick(ITEMS);
      var planned = ri(200, 900);
      var done = rnd() < 0.82;
      var produced = done ? Math.round(planned * (1 + rnd() * 0.04)) : Math.round(planned * (0.7 + rnd() * 0.22));
      var waste = Math.round(produced * (rnd() * 0.05));
      production.push({
        id: 'prd' + (po2++), no: 'PRD-' + (100 + po2),
        date: d(mo.y, mo.m, ri(1, 27)), item: pit2.id, line: pick(LINES),
        planned: planned, produced: produced, waste: waste,
        materials: [{ item: (ITEMS[(ITEMS.indexOf(pit2) + 3) % ITEMS.length]).id, qty: produced + waste }],
        status: produced >= planned ? 'مكتمل' : (mi === months.length - 1 ? 'جاري' : 'متأخر')
      });
    }
  });

  window.SEED_DATA = {
    items: ITEMS, wh: WH, customers: CUSTOMERS, suppliers: SUPPLIERS,
    invoices: invoices, purchases: purchases, returns: returns, moves: moves,
    campaigns: campaigns, inspections: inspections, defects: defects, production: production, lines: LINES, channels: CHANNELS,
    months: months, cats: CATS, version: 1
  };
})();
