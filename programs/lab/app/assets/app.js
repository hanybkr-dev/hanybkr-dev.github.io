/* ============================================================
   نظام معامل التحاليل — إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
(function () {
  'use strict';
  const C = window.Core;
  const { esc, money, num, dShort, dTime, dFull, todayStr, monthStr, age, uid, nextNo, sum, find, icon, wa, DB, toast, confirmBox, go, validate, pad } = C;

  const ST = {
    pending: { t: 'منتظر السحب', c: 'b-warn' },
    collected: { t: 'اتسحبت العينة', c: 'b-info' },
    running: { t: 'جاري التحليل', c: 'b-brand' },
    partial: { t: 'نتيجة جزئية', c: 'b-warn' },
    done: { t: 'النتيجة جاهزة', c: 'b-ok' },
    canceled: { t: 'ملغي', c: 'b-bad' }
  };
  const INV = {
    paid: { t: 'مدفوعة', c: 'b-ok' },
    partial: { t: 'مدفوعة جزئيًا', c: 'b-warn' },
    unpaid: { t: 'غير مدفوعة', c: 'b-bad' },
    canceled: { t: 'ملغية', c: 'b-mut' }
  };
  const ROLES = { admin: 'مدير النظام', reception: 'استقبال', tech: 'فني معمل', accountant: 'محاسب' };
  const METHODS = ['كاش', 'فيزا', 'فودافون كاش', 'إنستاباي'];

  const dkey = (iso) => { const x = new Date(iso); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const db = () => DB.data;
  const patient = (id) => find(db().patients, id) || { name: '—', phone: '' };
  const doctor = (id) => find(db().doctors, id) || { name: '—', commission: 0 };
  const test = (id) => find(db().tests, id);
  const orderTests = (o) => (o.tests || []).map(test).filter(Boolean);
  const orderTotal = (o) => sum(orderTests(o), (t) => t.price);
  const invOf = (orderId) => db().invoices.find((i) => i.orderId === orderId);
  const invStatus = (inv) => { if (inv.status === 'canceled') return 'canceled'; if (inv.paid <= 0.009) return 'unpaid'; if (inv.paid < inv.total - 0.009) return 'partial'; return 'paid'; };
  const flagOf = (v, p) => {
    if (p.refText) return '';
    if (v === '' || v == null) return '';
    const n = parseFloat(v);
    if (isNaN(n)) return '';
    if (p.min !== '' && p.min != null && n < Number(p.min)) return 'low';
    if (p.max !== '' && p.max != null && n > Number(p.max)) return 'high';
    return 'norm';
  };
  const flagLabel = (f) => (f === 'high' ? 'عالي' : f === 'low' ? 'منخفض' : f === 'norm' ? 'طبيعي' : '—');
  const flagCls = (f) => (f === 'high' ? 'hl-high' : f === 'low' ? 'hl-low' : '');
  const emptyRow = (cols, msg) => '<tr><td colspan="' + cols + '"><div class="empty">' + icon('file') + '<div>' + esc(msg) + '</div></div></td></tr>';
  const badge = (map, key) => { const m = map[key] || { t: key, c: 'b-mut' }; return '<span class="badge ' + m.c + '">' + esc(m.t) + '</span>'; };

  /* ============================================================
     البيانات
     ============================================================ */
  const TESTS = [
    { id: 't1', code: 'CBC', name: 'صورة دم كاملة', cat: 'أمراض الدم', price: 120, days: 'نفس اليوم', params: [
      { k: 'hb', name: 'الهيموجلوبين', unit: 'g/dL', min: 13, max: 17 },
      { k: 'wbc', name: 'كرات الدم البيضاء', unit: '×10³/µL', min: 4, max: 11 },
      { k: 'plt', name: 'الصفائح الدموية', unit: '×10³/µL', min: 150, max: 450 },
      { k: 'rbc', name: 'كرات الدم الحمراء', unit: '×10⁶/µL', min: 4.5, max: 5.9 },
      { k: 'hct', name: 'الهيماتوكريت', unit: '%', min: 40, max: 52 }
    ] },
    { id: 't2', code: 'FBS', name: 'سكر صائم', cat: 'كيمياء', price: 40, days: 'نفس اليوم', params: [
      { k: 'fbs', name: 'سكر الدم صائم', unit: 'mg/dL', min: 70, max: 100 }
    ] },
    { id: 't3', code: 'HBA1C', name: 'السكر التراكمي', cat: 'كيمياء', price: 180, days: 'نفس اليوم', params: [
      { k: 'a1c', name: 'الهيموجلوبين السكري', unit: '%', min: 4, max: 5.7 }
    ] },
    { id: 't4', code: 'LFT', name: 'وظائف الكبد', cat: 'كيمياء', price: 150, days: 'نفس اليوم', params: [
      { k: 'alt', name: 'إنزيم ALT', unit: 'U/L', min: 10, max: 40 },
      { k: 'ast', name: 'إنزيم AST', unit: 'U/L', min: 10, max: 40 },
      { k: 'alb', name: 'الألبيومين', unit: 'g/dL', min: 3.5, max: 5.2 },
      { k: 'bil', name: 'البيليروبين الكلي', unit: 'mg/dL', min: 0.3, max: 1.2 }
    ] },
    { id: 't5', code: 'KFT', name: 'وظائف الكلى', cat: 'كيمياء', price: 150, days: 'نفس اليوم', params: [
      { k: 'cre', name: 'الكرياتينين', unit: 'mg/dL', min: 0.7, max: 1.3 },
      { k: 'urea', name: 'اليوريا', unit: 'mg/dL', min: 15, max: 45 },
      { k: 'ua', name: 'حمض اليوريك', unit: 'mg/dL', min: 3.5, max: 7.2 }
    ] },
    { id: 't6', code: 'LIPID', name: 'صورة دهون الدم', cat: 'كيمياء', price: 200, days: 'نفس اليوم', params: [
      { k: 'chol', name: 'الكوليسترول الكلي', unit: 'mg/dL', min: 120, max: 200 },
      { k: 'ldl', name: 'الكوليسترول الضار LDL', unit: 'mg/dL', min: 50, max: 130 },
      { k: 'hdl', name: 'الكوليسترول النافع HDL', unit: 'mg/dL', min: 40, max: 60 },
      { k: 'tg', name: 'الدهون الثلاثية', unit: 'mg/dL', min: 50, max: 150 }
    ] },
    { id: 't7', code: 'THY', name: 'وظائف الغدة الدرقية', cat: 'هرمونات', price: 250, days: 'خلال يوم', params: [
      { k: 'tsh', name: 'هرمون TSH', unit: 'mIU/L', min: 0.4, max: 4 },
      { k: 'ft4', name: 'هرمون FT4', unit: 'ng/dL', min: 0.8, max: 1.8 }
    ] },
    { id: 't8', code: 'VITD', name: 'فيتامين د', cat: 'هرمونات', price: 350, days: 'خلال 2 يوم', params: [
      { k: 'vitd', name: '25-OH فيتامين د', unit: 'ng/mL', min: 30, max: 100 }
    ] },
    { id: 't9', code: 'URINE', name: 'تحليل بول كامل', cat: 'أخرى', price: 60, days: 'نفس اليوم', params: [
      { k: 'color', name: 'اللون', unit: '', refText: 'أصفر فاتح' },
      { k: 'clarity', name: 'الصفاء', unit: '', refText: 'صافي' },
      { k: 'protein', name: 'البروتين', unit: '', refText: 'سلبي' },
      { k: 'glucose', name: 'السكر', unit: '', refText: 'سلبي' },
      { k: 'blood', name: 'الدم', unit: '', refText: 'سلبي' },
      { k: 'pus', name: 'خلايا صديد', unit: '/HPF', refText: '0 - 2' }
    ] },
    { id: 't10', code: 'CRP', name: 'بروتين سي التفاعلي', cat: 'مناعة', price: 90, days: 'نفس اليوم', params: [
      { k: 'crp', name: 'CRP', unit: 'mg/L', min: 0, max: 5 }
    ] },
    { id: 't11', code: 'HCG', name: 'هرمون الحمل', cat: 'هرمونات', price: 100, days: 'نفس اليوم', params: [
      { k: 'hcg', name: 'Beta HCG', unit: 'mIU/mL', min: 0, max: 5 }
    ] },
    { id: 't12', code: 'ASO', name: 'تحليل ASO', cat: 'مناعة', price: 120, days: 'نفس اليوم', params: [
      { k: 'aso', name: 'ASO', unit: 'IU/mL', min: 0, max: 200 }
    ] },
    { id: 't13', code: 'TESTO', name: 'هرمون التستوستيرون', cat: 'هرمونات', price: 300, days: 'خلال يوم', params: [
      { k: 'testo', name: 'التستوستيرون الكلي', unit: 'ng/dL', min: 300, max: 1000 }
    ] }
  ];

  const PATIENTS = [
    ['p1', 'محمد أحمد عبد العال', 'male', 45, '01001234567', 'd1', 'مدينة نصر — القاهرة'],
    ['p2', 'فاطمة السيد إبراهيم', 'female', 32, '01112345678', 'd2', 'شبرا الخيمة — القليوبية'],
    ['p3', 'يوسف خالد حسن', 'male', 8, '01223456789', 'd2', 'العبور — القليوبية'],
    ['p4', 'سعاد محمود علي', 'female', 58, '01098765432', 'd3', 'مصر الجديدة — القاهرة'],
    ['p5', 'عمر إبراهيم فؤاد', 'male', 27, '', 'd5', 'بلبيس — الشرقية'],
    ['p6', 'هدى مصطفى كامل', 'female', 41, '01555667788', 'd4', 'العبور — القليوبية'],
    ['p7', 'أحمد سمير النجار', 'male', 36, '01066554433', 'd1', 'المعادي — القاهرة'],
    ['p8', 'منى صلاح الدين', 'female', 29, '01277889900', 'd4', 'بنها — القليوبية'],
    ['p9', 'خالد عبد الرحمن', 'male', 63, '01122334455', 'd3', 'الزمالك — القاهرة'],
    ['p10', 'نورا حسام عاطف', 'female', 19, '01033445566', 'd1', 'شبين القناطر — القليوبية'],
    ['p11', 'طارق سعيد الشاذلي', 'male', 51, '01244556677', 'd5', 'العبور — القليوبية'],
    ['p12', 'سلمى عادل رشاد', 'female', 6, '01566778899', 'd2', 'المرج — القاهرة']
  ];

  const DOCTORS = [
    ['d1', 'د. أحمد فتحي', 'باطنة', '01000111222', 15],
    ['d2', 'د. منى عبد الرحمن', 'أطفال', '01100222333', 10],
    ['d3', 'د. خالد سليم', 'قلب وأوعية', '01200333444', 15],
    ['d4', 'د. سارة يوسف', 'نساء وتوليد', '01500444555', 10],
    ['d5', 'د. محمد الشريف', 'عظام', '01000555666', 12]
  ];

  function seed(d) {
    const now = new Date();
    const at = (daysAgo, h, m) => { const x = new Date(now); x.setDate(x.getDate() - daysAgo); x.setHours(h, m || 0, 0, 0); return x.toISOString(); };
    const birth = (years) => { const x = new Date(now); x.setFullYear(x.getFullYear() - years); x.setMonth(2); x.setDate(14); return x.toISOString().slice(0, 10); };

    d.settings = {
      appName: 'معمل التحاليل', labName: 'معمل النور للتحاليل الطبية', phone: '01008219417',
      address: '٢٧ شارع الجيش — العبور — القليوبية', currency: 'ج.م', currentUserId: 'u1', logoText: 'ن'
    };
    d.users = [
      { id: 'u1', name: 'هاني بكر', role: 'admin', phone: '01008219417', active: true },
      { id: 'u2', name: 'سارة محمود', role: 'reception', phone: '01011223344', active: true },
      { id: 'u3', name: 'أحمد عبد الله', role: 'tech', phone: '01122334455', active: true },
      { id: 'u4', name: 'منة الله سيد', role: 'accountant', phone: '01233445566', active: true }
    ];
    d.doctors = DOCTORS.map((x) => ({ id: x[0], name: x[1], specialty: x[2], phone: x[3], commission: x[4] }));
    d.tests = JSON.parse(JSON.stringify(TESTS));
    d.patients = PATIENTS.map((x) => ({ id: x[0], code: 'P-' + x[0].slice(1).padStart(4, '0'), name: x[1], gender: x[2], birth: birth(x[3]), phone: x[4], doctorId: x[5], address: x[6], notes: '', createdAt: at(20, 9) }));
    d.orders = [];
    d.invoices = [];

    const specs = [
      { p: 'p1', t: ['t1', 't2', 't6'], st: 'done', day: 0, h: 8, paid: 'paid' },
      { p: 'p2', t: ['t1', 't7'], st: 'done', day: 0, h: 9, paid: 'paid' },
      { p: 'p3', t: ['t1', 't10'], st: 'running', day: 0, h: 10, paid: 'paid' },
      { p: 'p4', t: ['t5', 't6', 't3'], st: 'collected', day: 0, h: 10, paid: 'partial' },
      { p: 'p5', t: ['t2'], st: 'pending', day: 0, h: 11, paid: 'unpaid' },
      { p: 'p6', t: ['t7', 't8'], st: 'pending', day: 0, h: 11, paid: 'paid' },
      { p: 'p7', t: ['t4', 't5'], st: 'done', day: 1, h: 9, paid: 'paid' },
      { p: 'p8', t: ['t11', 't1'], st: 'done', day: 1, h: 10, paid: 'paid' },
      { p: 'p9', t: ['t3', 't5', 't6', 't2'], st: 'done', day: 2, h: 8, paid: 'paid' },
      { p: 'p10', t: ['t12', 't10'], st: 'canceled', day: 2, h: 12, paid: 'unpaid' },
      { p: 'p11', t: ['t1', 't4'], st: 'done', day: 3, h: 9, paid: 'paid' },
      { p: 'p12', t: ['t9'], st: 'done', day: 3, h: 11, paid: 'paid' },
      { p: 'p1', t: ['t2', 't3'], st: 'done', day: 5, h: 10, paid: 'paid' },
      { p: 'p4', t: ['t8'], st: 'done', day: 6, h: 9, paid: 'paid' }
    ];

    specs.forEach((s, i) => {
      const created = at(s.day, s.h, (i * 7) % 60);
      const o = {
        id: 'o' + (i + 1), no: 'ORD-' + String(i + 1).padStart(4, '0'),
        patientId: s.p, doctorId: (find(d.patients, s.p) || {}).doctorId || 'd1',
        tests: s.t, status: s.st, priority: i % 5 === 0 ? 'مستعجل' : 'عادي',
        createdAt: created, collectedAt: null, doneAt: null, results: {}, note: ''
      };
      if (s.st !== 'pending') o.collectedAt = at(s.day, s.h, Math.min(59, (i * 7) % 60 + 20));
      if (s.st === 'done') o.doneAt = at(s.day, s.h + 3, 10);
      if (s.st === 'done' || s.st === 'running') {
        s.t.forEach((tid) => {
          const t = find(d.tests, tid);
          const res = { params: {}, note: '' };
          t.params.forEach((p, pi) => {
            if (p.refText) {
              res.params[p.k] = pi === 0 ? p.refText : p.refText;
              if (pi === 2 && (i + pi) % 4 === 0) res.params[p.k] = 'أثر';
            } else {
              const mid = (Number(p.min) + Number(p.max)) / 2;
              let v = Math.round((mid + (Math.sin(i * 3 + pi) * (Number(p.max) - Number(p.min)) * 0.18)) * 100) / 100;
              if ((i + pi) % 7 === 0) v = Math.round(Number(p.max) * 1.25 * 100) / 100;
              if ((i + pi) % 11 === 0) v = Math.round(Number(p.min) * 0.62 * 100) / 100;
              res.params[p.k] = String(v);
            }
          });
          o.results[tid] = res;
        });
      }
      d.orders.push(o);

      const total = sum(s.t.map((tid) => find(d.tests, tid)), (t) => t.price);
      const discount = i % 4 === 0 ? 20 : 0;
      const net = total - discount;
      let paid = 0;
      if (s.paid === 'paid') paid = net;
      else if (s.paid === 'partial') paid = Math.round(net * 0.5);
      const inv = {
        id: 'inv' + (i + 1), no: 'INV-' + String(i + 1).padStart(4, '0'), orderId: o.id, patientId: s.p,
        items: s.t.map((tid) => { const t = find(d.tests, tid); return { name: t.name, price: t.price, qty: 1 }; }),
        subtotal: total, discount: discount, total: net, paid: paid, method: i % 3 === 0 ? 'فيزا' : i % 5 === 0 ? 'فودافون كاش' : 'كاش',
        status: s.st === 'canceled' ? 'canceled' : 'unpaid', createdAt: created,
        payments: paid > 0 ? [{ amount: paid, method: i % 3 === 0 ? 'فيزا' : 'كاش', at: created, by: 'سارة محمود' }] : []
      };
      inv.status = invStatus(inv);
      d.invoices.push(inv);
      o.invoiceId = inv.id;
    });
    d.meta = {};
  }

  /* ============================================================
     عناصر واجهة مساعدة
     ============================================================ */
  function pageHead(title, sub, actions) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div><div class="sp"></div>' + (actions || '') + '</div>';
  }
  function field(o) {
    const v = o.value == null ? '' : o.value;
    let inp;
    if (o.type === 'select') {
      inp = '<select name="' + o.k + '"' + (o.req ? ' required' : '') + '>' + (o.blank ? '<option value="">' + esc(o.blank) + '</option>' : '') +
        (o.options || []).map((x) => { const val = Array.isArray(x) ? x[0] : x; const lab = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(val) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>';
    } else if (o.type === 'textarea') {
      inp = '<textarea name="' + o.k + '"' + (o.req ? ' required' : '') + ' placeholder="' + esc(o.ph || '') + '">' + esc(v) + '</textarea>';
    } else {
      inp = '<input type="' + (o.type || 'text') + '" name="' + o.k + '" value="' + esc(v) + '"' + (o.req ? ' required' : '') +
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.step ? ' step="' + o.step + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + ' autocomplete="off">';
    }
    return '<div class="field' + (o.full ? ' full' : '') + '"><label>' + esc(o.label) + (o.req ? ' <span class="req">*</span>' : '') + '</label>' + inp +
      '<div class="err">' + esc(o.err || 'هذا الحقل مطلوب') + '</div>' + (o.hint ? '<div class="hint">' + esc(o.hint) + '</div>' : '') + '</div>';
  }
  function kpi(ic, lbl, val, sub, cls) {
    return '<div class="card kpi ' + (cls || '') + '"><div class="ic-box">' + icon(ic) + '</div><div><div class="lbl">' + esc(lbl) + '</div><div class="val">' + val + '</div>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div></div>';
  }
  function statusChip(st) { return badge(ST, st); }
  function moneyCell(v) { return '<span class="num nowrap">' + money(v) + '</span>'; }

  /* ============================================================
     الرئيسية
     ============================================================ */
  function dashboard() {
    const d = db();
    const today = todayStr();
    const tOrders = d.orders.filter((o) => dkey(o.createdAt) === today);
    const waiting = d.orders.filter((o) => o.status === 'pending').length;
    const ready = d.orders.filter((o) => o.status === 'done' && o.doneAt && dkey(o.doneAt) === today).length;
    const todayIncome = sum(d.invoices, (i) => sum((i.payments || []).filter((p) => dkey(p.at) === today), (p) => p.amount));
    const recent = d.orders.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);
    const counts = {};
    d.orders.forEach((o) => (o.tests || []).forEach((t) => { counts[t] = (counts[t] || 0) + 1; }));
    const top = Object.keys(counts).map((k) => ({ id: k, n: counts[k] })).sort((a, b) => b.n - a.n).slice(0, 5);
    const maxTop = Math.max.apply(null, top.map((x) => x.n).concat([1]));
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(); dt.setDate(dt.getDate() - i);
      const key = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate());
      days.push({ label: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'][dt.getDay()], value: sum(d.invoices, (inv) => sum((inv.payments || []).filter((p) => dkey(p.at) === key), (p) => p.amount)) });
    }
    return pageHead('لوحة التحكم', 'نظرة سريعة على شغل المعمل النهاردة — ' + dShort(new Date()),
      '<a class="btn btn-primary" href="#/orders/new">' + icon('plus') + ' طلب تحليل جديد</a>') +
      '<div class="grid g5" style="margin-bottom:14px">' +
        kpi('users', 'المرضى المسجلين', num(d.patients.length), 'ملف مريض') +
        kpi('clipboard', 'طلبات النهاردة', num(tOrders.length), 'طلب تحليل', 'info') +
        kpi('syringe', 'عينات منتظرة', num(waiting), 'محتاجة سحب', 'warn') +
        kpi('check', 'نتائج جاهزة اليوم', num(ready), 'تم تسليمها') +
        kpi('money', 'إيراد اليوم', money(todayIncome), 'محصّل فعليًا') +
      '</div>' +
      '<div class="split">' +
        '<div class="card"><div class="card-h"><h2>أحدث الطلبات</h2><div class="sp"></div><a class="link tiny" href="#/orders">كل الطلبات ←</a></div>' +
          '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>رقم الطلب</th><th>المريض</th><th>التحاليل</th><th>الحالة</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
          (recent.length ? recent.map((o) => '<tr><td class="strong">' + esc(o.no) + '</td><td>' + esc(patient(o.patientId).name) + '<div class="muted tiny">' + esc(dShort(o.createdAt)) + ' — ' + esc(dTime(o.createdAt)) + '</div></td>' +
            '<td class="tiny">' + esc(orderTests(o).map((t) => t.name).join('، ')) + '</td><td>' + statusChip(o.status) + '</td><td>' + moneyCell(orderTotal(o)) + '</td>' +
            '<td><a class="btn btn-xs" href="#/orders/' + o.id + '">تفاصيل</a></td></tr>').join('') : emptyRow(6, 'مفيش طلبات لسه — ابدأ بطلب جديد'))
          + '</tbody></table></div></div>' +
        '<div class="grid">' +
          '<div class="card"><div class="card-h"><h2>إيراد آخر ٧ أيام</h2></div><div class="card-b">' +
            C.barChart(days, { fmt: (v) => money(v) }) +
            '<div class="tiny muted" style="margin-top:6px;text-align:center">إجمالي الأسبوع: <b>' + money(sum(days, (x) => x.value)) + '</b></div></div></div>' +
          '<div class="card"><div class="card-h"><h2>أكثر التحاليل طلبًا</h2></div><div class="card-b">' +
            (top.length ? top.map((x) => { const t = test(x.id) || { name: '—' }; return '<div style="margin-bottom:9px"><div class="flex-between tiny" style="font-weight:700"><span>' + esc(t.name) + '</span><span>' + x.n + '</span></div><div class="progress"><i style="width:' + Math.round((x.n / maxTop) * 100) + '%"></i></div></div>'; }).join('') : '<div class="empty">مفيش بيانات</div>') +
          '</div></div>' +
        '</div>' +
      '</div>' +
      '<div class="grid g4" style="margin-top:14px">' +
        '<a class="card kpi" href="#/patients/new" style="text-decoration:none"><div class="ic-box">' + icon('plus') + '</div><div><div class="lbl">تسجيل مريض</div><div class="val" style="font-size:15px">مريض جديد</div></div></a>' +
        '<a class="card kpi" href="#/samples" style="text-decoration:none"><div class="ic-box">' + icon('syringe') + '</div><div><div class="lbl">سحب العينات</div><div class="val" style="font-size:15px">' + waiting + ' عينة منتظرة</div></div></a>' +
        '<a class="card kpi" href="#/reports/daily" style="text-decoration:none"><div class="ic-box">' + icon('chart') + '</div><div><div class="lbl">تقرير اليوم</div><div class="val" style="font-size:15px">' + money(todayIncome) + '</div></div></a>' +
        '<a class="card kpi" href="#/doctors" style="text-decoration:none"><div class="ic-box">' + icon('steth') + '</div><div><div class="lbl">الأطباء المحوّلين</div><div class="val" style="font-size:15px">' + d.doctors.length + ' دكتور</div></div></a>' +
      '</div>';
  }

  /* ============================================================
     المرضى
     ============================================================ */
  function patientRows(list) {
    if (!list.length) return emptyRow(7, 'مفيش مرضى مطابقين — جرّب بحث تاني أو سجّل مريض جديد');
    return list.map((p) => {
      const orders = db().orders.filter((o) => o.patientId === p.id);
      const last = orders.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
      return '<tr><td class="strong">' + esc(p.code) + '</td><td><a class="link" href="#/patients/' + p.id + '">' + esc(p.name) + '</a>' +
        (p.phone ? '' : ' <span class="badge b-warn">بدون تليفون</span>') + '</td>' +
        '<td>' + (p.gender === 'male' ? 'ذكر' : 'أنثى') + '</td><td class="num">' + age(p.birth) + '</td>' +
        '<td dir="ltr" class="nowrap">' + (esc(p.phone) || '—') + '</td><td class="tiny">' + esc(doctor(p.doctorId).name) + '</td>' +
        '<td class="tiny">' + (last ? esc(dShort(last.createdAt)) : '—') + '</td>' +
        '<td><div class="actions"><a class="btn btn-xs" href="#/patients/' + p.id + '">الملف</a><a class="btn btn-xs btn-outline" href="#/orders/new?p=' + p.id + '">طلب</a></div></td></tr>';
    }).join('');
  }
  function patients() {
    const list = db().patients.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return pageHead('المرضى', list.length + ' ملف مريض مسجل', '<a class="btn btn-primary" href="#/patients/new">' + icon('plus') + ' مريض جديد</a>') +
      '<div class="toolbar"><div class="search">' + icon('search') + '<input id="pSearch" data-live="searchPatients" placeholder="ابحث بالاسم أو التليفون أو الكود..." autocomplete="off"></div>' +
      '<div class="sp"></div><span class="tiny muted">اضغط على اسم المريض تفتح ملفه كامل</span></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>الاسم</th><th>الجنس</th><th>السن</th><th>التليفون</th><th>الدكتور المحوّل</th><th>آخر زيارة</th><th></th></tr></thead>' +
      '<tbody id="pBody">' + patientRows(list) + '</tbody></table></div></div>';
  }
  function patientForm(id) {
    const p = id ? find(db().patients, id) : null;
    const doctors = db().doctors.map((x) => [x.id, x.name + ' — ' + x.specialty]);
    return pageHead(p ? 'تعديل بيانات مريض' : 'تسجيل مريض جديد', p ? p.code : 'املأ البيانات الأساسية — التليفون اختياري لو المريض مش عنده رقم',
      '<a class="btn" href="#/patients">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="patient" data-id="' + (p ? p.id : '') + '" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'اسم المريض', req: true, value: p && p.name, ph: 'الاسم رباعي' }) +
        field({ k: 'phone', label: 'التليفون', type: 'tel', value: p && p.phone, ph: '01xxxxxxxxx', hint: 'اختياري — ممكن تسيبه فاضي' }) +
        field({ k: 'gender', label: 'الجنس', type: 'select', options: [['male', 'ذكر'], ['female', 'أنثى']], value: p ? p.gender : 'male' }) +
        field({ k: 'birth', label: 'تاريخ الميلاد', type: 'date', value: p ? p.birth : '', hint: 'السن بيتحسب تلقائي من التاريخ' }) +
        field({ k: 'doctorId', label: 'الدكتور المحوّل', type: 'select', blank: 'بدون دكتور محوّل', options: doctors, value: p && p.doctorId }) +
        field({ k: 'address', label: 'العنوان', value: p && p.address, ph: 'المدينة / المنطقة' }) +
        field({ k: 'notes', label: 'ملاحظات', type: 'textarea', full: true, value: p && p.notes, ph: 'حساسية، أمراض مزمنة، أي ملاحظة مهمة...' }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ البيانات</button>' +
      '<a class="btn" href="#/patients">إلغاء</a></div></div></form></div>';
  }
  function patientFile(id) {
    const p = find(db().patients, id);
    if (!p) return '<div class="card"><div class="empty">المريض غير موجود. <a class="link" href="#/patients">رجوع للمرضى</a></div></div>';
    const orders = db().orders.filter((o) => o.patientId === p.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const invs = db().invoices.filter((i) => i.patientId === p.id);
    const totalPaid = sum(invs, (i) => i.paid);
    const due = sum(invs, (i) => Math.max(0, i.total - i.paid));
    return pageHead('ملف المريض', p.code + ' — مسجل من ' + dShort(p.createdAt),
      '<a class="btn" href="#/patients/' + p.id + '/edit">' + icon('edit') + ' تعديل</a><a class="btn btn-primary" href="#/orders/new?p=' + p.id + '">' + icon('plus') + ' طلب تحليل</a>') +
      '<div class="card" style="margin-bottom:14px"><div class="card-b"><div class="p-head">' +
        '<div class="p-ava">' + esc(C.initials(p.name)) + '</div><div><h2>' + esc(p.name) + '</h2>' +
        '<div class="p-meta"><span>السن: <b>' + age(p.birth) + '</b></span><span>' + (p.gender === 'male' ? 'ذكر' : 'أنثى') + '</span>' +
        '<span>التليفون: <b dir="ltr">' + (esc(p.phone) || 'غير مسجل') + '</b></span><span>الدكتور: <b>' + esc(doctor(p.doctorId).name) + '</b></span>' +
        '<span>العنوان: <b>' + esc(p.address || '—') + '</b></span></div></div></div>' +
        (p.notes ? '<div class="note" style="margin-top:12px">ملاحظات: ' + esc(p.notes) + '</div>' : '') +
      '</div></div>' +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('clipboard', 'عدد الطلبات', num(orders.length), 'طلب تحليل') +
        kpi('money', 'إجمالي المدفوع', money(totalPaid), 'على كل الفواتير') +
        kpi('alert', 'المتبقي عليه', money(due), due > 0 ? 'محتاج تحصيل' : 'مفيش متأخرات', due > 0 ? 'warn' : '') +
        kpi('clock', 'آخر زيارة', orders[0] ? dShort(orders[0].createdAt) : '—', '') +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>سجل الطلبات والنتائج</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الطلب</th><th>التاريخ</th><th>التحاليل</th><th>الحالة</th><th>الإجمالي</th><th>الفاتورة</th><th></th></tr></thead><tbody>' +
        (orders.length ? orders.map((o) => { const inv = invOf(o.id); return '<tr><td class="strong">' + esc(o.no) + '</td><td class="tiny">' + esc(dShort(o.createdAt)) + '</td>' +
          '<td class="tiny">' + esc(orderTests(o).map((t) => t.name).join('، ')) + '</td><td>' + statusChip(o.status) + '</td><td>' + moneyCell(orderTotal(o)) + '</td>' +
          '<td>' + (inv ? badge(INV, invStatus(inv)) : '—') + '</td>' +
          '<td><div class="actions"><a class="btn btn-xs" href="#/orders/' + o.id + '">تفاصيل</a>' + (o.status === 'done' ? '<a class="btn btn-xs btn-outline" href="#/report/' + o.id + '">التقرير</a>' : '') + '</div></td></tr>'; }).join('') : emptyRow(7, 'مفيش طلبات لهذا المريض'))
        + '</tbody></table></div></div>';
  }

  /* ============================================================
     كتالوج التحاليل
     ============================================================ */
  function testsList() {
    const d = db();
    const used = {};
    d.orders.forEach((o) => (o.tests || []).forEach((t) => { used[t] = (used[t] || 0) + 1; }));
    return pageHead('كتالوج التحاليل والأسعار', d.tests.length + ' تحليل متاح — تقدر تضيف أو تعدل أي تحليل وسعره',
      '<a class="btn btn-primary" href="#/tests/new">' + icon('plus') + ' تحليل جديد</a>') +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>اسم التحليل</th><th>القسم</th><th>عدد المعاملات</th><th>السعر</th><th>مدة النتيجة</th><th>مستخدم في</th><th></th></tr></thead><tbody>' +
      d.tests.map((t) => '<tr' + (t.active === false ? ' style="opacity:.55"' : '') + '><td class="strong">' + esc(t.code) + '</td><td>' + esc(t.name) + (t.active === false ? ' <span class="badge b-mut">موقوف</span>' : '') + '</td>' +
        '<td class="tiny">' + esc(t.cat) + '</td><td class="num">' + (t.params || []).length + '</td><td>' + moneyCell(t.price) + '</td><td class="tiny">' + esc(t.days || '—') + '</td>' +
        '<td class="num tiny">' + (used[t.id] || 0) + ' طلب</td>' +
        '<td><div class="actions"><a class="btn btn-xs" href="#/tests/' + t.id + '/edit">تعديل</a>' +
        '<button class="btn btn-xs btn-danger" data-act="delTest" data-id="' + t.id + '">حذف</button></div></td></tr>').join('') +
      '</tbody></table></div><div class="card-f"><span class="tiny muted">التحليل المستخدم في طلبات قديمة بيتوقف بدل ما يتمسح، عشان نتائج المرضى القديمة تفضل سليمة.</span></div></div>';
  }
  function paramRow(p, i) {
    const x = p || { name: '', unit: '', min: '', max: '', refText: '' };
    return '<div class="grid" data-param-row style="grid-template-columns:1.6fr .9fr .7fr .7fr .9fr 38px;gap:8px;margin-bottom:8px;align-items:end">' +
      '<div class="field"><label>اسم المعامل</label><input name="pn_' + i + '" value="' + esc(x.name) + '" placeholder="الهيموجلوبين"></div>' +
      '<div class="field"><label>الوحدة</label><input name="pu_' + i + '" value="' + esc(x.unit) + '" placeholder="g/dL"></div>' +
      '<div class="field"><label>من</label><input name="pmin_' + i + '" value="' + esc(x.min) + '" placeholder="13"></div>' +
      '<div class="field"><label>إلى</label><input name="pmax_' + i + '" value="' + esc(x.max) + '" placeholder="17"></div>' +
      '<div class="field"><label>المرجعي (نصي)</label><input name="pref_' + i + '" value="' + esc(x.refText || '') + '" placeholder="سلبي"></div>' +
      '<button type="button" class="btn btn-sm btn-danger" data-act="delParam" title="حذف المعامل">' + icon('trash') + '</button></div>';
  }
  function testForm(id) {
    const t = id ? find(db().tests, id) : null;
    const cats = Array.from(new Set(db().tests.map((x) => x.cat)));
    return pageHead(t ? 'تعديل تحليل' : 'إضافة تحليل جديد', t ? t.code + ' — ' + t.name : 'حدد اسم التحليل وسعره والمعاملات والمدى المرجعي',
      '<a class="btn" href="#/tests">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="test" data-id="' + (t ? t.id : '') + '" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'code', label: 'كود التحليل', req: true, value: t && t.code, ph: 'CBC' }) +
        field({ k: 'name', label: 'اسم التحليل', req: true, value: t && t.name, ph: 'صورة دم كاملة' }) +
        field({ k: 'cat', label: 'القسم', type: 'select', options: cats.concat(['قسم جديد']), value: t ? t.cat : cats[0] }) +
        field({ k: 'price', label: 'السعر', type: 'number', req: true, min: 0, value: t ? t.price : '', ph: '120' }) +
        field({ k: 'days', label: 'مدة ظهور النتيجة', value: t && t.days, ph: 'نفس اليوم' }) +
        field({ k: 'active', label: 'الحالة', type: 'select', options: [['1', 'متاح'], ['0', 'موقوف']], value: t && t.active === false ? '0' : '1' }) +
      '</div><div class="hr"></div>' +
      '<div class="flex-between" style="margin-bottom:10px"><h3>المعاملات والمدى المرجعي</h3><button type="button" class="btn btn-sm btn-outline" data-act="addParam">' + icon('plus') + ' إضافة معامل</button></div>' +
      '<div class="tiny muted" style="margin-bottom:10px">اكتب «من» و«إلى» للمعاملات الرقمية (البرنامج بيحدد High/Low تلقائي)، أو اكتب المدى المرجعي كنص للمعاملات الوصفية زي تحليل البول.</div>' +
      '<div id="paramRows">' + ((t && t.params && t.params.length ? t.params : [{}, {}]).map(paramRow).join('')) + '</div>' +
      '<div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ التحليل</button><a class="btn" href="#/tests">إلغاء</a></div>' +
      '</div></form></div>';
  }

  /* ============================================================
     الطلبات
     ============================================================ */
  function orderRows(list) {
    if (!list.length) return emptyRow(8, 'مفيش طلبات مطابقة');
    return list.map((o) => {
      const inv = invOf(o.id);
      return '<tr><td class="strong">' + esc(o.no) + (o.priority === 'مستعجل' ? ' <span class="badge b-bad">مستعجل</span>' : '') + '</td>' +
        '<td><a class="link" href="#/patients/' + o.patientId + '">' + esc(patient(o.patientId).name) + '</a><div class="muted tiny">' + esc(doctor(o.doctorId).name) + '</div></td>' +
        '<td class="tiny">' + esc(orderTests(o).map((t) => t.name).join('، ')) + '</td>' +
        '<td class="tiny nowrap">' + esc(dShort(o.createdAt)) + '<div class="muted">' + esc(dTime(o.createdAt)) + '</div></td>' +
        '<td>' + statusChip(o.status) + '</td><td>' + moneyCell(orderTotal(o)) + '</td>' +
        '<td>' + (inv ? badge(INV, invStatus(inv)) : '—') + '</td>' +
        '<td><div class="actions"><a class="btn btn-xs" href="#/orders/' + o.id + '">تفاصيل</a>' +
        ((o.status === 'done' || o.status === 'partial') ? '<a class="btn btn-xs btn-outline" href="#/report/' + o.id + '">التقرير</a>' : '<a class="btn btn-xs btn-outline" href="#/results/' + o.id + '">النتائج</a>') +
        '</div></td></tr>';
    }).join('');
  }
  function orders(r) {
    const filter = (r.query && r.query.st) || 'all';
    const all = db().orders.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const list = filter === 'all' ? all : all.filter((o) => o.status === filter);
    const tabs = [['all', 'الكل'], ['pending', 'منتظر'], ['collected', 'اتسحبت'], ['running', 'جاري'], ['done', 'جاهز'], ['partial', 'جزئي'], ['canceled', 'ملغي']];
    return pageHead('طلبات التحاليل', all.length + ' طلب إجمالي — ' + all.filter((o) => dkey(o.createdAt) === todayStr()).length + ' طلب النهاردة',
      '<a class="btn btn-primary" href="#/orders/new">' + icon('plus') + ' طلب جديد</a>') +
      '<div class="toolbar"><div class="seg">' + tabs.map((t) => '<button class="' + (filter === t[0] ? 'on' : '') + '" data-act="filterOrders" data-st="' + t[0] + '">' + t[1] + '</button>').join('') + '</div>' +
      '<div class="sp"></div><div class="search">' + icon('search') + '<input id="oSearch" data-live="searchOrders" placeholder="ابحث برقم الطلب أو اسم المريض..." autocomplete="off"></div></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الطلب</th><th>المريض</th><th>التحاليل</th><th>التاريخ</th><th>الحالة</th><th>الإجمالي</th><th>الفاتورة</th><th></th></tr></thead>' +
      '<tbody id="oBody">' + orderRows(list) + '</tbody></table></div></div>';
  }

  function orderForm(preselect) {
    const d = db();
    const cats = Array.from(new Set(d.tests.map((t) => t.cat)));
    let testsHtml = '';
    cats.forEach((cat) => {
      const items = d.tests.filter((t) => t.cat === cat && t.active !== false);
      if (!items.length) return;
      testsHtml += '<tr><td colspan="3" style="background:#f8fafc;font-weight:800;font-size:12px;color:#475569">' + esc(cat) + '</td></tr>';
      items.forEach((t) => {
        testsHtml += '<tr><td style="width:36px"><input type="checkbox" class="tcheck" name="t_' + t.id + '" value="1" data-live="orderCalc" data-price="' + t.price + '" style="width:17px;height:17px;accent-color:#0f766e"></td>' +
          '<td><div style="font-weight:700">' + esc(t.name) + '</div><div class="muted tiny">' + esc(t.code) + ' — ' + esc(t.days || '') + '</div></td>' +
          '<td class="num nowrap">' + money(t.price) + '</td></tr>';
      });
    });
    return pageHead('طلب تحليل جديد', 'اختار المريض والتحاليل — الفاتورة بتتكون تلقائي',
      '<a class="btn" href="#/orders">' + icon('x') + ' رجوع</a>') +
      '<form id="orderForm" data-form="order" data-live="orderCalc" novalidate><div class="split">' +
        '<div class="grid">' +
          '<div class="card"><div class="card-h"><h2>بيانات الطلب</h2></div><div class="card-b"><div class="form-grid">' +
            field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: d.patients.map((p) => [p.id, p.name + ' — ' + p.code + (p.phone ? ' — ' + p.phone : '')]), value: preselect }) +
            field({ k: 'doctorId', label: 'الدكتور المحوّل', type: 'select', blank: 'بدون دكتور محوّل', options: d.doctors.map((x) => [x.id, x.name + ' — ' + x.specialty]) }) +
            field({ k: 'priority', label: 'الأولوية', type: 'select', options: ['عادي', 'مستعجل'] }) +
            field({ k: 'note', label: 'ملاحظات على الطلب', value: '', ph: 'مثال: المريض صايم ١٢ ساعة' }) +
          '</div><div class="tiny" style="margin-top:10px">مش لاقي المريض؟ <a class="link" href="#/patients/new">سجّل مريض جديد</a> الأول وبعدين ارجع للطلب.</div></div></div>' +
          '<div class="card"><div class="card-h"><h2>التحاليل المطلوبة</h2><div class="sp"></div><span class="tiny muted">اختار تحليل واحد على الأقل</span></div>' +
            '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>التحليل</th><th>السعر</th></tr></thead><tbody>' + testsHtml + '</tbody></table></div></div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h2>الفاتورة</h2></div><div class="card-b">' +
          '<div class="form-grid one">' +
            field({ k: 'discount', label: 'الخصم', type: 'number', min: 0, value: 0, ph: '0', hint: 'خصم بالمبلغ مش بالنسبة' }) +
            field({ k: 'paid', label: 'المدفوع الآن', type: 'number', min: 0, value: 0, ph: '0' }) +
            field({ k: 'method', label: 'طريقة الدفع', type: 'select', options: METHODS }) +
          '</div>' +
          '<div class="hr"></div>' +
          '<div class="flex-between" style="font-size:13px;font-weight:700"><span>عدد التحاليل</span><span id="calcCount">0</span></div>' +
          '<div class="flex-between" style="font-size:13px;font-weight:700;margin-top:6px"><span>الإجمالي</span><span id="calcSub">0</span></div>' +
          '<div class="flex-between" style="font-size:13px;font-weight:700;margin-top:6px"><span>بعد الخصم</span><span id="calcNet">0</span></div>' +
          '<div class="flex-between" style="font-size:15px;font-weight:800;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1"><span>المتبقي</span><span id="calcDue">0</span></div>' +
          '<button class="btn btn-primary" type="submit" style="width:100%;margin-top:14px">' + icon('check') + ' حفظ الطلب وإصدار الفاتورة</button>' +
          '<div class="tiny muted" style="margin-top:8px;text-align:center">لو المدفوع أقل من الإجمالي، الفاتورة تتحفظ «مدفوعة جزئيًا» وتقدر تحصّل الباقي بعدين.</div>' +
        '</div></div>' +
      '</div></form>';
  }

  function orderDetail(id) {
    const o = find(db().orders, id);
    if (!o) return '<div class="card"><div class="empty">الطلب غير موجود. <a class="link" href="#/orders">رجوع للطلبات</a></div></div>';
    const p = patient(o.patientId);
    const inv = invOf(o.id);
    const steps = [['pending', 'استلام الطلب'], ['collected', 'سحب العينة'], ['running', 'جاري التحليل'], ['done', 'النتيجة جاهزة']];
    const stepIdx = ['pending', 'collected', 'running', 'done'].indexOf(o.status);
    const tests = orderTests(o);
    return pageHead('طلب ' + o.no, p.name + ' — ' + dFull(o.createdAt),
      (o.status === 'pending' ? '<button class="btn btn-primary" data-act="collect" data-id="' + o.id + '">' + icon('syringe') + ' سحب العينة</button>' : '') +
      (o.status === 'collected' ? '<button class="btn btn-primary" data-act="startRun" data-id="' + o.id + '">' + icon('flask') + ' بدء التحليل</button>' : '') +
      (o.status !== 'done' && o.status !== 'canceled' ? '<a class="btn btn-outline" href="#/results/' + o.id + '">' + icon('edit') + ' إدخال النتائج</a>' : '') +
      ((o.status === 'done' || o.status === 'partial') ? '<a class="btn btn-primary" href="#/report/' + o.id + '">' + icon('print') + ' طباعة التقرير</a>' : '') +
      (o.status !== 'canceled' && o.status !== 'done' ? '<button class="btn btn-danger" data-act="cancelOrder" data-id="' + o.id + '">إلغاء الطلب</button>' : '') +
      '<a class="btn" href="#/orders">رجوع</a>') +
      (o.status === 'canceled' ? '<div class="note bad" style="margin-bottom:14px">الطلب ملغي — النتائج مش هتتقبل، والفاتورة موقوفة.</div>' : '') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('clipboard', 'حالة الطلب', statusChip(o.status), o.priority === 'مستعجل' ? 'طلب مستعجل' : 'طلب عادي') +
        kpi('flask', 'عدد التحاليل', num(tests.length), tests.map((t) => t.code).join('، ')) +
        kpi('money', 'إجمالي الطلب', money(orderTotal(o)), inv ? 'فاتورة ' + inv.no : 'بدون فاتورة') +
        kpi('clock', 'وقت السحب', o.collectedAt ? dTime(o.collectedAt) : '—', o.doneAt ? 'النتيجة: ' + dShort(o.doneAt) : '') +
      '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-b"><div class="flex" style="gap:0;flex-wrap:wrap">' +
        steps.map((s, i) => '<div style="flex:1;min-width:120px;text-align:center;position:relative">' +
          '<div style="width:30px;height:30px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;font-weight:800;font-size:12px;' +
          (i <= stepIdx && o.status !== 'canceled' ? 'background:#0f766e;color:#fff' : 'background:#e2e8f0;color:#64748b') + '">' + (i < stepIdx ? '✓' : (i + 1)) + '</div>' +
          '<div class="tiny" style="font-weight:700;color:' + (i <= stepIdx && o.status !== 'canceled' ? '#0f172a' : '#94a3b8') + '">' + esc(s[1]) + '</div></div>').join('') +
      '</div></div></div>' +
      '<div class="split"><div class="card"><div class="card-h"><h2>التحاليل والنتائج</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>التحليل</th><th>الكود</th><th>السعر</th><th>النتيجة</th><th></th></tr></thead><tbody>' +
        tests.map((t) => { const res = o.results[t.id]; const vals = res ? Object.keys(res.params).length : 0;
          const high = res ? Object.keys(res.params).filter((k) => { const pr = t.params.find((x) => x.k === k); return pr && flagOf(res.params[k], pr) === 'high'; }).length : 0;
          const low = res ? Object.keys(res.params).filter((k) => { const pr = t.params.find((x) => x.k === k); return pr && flagOf(res.params[k], pr) === 'low'; }).length : 0;
          return '<tr><td class="strong">' + esc(t.name) + '</td><td class="tiny">' + esc(t.code) + '</td><td>' + moneyCell(t.price) + '</td>' +
            '<td>' + (res ? '<span class="badge b-ok">' + vals + ' قيمة</span>' + (high ? ' <span class="badge b-bad">' + high + ' عالي</span>' : '') + (low ? ' <span class="badge b-info">' + low + ' منخفض</span>' : '') : '<span class="badge b-mut">لم تُسجل</span>') + '</td>' +
            '<td><a class="btn btn-xs" href="#/results/' + o.id + '">' + (res ? 'تعديل' : 'إدخال') + '</a></td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
      '<div class="grid">' +
        '<div class="card"><div class="card-h"><h2>بيانات المريض</h2></div><div class="card-b tiny" style="line-height:2.1">' +
          '<div><b>الاسم:</b> ' + esc(p.name) + '</div><div><b>الكود:</b> ' + esc(p.code) + '</div><div><b>السن:</b> ' + age(p.birth) + '</div>' +
          '<div><b>التليفون:</b> <span dir="ltr">' + (esc(p.phone) || 'غير مسجل') + '</span></div><div><b>الدكتور:</b> ' + esc(doctor(o.doctorId).name) + '</div>' +
          '<a class="btn btn-sm btn-outline" href="#/patients/' + p.id + '" style="margin-top:8px">ملف المريض</a></div></div>' +
        (inv ? '<div class="card"><div class="card-h"><h2>الفاتورة</h2></div><div class="card-b tiny" style="line-height:2.1">' +
          '<div><b>رقم الفاتورة:</b> ' + esc(inv.no) + '</div><div><b>الإجمالي:</b> ' + money(inv.total) + '</div><div><b>المدفوع:</b> ' + money(inv.paid) + '</div>' +
          '<div><b>المتبقي:</b> ' + money(Math.max(0, inv.total - inv.paid)) + '</div><div><b>الحالة:</b> ' + badge(INV, invStatus(inv)) + '</div>' +
          '<a class="btn btn-sm btn-outline" href="#/invoices/' + inv.id + '" style="margin-top:8px">فتح الفاتورة</a></div></div>' : '') +
      '</div></div>';
  }

  /* ============================================================
     العينات
     ============================================================ */
  function samples() {
    const d = db();
    const waiting = d.orders.filter((o) => o.status === 'pending').sort((a, b) => (a.priority === 'مستعجل' ? -1 : 1) - (b.priority === 'مستعجل' ? -1 : 1));
    const inLab = d.orders.filter((o) => o.status === 'collected' || o.status === 'running');
    const canceled = d.orders.filter((o) => o.status === 'canceled').slice(0, 5);
    const row = (o, mode) => '<tr><td class="strong">' + esc(o.no) + (o.priority === 'مستعجل' ? ' <span class="badge b-bad">مستعجل</span>' : '') + '</td>' +
      '<td>' + esc(patient(o.patientId).name) + '<div class="muted tiny">' + esc(orderTests(o).map((t) => t.code).join('، ')) + '</div></td>' +
      '<td class="tiny">' + esc(dTime(o.createdAt)) + '</td><td>' + statusChip(o.status) + '</td>' +
      '<td><div class="actions">' + (mode === 'wait' ? '<button class="btn btn-xs btn-primary" data-act="collect" data-id="' + o.id + '">سحب العينة</button>' : '') +
      (mode === 'lab' && o.status === 'collected' ? '<button class="btn btn-xs btn-primary" data-act="startRun" data-id="' + o.id + '">بدء التحليل</button>' : '') +
      '<a class="btn btn-xs btn-outline" href="#/results/' + o.id + '">النتائج</a>' +
      '<button class="btn btn-xs btn-danger" data-act="cancelOrder" data-id="' + o.id + '">إلغاء</button></div></td></tr>';
    return pageHead('سحب العينات ومتابعتها', 'الترتيب حسب الأولوية — المستعجل الأول',
      '<a class="btn btn-outline" href="#/orders/new">' + icon('plus') + ' طلب جديد</a>') +
      '<div class="grid g3" style="margin-bottom:14px">' +
        kpi('syringe', 'عينات منتظرة', num(waiting.length), 'لسه ما اتسحبتش', 'warn') +
        kpi('flask', 'جوه المعمل', num(inLab.length), 'اتسحبت / جاري تحليلها', 'info') +
        kpi('check', 'خلصت النهاردة', num(d.orders.filter((o) => o.status === 'done' && o.doneAt && dkey(o.doneAt) === todayStr()).length), 'نتيجة جاهزة') +
      '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>عينات في انتظار السحب</h2><div class="sp"></div><span class="badge b-warn">' + waiting.length + '</span></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الطلب</th><th>المريض / التحاليل</th><th>وقت الاستلام</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        (waiting.length ? waiting.map((o) => row(o, 'wait')).join('') : emptyRow(5, 'مفيش عينات منتظرة — كل حاجة اتسحبت')) + '</tbody></table></div></div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>عينات جوه المعمل</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الطلب</th><th>المريض / التحاليل</th><th>وقت الاستلام</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        (inLab.length ? inLab.map((o) => row(o, 'lab')).join('') : emptyRow(5, 'مفيش عينات جوه المعمل')) + '</tbody></table></div></div>' +
      (canceled.length ? '<div class="card"><div class="card-h"><h2>آخر الطلبات الملغية</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الطلب</th><th>المريض</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        canceled.map((o) => '<tr><td class="strong">' + esc(o.no) + '</td><td>' + esc(patient(o.patientId).name) + '</td><td>' + statusChip(o.status) + '</td>' +
          '<td><a class="btn btn-xs" href="#/orders/' + o.id + '">تفاصيل</a></td></tr>').join('') + '</tbody></table></div></div>' : '');
  }

  /* ============================================================
     إدخال النتائج
     ============================================================ */
  function results(id) {
    const o = find(db().orders, id);
    if (!o) return '<div class="card"><div class="empty">الطلب غير موجود. <a class="link" href="#/orders">رجوع</a></div></div>';
    if (o.status === 'canceled') return '<div class="card"><div class="empty">الطلب ملغي — مش ممكن تسجيل نتائج.<div style="margin-top:12px"><a class="btn btn-primary" href="#/orders/' + o.id + '">رجوع للطلب</a></div></div></div>';
    const p = patient(o.patientId);
    const tests = orderTests(o);
    let body = '';
    tests.forEach((t) => {
      const res = o.results[t.id] || { params: {}, note: '' };
      body += '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>' + esc(t.name) + '</h2><span class="badge b-brand">' + esc(t.code) + '</span><div class="sp"></div><span class="tiny muted">المدى المرجعي</span></div>' +
        '<div class="tbl-wrap"><table class="tbl" style="min-width:0"><thead><tr><th>المعامل</th><th>النتيجة</th><th>الوحدة</th><th>المدى</th><th>الحالة</th></tr></thead><tbody>' +
        t.params.map((pr) => {
          const v = res.params[pr.k] == null ? '' : res.params[pr.k];
          const f = flagOf(v, pr);
          return '<tr><td class="strong">' + esc(pr.name) + '</td>' +
            '<td><input name="r_' + t.id + '_' + pr.k + '" value="' + esc(v) + '" data-live="flag" data-min="' + esc(pr.min) + '" data-max="' + esc(pr.max) + '" data-ref="' + esc(pr.refText || '') + '"' +
              ' style="width:92px;padding:6px 9px;border:1px solid #cbd5e1;border-radius:8px;font-weight:700" autocomplete="off" placeholder="—"></td>' +
            '<td class="tiny muted">' + esc(pr.unit || '—') + '</td>' +
            '<td class="tiny" dir="ltr">' + esc(pr.refText || ((pr.min === '' || pr.min == null) ? '—' : pr.min + ' - ' + pr.max)) + '</td>' +
            '<td class="flag ' + flagCls(f) + '" data-flag-for="r_' + t.id + '_' + pr.k + '">' + flagLabel(f) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<div class="card-b" style="padding-top:0"><div class="field"><label>ملاحظة على التحليل</label><input name="n_' + t.id + '" value="' + esc(res.note || '') + '" placeholder="ملاحظة تظهر في التقرير" style="width:100%;padding:8px 11px;border:1px solid #cbd5e1;border-radius:9px"></div></div></div>';
    });
    return pageHead('إدخال نتائج ' + o.no, p.name + ' — ' + orderTests(o).length + ' تحليل',
      '<a class="btn" href="#/orders/' + o.id + '">' + icon('x') + ' رجوع للطلب</a>') +
      '<form data-form="results" data-id="' + o.id + '" novalidate><div class="note" style="margin-bottom:14px">' + icon('alert') + ' القيم بتتقارن بالمدى المرجعي أوتوماتيك وبتتعلّم High / Low قبل الحفظ. لو التحليل لسه ما اتسحبش، سجّل السحب الأول من شاشة العينات.</div>' +
      body +
      '<div class="card"><div class="card-b flex-between"><div class="tiny muted">بعد الحفظ: لو كل التحاليل اتسجلت الطلب يتحول «النتيجة جاهزة»، ولو ناقص يبقى «نتيجة جزئية» وتقدر تطبع اللي اتسجل.</div>' +
      '<div class="flex"><a class="btn" href="#/orders/' + o.id + '">إلغاء</a><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ النتائج</button></div></div></div></form>';
  }

  /* ============================================================
     تقرير التحليل
     ============================================================ */
  function report(id) {
    const o = find(db().orders, id);
    if (!o) return '<div class="card"><div class="empty">الطلب غير موجود</div></div>';
    const p = patient(o.patientId);
    const s = db().settings;
    const tests = orderTests(o);
    let rows = '';
    tests.forEach((t) => {
      const res = o.results[t.id];
      rows += '<tr><td colspan="5" style="background:#f8fafc;font-weight:800;color:#0f766e">' + esc(t.name) + ' (' + esc(t.code) + ')</td></tr>';
      if (!res) { rows += '<tr><td colspan="5" class="muted">لم تُسجل النتيجة بعد</td></tr>'; return; }
      t.params.forEach((pr) => {
        const v = res.params[pr.k] == null ? '' : res.params[pr.k];
        const f = flagOf(v, pr);
        rows += '<tr><td>' + esc(pr.name) + '</td><td class="' + flagCls(f) + ' hl">' + esc(v || '—') + '</td><td>' + esc(pr.unit || '—') + '</td>' +
          '<td>' + esc(pr.refText || ((pr.min === '' || pr.min == null) ? '—' : pr.min + ' - ' + pr.max)) + '</td><td class="' + flagCls(f) + '">' + flagLabel(f) + '</td></tr>';
      });
      if (res.note) rows += '<tr><td colspan="5" class="tiny muted">ملاحظة: ' + esc(res.note) + '</td></tr>';
    });
    return '<div class="page-head no-print"><div><h1>تقرير تحليل</h1><div class="sub">' + esc(o.no) + ' — ' + esc(p.name) + '</div></div><div class="sp"></div>' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة / حفظ PDF</button>' +
      '<a class="btn" href="#/orders/' + o.id + '">رجوع للطلب</a></div>' +
      '<div class="sheet">' +
        '<div class="sheet-head"><div class="sheet-logo">' + esc(s.logoText || 'ن') + '</div>' +
          '<div style="flex:1"><div class="sheet-title">' + esc(s.labName) + '</div><div class="sheet-sub">' + esc(s.address) + '</div>' +
          '<div class="sheet-sub" dir="ltr">' + esc(s.phone) + '</div></div>' +
          '<div style="text-align:left"><div class="sheet-title" style="font-size:14px">تقرير تحليل طبي</div><div class="sheet-sub">' + esc(o.no) + '</div><div class="sheet-sub">' + esc(dShort(o.createdAt)) + '</div></div></div>' +
        '<div class="sheet-meta">' +
          '<div>اسم المريض: <b>' + esc(p.name) + '</b></div><div>الكود: <b>' + esc(p.code) + '</b></div><div>السن: <b>' + age(p.birth) + '</b></div>' +
          '<div>الجنس: <b>' + (p.gender === 'male' ? 'ذكر' : 'أنثى') + '</b></div><div>التليفون: <b dir="ltr">' + (esc(p.phone) || '—') + '</b></div><div>الطبيب المحوّل: <b>' + esc(doctor(o.doctorId).name) + '</b></div>' +
          '<div>تاريخ السحب: <b>' + (o.collectedAt ? dShort(o.collectedAt) + ' ' + dTime(o.collectedAt) : '—') + '</b></div><div>تاريخ التقرير: <b>' + (o.doneAt ? dShort(o.doneAt) : dShort(new Date())) + '</b></div><div>نوع الطلب: <b>' + esc(o.priority) + '</b></div>' +
        '</div>' +
        '<h3>نتائج التحاليل</h3><div class="sheet-table-wrap"><table><thead><tr><th style="width:38%">المعامل</th><th>النتيجة</th><th>الوحدة</th><th>المدى المرجعي</th><th>الحالة</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<div class="sheet-foot"><div class="sign">توقيع فني المعمل<br><span class="muted">' + esc(find(db().users, 'u3') ? 'أحمد عبد الله' : '') + '</span></div>' +
          '<div class="sign">توقيع الطبيب المعالج<br><span class="muted">' + esc(doctor(o.doctorId).name) + '</span></div>' +
          '<div class="sign">ختم المعمل</div></div>' +
        '<div class="watermark">' + esc(s.labName) + ' — إعداد وبرمجة هاني بكر — 01008219417</div>' +
      '</div>';
  }

  /* ============================================================
     الفواتير
     ============================================================ */
  function invoices(r) {
    const d = db();
    const all = d.invoices.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const totalBilled = sum(all.filter((i) => i.status !== 'canceled'), (i) => i.total);
    const totalPaid = sum(all, (i) => i.paid);
    const due = sum(all.filter((i) => i.status !== 'canceled'), (i) => Math.max(0, i.total - i.paid));
    return pageHead('الفواتير والتحصيل', all.length + ' فاتورة — إجمالي محصّل ' + money(totalPaid),
      '<a class="btn btn-primary" href="#/orders/new">' + icon('plus') + ' طلب وفاتورة</a>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('invoice', 'عدد الفواتير', num(all.length), 'فاتورة') +
        kpi('money', 'إجمالي المفوتر', money(totalBilled), 'بدون الملغية') +
        kpi('check', 'المحصّل', money(totalPaid), 'فعليًا') +
        kpi('alert', 'المتأخرات', money(due), due > 0 ? 'محتاجة تحصيل' : 'مفيش متأخرات', due > 0 ? 'warn' : '') +
      '</div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الفاتورة</th><th>المريض</th><th>التاريخ</th><th>الإجمالي</th><th>المدفوع</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      all.map((i) => '<tr><td class="strong">' + esc(i.no) + '</td><td>' + esc(patient(i.patientId).name) + '</td><td class="tiny">' + esc(dShort(i.createdAt)) + '</td>' +
        '<td>' + moneyCell(i.total) + '</td><td>' + moneyCell(i.paid) + '</td><td>' + moneyCell(Math.max(0, i.total - i.paid)) + '</td>' +
        '<td>' + badge(INV, invStatus(i)) + '</td><td><a class="btn btn-xs" href="#/invoices/' + i.id + '">فتح</a></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  function invoicePage(id) {
    const inv = find(db().invoices, id);
    if (!inv) return '<div class="card"><div class="empty">الفاتورة غير موجودة</div></div>';
    const p = patient(inv.patientId);
    const s = db().settings;
    const o = find(db().orders, inv.orderId);
    const due = Math.max(0, inv.total - inv.paid);
    return '<div class="page-head no-print"><div><h1>فاتورة ' + esc(inv.no) + '</h1><div class="sub">' + esc(p.name) + ' — ' + esc(dFull(inv.createdAt)) + '</div></div><div class="sp"></div>' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button>' +
      (o ? '<a class="btn" href="#/orders/' + o.id + '">الطلب</a>' : '') +
      '<a class="btn" href="#/invoices">رجوع</a></div>' +
      (inv.status === 'canceled' ? '<div class="note bad no-print" style="margin-bottom:14px">الفاتورة ملغية — الطلب اتلغى. لو فيه مبلغ مدفوع، اعمله رد للمريض وسجله.</div>' : '') +
      '<div class="split"><div class="sheet">' +
        '<div class="sheet-head"><div class="sheet-logo">' + esc(s.logoText || 'ن') + '</div><div style="flex:1"><div class="sheet-title">' + esc(s.labName) + '</div>' +
          '<div class="sheet-sub">' + esc(s.address) + '</div><div class="sheet-sub" dir="ltr">' + esc(s.phone) + '</div></div>' +
          '<div style="text-align:left"><div class="sheet-title" style="font-size:14px">فاتورة</div><div class="sheet-sub">' + esc(inv.no) + '</div><div class="sheet-sub">' + esc(dShort(inv.createdAt)) + '</div></div></div>' +
        '<div class="sheet-meta"><div>المريض: <b>' + esc(p.name) + '</b></div><div>الكود: <b>' + esc(p.code) + '</b></div><div>التليفون: <b dir="ltr">' + (esc(p.phone) || '—') + '</b></div></div>' +
        '<table><thead><tr><th>البند</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
        inv.items.map((it) => '<tr><td>' + esc(it.name) + '</td><td>' + it.qty + '</td><td>' + money(it.price) + '</td><td>' + money(it.price * it.qty) + '</td></tr>').join('') +
        '</tbody><tfoot><tr><td colspan="3" style="text-align:left;font-weight:700">الإجمالي</td><td style="font-weight:800">' + money(inv.subtotal) + '</td></tr>' +
        (inv.discount ? '<tr><td colspan="3" style="text-align:left;font-weight:700">الخصم</td><td style="font-weight:800">- ' + money(inv.discount) + '</td></tr>' : '') +
        '<tr><td colspan="3" style="text-align:left;font-weight:800">الصافي</td><td style="font-weight:800">' + money(inv.total) + '</td></tr>' +
        '<tr><td colspan="3" style="text-align:left;font-weight:700">المدفوع</td><td>' + money(inv.paid) + '</td></tr>' +
        '<tr><td colspan="3" style="text-align:left;font-weight:700">المتبقي</td><td>' + money(due) + '</td></tr></tfoot></table>' +
        '<div class="watermark">شكرًا لتعاملكم معنا — ' + esc(s.labName) + ' — إعداد وبرمجة هاني بكر 01008219417</div>' +
      '</div>' +
      '<div class="grid no-print">' +
        '<div class="card"><div class="card-h"><h2>تحصيل دفعة</h2></div><div class="card-b">' +
          (due > 0 && inv.status !== 'canceled' ? '<form data-form="pay" data-id="' + inv.id + '" novalidate><div class="form-grid one">' +
            field({ k: 'amount', label: 'المبلغ', type: 'number', req: true, min: 0, value: due, hint: 'المتبقي: ' + money(due) }) +
            field({ k: 'method', label: 'طريقة الدفع', type: 'select', options: METHODS }) +
            '</div><button class="btn btn-primary" type="submit" style="width:100%;margin-top:12px">' + icon('money') + ' تسجيل الدفع</button></form>'
            : '<div class="note ' + (inv.status === 'canceled' ? 'bad' : '') + '">' + (inv.status === 'canceled' ? 'الفاتورة ملغية — مفيش تحصيل.' : 'الفاتورة مدفوعة بالكامل — مفيش متبقي.') + '</div>') +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>سجل المدفوعات</h2></div><div class="card-b">' +
          ((inv.payments || []).length ? inv.payments.map((x) => '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:600">' +
            '<span>' + esc(dShort(x.at)) + ' — ' + esc(x.method) + '</span><span class="num">' + money(x.amount) + '</span></div>').join('') : '<div class="empty tiny">مفيش مدفوعات مسجلة</div>') +
          '<div class="flex-between" style="margin-top:10px;font-weight:800"><span>إجمالي المدفوع</span><span>' + money(inv.paid) + '</span></div></div></div>' +
      '</div></div>';
  }

  /* ============================================================
     التقارير
     ============================================================ */
  function dailyReport(r) {
    const day = (r.query && r.query.d) || todayStr();
    const invs = db().invoices.filter((i) => dkey(i.createdAt) === day);
    const orders = db().orders.filter((o) => dkey(o.createdAt) === day);
    const total = sum(invs.filter((i) => i.status !== 'canceled'), (i) => i.total);
    const paid = sum(invs, (i) => sum((i.payments || []).filter((p) => dkey(p.at) === day), (p) => p.amount));
    const due = sum(invs.filter((i) => i.status !== 'canceled'), (i) => Math.max(0, i.total - i.paid));
    const byMethod = {};
    invs.forEach((i) => (i.payments || []).forEach((p) => { if (dkey(p.at) === day) byMethod[p.method] = (byMethod[p.method] || 0) + p.amount; }));
    return pageHead('التقرير اليومي', 'إيراد وحالات يوم ' + dShort(day),
      '<input type="date" value="' + esc(day) + '" data-change="dailyDate" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:10px;font-weight:700">' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('clipboard', 'طلبات اليوم', num(orders.length), 'طلب تحليل') +
        kpi('invoice', 'فواتير اليوم', num(invs.length), 'فاتورة') +
        kpi('money', 'المحصّل', money(paid), 'من مدفوعات اليوم') +
        kpi('alert', 'المتأخرات', money(due), due > 0 ? 'محتاجة متابعة' : 'كله محصّل', due > 0 ? 'warn' : '') +
      '</div>' +
      '<div class="split"><div class="card"><div class="card-h"><h2>فواتير اليوم</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الفاتورة</th><th>المريض</th><th>الإجمالي</th><th>المدفوع</th><th>الحالة</th></tr></thead><tbody>' +
        (invs.length ? invs.map((i) => '<tr><td class="strong">' + esc(i.no) + '</td><td>' + esc(patient(i.patientId).name) + '</td><td>' + moneyCell(i.total) + '</td><td>' + moneyCell(i.paid) + '</td><td>' + badge(INV, invStatus(i)) + '</td></tr>').join('') : emptyRow(5, 'مفيش فواتير في اليوم ده'))
        + '</tbody><tfoot><tr><td colspan="2">الإجمالي</td><td>' + money(total) + '</td><td>' + money(paid) + '</td><td></td></tr></tfoot></table></div></div>' +
        '<div class="grid"><div class="card"><div class="card-h"><h2>التحصيل حسب طريقة الدفع</h2></div><div class="card-b">' +
          (Object.keys(byMethod).length ? Object.keys(byMethod).map((k) => '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(k) + '</span><span class="num">' + money(byMethod[k]) + '</span></div>').join('') : '<div class="empty tiny">مفيش تحصيل في اليوم ده</div>') +
          '<div class="flex-between" style="margin-top:10px;font-weight:800"><span>الإجمالي</span><span>' + money(paid) + '</span></div></div></div>' +
          '<div class="card"><div class="card-h"><h2>التحاليل المطلوبة</h2></div><div class="card-b tiny" style="line-height:2">' +
          (orders.length ? orders.map((o) => '<div class="flex-between"><span>' + esc(patient(o.patientId).name) + '</span><span class="muted">' + esc(orderTests(o).map((t) => t.code).join('، ')) + '</span></div>').join('') : '<div class="empty tiny">مفيش طلبات</div>') +
          '</div></div></div></div>';
  }

  function monthlyReport(r) {
    const m = (r.query && r.query.m) || monthStr();
    const invs = db().invoices.filter((i) => dkey(i.createdAt).slice(0, 7) === m);
    const orders = db().orders.filter((o) => dkey(o.createdAt).slice(0, 7) === m);
    const paid = sum(invs, (i) => sum((i.payments || []).filter((p) => dkey(p.at).slice(0, 7) === m), (p) => p.amount));
    const billed = sum(invs.filter((i) => i.status !== 'canceled'), (i) => i.total);
    const discounts = sum(invs, (i) => i.discount);
    const due = sum(invs.filter((i) => i.status !== 'canceled'), (i) => Math.max(0, i.total - i.paid));
    const [yy, mm] = m.split('-').map(Number);
    const daysInMonth = new Date(yy, mm, 0).getDate();
    const rows = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const key = m + '-' + pad(d);
      const v = sum(invs, (i) => sum((i.payments || []).filter((p) => dkey(p.at) === key), (p) => p.amount));
      rows.push({ label: String(d), value: v });
    }
    const testCount = {};
    orders.forEach((o) => (o.tests || []).forEach((t) => { testCount[t] = (testCount[t] || 0) + 1; }));
    const top = Object.keys(testCount).map((k) => ({ t: test(k), n: testCount[k] })).filter((x) => x.t).sort((a, b) => b.n - a.n).slice(0, 6);
    const docRows = db().doctors.map((doc) => {
      const list = orders.filter((o) => o.doctorId === doc.id);
      const tot = sum(list, (o) => orderTotal(o));
      return { doc: doc, n: list.length, tot: tot, com: Math.round(tot * (doc.commission || 0) / 100) };
    }).sort((a, b) => b.tot - a.tot);
    return pageHead('التقرير الشهري', 'تحليل إيراد شهر ' + mm + ' / ' + yy,
      '<input type="month" value="' + esc(m) + '" data-change="monthlyMonth" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:10px;font-weight:700">' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('clipboard', 'طلبات الشهر', num(orders.length), 'طلب') +
        kpi('invoice', 'إجمالي المفوتر', money(billed), 'بدون الملغية') +
        kpi('money', 'المحصّل', money(paid), 'مدفوعات الشهر') +
        kpi('alert', 'الخصومات', money(discounts), 'خصومات ممنوحة') +
      '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>الإيراد اليومي</h2><div class="sp"></div><span class="tiny muted">المتأخرات: ' + money(due) + '</span></div><div class="card-b">' +
        C.barChart(rows, { fmt: (v) => money(v) }) + '</div></div>' +
      '<div class="split"><div class="card"><div class="card-h"><h2>حسابات الأطباء المحوّلين</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الدكتور</th><th>التخصص</th><th>الطلبات</th><th>إجمالي التحاليل</th><th>النسبة</th><th>العمولة</th></tr></thead><tbody>' +
        docRows.map((x) => '<tr><td class="strong">' + esc(x.doc.name) + '</td><td class="tiny">' + esc(x.doc.specialty) + '</td><td class="num">' + x.n + '</td><td>' + moneyCell(x.tot) + '</td><td class="num">' + x.doc.commission + '%</td><td class="num strong">' + money(x.com) + '</td></tr>').join('') +
        '</tbody><tfoot><tr><td colspan="5">إجمالي العمولات</td><td>' + money(sum(docRows, (x) => x.com)) + '</td></tr></tfoot></table></div></div>' +
        '<div class="card"><div class="card-h"><h2>أكثر التحاليل طلبًا</h2></div><div class="card-b">' +
          (top.length ? top.map((x) => '<div class="flex-between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(x.t.name) + '</span><span class="badge b-brand">' + x.n + '</span></div>').join('') : '<div class="empty tiny">مفيش بيانات</div>') +
        '</div></div></div>';
  }

  /* ============================================================
     الأطباء
     ============================================================ */
  function doctors() {
    const d = db();
    return pageHead('الأطباء المحوّلون', 'نسب العمولة بتتحسب على إجمالي تحاليل كل دكتور',
      '<a class="btn btn-primary" href="#/doctors/new">' + icon('plus') + ' دكتور جديد</a>') +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الدكتور</th><th>التخصص</th><th>التليفون</th><th>النسبة</th><th>عدد الطلبات</th><th>إجمالي التحاليل</th><th>العمولة المستحقة</th><th></th></tr></thead><tbody>' +
      d.doctors.map((doc) => {
        const list = d.orders.filter((o) => o.doctorId === doc.id && o.status !== 'canceled');
        const tot = sum(list, (o) => orderTotal(o));
        return '<tr><td class="strong">' + esc(doc.name) + '</td><td class="tiny">' + esc(doc.specialty) + '</td><td dir="ltr" class="tiny">' + esc(doc.phone || '—') + '</td>' +
          '<td class="num">' + doc.commission + '%</td><td class="num">' + list.length + '</td><td>' + moneyCell(tot) + '</td><td class="num strong">' + money(Math.round(tot * doc.commission / 100)) + '</td>' +
          '<td><a class="btn btn-xs" href="#/doctors/' + doc.id + '">تعديل</a></td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="note" style="margin-top:14px">حساب العمولة تقديري على إجمالي قيمة التحاليل قبل الخصم. لو الاتفاق نسبة من الصافي بعد الخصم، بلّغني وأعدلها.</div>';
  }
  function doctorForm(id) {
    const doc = id && id !== 'new' ? find(db().doctors, id) : null;
    return pageHead(doc ? 'تعديل دكتور' : 'إضافة دكتور محوّل', doc ? doc.name : 'بيانات الدكتور ونسبة العمولة',
      '<a class="btn" href="#/doctors">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="doctor" data-id="' + (doc ? doc.id : '') + '" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'اسم الدكتور', req: true, value: doc && doc.name, ph: 'د. أحمد فتحي' }) +
        field({ k: 'specialty', label: 'التخصص', req: true, value: doc && doc.specialty, ph: 'باطنة' }) +
        field({ k: 'phone', label: 'التليفون', type: 'tel', value: doc && doc.phone, ph: '01xxxxxxxxx' }) +
        field({ k: 'commission', label: 'نسبة العمولة %', type: 'number', min: 0, value: doc ? doc.commission : 10 }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ</button><a class="btn" href="#/doctors">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     المستخدمين والصلاحيات
     ============================================================ */
  function users() {
    const d = db();
    const matrix = [
      ['الرئيسية', 'admin', 'reception', 'tech', 'accountant'],
      ['المرضى', 'admin', 'reception', 'tech', ''],
      ['الطلبات', 'admin', 'reception', 'tech', ''],
      ['سحب العينات', 'admin', '', 'tech', ''],
      ['كتالوج التحاليل', 'admin', '', 'tech', ''],
      ['الفواتير', 'admin', 'reception', '', 'accountant'],
      ['التقارير', 'admin', '', '', 'accountant'],
      ['الأطباء', 'admin', '', '', 'accountant'],
      ['المستخدمين', 'admin', '', '', ''],
      ['الإعدادات', 'admin', '', '', '']
    ];
    return pageHead('المستخدمون والصلاحيات', 'كل مستخدم بيشوف الشاشات المسموح له بيها بس',
      '<a class="btn btn-primary" href="#/users/new">' + icon('plus') + ' مستخدم جديد</a>') +
      '<div class="split"><div class="card"><div class="card-h"><h2>المستخدمون</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الاسم</th><th>الدور</th><th>التليفون</th><th>الحالة</th><th>دخول</th></tr></thead><tbody>' +
        d.users.map((u) => '<tr><td class="strong">' + esc(u.name) + (u.id === d.settings.currentUserId ? ' <span class="badge b-brand">الحالي</span>' : '') + '</td>' +
          '<td><select data-change="role" data-id="' + u.id + '" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px;font-weight:700;font-size:12px">' +
          Object.keys(ROLES).map((k) => '<option value="' + k + '"' + (u.role === k ? ' selected' : '') + '>' + ROLES[k] + '</option>').join('') + '</select></td>' +
          '<td dir="ltr" class="tiny">' + esc(u.phone || '—') + '</td>' +
          '<td>' + (u.active ? '<span class="badge b-ok">نشط</span>' : '<span class="badge b-mut">موقوف</span>') + '</td>' +
          '<td><div class="actions"><button class="btn btn-xs" data-act="loginAs" data-id="' + u.id + '">ادخل بيه</button>' +
          '<button class="btn btn-xs btn-outline" data-act="toggleUser" data-id="' + u.id + '">' + (u.active ? 'إيقاف' : 'تنشيط') + '</button></div></td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h2>صلاحيات كل دور</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الشاشة</th><th>مدير</th><th>استقبال</th><th>فني</th><th>محاسب</th></tr></thead><tbody>' +
        matrix.map((m) => '<tr><td class="strong">' + esc(m[0]) + '</td>' + m.slice(1).map((c) => '<td class="center">' + (c ? '<span style="color:#15803d;font-weight:800">✓</span>' : '<span style="color:#cbd5e1">—</span>') + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div><div class="card-f"><span class="tiny muted">تقدر تغيّر دور أي مستخدم من القائمة على الشمال.</span></div></div></div>';
  }
  function userForm() {
    return pageHead('مستخدم جديد', 'حدد الاسم والدور وكلمة المرور بتتظبط من إعدادات الجهاز',
      '<a class="btn" href="#/users">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="user" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'الاسم', req: true, ph: 'اسم الموظف' }) +
        field({ k: 'phone', label: 'التليفون', type: 'tel', ph: '01xxxxxxxxx' }) +
        field({ k: 'role', label: 'الدور', type: 'select', options: Object.keys(ROLES).map((k) => [k, ROLES[k]]) }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' إضافة المستخدم</button><a class="btn" href="#/users">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     الإعدادات والترخيص
     ============================================================ */
  function settings() {
    const s = db().settings;
    const st = window.License.state();
    return pageHead('الإعدادات', 'بيانات المعمل والنسخ الاحتياطي والتثبيت',
      '<a class="btn btn-outline" href="#/license">' + icon('key') + ' الترخيص والباقات</a>') +
      '<div class="card"><div class="card-h"><h2>بيانات التجربة</h2></div><div class="card-b" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. بيانات المعمل والإعدادات بيفضلوا زي ما هما.</div>' +
        '<button class="btn btn-danger" type="button" onclick="WIPE_DEMO(\'هيتم مسح كل البيانات الوهمية نهائي. بيانات المعمل والإعدادات بيفضلوا زي ما هما. متأكد؟\')">🗑 حذف البيانات الوهمية</button></div></div>' +
      '<div class="split"><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>بيانات المعمل</h2></div><div class="card-b">' +
          '<form data-form="settings" novalidate><div class="form-grid">' +
            field({ k: 'labName', label: 'اسم المعمل', req: true, value: s.labName }) +
            field({ k: 'phone', label: 'تليفون المعمل', value: s.phone, ph: '01008219417' }) +
            field({ k: 'address', label: 'العنوان', value: s.address, full: true }) +
            field({ k: 'logoText', label: 'حرف الشعار', value: s.logoText, hint: 'الحرف اللي يظهر في شعار التقرير' }) +
            field({ k: 'currency', label: 'العملة', value: s.currency }) +
            field({ k: 'currentUserId', label: 'المستخدم الحالي', type: 'select', options: db().users.map((u) => [u.id, u.name + ' — ' + ROLES[u.role]]) , value: s.currentUserId }) +
          '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الإعدادات</button></div></form>' +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>النسخ الاحتياطي والاسترجاع</h2></div><div class="card-b">' +
          '<div class="note" style="margin-bottom:12px">البيانات محفوظة على الجهاز ده. اعمل نسخة احتياطية كل فترة، وخدها معاك لو غيّرت الجهاز.</div>' +
          '<div class="flex" style="flex-wrap:wrap"><button class="btn btn-primary" data-act="backup">' + icon('download') + ' تنزيل نسخة احتياطية</button>' +
          '<label class="btn btn-outline" style="cursor:pointer">' + icon('upload') + ' استرجاع من ملف<input type="file" accept=".json,application/json" data-change="restore" style="display:none"></label></div>' +
          '<div class="hr"></div><div class="flex-between"><div><div class="strong" style="font-size:13px">إعادة ضبط البيانات التجريبية</div><div class="tiny muted">يمسح كل حاجة ويرجّع بيانات الديمو</div></div>' +
          '<button class="btn btn-danger btn-sm" data-act="resetDemo">إعادة الضبط</button></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="grid">' +
        '<div class="card"><div class="card-h"><h2>التثبيت على الكمبيوتر والموبايل</h2></div><div class="card-b">' +
          '<div class="tiny" style="line-height:2;font-weight:600">التطبيق بيشتغل أوفلاين بعد أول فتح، وبيتسطب زي أي برنامج:<br>• على الكمبيوتر: Chrome أو Edge ← أيقونة التثبيت في شريط العنوان ← «تثبيت».<br>• على الموبايل: قائمة المتصفح ← «إضافة إلى الشاشة الرئيسية».</div>' +
          '<button class="btn btn-primary" data-act="install" style="width:100%;margin-top:12px">' + icon('install') + ' تثبيت التطبيق</button></div></div>' +
        '<div class="card"><div class="card-h"><h2>الترخيص</h2><div class="sp"></div>' + (st.mode === 'active' ? '<span class="badge b-ok">' + esc(window.License.planLabel()) + '</span>' : '<span class="badge b-warn">تجربة</span>') + '</div><div class="card-b">' +
          '<div class="tiny" style="line-height:2.1;font-weight:600">' +
          (st.mode === 'active' ? 'الترخيص مفعّل — ينتهي: <b>' + esc(window.License.expLabel()) + '</b><br>الجهاز مربوط بالترخيص، ونقل النسخة لجهاز تاني محتاج كود جديد.' : 'فاضل <b>' + window.License.trialDaysLeft() + ' يوم</b> في النسخة التجريبية.') +
          '</div><a class="btn btn-outline" href="#/license" style="width:100%;margin-top:10px">' + icon('key') + ' إدارة الترخيص</a></div></div>' +
        '<div class="card"><div class="card-h"><h2>عن البرنامج</h2></div><div class="card-b tiny" style="line-height:2.1">' +
          '<div><b>البرنامج:</b> نظام معامل التحاليل</div><div><b>الإصدار:</b> ' + esc(window.APP.version) + '</div>' +
          '<div><b>إعداد وبرمجة:</b> هاني بكر</div><div><b>للتفعيل والدعم:</b> <span dir="ltr">01008219417</span></div>' +
          '<a class="btn btn-sm btn-outline" href="https://wa.me/201008219417" target="_blank" rel="noopener" style="margin-top:8px">' + wa(16) + ' واتساب</a></div></div>' +
      '</div></div>';
  }

  function licensePage() {
    const st = window.License.state();
    const fp = window.License.fingerprint() || '';
    return pageHead('الترخيص والباقات', 'كل كود تفعيل بيشتغل على جهاز واحد — والتحقق بيتم على سيرفر الترخيص',
      '<a class="btn" href="#/settings">رجوع</a>') +
      '<div class="split"><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>حالة الترخيص</h2><div class="sp"></div>' +
          (st.mode === 'active' ? '<span class="badge b-ok">مفعّل</span>' : '<span class="badge b-warn">نسخة تجريبية</span>') + '</div><div class="card-b">' +
          (st.mode === 'active'
            ? '<div class="grid g3"><div><div class="tiny muted">الباقة</div><div class="strong">' + esc(window.License.planLabel()) + '</div></div>' +
              '<div><div class="tiny muted">تاريخ الانتهاء</div><div class="strong">' + esc(window.License.expLabel()) + '</div></div>' +
              '<div><div class="tiny muted">الأجهزة</div><div class="strong">جهاز واحد</div></div></div>'
            : '<div class="note warn">فاضل <b>' + window.License.trialDaysLeft() + ' يوم</b> في النسخة التجريبية. بعدها البرنامج يقفل ويطلب كود تفعيل.</div>') +
          '<div class="hr"></div>' +
          '<div class="tiny muted">معرّف الجهاز (بيتبعت للسيرفر مع كود التفعيل):</div>' +
          '<div dir="ltr" class="tiny" style="font-family:monospace;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px;margin-top:4px;word-break:break-all">' + esc(fp) + '</div>' +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>تفعيل بكود</h2></div><div class="card-b">' +
          '<div class="form-grid one"><div class="field"><label>كود التفعيل</label><input id="actCode" placeholder="XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"><div class="hint">الكود بيجي من هاني بكر بعد الدفع — بيتحول لـ hash ومبيتخزنش كنص.</div></div></div>' +
          '<div class="tiny" id="actErr" style="color:#b91c1c;display:none;font-weight:700;margin-top:6px"></div>' +
          '<button class="btn btn-primary" data-act="activate" style="width:100%;margin-top:12px">' + icon('key') + ' تفعيل النسخة</button>' +
          '<div class="tiny muted" style="margin-top:8px;text-align:center">محتاج نت لحظة التفعيل — بعدها البرنامج شغال أوفلاين.</div>' +
        '</div></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>الباقات والأسعار</h2></div><div class="card-b">' +
        C.plansHTML() +
        '<div class="note" style="margin-top:12px">التجربة 7 أيام مجانًا. للدفع والتفعيل: <b dir="ltr">01008219417</b> — فودافون كاش أو إنستاباي.</div>' +
      '</div></div></div>';
  }

  /* ============================================================
     الأحداث
     ============================================================ */
  const actions = {
    filterOrders: (ds) => go('orders?st=' + ds.st),
    collect: (ds) => {
      const o = find(db().orders, ds.id);
      if (!o) return;
      if (o.status !== 'pending') return toast('الطلب مش في حالة انتظار', 'err');
      o.status = 'collected'; o.collectedAt = new Date().toISOString();
      DB.save(); C.render(); toast('تم تسجيل سحب العينة — ' + o.no, 'ok');
    },
    startRun: (ds) => {
      const o = find(db().orders, ds.id);
      if (!o) return;
      if (o.status !== 'collected') return toast('لازم تسحب العينة الأول', 'err');
      o.status = 'running';
      DB.save(); C.render(); toast('التحليل بدأ — ' + o.no, 'ok');
    },
    cancelOrder: (ds) => {
      const o = find(db().orders, ds.id);
      if (!o) return;
      confirmBox('إلغاء الطلب ' + o.no + '؟ الفاتورة هتتوقف كمان، ولو فيه مبلغ مدفوع هيتسجل كرد للمريض.', () => {
        o.status = 'canceled';
        const inv = invOf(o.id);
        if (inv) { inv.status = 'canceled'; }
        DB.save(); C.render(); toast('تم إلغاء الطلب', 'ok');
      }, 'إلغاء الطلب');
    },
    delTest: (ds) => {
      const t = find(db().tests, ds.id);
      if (!t) return;
      const used = db().orders.some((o) => (o.tests || []).indexOf(t.id) >= 0);
      if (used) {
        confirmBox('التحليل «' + t.name + '» مستخدم في طلبات قديمة، فمش هينفع يتمسح. نوقفه بدل كده؟', () => {
          t.active = false; DB.save(); C.render(); toast('تم إيقاف التحليل — مش هيظهر في الطلبات الجديدة', 'ok');
        }, 'إيقاف التحليل');
        return;
      }
      confirmBox('حذف التحليل «' + t.name + '» نهائيًا؟', () => {
        DB.data.tests = db().tests.filter((x) => x.id !== t.id);
        DB.save(); C.render(); toast('تم حذف التحليل', 'ok');
      }, 'حذف');
    },
    addParam: () => {
      const wrap = document.getElementById('paramRows');
      if (!wrap) return;
      const i = wrap.querySelectorAll('[data-param-row]').length;
      const div = document.createElement('div');
      div.innerHTML = paramRow({}, i);
      wrap.appendChild(div.firstElementChild);
    },
    delParam: (ds, el) => {
      const row = el.closest('[data-param-row]');
      if (row) row.remove();
    },
    loginAs: (ds) => {
      db().settings.currentUserId = ds.id; DB.save(); C.render();
      toast('اتغير المستخدم الحالي', 'ok');
    },
    toggleUser: (ds) => {
      const u = find(db().users, ds.id);
      if (!u) return;
      if (u.id === db().settings.currentUserId && u.active) return toast('مش ممكن توقف المستخدم الحالي', 'err');
      u.active = !u.active; DB.save(); C.render(); toast(u.active ? 'تم تنشيط المستخدم' : 'تم إيقاف المستخدم', 'ok');
    },
    resetDemo: () => {
      confirmBox('إعادة ضبط البرنامج هتمسح كل البيانات الحالية وترجّع بيانات الديمو. متأكد؟', () => {
        DB.reset(true); C.render(); toast('تم إرجاع بيانات الديمو', 'ok');
      }, 'إعادة الضبط');
    }
  };

  /* ============================================================
     النماذج
     ============================================================ */
  const forms = {
    patient: (data, id, form) => {
      if (!validate(form)) return;
      if (id) {
        const p = find(db().patients, id);
        Object.assign(p, { name: data.name, phone: data.phone, gender: data.gender, birth: data.birth, doctorId: data.doctorId, address: data.address, notes: data.notes });
        DB.save(); toast('تم تحديث بيانات المريض', 'ok'); go('patients/' + id);
      } else {
        const p = { id: uid('p'), code: nextNo(db().patients.map((x) => ({ no: x.code })), 'P'), name: data.name, phone: data.phone, gender: data.gender, birth: data.birth, doctorId: data.doctorId, address: data.address, notes: data.notes, createdAt: new Date().toISOString() };
        db().patients.push(p); DB.save(); toast('تم تسجيل المريض — ' + p.code, 'ok'); go('patients/' + p.id);
      }
    },
    test: (data, id, form) => {
      if (!validate(form)) return;
      const params = [];
      form.querySelectorAll('[data-param-row]').forEach((row, i) => {
        const name = (row.querySelector('[name="pn_' + i + '"]') || {}).value || '';
        if (!name.trim()) return;
        params.push({
          k: 'p' + (params.length + 1) + '_' + Math.random().toString(36).slice(2, 5),
          name: name.trim(),
          unit: ((row.querySelector('[name="pu_' + i + '"]') || {}).value || '').trim(),
          min: ((row.querySelector('[name="pmin_' + i + '"]') || {}).value || '').trim(),
          max: ((row.querySelector('[name="pmax_' + i + '"]') || {}).value || '').trim(),
          refText: ((row.querySelector('[name="pref_' + i + '"]') || {}).value || '').trim()
        });
      });
      if (!params.length) return toast('ضيف معامل واحد على الأقل للتحليل', 'err');
      if (id) {
        const t = find(db().tests, id);
        Object.assign(t, { code: data.code, name: data.name, cat: data.cat, price: Number(data.price) || 0, days: data.days, active: data.active !== '0', params: params });
        DB.save(); toast('تم تحديث التحليل', 'ok'); go('tests');
      } else {
        db().tests.push({ id: uid('t'), code: data.code, name: data.name, cat: data.cat, price: Number(data.price) || 0, days: data.days, active: data.active !== '0', params: params });
        DB.save(); toast('تمت إضافة التحليل', 'ok'); go('tests');
      }
    },
    order: (data, id, form) => {
      if (!validate(form)) return;
      if (!data.patientId) return toast('اختار المريض الأول', 'err');
      const ids = Object.keys(data).filter((k) => k.indexOf('t_') === 0 && data[k]).map((k) => k.slice(2));
      if (!ids.length) return toast('اختار تحليل واحد على الأقل', 'err');
      const tests = ids.map(test).filter(Boolean);
      const total = sum(tests, (t) => t.price);
      let discount = Number(data.discount) || 0;
      if (discount < 0) discount = 0;
      if (discount > total) return toast('الخصم أكبر من إجمالي التحاليل', 'err');
      const net = total - discount;
      let paid = Number(data.paid) || 0;
      if (paid < 0) paid = 0;
      if (paid > net) return toast('المدفوع أكبر من قيمة الفاتورة', 'err');
      const o = {
        id: uid('o'), no: nextNo(db().orders, 'ORD'), patientId: data.patientId, doctorId: data.doctorId || '',
        tests: ids, status: 'pending', priority: data.priority || 'عادي', createdAt: new Date().toISOString(),
        collectedAt: null, doneAt: null, results: {}, note: data.note || ''
      };
      const inv = {
        id: uid('inv'), no: nextNo(db().invoices, 'INV'), orderId: o.id, patientId: o.patientId,
        items: tests.map((t) => ({ name: t.name, price: t.price, qty: 1 })),
        subtotal: total, discount: discount, total: net, paid: paid, method: data.method || 'كاش',
        status: 'unpaid', createdAt: o.createdAt,
        payments: paid > 0 ? [{ amount: paid, method: data.method || 'كاش', at: o.createdAt, by: C.currentUser().name }] : []
      };
      inv.status = invStatus(inv);
      o.invoiceId = inv.id;
      db().orders.push(o); db().invoices.push(inv);
      DB.save(); toast('تم إنشاء الطلب ' + o.no, 'ok'); go('orders/' + o.id);
    },
    results: (data, id) => {
      const o = find(db().orders, id);
      if (!o) return;
      if (o.status === 'canceled') return toast('الطلب ملغي', 'err');
      const res = {};
      orderTests(o).forEach((t) => {
        const pr = { params: {}, note: data['n_' + t.id] || '' };
        t.params.forEach((p) => { const v = data['r_' + t.id + '_' + p.k]; if (v !== undefined && String(v).trim() !== '') pr.params[p.k] = String(v).trim(); });
        if (Object.keys(pr.params).length) res[t.id] = pr;
      });
      if (!Object.keys(res).length) return toast('سجّل قيمة واحدة على الأقل', 'err');
      o.results = res;
      const missing = orderTests(o).filter((t) => !res[t.id] || !Object.keys(res[t.id].params || {}).length);
      o.status = missing.length ? 'partial' : 'done';
      o.doneAt = missing.length ? null : new Date().toISOString();
      if (!o.collectedAt) o.collectedAt = new Date().toISOString();
      DB.save();
      toast(missing.length ? ('تم حفظ النتائج — فاضل ' + missing.length + ' تحليل: ' + missing.map((t) => t.code).join('، ')) : ('تم حفظ النتائج — ' + o.no), missing.length ? 'warn' : 'ok');
      go('report/' + o.id);
    },
    pay: (data, id) => {
      const inv = find(db().invoices, id);
      if (!inv) return;
      if (inv.status === 'canceled') return toast('الفاتورة ملغية', 'err');
      const amount = Number(data.amount) || 0;
      const due = Math.max(0, inv.total - inv.paid);
      if (amount <= 0) return toast('اكتب مبلغ صحيح', 'err');
      if (amount > due + 0.009) return toast('المبلغ أكبر من المتبقي (' + money(due) + ')', 'err');
      inv.payments = inv.payments || [];
      inv.payments.push({ amount: amount, method: data.method || 'كاش', at: new Date().toISOString(), by: C.currentUser().name });
      inv.paid = sum(inv.payments, (p) => p.amount);
      inv.status = invStatus(inv);
      DB.save(); C.render(); toast('تم تسجيل الدفع — ' + money(amount), 'ok');
    },
    doctor: (data, id) => {
      if (!validate(document.querySelector('form[data-form="doctor"]'))) return;
      if (id) {
        const doc = find(db().doctors, id);
        Object.assign(doc, { name: data.name, specialty: data.specialty, phone: data.phone, commission: Number(data.commission) || 0 });
        DB.save(); toast('تم تحديث بيانات الدكتور', 'ok'); go('doctors');
      } else {
        db().doctors.push({ id: uid('d'), name: data.name, specialty: data.specialty, phone: data.phone, commission: Number(data.commission) || 0 });
        DB.save(); toast('تمت إضافة الدكتور', 'ok'); go('doctors');
      }
    },
    user: (data) => {
      if (!validate(document.querySelector('form[data-form="user"]'))) return;
      db().users.push({ id: uid('u'), name: data.name, phone: data.phone, role: data.role || 'reception', active: true });
      DB.save(); toast('تمت إضافة المستخدم', 'ok'); go('users');
    },
    settings: (data) => {
      const s = db().settings;
      Object.assign(s, { labName: data.labName, phone: data.phone, address: data.address, logoText: data.logoText, currency: data.currency, currentUserId: data.currentUserId });
      s.appName = 'معمل التحاليل';
      DB.save(); C.render(); toast('تم حفظ الإعدادات', 'ok');
    }
  };

  /* ============================================================
     أحداث مباشرة
     ============================================================ */
  const live = {
    searchPatients: (el) => {
      const q = el.value.trim().toLowerCase();
      const list = db().patients.filter((p) => !q || (p.name + ' ' + p.phone + ' ' + p.code).toLowerCase().indexOf(q) >= 0);
      const body = document.getElementById('pBody');
      if (body) body.innerHTML = patientRows(list);
    },
    searchOrders: (el) => {
      const q = el.value.trim().toLowerCase();
      const list = db().orders.filter((o) => {
        const p = patient(o.patientId);
        return !q || (o.no + ' ' + p.name + ' ' + p.phone).toLowerCase().indexOf(q) >= 0;
      }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const body = document.getElementById('oBody');
      if (body) body.innerHTML = orderRows(list);
    },
    orderCalc: () => {
      const form = document.getElementById('orderForm');
      if (!form) return;
      const checks = Array.from(form.querySelectorAll('.tcheck:checked'));
      const sub = checks.reduce((s, c) => s + (Number(c.dataset.price) || 0), 0);
      const disc = Math.max(0, Number(form.querySelector('[name="discount"]').value) || 0);
      const net = Math.max(0, sub - disc);
      const paid = Math.max(0, Number(form.querySelector('[name="paid"]').value) || 0);
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      set('calcCount', checks.length);
      set('calcSub', money(sub));
      set('calcNet', money(net));
      set('calcDue', money(Math.max(0, net - paid)));
    },
    flag: (el) => {
      const min = el.dataset.min, max = el.dataset.max, ref = el.dataset.ref;
      const cell = document.querySelector('[data-flag-for="' + el.name + '"]');
      if (!cell) return;
      let f = '';
      if (!ref) {
        const n = parseFloat(el.value);
        if (!isNaN(n)) f = (min !== '' && n < Number(min)) ? 'low' : (max !== '' && n > Number(max)) ? 'high' : 'norm';
      }
      cell.textContent = f === 'high' ? 'عالي' : f === 'low' ? 'منخفض' : f === 'norm' ? 'طبيعي' : '—';
      cell.className = 'flag ' + (f === 'high' ? 'hl-high' : f === 'low' ? 'hl-low' : '');
    }
  };

  const changes = {
    dailyDate: (el) => go('reports/daily?d=' + el.value),
    monthlyMonth: (el) => go('reports/monthly?m=' + el.value),
    role: (el) => {
      const u = find(db().users, el.dataset.id);
      if (!u) return;
      u.role = el.value; DB.save(); toast('تم تغيير دور ' + u.name, 'ok');
      if (u.id === db().settings.currentUserId) C.render();
    },
    restore: (el) => {
      const f = el.files && el.files[0];
      if (!f) return;
      confirmBox('استرجاع النسخة الاحتياطية هيستبدل كل البيانات الحالية. متأكد؟', () => {
        C.importBackup(f, () => { C.render(); });
      }, 'استرجاع');
    }
  };

  /* ============================================================
     التطبيق
     ============================================================ */
  /* حالة الطلب محسوبة من النتائج: «جاهز» بس لما كل التحاليل مسجلة */
  function reconcileOrderStatus() {
    let changed = false;
    (db().orders || []).forEach((o) => {
      if (o.status !== 'done' && o.status !== 'partial') return;
      const missing = orderTests(o).filter((t) => !o.results || !o.results[t.id]);
      const want = missing.length ? 'partial' : 'done';
      if (o.status !== want) { o.status = want; changed = true; }
    });
    if (changed) DB.save();
  }

  window.APP = {
    id: 'lab',
    version: '1.0.2',
    dbKey: 'LAB_DB_V1',
    pricing: { permanent: 5000, monthly: 700, yearly: 7000, bundle: 12000, bundleLabel: 'نظام المعمل + نظام المستشفيات', other: 9000, otherLabel: 'نظام المستشفيات لوحده' },
    factory() { return { meta: {}, settings: {}, users: [], doctors: [], tests: [], patients: [], orders: [], invoices: [] }; },
    seed: seed,
    afterLoad: reconcileOrderStatus,
    nav: [
      { title: 'الشغل اليومي', items: [
        { path: 'dashboard', label: 'لوحة التحكم', icon: 'home' },
        { path: 'patients', label: 'المرضى', icon: 'users' },
        { path: 'orders', label: 'طلبات التحاليل', icon: 'clipboard' },
        { path: 'samples', label: 'سحب العينات', icon: 'syringe' }
      ] },
      { title: 'المعمل', items: [
        { path: 'tests', label: 'كتالوج التحاليل', icon: 'flask' },
        { path: 'doctors', label: 'الأطباء المحوّلون', icon: 'steth' }
      ] },
      { title: 'الحسابات', items: [
        { path: 'invoices', label: 'الفواتير', icon: 'invoice' },
        { path: 'reports', label: 'التقارير', icon: 'chart' }
      ] },
      { title: 'النظام', items: [
        { path: 'users', label: 'المستخدمون', icon: 'shield' },
        { path: 'license', label: 'الترخيص', icon: 'key' },
        { path: 'settings', label: 'الإعدادات', icon: 'settings' }
      ] }
    ],
    bottom: [
      { path: 'dashboard', label: 'الرئيسية', icon: 'home' },
      { path: 'patients', label: 'المرضى', icon: 'users' },
      { path: 'orders', label: 'الطلبات', icon: 'clipboard' },
      { path: 'invoices', label: 'الفواتير', icon: 'invoice' },
      { path: 'settings', label: 'الإعدادات', icon: 'settings' }
    ],
    perms: {
      dashboard: ['admin', 'reception', 'tech', 'accountant'],
      patients: ['admin', 'reception', 'tech'],
      orders: ['admin', 'reception', 'tech'],
      samples: ['admin', 'tech'],
      tests: ['admin', 'tech'],
      invoices: ['admin', 'reception', 'accountant'],
      reports: ['admin', 'accountant'],
      doctors: ['admin', 'accountant'],
      users: ['admin'],
      license: ['admin', 'reception', 'tech', 'accountant'],
      settings: ['admin']
    },
    titles: {
      dashboard: 'لوحة التحكم', patients: 'المرضى', orders: 'طلبات التحاليل', samples: 'سحب العينات',
      tests: 'كتالوج التحاليل', invoices: 'الفواتير', reports: 'التقارير', doctors: 'الأطباء المحوّلون',
      users: 'المستخدمون', settings: 'الإعدادات', license: 'الترخيص', results: 'إدخال النتائج', report: 'تقرير التحليل'
    },
    subs: {
      dashboard: 'ملخص شغل المعمل النهاردة', patients: 'ملفات المرضى وسجل زياراتهم',
      orders: 'كل الطلبات وحالتها', samples: 'العينات المنتظرة واللي جوه المعمل',
      tests: 'التحاليل وأسعارها والمعاملات', invoices: 'التحصيل والمتأخرات',
      reports: 'التقرير اليومي والشهري وحسابات الأطباء', doctors: 'نسب العمولة والمستحقات',
      users: 'المستخدمون وصلاحياتهم', settings: 'بيانات المعمل والنسخ الاحتياطي', license: 'حالة الترخيص والباقات'
    },
    routes: {
      dashboard: dashboard,
      patients: (r) => {
        if (r.id === 'new') return patientForm(null);
        if (r.id && r.parts[2] === 'edit') return patientForm(r.id);
        if (r.id) return patientFile(r.id);
        return patients();
      },
      tests: (r) => {
        if (r.id === 'new') return testForm(null);
        if (r.id) return testForm(r.id);
        return testsList();
      },
      orders: (r) => {
        if (r.id === 'new') return orderForm(r.query.p);
        if (r.id) return orderDetail(r.id);
        return orders(r);
      },
      samples: samples,
      results: (r) => results(r.id),
      report: (r) => report(r.id),
      invoices: (r) => (r.id ? invoicePage(r.id) : invoices(r)),
      reports: (r) => (r.id === 'monthly' ? monthlyReport(r) : dailyReport(r)),
      doctors: (r) => (r.id ? doctorForm(r.id) : doctors()),
      users: (r) => (r.id === 'new' ? userForm() : users()),
      settings: settings,
      license: licensePage
    },
    actions: actions,
    forms: forms,
    live: live,
    changes: changes
  };

  C.boot();
})();
