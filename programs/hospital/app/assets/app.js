/* ============================================================
   نظام المستشفيات — إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
(function () {
  'use strict';
  const C = window.Core;
  const { esc, money, num, dShort, dTime, dFull, todayStr, monthStr, age, uid, nextNo, sum, find, icon, wa, DB, toast, confirmBox, go, validate, pad } = C;

  const ROLES = { admin: 'مدير النظام', doctor: 'طبيب', nurse: 'تمريض', pharmacy: 'صيدلية', accountant: 'محاسب', reception: 'استقبال' };
  const METHODS = ['كاش', 'فيزا', 'تأمين', 'فودافون كاش'];
  const APPT = { booked: { t: 'محجوز', c: 'b-info' }, arrived: { t: 'حضر', c: 'b-ok' }, noshow: { t: 'لم يحضر', c: 'b-bad' }, done: { t: 'تم الكشف', c: 'b-brand' } };
  const SURG = { scheduled: { t: 'مجدولة', c: 'b-info' }, running: { t: 'جارية', c: 'b-warn' }, done: { t: 'خلصت', c: 'b-ok' }, billed: { t: 'تمت واتحسبت', c: 'b-brand' }, canceled: { t: 'ملغية', c: 'b-bad' } };
  const ORD = { new: { t: 'مطلوب', c: 'b-warn' }, done: { t: 'تم التنفيذ', c: 'b-ok' }, billed: { t: 'تم واتحسب', c: 'b-brand' }, canceled: { t: 'ملغي', c: 'b-bad' } };
  const INV = { paid: { t: 'مدفوعة', c: 'b-ok' }, partial: { t: 'مدفوعة جزئيًا', c: 'b-warn' }, unpaid: { t: 'غير مدفوعة', c: 'b-bad' }, canceled: { t: 'ملغية', c: 'b-mut' } };
  const BED = { free: { t: 'فاضي', c: 'b-ok' }, occ: { t: 'مشغول', c: 'b-bad' }, clean: { t: 'تحت التنظيف', c: 'b-warn' } };

  const dkey = (iso) => { const x = new Date(iso); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); };
  const db = () => DB.data;
  const patient = (id) => find(db().patients, id) || { name: '—' };
  const doctor = (id) => find(db().doctors, id) || { name: '—', specialty: '' };
  const dept = (id) => find(db().departments, id) || { name: '—' };
  const ins = (id) => find(db().insurance, id) || { name: 'نقدي', coverage: 0 };
  /* قوائم اختيار المريض: المتخرجين مش بيظهروا في مستند جديد (ملفه وكشف حسابه زي ما هما) */
  const patOpts = () => db().patients.filter((p) => p.status !== 'out').map((p) => [p.id, p.name + ' — ' + p.code + (p.status === 'in' ? ' (منوم)' : '')]);
  const bedOf = (id) => find(db().beds, id);
  const badge = (map, key) => { const m = map[key] || { t: key, c: 'b-mut' }; return '<span class="badge ' + m.c + '">' + esc(m.t) + '</span>'; };
  const emptyRow = (cols, msg) => '<tr><td colspan="' + cols + '"><div class="empty">' + icon('file') + '<div>' + esc(msg) + '</div></div></td></tr>';
  const invStatus = (inv) => { if (inv.status === 'canceled') return 'canceled'; if (inv.paid <= 0.009) return 'unpaid'; if (inv.paid < inv.total - 0.009) return 'partial'; return 'paid'; };
  const occ = () => db().beds.filter((b) => b.status === 'occ').length;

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
        (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + ' autocomplete="off">';
    }
    return '<div class="field' + (o.full ? ' full' : '') + '"><label>' + esc(o.label) + (o.req ? ' <span class="req">*</span>' : '') + '</label>' + inp +
      '<div class="err">' + esc(o.err || 'هذا الحقل مطلوب') + '</div>' + (o.hint ? '<div class="hint">' + esc(o.hint) + '</div>' : '') + '</div>';
  }
  function kpi(ic, lbl, val, sub, cls) {
    return '<div class="card kpi ' + (cls || '') + '"><div class="ic-box">' + icon(ic) + '</div><div><div class="lbl">' + esc(lbl) + '</div><div class="val">' + val + '</div>' + (sub ? '<div class="sub">' + esc(sub) + '</div>' : '') + '</div></div>';
  }
  const moneyCell = (v) => '<span class="num nowrap">' + money(v) + '</span>';

  const DEPTS = [['dep1', 'الباطنة العامة', 12], ['dep2', 'الجراحة العامة', 10], ['dep3', 'العناية المركزة', 6], ['dep4', 'الأطفال', 8], ['dep5', 'النساء والتوليد', 8], ['dep6', 'القلب والأوعية', 6]];
  const DOCS = [
    ['d1', 'د. أحمد فتحي', 'باطنة', '01000111222', 'السبت والثلاثاء ٥ - ٩ م', 150],
    ['d2', 'د. منى عبد الرحمن', 'أطفال', '01100222333', 'الأحد والأربعاء ٤ - ٨ م', 120],
    ['d3', 'د. خالد سليم', 'قلب وأوعية', '01200333444', 'الاثنين والخميس ٦ - ١٠ م', 200],
    ['d4', 'د. سارة يوسف', 'نساء وتوليد', '01500444555', 'السبت والاثنين ٥ - ٩ م', 180],
    ['d5', 'د. محمد الشريف', 'جراحة عامة', '01000555666', 'يوميًا ١٠ ص - ٢ م', 250],
    ['d6', 'د. هشام عادل', 'عظام', '01100666777', 'الثلاثاء والجمعة ٥ - ٩ م', 160]
  ];
  const INS = [['i1', 'مصر للتأمين', 80, '16999'], ['i2', 'ميتلايف', 70, '19888'], ['i3', 'أكسا', 90, '16555'], ['i0', 'نقدي', 0, '']];
  const PTS = [
    ['p1', 'محمود عبد الحميد', 'male', 58, '01001234567', 'dep1', 'd1', 'i1', 'التهاب رئوي حاد', 4],
    ['p2', 'زينب حسن علي', 'female', 34, '01112345678', 'dep5', 'd4', 'i2', 'متابعة حمل', 2],
    ['p3', 'عمر ياسر', 'male', 9, '01223456789', 'dep4', 'd2', 'i0', 'نزلة معوية', 3],
    ['p4', 'سعاد محمود', 'female', 67, '01098765432', 'dep6', 'd3', 'i3', 'قصور في الشريان التاجي', 6],
    ['p5', 'أحمد سمير', 'male', 42, '01066554433', 'dep2', 'd5', 'i1', 'فتق إربي', 1],
    ['p6', 'هدى مصطفى', 'female', 51, '01555667788', 'dep3', 'd1', 'i1', 'حالة حرجة — متابعة تنفس', 2],
    ['p7', 'يوسف إبراهيم', 'male', 25, '01277889900', 'dep2', 'd5', 'i0', 'التهاب زائدة', 5],
    ['p8', 'منى صلاح', 'female', 30, '01033445566', 'dep5', 'd4', 'i2', 'ولادة طبيعية', 2],
    ['p9', 'خالد عبد الرحمن', 'male', 63, '01122334455', 'dep6', 'd3', 'i3', 'متابعة ضغط وقلب', 8],
    ['p10', 'نورا حسام', 'female', 19, '', 'out', 'd1', 'i0', 'كشف عيادة خارجية', 0],
    ['p11', 'طارق سعيد', 'male', 46, '01244556677', 'out', 'd6', 'i1', 'آلام مفاصل', 0],
    ['p12', 'سلمى عادل', 'female', 7, '01566778899', 'out', 'd2', 'i0', 'متابعة أطفال', 0]
  ];
  const PHARM = [
    ['m1', 'باراسيتامول 500 مجم', 'أقراص', 2.5, 480, 100, '2027-06'],
    ['m2', 'أموكسيسيلين 500 مجم', 'كبسولات', 6, 240, 80, '2027-02'],
    ['m3', 'أوميبرازول 20 مجم', 'كبسولات', 5, 190, 60, '2027-09'],
    ['m4', 'محلول ملح 0.9%', 'زجاجة 500 مل', 12, 95, 40, '2028-01'],
    ['m5', 'سيفترياكسون 1 جم', 'فيال', 35, 60, 25, '2027-05'],
    ['m6', 'أنسولين ميكستارد', 'قلم', 120, 18, 20, '2027-04'],
    ['m7', 'أملوديبين 5 مجم', 'أقراص', 4, 150, 50, '2027-11'],
    ['m8', 'محلول جفاف للأطفال', 'كيس', 3, 210, 60, '2027-08'],
    ['m9', 'مورفين 10 مجم', 'أمبول', 45, 12, 15, '2027-03'],
    ['m10', 'فيتامين ب المركب', 'أمبول', 8, 130, 40, '2027-12'],
    ['m11', 'شاش طبي معقم', 'لفة', 7, 300, 80, '2029-01'],
    ['m12', 'كانيولا 20', 'قطعة', 9, 45, 50, '2028-06'],
    ['m13', 'سيرم مضاد للفيروسات', 'فيال', 180, 8, 10, '2027-07'],
    ['m14', 'قطرة عين مرطبة', 'زجاجة', 15, 70, 25, '2028-03']
  ];

  function seed(d) {
    const now = new Date();
    const at = (daysAgo, h, m) => { const x = new Date(now); x.setDate(x.getDate() - daysAgo); x.setHours(h, m || 0, 0, 0); return x.toISOString(); };
    const birth = (years) => { const x = new Date(now); x.setFullYear(x.getFullYear() - years); x.setMonth(4); x.setDate(9); return x.toISOString().slice(0, 10); };

    d.settings = { appName: 'نظام المستشفيات', hospName: 'مستشفى النور التخصصي', phone: '01008219417', address: 'شارع المستشفى — العبور — القليوبية', currency: 'ج.م', currentUserId: 'u1', logoText: 'ن' };
    d.users = [
      { id: 'u1', name: 'هاني بكر', role: 'admin', phone: '01008219417', active: true },
      { id: 'u2', name: 'د. أحمد فتحي', role: 'doctor', phone: '01000111222', active: true },
      { id: 'u3', name: 'أ. سعاد كامل', role: 'nurse', phone: '01111222333', active: true },
      { id: 'u4', name: 'د. محمد الشريف', role: 'pharmacy', phone: '01000555666', active: true },
      { id: 'u5', name: 'أ. منة سيد', role: 'accountant', phone: '01222333444', active: true },
      { id: 'u6', name: 'أ. سارة محمود', role: 'reception', phone: '01033445566', active: true }
    ];
    d.insurance = INS.map((x) => ({ id: x[0], name: x[1], coverage: x[2], phone: x[3] }));
    d.departments = DEPTS.map((x) => ({ id: x[0], name: x[1], capacity: x[2] }));
    d.doctors = DOCS.map((x) => ({ id: x[0], name: x[1], specialty: x[2], phone: x[3], schedule: x[4], fee: x[5] }));
    d.beds = [];
    DEPTS.forEach((dp) => {
      for (let i = 1; i <= dp[2]; i++) d.beds.push({ id: 'b-' + dp[0] + '-' + i, deptId: dp[0], no: dp[0].slice(3) + pad(i), status: 'free', patientId: null });
    });
    d.patients = PTS.map((x) => ({
      id: x[0], code: 'MR-' + x[0].slice(1).padStart(4, '0'), name: x[1], gender: x[2], birth: birth(x[3]), phone: x[4],
      address: 'العبور — القليوبية', insuranceId: x[7], policyNo: x[7] !== 'i0' ? 'POL-' + (1000 + Number(x[0].slice(1))) : '',
      allergies: x[0] === 'p4' ? 'حساسية من البنسلين' : '', history: x[0] === 'p4' ? ['ضغط مرتفع منذ ٢٠١٩', 'قسطرة قلبية ٢٠٢٣'] : [],
      status: x[5] === 'out' ? 'out' : 'in', doctorId: x[6],
      admission: x[5] === 'out' ? null : { deptId: x[5], bedId: null, doctorId: x[6], date: at(x[9], 10), diagnosis: x[8], type: 'داخلي' },
      createdAt: at(30, 9)
    }));
    const inn = d.patients.filter((p) => p.status === 'in');
    inn.forEach((p) => {
      const deptBeds = d.beds.filter((b) => b.deptId === p.admission.deptId && b.status === 'free');
      const bed = deptBeds[0];
      if (bed) { bed.status = 'occ'; bed.patientId = p.id; p.admission.bedId = bed.id; }
      else { p.status = 'out'; p.admission = null; }
    });
    d.beds.filter((b) => b.status === 'free').slice(0, 3).forEach((b) => { b.status = 'clean'; });

    d.appointments = [];
    const appts = [['p10', 'd1', 0, '10:30', 'booked', 'كشف باطنة'], ['p11', 'd6', 0, '12:00', 'arrived', 'آلام الركبة'], ['p12', 'd2', 0, '13:30', 'done', 'متابعة نمو'],
      ['p2', 'd4', 0, '16:00', 'booked', 'متابعة حمل'], ['p1', 'd1', 1, '11:00', 'booked', 'متابعة بعد الخروج'], ['p5', 'd5', 1, '09:30', 'booked', 'مراجعة جرح'],
      ['p9', 'd3', 1, '18:00', 'booked', 'متابعة قلب'], ['p3', 'd2', 2, '10:00', 'noshow', 'كشف أطفال']];
    appts.forEach((a, i) => {
      const day = new Date(); day.setDate(day.getDate() + a[2]);
      d.appointments.push({ id: 'ap' + (i + 1), patientId: a[0], doctorId: a[1], date: day.toISOString().slice(0, 10), time: a[3], status: a[4], reason: a[5], createdAt: at(1, 9) });
    });

    d.orders = [];
    const ords = [['p1', 'd1', 'تحليل', 'صورة دم كاملة + CRP', 'new'], ['p1', 'd1', 'دواء', 'أموكسيسيلين 500 مجم — ٣ مرات يوميًا', 'done'],
      ['p4', 'd3', 'أشعة', 'إيكو على القلب', 'done'], ['p4', 'd3', 'تحليل', 'إنزيمات القلب', 'new'], ['p6', 'd1', 'إجراء', 'مراقبة تنفس كل ساعة', 'new'],
      ['p5', 'd5', 'دواء', 'باراسيتامول عند اللزوم', 'done'], ['p8', 'd4', 'تحليل', 'صورة دم كاملة', 'done'], ['p9', 'd3', 'إجراء', 'رسم قلب', 'new']];
    ords.forEach((o, i) => {
      d.orders.push({ id: 'ord' + (i + 1), no: 'MO-' + String(i + 1).padStart(4, '0'), patientId: o[0], doctorId: o[1], type: o[2], detail: o[3], status: o[4], createdAt: at(i % 3, 9 + i) });
    });

    d.nursing = [];
    const notes = [['p1', 'حرارة ٣٨.٥ — تم إعطاء خافض', 120, 38.5, 92, 20, 110], ['p1', 'تحسن في التنفس — بلغم أقل', 118, 37.6, 86, 18, 105],
      ['p4', 'ألم بالصدر — تم إبلاغ الطبيب', 145, 37.2, 98, 22, 160], ['p6', 'متابعة تنفس صناعي — مستقر', 130, 37.8, 104, 24, 145],
      ['p2', 'متابعة حمل — نبض الجنين 140', 110, 36.9, 82, 18, 95], ['p8', 'بعد الولادة — حالة مستقرة', 115, 37.0, 84, 18, 100],
      ['p5', 'جرح العملية نظيف — تغيير شاش', 120, 37.1, 80, 16, 98], ['p9', 'ضغط 130/85 — مستقر', 130, 36.8, 78, 18, 102]];
    notes.forEach((n, i) => {
      d.nursing.push({ id: 'n' + (i + 1), patientId: n[0], date: at(Math.floor(i / 3), 7 + (i % 3) * 4), shift: i % 2 === 0 ? 'صباحي' : 'مسائي', note: n[1],
        vitals: { bp: n[2] + '/80', temp: n[3], pulse: n[4], resp: n[5], sugar: n[6] }, by: 'أ. سعاد كامل' });
    });

    d.surgeries = [];
    const sur = [['p5', 'd5', 'إصلاح فتق إربي', 'غرفة ١', 0, 'scheduled', 8500], ['p7', 'd5', 'استئصال زائدة', 'غرفة ٢', 0, 'running', 7200],
      ['p8', 'd4', 'ولادة قيصرية', 'غرفة ١', -1, 'done', 9500], ['p4', 'd3', 'قسطرة تشخيصية', 'غرفة ٣', -2, 'done', 15000], ['p9', 'd3', 'تركيب منظم قلب', 'غرفة ٣', 2, 'scheduled', 32000]];
    sur.forEach((s, i) => {
      d.surgeries.push({ id: 's' + (i + 1), patientId: s[0], doctorId: s[1], name: s[2], room: s[3], date: at(-s[4], 9), status: s[5], cost: s[6], team: 'د. التخدير + ٢ تمريض عمليات' });
    });

    d.pharmacy = PHARM.map((x) => ({ id: x[0], code: 'PH-' + x[0].slice(1).padStart(3, '0'), name: x[1], form: x[2], price: x[3], qty: x[4], min: x[5], expiry: x[6] }));

    d.invoices = [];
    const invs = [['p1', 'i1', [['كشف', 'كشف باطنة', 1, 150], ['إقامة', 'إقامة ٤ أيام', 4, 900], ['صيدلية', 'أموكسيسيلين', 6, 6], ['تحليل', 'صورة دم كاملة', 1, 120]], 'paid', 0],
      ['p4', 'i3', [['كشف', 'كشف قلب', 1, 200], ['إقامة', 'إقامة ٦ أيام', 6, 1100], ['عمليات', 'قسطرة تشخيصية', 1, 15000]], 'partial', 1],
      ['p5', 'i1', [['كشف', 'كشف جراحة', 1, 250], ['عمليات', 'إصلاح فتق إربي', 1, 8500]], 'unpaid', 0],
      ['p8', 'i2', [['كشف', 'كشف نساء', 1, 180], ['عمليات', 'ولادة قيصرية', 1, 9500], ['إقامة', 'إقامة ٢ يوم', 2, 900]], 'partial', 2],
      ['p7', 'i0', [['كشف', 'كشف جراحة', 1, 250], ['عمليات', 'استئصال زائدة', 1, 7200]], 'paid', 1],
      ['p2', 'i2', [['كشف', 'كشف نساء', 1, 180], ['إقامة', 'إقامة ٢ يوم', 2, 900]], 'paid', 3],
      ['p9', 'i3', [['كشف', 'كشف قلب', 1, 200], ['إقامة', 'إقامة ٨ أيام', 8, 1000]], 'partial', 4],
      ['p3', 'i0', [['كشف', 'كشف أطفال', 1, 120], ['صيدلية', 'محلول جفاف', 2, 3]], 'paid', 5]];
    invs.forEach((x, i) => {
      const items = x[2].map((it) => ({ type: it[0], name: it[1], qty: it[2], price: it[3] }));
      const sub = sum(items, (it) => it.price * it.qty);
      const cov = ins(x[1]).coverage;
      const insShare = Math.round(sub * cov / 100);
      const patShare = sub - insShare;
      const paid = x[3] === 'paid' ? patShare : x[3] === 'partial' ? Math.round(patShare * 0.4) : 0;
      const inv = {
        id: 'inv' + (i + 1), no: 'BIL-' + String(i + 1).padStart(4, '0'), patientId: x[0], insuranceId: x[1],
        items: items, subtotal: sub, insuranceShare: insShare, patientShare: patShare, discount: 0, total: patShare, paid: paid,
        payments: paid > 0 ? [{ amount: paid, method: x[1] === 'i0' ? 'كاش' : 'تأمين', at: at(x[4], 12), by: 'أ. منة سيد' }] : [],
        status: 'unpaid', createdAt: at(x[4], 12)
      };
      inv.status = invStatus(inv);
      d.invoices.push(inv);
    });
    d.meta = {};
  }

  /* ============================================================
     لوحة التحكم
     ============================================================ */
  function dashboard() {
    const d = db();
    const today = todayStr();
    const inCount = d.patients.filter((p) => p.status === 'in').length;
    const total = d.beds.length;
    const occPct = Math.round(occ() / total * 100);
    const appts = d.appointments.filter((a) => a.date === today);
    const surg = d.surgeries.filter((s) => dkey(s.date) === today);
    const income = sum(d.invoices, (i) => sum((i.payments || []).filter((p) => dkey(p.at) === today), (p) => p.amount));
    const low = d.pharmacy.filter((m) => m.qty <= m.min);
    const deptRows = d.departments.map((dp) => {
      const beds = d.beds.filter((b) => b.deptId === dp.id);
      const o = beds.filter((b) => b.status === 'occ').length;
      return { label: dp.name.split(' ')[0], value: Math.round(o / beds.length * 100), occ: o, cap: beds.length };
    });
    return pageHead('لوحة التحكم', 'نظرة سريعة على المستشفى — ' + dShort(new Date()),
      '<a class="btn btn-primary" href="#/patients/new">' + icon('plus') + ' دخول مريض</a>') +
      '<div class="grid g5" style="margin-bottom:14px">' +
        kpi('bed', 'نسبة الإشغال', occPct + '%', occ() + ' من ' + total + ' سرير', occPct > 80 ? 'warn' : '') +
        kpi('users', 'المرضى المنومين', num(inCount), 'مريض داخل المستشفى', 'info') +
        kpi('calendar', 'مواعيد اليوم', num(appts.length), 'عيادات خارجية') +
        kpi('activity', 'عمليات اليوم', num(surg.length), 'غرف العمليات') +
        kpi('money', 'إيراد اليوم', money(income), 'محصّل فعليًا') +
      '</div>' +
      '<div class="split"><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>مواعيد اليوم</h2><div class="sp"></div><a class="link tiny" href="#/appointments">كل المواعيد ←</a></div><div class="tbl-wrap"><table class="tbl">' +
          '<thead><tr><th>الوقت</th><th>المريض</th><th>الطبيب</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          (appts.length ? appts.slice().sort((a, b) => a.time.localeCompare(b.time)).map((a) => '<tr><td class="strong num">' + esc(a.time) + '</td><td>' + esc(patient(a.patientId).name) + '</td>' +
            '<td class="tiny">' + esc(doctor(a.doctorId).name) + '<div class="muted">' + esc(doctor(a.doctorId).specialty) + '</div></td><td>' + badge(APPT, a.status) + '</td>' +
            '<td><a class="btn btn-xs" href="#/patients/' + a.patientId + '">الملف</a></td></tr>').join('') : emptyRow(5, 'مفيش مواعيد النهاردة')) +
        '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h2>عمليات اليوم</h2><div class="sp"></div><a class="link tiny" href="#/surgeries">كل العمليات ←</a></div><div class="tbl-wrap"><table class="tbl">' +
          '<thead><tr><th>العملية</th><th>المريض</th><th>الطبيب</th><th>الغرفة</th><th>الحالة</th></tr></thead><tbody>' +
          (surg.length ? surg.map((s) => '<tr><td class="strong">' + esc(s.name) + '</td><td>' + esc(patient(s.patientId).name) + '</td><td class="tiny">' + esc(doctor(s.doctorId).name) + '</td><td class="tiny">' + esc(s.room) + '</td><td>' + badge(SURG, s.status) + '</td></tr>').join('') : emptyRow(5, 'مفيش عمليات النهاردة')) +
        '</tbody></table></div></div>' +
      '</div>' +
      '<div class="grid">' +
        '<div class="card"><div class="card-h"><h2>الإشغال حسب القسم</h2></div><div class="card-b">' +
          deptRows.map((r) => '<div style="margin-bottom:10px"><div class="flex-between tiny" style="font-weight:700"><span>' + esc(r.label) + '</span><span>' + r.occ + ' / ' + r.cap + '</span></div>' +
            '<div class="progress"><i style="width:' + r.value + '%"></i></div></div>').join('') +
          '<a class="btn btn-sm btn-outline" href="#/beds" style="width:100%;margin-top:4px">شاشة الأسرّة</a></div></div>' +
        '<div class="card"><div class="card-h"><h2>نواقص الصيدلية</h2><div class="sp"></div><span class="badge b-bad">' + low.length + '</span></div><div class="card-b">' +
          (low.length ? low.map((m) => '<div class="flex-between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:12px;font-weight:700"><span>' + esc(m.name) + '</span><span class="badge b-warn">' + m.qty + ' / ' + m.min + '</span></div>').join('') : '<div class="empty tiny">كل الأصناف فوق حد الطلب</div>') +
          '<a class="btn btn-sm btn-outline" href="#/pharmacy" style="width:100%;margin-top:8px">فتح الصيدلية</a></div></div>' +
        '<div class="card"><div class="card-h"><h2>اختصارات</h2></div><div class="card-b grid" style="gap:8px">' +
          '<a class="btn btn-outline" href="#/appointments/new">' + icon('calendar') + ' حجز موعد</a>' +
          '<a class="btn btn-outline" href="#/orders/new">' + icon('clipboard') + ' أمر طبي</a>' +
          '<a class="btn btn-outline" href="#/nursing/new">' + icon('activity') + ' ملاحظة تمريض</a>' +
          '<a class="btn btn-outline" href="#/invoices">' + icon('invoice') + ' الفواتير</a></div></div>' +
      '</div></div>';
  }

  /* ============================================================
     الأقسام والأسرّة
     ============================================================ */
  function beds() {
    const d = db();
    const total = d.beds.length, o = occ(), free = d.beds.filter((b) => b.status === 'free').length, clean = d.beds.filter((b) => b.status === 'clean').length;
    let html = '<div class="grid g4" style="margin-bottom:14px">' +
      kpi('bed', 'إجمالي الأسرّة', num(total), d.departments.length + ' قسم') +
      kpi('users', 'مشغول', num(o), Math.round(o / total * 100) + '% إشغال', 'bad') +
      kpi('check', 'فاضي', num(free), 'جاهز للاستقبال') +
      kpi('clock', 'تحت التنظيف', num(clean), 'محتاج تعقيم', 'warn') + '</div>';
    d.departments.forEach((dp) => {
      const list = d.beds.filter((b) => b.deptId === dp.id);
      const oo = list.filter((b) => b.status === 'occ').length;
      html += '<div class="dept"><div class="dept-h"><h2>' + esc(dp.name) + '</h2><span class="badge b-brand">' + oo + ' / ' + list.length + '</span>' +
        '<span class="tiny muted">اضغط على أي سرير تغيّر حالته أو تفتح ملف المريض</span></div><div class="beds">' +
        list.map((b) => {
          const p = b.patientId ? patient(b.patientId) : null;
          return '<div class="bed ' + b.status + '" data-act="bedClick" data-id="' + b.id + '">' +
            '<span class="dot"></span><div class="no">سرير ' + esc(b.no) + '</div>' +
            '<div class="who">' + (p ? esc(p.name) : BED[b.status].t) + '</div>' +
            (p ? '<div class="tiny muted">' + esc(p.admission ? p.admission.diagnosis : '') + '</div>' : '') + '</div>';
        }).join('') + '</div></div>';
    });
    return pageHead('الأقسام والأسرّة', 'حالة كل سرير في المستشفى لحظة بلحظة',
      '<a class="btn btn-primary" href="#/patients/new">' + icon('plus') + ' دخول مريض</a>') + html;
  }

  function bedClick(id) {
    const b = bedOf(id);
    if (!b) return;
    const p = b.patientId ? patient(b.patientId) : null;
    const ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="modal"><div class="modal-b"><h2 style="margin-bottom:4px">سرير ' + esc(b.no) + ' — ' + esc(dept(b.deptId).name) + '</h2>' +
      '<p class="muted" style="font-size:12.5px;font-weight:600;margin-bottom:12px">الحالة الحالية: ' + BED[b.status].t + (p ? ' — ' + esc(p.name) : '') + '</p>' +
      '<div class="grid" style="gap:8px">' +
      (p ? '<a class="btn btn-primary" href="#/patients/' + p.id + '">فتح ملف المريض</a><button class="btn btn-danger" data-act="discharge" data-id="' + p.id + '">خروج المريض وتسجيل السرير للتنظيف</button>' : '') +
      (b.status === 'free' ? '<a class="btn btn-primary" href="#/patients/new?dept=' + b.deptId + '&bed=' + b.id + '">دخول مريض على السرير ده</a><button class="btn" data-act="setBed" data-id="' + b.id + '" data-st="clean">تحويله لتحت التنظيف</button>' : '') +
      (b.status === 'clean' ? '<button class="btn btn-primary" data-act="setBed" data-id="' + b.id + '" data-st="free">خلص التعقيم — السرير جاهز</button>' : '') +
      (b.status === 'occ' && !p ? '<button class="btn" data-act="setBed" data-id="' + b.id + '" data-st="free">تحرير السرير</button>' : '') +
      '</div></div><div class="modal-f"><button class="btn" data-no>إغلاق</button></div></div>';
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.querySelector('[data-no]').onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(); };
    ov.querySelectorAll('a[href]').forEach((a) => a.addEventListener('click', close));
  }

  /* ============================================================
     المرضى
     ============================================================ */
  function patientRows(list) {
    if (!list.length) return emptyRow(8, 'مفيش مرضى مطابقين');
    return list.map((p) => {
      const b = p.admission && p.admission.bedId ? bedOf(p.admission.bedId) : null;
      return '<tr><td class="strong">' + esc(p.code) + '</td><td><a class="link" href="#/patients/' + p.id + '">' + esc(p.name) + '</a>' +
        (p.phone ? '' : ' <span class="badge b-warn">بدون تليفون</span>') + '</td><td class="num">' + age(p.birth) + '</td>' +
        '<td class="tiny">' + (p.status === 'in' ? esc(dept(p.admission.deptId).name) + (b ? '<div class="muted">سرير ' + esc(b.no) + '</div>' : '') : '<span class="badge b-mut">عيادة خارجية</span>') + '</td>' +
        '<td class="tiny">' + esc(doctor(p.doctorId).name) + '</td><td class="tiny">' + esc(ins(p.insuranceId).name) + '</td>' +
        '<td>' + (p.status === 'in' ? '<span class="badge b-bad">منوم</span>' : '<span class="badge b-ok">خارجي</span>') + '</td>' +
        '<td><div class="actions"><a class="btn btn-xs" href="#/patients/' + p.id + '">الملف</a>' + (p.status === 'out' ? '<a class="btn btn-xs btn-outline" href="#/patients/new?p=' + p.id + '">دخول</a>' : '') + '</div></td></tr>';
    }).join('');
  }
  function patients() {
    const all = db().patients.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return pageHead('المرضى', all.length + ' ملف — ' + all.filter((p) => p.status === 'in').length + ' منومين دلوقتي',
      '<a class="btn btn-primary" href="#/patients/new">' + icon('plus') + ' مريض / دخول جديد</a>') +
      '<div class="toolbar"><div class="search">' + icon('search') + '<input data-live="searchPatients" placeholder="ابحث بالاسم أو الكود أو التليفون..." autocomplete="off"></div>' +
      '<div class="sp"></div><span class="tiny muted">اضغط على الاسم تفتح الملف الكامل</span></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>الاسم</th><th>السن</th><th>القسم / السرير</th><th>الطبيب</th><th>التأمين</th><th>الحالة</th><th></th></tr></thead>' +
      '<tbody id="pBody">' + patientRows(all) + '</tbody></table></div></div>';
  }

  function admissionForm(r) {
    const d = db();
    const preP = r && r.query && r.query.p ? find(d.patients, r.query.p) : null;
    const preDept = (r && r.query && r.query.dept) || '';
    const preBed = (r && r.query && r.query.bed) || '';
    const freeBeds = d.beds.filter((b) => b.status === 'free');
    return pageHead(preP ? 'دخول مريض موجود' : 'مريض ودخول جديد', 'املأ البيانات — لو اخترت قسم وسرير، المريض يتحجز على السرير فورًا',
      '<a class="btn" href="#/patients">' + icon('x') + ' رجوع</a>') +
      '<form data-form="admit" data-id="' + (preP ? preP.id : '') + '" novalidate><div class="split">' +
        '<div class="card"><div class="card-h"><h2>بيانات المريض</h2></div><div class="card-b"><div class="form-grid">' +
          field({ k: 'name', label: 'اسم المريض', req: !preP, value: preP && preP.name, ph: 'الاسم رباعي' }) +
          field({ k: 'phone', label: 'التليفون', type: 'tel', value: preP && preP.phone, ph: '01xxxxxxxxx', hint: 'اختياري' }) +
          field({ k: 'gender', label: 'الجنس', type: 'select', options: [['male', 'ذكر'], ['female', 'أنثى']], value: preP ? preP.gender : 'male' }) +
          field({ k: 'birth', label: 'تاريخ الميلاد', type: 'date', value: preP ? preP.birth : '' }) +
          field({ k: 'address', label: 'العنوان', value: preP ? preP.address : '' }) +
          field({ k: 'insuranceId', label: 'التأمين', type: 'select', options: d.insurance.map((x) => [x.id, x.name + ' — تغطية ' + x.coverage + '%']), value: preP ? preP.insuranceId : 'i0' }) +
          field({ k: 'policyNo', label: 'رقم البوليصة', value: preP ? preP.policyNo : '', hint: 'لو فيه تأمين' }) +
          field({ k: 'allergies', label: 'حساسية', value: preP ? preP.allergies : '', ph: 'لا يوجد' }) +
          field({ k: 'history', label: 'التاريخ المرضي', type: 'textarea', full: true, value: preP ? (preP.history || []).join('، ') : '', ph: 'أمراض مزمنة، عمليات سابقة...' }) +
        '</div></div></div>' +
        '<div class="grid"><div class="card"><div class="card-h"><h2>الدخول</h2></div><div class="card-b"><div class="form-grid one">' +
          field({ k: 'type', label: 'نوع الدخول', type: 'select', options: ['داخلي', 'طوارئ', 'عمليات', 'عيادة خارجية'] }) +
          field({ k: 'deptId', label: 'القسم', type: 'select', blank: 'بدون دخول (عيادة خارجية)', options: d.departments.map((x) => [x.id, x.name]), value: preDept }) +
          field({ k: 'bedId', label: 'السرير', type: 'select', blank: 'بدون سرير', options: freeBeds.map((b) => [b.id, 'سرير ' + b.no + ' — ' + dept(b.deptId).name]), value: preBed }) +
          field({ k: 'doctorId', label: 'الطبيب المعالج', type: 'select', options: d.doctors.map((x) => [x.id, x.name + ' — ' + x.specialty]), value: preP ? preP.doctorId : 'd1' }) +
          field({ k: 'diagnosis', label: 'التشخيص المبدئي', value: '', ph: 'التهاب رئوي' }) +
          field({ k: 'fee', label: 'رسوم الكشف (تضاف للفاتورة)', type: 'number', min: 0, value: 150 }) +
        '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ ودخول</button></div></div></div>' +
        '<div class="note tiny">لو السرير اتاخد من حد تاني، البرنامج بيرفض الدخول ويطلب اختيار سرير فاضي.</div></div>' +
      '</div></form>';
  }

  function patientFile(id) {
    const p = find(db().patients, id);
    if (!p) return '<div class="card"><div class="empty">المريض غير موجود. <a class="link" href="#/patients">رجوع</a></div></div>';
    const b = p.admission && p.admission.bedId ? bedOf(p.admission.bedId) : null;
    const orders = db().orders.filter((o) => o.patientId === p.id).sort((a, c) => String(c.createdAt).localeCompare(String(a.createdAt)));
    const notes = db().nursing.filter((n) => n.patientId === p.id).sort((a, c) => String(c.date).localeCompare(String(a.date)));
    const surg = db().surgeries.filter((s) => s.patientId === p.id);
    const invs = db().invoices.filter((i) => i.patientId === p.id);
    const due = sum(invs, (i) => Math.max(0, i.total - i.paid));
    const last = notes[0];
    return pageHead('ملف المريض', p.code + ' — ' + (p.status === 'in' ? 'منوم في ' + dept(p.admission.deptId).name + (b ? ' — سرير ' + b.no : '') : ((p.history || []).some((h) => String(h).indexOf('خروج') >= 0) ? 'متخرج' : 'عيادة خارجية')),
      '<a class="btn" href="#/orders/new?p=' + p.id + '">' + icon('clipboard') + ' أمر طبي</a>' +
      '<a class="btn" href="#/nursing/new?p=' + p.id + '">' + icon('activity') + ' ملاحظة تمريض</a>' +
      (p.status === 'in' ? '<button class="btn btn-danger" data-act="discharge" data-id="' + p.id + '">خروج المريض</button>' : '<a class="btn btn-primary" href="#/patients/new?p=' + p.id + '">دخول المريض</a>') +
      '<a class="btn" href="#/patients">رجوع</a>') +
      (p.allergies ? '<div class="note bad" style="margin-bottom:14px">' + icon('alert') + ' حساسية: ' + esc(p.allergies) + '</div>' : '') +
      '<div class="card" style="margin-bottom:14px"><div class="card-b"><div class="p-head">' +
        '<div class="p-ava">' + esc(C.initials(p.name)) + '</div><div><h2>' + esc(p.name) + '</h2>' +
        '<div class="p-meta"><span>السن: <b>' + age(p.birth) + '</b></span><span>' + (p.gender === 'male' ? 'ذكر' : 'أنثى') + '</span>' +
        '<span>التليفون: <b dir="ltr">' + (esc(p.phone) || 'غير مسجل') + '</b></span><span>التأمين: <b>' + esc(ins(p.insuranceId).name) + '</b></span>' +
        '<span>الطبيب: <b>' + esc(doctor(p.doctorId).name) + '</b></span>' + (p.admission ? '<span>التشخيص: <b>' + esc(p.admission.diagnosis) + '</b></span>' : '') + '</div></div></div>' +
        ((p.history || []).length ? '<div class="note" style="margin-top:12px">التاريخ المرضي: ' + esc(p.history.join(' — ')) + '</div>' : '') +
      '</div></div>' +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('clipboard', 'الأوامر الطبية', num(orders.length), orders.filter((o) => o.status === 'new').length + ' لسه مطلوبة') +
        kpi('activity', 'آخر علامات حيوية', last ? last.vitals.temp + '°' : '—', last ? 'ضغط ' + last.vitals.bp + ' — نبض ' + last.vitals.pulse : '') +
        kpi('activity', 'العمليات', num(surg.length), surg.length ? surg[0].name : 'مفيش عمليات') +
        kpi('money', 'المتبقي على المريض', money(due), due > 0 ? 'محتاج تحصيل' : 'مسدد', due > 0 ? 'warn' : '') +
      '</div>' +
      '<div class="split"><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>الأوامر الطبية</h2></div><div class="tbl-wrap"><table class="tbl">' +
          '<thead><tr><th>النوع</th><th>التفاصيل</th><th>الطبيب</th><th>الحالة</th><th></th></tr></thead><tbody>' +
          (orders.length ? orders.map((o) => '<tr><td><span class="badge b-info">' + esc(o.type) + '</span></td><td>' + esc(o.detail) + '</td><td class="tiny">' + esc(doctor(o.doctorId).name) + '</td><td>' + badge(ORD, o.status) + '</td>' +
            '<td>' + (o.status === 'new' ? '<button class="btn btn-xs" data-act="execOrder" data-id="' + o.id + '">تنفيذ</button>' : '') + '</td></tr>').join('') : emptyRow(5, 'مفيش أوامر طبية')) +
        '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h2>التمريض والعلامات الحيوية</h2></div><div class="tbl-wrap"><table class="tbl">' +
          '<thead><tr><th>التاريخ</th><th>الوردية</th><th>الملاحظة</th><th>ضغط</th><th>حرارة</th><th>نبض</th><th>سكر</th></tr></thead><tbody>' +
          (notes.length ? notes.map((n) => '<tr><td class="tiny nowrap">' + esc(dShort(n.date)) + ' ' + esc(dTime(n.date)) + '</td><td class="tiny">' + esc(n.shift) + '</td><td class="tiny">' + esc(n.note) + '</td>' +
            '<td class="tiny">' + esc(n.vitals.bp) + '</td><td class="tiny">' + esc(n.vitals.temp) + '°</td><td class="tiny">' + esc(n.vitals.pulse) + '</td><td class="tiny">' + esc(n.vitals.sugar) + '</td></tr>').join('') : emptyRow(7, 'مفيش ملاحظات تمريض')) +
        '</tbody></table></div></div>' +
      '</div>' +
      '<div class="grid">' +
        '<div class="card"><div class="card-h"><h2>الفواتير</h2></div><div class="card-b">' +
          (invs.length ? invs.map((i) => '<a href="#/invoices/' + i.id + '" class="flex-between" style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(i.no) + '</span><span>' + money(i.total) + '</span>' + badge(INV, invStatus(i)) + '</a>').join('') : '<div class="empty tiny">مفيش فواتير</div>') +
          '<a class="btn btn-sm btn-outline" href="#/invoices" style="width:100%;margin-top:8px">كل الفواتير</a></div></div>' +
        '<div class="card"><div class="card-h"><h2>العمليات</h2></div><div class="card-b">' +
          (surg.length ? surg.map((s) => '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(s.name) + '</span>' + badge(SURG, s.status) + '</div>').join('') : '<div class="empty tiny">مفيش عمليات</div>') +
        '</div></div>' +
      '</div></div>';
  }

  /* ============================================================
     الأطباء والتخصصات
     ============================================================ */
  function doctors() {
    const d = db();
    return pageHead('الأطباء والتخصصات', d.doctors.length + ' طبيب — المواعيد والرسوم',
      '<a class="btn btn-primary" href="#/doctors/new">' + icon('plus') + ' طبيب جديد</a>') +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الطبيب</th><th>التخصص</th><th>التليفون</th><th>المواعيد</th><th>رسوم الكشف</th><th>المرضى</th><th>العمليات</th><th></th></tr></thead><tbody>' +
      d.doctors.map((doc) => {
        const pts = d.patients.filter((p) => p.doctorId === doc.id).length;
        const sur = d.surgeries.filter((s) => s.doctorId === doc.id).length;
        return '<tr><td class="strong">' + esc(doc.name) + '</td><td class="tiny">' + esc(doc.specialty) + '</td><td dir="ltr" class="tiny">' + esc(doc.phone || '—') + '</td>' +
          '<td class="tiny">' + esc(doc.schedule) + '</td><td>' + moneyCell(doc.fee) + '</td><td class="num">' + pts + '</td><td class="num">' + sur + '</td>' +
          '<td><a class="btn btn-xs" href="#/doctors/' + doc.id + '">تعديل</a></td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="card" style="margin-top:14px"><div class="card-h"><h2>التخصصات المتاحة</h2></div><div class="card-b"><div class="chips">' +
      Array.from(new Set(d.doctors.map((x) => x.specialty))).map((s) => '<span class="badge b-brand">' + esc(s) + '</span>').join('') + '</div></div></div>';
  }
  function doctorForm(id) {
    const doc = id && id !== 'new' ? find(db().doctors, id) : null;
    return pageHead(doc ? 'تعديل طبيب' : 'إضافة طبيب', doc ? doc.name : 'بيانات الطبيب والمواعيد ورسوم الكشف',
      '<a class="btn" href="#/doctors">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="doctor" data-id="' + (doc ? doc.id : '') + '" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'اسم الطبيب', req: true, value: doc && doc.name, ph: 'د. أحمد فتحي' }) +
        field({ k: 'specialty', label: 'التخصص', req: true, value: doc && doc.specialty, ph: 'باطنة' }) +
        field({ k: 'phone', label: 'التليفون', type: 'tel', value: doc && doc.phone }) +
        field({ k: 'schedule', label: 'المواعيد', value: doc && doc.schedule, ph: 'السبت والثلاثاء ٥ - ٩ م' }) +
        field({ k: 'fee', label: 'رسوم الكشف', type: 'number', min: 0, value: doc ? doc.fee : 150 }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ</button><a class="btn" href="#/doctors">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     المواعيد
     ============================================================ */
  function appointments(r) {
    const day = (r.query && r.query.d) || todayStr();
    const list = db().appointments.filter((a) => a.date === day).sort((a, b) => String(a.time).localeCompare(String(b.time)));
    return pageHead('المواعيد', 'مواعيد يوم ' + dShort(day) + ' — ' + list.length + ' موعد',
      '<input type="date" value="' + esc(day) + '" data-change="apptDate" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:10px;font-weight:700">' +
      '<a class="btn btn-primary" href="#/appointments/new">' + icon('plus') + ' حجز موعد</a>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('calendar', 'إجمالي اليوم', num(list.length), 'موعد') +
        kpi('check', 'حضر', num(list.filter((a) => a.status === 'arrived' || a.status === 'done').length), 'استقبلناهم', 'info') +
        kpi('clock', 'لسه محجوز', num(list.filter((a) => a.status === 'booked').length), 'منتظر') +
        kpi('alert', 'لم يحضر', num(list.filter((a) => a.status === 'noshow').length), 'محتاج متابعة', 'warn') +
      '</div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الوقت</th><th>المريض</th><th>الطبيب</th><th>سبب الزيارة</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map((a) => '<tr><td class="strong num">' + esc(a.time) + '</td><td><a class="link" href="#/patients/' + a.patientId + '">' + esc(patient(a.patientId).name) + '</a></td>' +
        '<td class="tiny">' + esc(doctor(a.doctorId).name) + '<div class="muted">' + esc(doctor(a.doctorId).specialty) + '</div></td><td class="tiny">' + esc(a.reason) + '</td><td>' + badge(APPT, a.status) + '</td>' +
        '<td><div class="actions">' + (a.status === 'booked' ? '<button class="btn btn-xs" data-act="apptSet" data-id="' + a.id + '" data-st="arrived">حضر</button><button class="btn btn-xs btn-outline" data-act="apptSet" data-id="' + a.id + '" data-st="noshow">لم يحضر</button>' : '') +
        (a.status === 'arrived' ? '<button class="btn btn-xs btn-primary" data-act="apptSet" data-id="' + a.id + '" data-st="done">تم الكشف</button>' : '') +
        '</div></td></tr>').join('') : emptyRow(6, 'مفيش مواعيد في اليوم ده')) +
      '</tbody></table></div></div>';
  }
  function appointmentForm() {
    const d = db();
    return pageHead('حجز موعد جديد', 'اختار المريض والطبيب والتاريخ',
      '<a class="btn" href="#/appointments">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="appt" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: patOpts() }) +
        field({ k: 'doctorId', label: 'الطبيب', type: 'select', req: true, options: d.doctors.map((x) => [x.id, x.name + ' — ' + x.specialty + ' — ' + x.fee + ' ج.م']) }) +
        field({ k: 'date', label: 'التاريخ', type: 'date', req: true, value: todayStr() }) +
        field({ k: 'time', label: 'الوقت', type: 'time', req: true, value: '10:00' }) +
        field({ k: 'reason', label: 'سبب الزيارة', full: true, value: '', ph: 'كشف / متابعة / طارئ' }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الموعد</button><a class="btn" href="#/appointments">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     الأوامر الطبية
     ============================================================ */
  function orders(r) {
    const type = (r.query && r.query.t) || 'all';
    const all = db().orders.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const list = type === 'all' ? all : all.filter((o) => o.type === type);
    const types = [['all', 'الكل'], ['تحليل', 'تحاليل'], ['أشعة', 'أشعة'], ['دواء', 'أدوية'], ['إجراء', 'إجراءات']];
    return pageHead('الأوامر الطبية', all.length + ' أمر — ' + all.filter((o) => o.status === 'new').length + ' لسه مطلوب',
      '<a class="btn btn-primary" href="#/orders/new">' + icon('plus') + ' أمر طبي</a>') +
      '<div class="toolbar"><div class="seg">' + types.map((t) => '<button class="' + (type === t[0] ? 'on' : '') + '" data-act="filterOrders" data-t="' + t[0] + '">' + t[1] + '</button>').join('') + '</div></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الرقم</th><th>المريض</th><th>النوع</th><th>التفاصيل</th><th>السعر</th><th>الطبيب</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map((o) => '<tr><td class="strong">' + esc(o.no) + '</td><td><a class="link" href="#/patients/' + o.patientId + '">' + esc(patient(o.patientId).name) + '</a></td>' +
        '<td><span class="badge b-info">' + esc(o.type) + '</span></td><td class="tiny">' + esc(o.detail) + '</td><td class="num tiny">' + money(o.cost || 0) + '</td><td class="tiny">' + esc(doctor(o.doctorId).name) + '</td>' +
        '<td class="tiny nowrap">' + esc(dShort(o.createdAt)) + '</td><td>' + badge(ORD, o.status) + '</td>' +
        '<td><div class="actions">' + (o.status === 'new' ? '<button class="btn btn-xs" data-act="execOrder" data-id="' + o.id + '">تنفيذ</button>' : '') +
        (o.status === 'done' && Number(o.cost) > 0 ? '<button class="btn btn-xs btn-outline" data-act="orderBill" data-id="' + o.id + '">أضف للفاتورة</button>' : '') + '</div></td></tr>').join('') : emptyRow(9, 'مفيش أوامر طبية')) +
      '</tbody></table></div></div>';
  }
  function orderForm(r) {
    const d = db();
    const pre = r && r.query && r.query.p ? r.query.p : '';
    return pageHead('أمر طبي جديد', 'تحليل / أشعة / دواء / إجراء',
      '<a class="btn" href="#/orders">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="order" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: patOpts(), value: pre }) +
        field({ k: 'doctorId', label: 'الطبيب', type: 'select', req: true, options: d.doctors.map((x) => [x.id, x.name + ' — ' + x.specialty]) }) +
        field({ k: 'type', label: 'نوع الأمر', type: 'select', options: ['تحليل', 'أشعة', 'دواء', 'إجراء'] }) +
        field({ k: 'detail', label: 'التفاصيل', req: true, full: true, ph: 'صورة دم كاملة + CRP / أموكسيسيلين ٥٠٠ مجم ٣ مرات' }) +
        field({ k: 'cost', label: 'السعر (ج.م)', type: 'number', value: 0, ph: '0' }) +
        field({ k: 'item', label: 'بند الفاتورة', type: 'select', options: ['تحليل', 'أشعة', 'إجراء', 'كشف', 'عمليات', 'صيدلية'], value: 'تحليل' }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الأمر</button><a class="btn" href="#/orders">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     التمريض
     ============================================================ */
  function nursing(r) {
    const pid = (r.query && r.query.p) || 'all';
    const all = db().nursing.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const list = pid === 'all' ? all : all.filter((n) => n.patientId === pid);
    const inn = db().patients.filter((p) => p.status === 'in');
    return pageHead('التمريض والعلامات الحيوية', all.length + ' ملاحظة — ' + inn.length + ' مريض منوم',
      '<a class="btn btn-primary" href="#/nursing/new">' + icon('plus') + ' ملاحظة جديدة</a>') +
      '<div class="toolbar"><div class="seg"><button class="' + (pid === 'all' ? 'on' : '') + '" data-act="nurseFilter" data-p="all">كل المرضى</button>' +
      inn.map((p) => '<button class="' + (pid === p.id ? 'on' : '') + '" data-act="nurseFilter" data-p="' + p.id + '">' + esc(p.name.split(' ')[0]) + '</button>').join('') + '</div></div>' +
      (inn.length ? '' : '<div class="note" style="margin-bottom:14px">' + icon('alert') + ' مفيش مرضى منومين دلوقتي — الملاحظات بتتسجل للمرضى اللي في الأسرّة. <a class="link" href="#/patients/new">سجّل دخول مريض</a> الأول.</div>') +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>التاريخ</th><th>المريض</th><th>الوردية</th><th>الملاحظة</th><th>ضغط</th><th>حرارة</th><th>نبض</th><th>تنفس</th><th>سكر</th><th>بواسطة</th></tr></thead><tbody>' +
      (list.length ? list.map((n) => '<tr><td class="tiny nowrap">' + esc(dShort(n.date)) + '<div class="muted">' + esc(dTime(n.date)) + '</div></td>' +
        '<td><a class="link tiny" href="#/patients/' + n.patientId + '">' + esc(patient(n.patientId).name) + '</a></td><td class="tiny">' + esc(n.shift) + '</td>' +
        '<td class="tiny">' + esc(n.note) + '</td><td class="num tiny">' + esc(n.vitals.bp) + '</td><td class="num tiny">' + esc(n.vitals.temp) + '°</td>' +
        '<td class="num tiny">' + esc(n.vitals.pulse) + '</td><td class="num tiny">' + esc(n.vitals.resp) + '</td><td class="num tiny">' + esc(n.vitals.sugar) + '</td><td class="tiny">' + esc(n.by) + '</td></tr>').join('') : emptyRow(10, 'مفيش ملاحظات')) +
      '</tbody></table></div></div>';
  }
  function nursingForm(r) {
    const inn = db().patients.filter((p) => p.status === 'in');
    const pre = r && r.query && r.query.p ? r.query.p : '';
    if (!inn.length) {
      return pageHead('ملاحظة تمريض جديدة', 'سجّل العلامات الحيوية والملاحظة',
        '<a class="btn" href="#/nursing">' + icon('x') + ' رجوع</a>') +
        '<div class="card"><div class="card-b"><div class="empty">' + icon('users') +
        '<div>مفيش مرضى منومين دلوقتي — التمريض بيسجّل للمرضى اللي في الأسرّة.</div>' +
        '<div class="tiny muted" style="margin-top:6px">سجّل دخول مريض وحدد له سرير، وبعدها تقدر تسجل الملاحظات والعلامات الحيوية.</div>' +
        '<div style="margin-top:14px"><a class="btn btn-primary" href="#/patients/new">' + icon('plus') + ' دخول مريض</a></div></div></div></div>';
    }
    return pageHead('ملاحظة تمريض جديدة', 'سجّل العلامات الحيوية والملاحظة',
      '<a class="btn" href="#/nursing">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="nursing" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: inn.map((p) => [p.id, p.name + ' — ' + p.code]), value: pre }) +
        field({ k: 'shift', label: 'الوردية', type: 'select', options: ['صباحي', 'مسائي', 'ليلي'] }) +
        field({ k: 'bp', label: 'ضغط الدم', value: '120/80', ph: '120/80' }) +
        field({ k: 'temp', label: 'الحرارة', type: 'number', value: 37, ph: '37' }) +
        field({ k: 'pulse', label: 'النبض', type: 'number', value: 80 }) +
        field({ k: 'resp', label: 'التنفس', type: 'number', value: 18 }) +
        field({ k: 'sugar', label: 'السكر', type: 'number', value: 110 }) +
        field({ k: 'note', label: 'الملاحظة', type: 'textarea', req: true, full: true, ph: 'حالة المريض، أدوية اتاخدت، أي تغيير...' }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الملاحظة</button><a class="btn" href="#/nursing">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     العمليات
     ============================================================ */
  function surgeries() {
    const all = db().surgeries.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return pageHead('غرف العمليات', all.length + ' عملية — ' + all.filter((s) => s.status === 'scheduled').length + ' مجدولة',
      '<a class="btn btn-primary" href="#/surgeries/new">' + icon('plus') + ' عملية جديدة</a>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('activity', 'مجدولة', num(all.filter((s) => s.status === 'scheduled').length), 'قادمة') +
        kpi('clock', 'جارية الآن', num(all.filter((s) => s.status === 'running').length), 'جوه الغرفة', 'warn') +
        kpi('check', 'خلصت', num(all.filter((s) => s.status === 'done' || s.status === 'billed').length), 'تمت') +
        kpi('money', 'قيمة العمليات', money(sum(all.filter((s) => s.status !== 'canceled'), (s) => s.cost)), 'إجمالي') +
      '</div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>العملية</th><th>المريض</th><th>الطبيب</th><th>الغرفة</th><th>التاريخ</th><th>الفريق</th><th>التكلفة</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      (all.length ? all.map((s) => '<tr><td class="strong">' + esc(s.name) + '</td><td><a class="link" href="#/patients/' + s.patientId + '">' + esc(patient(s.patientId).name) + '</a></td>' +
        '<td class="tiny">' + esc(doctor(s.doctorId).name) + '</td><td class="tiny">' + esc(s.room) + '</td><td class="tiny nowrap">' + esc(dShort(s.date)) + ' ' + esc(dTime(s.date)) + '</td>' +
        '<td class="tiny muted">' + esc(s.team) + '</td><td>' + moneyCell(s.cost) + '</td><td>' + badge(SURG, s.status) + '</td>' +
        '<td><div class="actions">' + (s.status === 'scheduled' ? '<button class="btn btn-xs" data-act="surgSet" data-id="' + s.id + '" data-st="running">بدء</button>' : '') +
        (s.status === 'running' ? '<button class="btn btn-xs btn-primary" data-act="surgSet" data-id="' + s.id + '" data-st="done">انتهت</button>' : '') +
        (s.status === 'done' ? '<button class="btn btn-xs btn-outline" data-act="surgBill" data-id="' + s.id + '">أضف للفاتورة</button>' : '') + '</div></td></tr>').join('') : emptyRow(9, 'مفيش عمليات')) +
      '</tbody></table></div></div>';
  }
  function surgeryForm() {
    const d = db();
    return pageHead('عملية جديدة', 'حجز غرفة عمليات وفريق',
      '<a class="btn" href="#/surgeries">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="surgery" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: patOpts() }) +
        field({ k: 'doctorId', label: 'الطبيب الجراح', type: 'select', req: true, options: d.doctors.map((x) => [x.id, x.name + ' — ' + x.specialty]) }) +
        field({ k: 'name', label: 'اسم العملية', req: true, ph: 'استئصال زائدة' }) +
        field({ k: 'room', label: 'غرفة العمليات', type: 'select', options: ['غرفة ١', 'غرفة ٢', 'غرفة ٣'] }) +
        field({ k: 'date', label: 'التاريخ', type: 'date', value: todayStr() }) +
        field({ k: 'time', label: 'الوقت', type: 'time', value: '09:00' }) +
        field({ k: 'cost', label: 'التكلفة', type: 'number', min: 0, value: 8000 }) +
        field({ k: 'team', label: 'الفريق', value: 'د. التخدير + ٢ تمريض عمليات' }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ العملية</button><a class="btn" href="#/surgeries">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     الصيدلية والمخزن
     ============================================================ */
  function pharmacy() {
    const d = db();
    const low = d.pharmacy.filter((m) => m.qty <= m.min);
    const value = sum(d.pharmacy, (m) => m.qty * m.price);
    return pageHead('الصيدلية والمخزن', d.pharmacy.length + ' صنف — قيمة المخزون ' + money(value),
      '<a class="btn btn-primary" href="#/pharmacy/new">' + icon('plus') + ' صنف جديد</a>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('pill', 'أصناف', num(d.pharmacy.length), 'في المخزن') +
        kpi('alert', 'نواقص', num(low.length), 'تحت حد الطلب', low.length ? 'bad' : '') +
        kpi('box', 'إجمالي الكميات', num(sum(d.pharmacy, (m) => m.qty)), 'وحدة') +
        kpi('money', 'قيمة المخزون', money(value), 'بسعر البيع') +
      '</div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكود</th><th>الصنف</th><th>الشكل</th><th>السعر</th><th>الكمية</th><th>حد الطلب</th><th>الصلاحية</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      d.pharmacy.map((m) => '<tr><td class="tiny">' + esc(m.code) + '</td><td class="strong">' + esc(m.name) + '</td><td class="tiny">' + esc(m.form) + '</td>' +
        '<td>' + moneyCell(m.price) + '</td><td class="num ' + (m.qty <= m.min ? 'hl-high' : '') + '">' + m.qty + '</td><td class="num tiny">' + m.min + '</td>' +
        '<td class="tiny" dir="ltr">' + esc(m.expiry) + '</td><td>' + (m.qty <= 0 ? '<span class="badge b-bad">خلص</span>' : m.qty <= m.min ? '<span class="badge b-warn">محتاج طلب</span>' : '<span class="badge b-ok">متاح</span>') + '</td>' +
        '<td><div class="actions"><button class="btn btn-xs" data-act="dispense" data-id="' + m.id + '">صرف</button><a class="btn btn-xs btn-outline" href="#/pharmacy/' + m.id + '">تعديل</a></div></td></tr>').join('') +
      '</tbody></table></div></div>';
  }
  function pharmacyForm(id) {
    const m = id && id !== 'new' ? find(db().pharmacy, id) : null;
    return pageHead(m ? 'تعديل صنف' : 'صنف جديد', m ? m.name : 'بيانات الصنف والكمية وحد الطلب',
      '<a class="btn" href="#/pharmacy">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="pharmacy" data-id="' + (m ? m.id : '') + '" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'اسم الصنف', req: true, value: m && m.name }) +
        field({ k: 'form', label: 'الشكل', value: m && m.form, ph: 'أقراص / فيال / أمبول' }) +
        field({ k: 'price', label: 'سعر البيع', type: 'number', min: 0, value: m ? m.price : '' }) +
        field({ k: 'qty', label: 'الكمية', type: 'number', min: 0, value: m ? m.qty : 0 }) +
        field({ k: 'min', label: 'حد إعادة الطلب', type: 'number', min: 0, value: m ? m.min : 10 }) +
        field({ k: 'expiry', label: 'تاريخ الصلاحية', type: 'month', value: m && m.expiry }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الصنف</button><a class="btn" href="#/pharmacy">إلغاء</a></div></div></form></div>';
  }

  /* ============================================================
     الفواتير
     ============================================================ */
  function invoices() {
    const d = db();
    const billed = sum(d.invoices.filter((i) => i.status !== 'canceled'), (i) => i.subtotal);
    const insShare = sum(d.invoices.filter((i) => i.status !== 'canceled'), (i) => i.insuranceShare);
    const paid = sum(d.invoices, (i) => i.paid);
    const due = sum(d.invoices.filter((i) => i.status !== 'canceled'), (i) => Math.max(0, i.total - i.paid));
    return pageHead('الفواتير', d.invoices.length + ' فاتورة — إجمالي المفوتر ' + money(billed),
      '<a class="btn btn-primary" href="#/invoices/new">' + icon('plus') + ' فاتورة جديدة</a>') +
      '<div class="grid g5" style="margin-bottom:14px">' +
        kpi('invoice', 'عدد الفواتير', num(d.invoices.length), 'فاتورة') +
        kpi('money', 'إجمالي المفوتر', money(billed), 'قبل التأمين') +
        kpi('shield', 'حصة التأمين', money(insShare), 'على شركات التأمين', 'info') +
        kpi('check', 'المحصّل', money(paid), 'من المرضى') +
        kpi('alert', 'المتأخرات', money(due), due > 0 ? 'محتاجة تحصيل' : 'مفيش متأخرات', due > 0 ? 'warn' : '') +
      '</div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>الفاتورة</th><th>المريض</th><th>التأمين</th><th>الإجمالي</th><th>حصة التأمين</th><th>حصة المريض</th><th>المدفوع</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      d.invoices.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).map((i) => '<tr><td class="strong">' + esc(i.no) + '</td>' +
        '<td><a class="link" href="#/patients/' + i.patientId + '">' + esc(patient(i.patientId).name) + '</a><div class="muted tiny">' + esc(dShort(i.createdAt)) + '</div></td>' +
        '<td class="tiny">' + esc(ins(i.insuranceId).name) + '</td><td>' + moneyCell(i.subtotal) + '</td><td>' + moneyCell(i.insuranceShare) + '</td>' +
        '<td>' + moneyCell(i.total) + '</td><td>' + moneyCell(i.paid) + '</td><td>' + badge(INV, invStatus(i)) + '</td>' +
        '<td><a class="btn btn-xs" href="#/invoices/' + i.id + '">فتح</a></td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  function invoicePage(id) {
    const inv = find(db().invoices, id);
    if (!inv) return '<div class="card"><div class="empty">الفاتورة غير موجودة</div></div>';
    const p = patient(inv.patientId);
    const s = db().settings;
    const due = Math.max(0, inv.total - inv.paid);
    const sections = {};
    inv.items.forEach((it) => { sections[it.type] = (sections[it.type] || 0) + it.price * it.qty; });
    return '<div class="page-head no-print"><div><h1>فاتورة ' + esc(inv.no) + '</h1><div class="sub">' + esc(p.name) + ' — ' + esc(dFull(inv.createdAt)) + '</div></div><div class="sp"></div>' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button><a class="btn" href="#/invoices">رجوع</a></div>' +
      (inv.status === 'canceled' ? '<div class="note bad no-print" style="margin-bottom:14px">الفاتورة ملغية.</div>' : '') +
      '<div class="split"><div class="sheet">' +
        '<div class="sheet-head"><div class="sheet-logo">' + esc(s.logoText || 'ن') + '</div><div style="flex:1"><div class="sheet-title">' + esc(s.hospName) + '</div>' +
          '<div class="sheet-sub">' + esc(s.address) + '</div><div class="sheet-sub" dir="ltr">' + esc(s.phone) + '</div></div>' +
          '<div style="text-align:left"><div class="sheet-title" style="font-size:14px">فاتورة علاج</div><div class="sheet-sub">' + esc(inv.no) + '</div><div class="sheet-sub">' + esc(dShort(inv.createdAt)) + '</div></div></div>' +
        '<div class="sheet-meta"><div>المريض: <b>' + esc(p.name) + '</b></div><div>الكود: <b>' + esc(p.code) + '</b></div><div>التأمين: <b>' + esc(ins(inv.insuranceId).name) + '</b></div>' +
          '<div>التغطية: <b>' + ins(inv.insuranceId).coverage + '%</b></div><div>البوليصة: <b>' + esc(p.policyNo || '—') + '</b></div><div>القسم: <b>' + esc(p.admission ? dept(p.admission.deptId).name : 'عيادة خارجية') + '</b></div></div>' +
        '<table><thead><tr><th>القسم</th><th>البند</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>' +
        inv.items.map((it) => '<tr><td>' + esc(it.type) + '</td><td>' + esc(it.name) + '</td><td>' + it.qty + '</td><td>' + money(it.price) + '</td><td>' + money(it.price * it.qty) + '</td></tr>').join('') +
        '</tbody><tfoot>' +
        '<tr><td colspan="4" style="text-align:left;font-weight:700">الإجمالي</td><td style="font-weight:800">' + money(inv.subtotal) + '</td></tr>' +
        '<tr><td colspan="4" style="text-align:left;font-weight:700">حصة التأمين (' + ins(inv.insuranceId).coverage + '%)</td><td>' + money(inv.insuranceShare) + '</td></tr>' +
        '<tr><td colspan="4" style="text-align:left;font-weight:800">حصة المريض</td><td style="font-weight:800">' + money(inv.total) + '</td></tr>' +
        '<tr><td colspan="4" style="text-align:left;font-weight:700">المدفوع</td><td>' + money(inv.paid) + '</td></tr>' +
        '<tr><td colspan="4" style="text-align:left;font-weight:700">المتبقي</td><td>' + money(due) + '</td></tr></tfoot></table>' +
        '<div class="watermark">' + esc(s.hospName) + ' — إعداد وبرمجة هاني بكر — 01008219417</div>' +
      '</div>' +
      '<div class="grid no-print">' +
        '<div class="card"><div class="card-h"><h2>تحصيل دفعة</h2></div><div class="card-b">' +
          (due > 0 && inv.status !== 'canceled' ? '<form data-form="pay" data-id="' + inv.id + '" novalidate><div class="form-grid one">' +
            field({ k: 'amount', label: 'المبلغ', type: 'number', req: true, min: 0, value: due, hint: 'المتبقي: ' + money(due) }) +
            field({ k: 'method', label: 'طريقة الدفع', type: 'select', options: METHODS }) +
            '</div><button class="btn btn-primary" type="submit" style="width:100%;margin-top:12px">' + icon('money') + ' تسجيل الدفع</button></form>'
            : '<div class="note">' + (inv.status === 'canceled' ? 'الفاتورة ملغية.' : 'الفاتورة مدفوعة بالكامل.') + '</div>') +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>تفصيل الأقسام</h2></div><div class="card-b">' +
          Object.keys(sections).map((k) => '<div class="flex-between" style="padding:6px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(k) + '</span><span>' + money(sections[k]) + '</span></div>').join('') +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>سجل المدفوعات</h2></div><div class="card-b">' +
          ((inv.payments || []).length ? inv.payments.map((x) => '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:600"><span>' + esc(dShort(x.at)) + ' — ' + esc(x.method) + '</span><span class="num">' + money(x.amount) + '</span></div>').join('') : '<div class="empty tiny">مفيش مدفوعات</div>') +
          '<div class="flex-between" style="margin-top:10px;font-weight:800"><span>إجمالي المدفوع</span><span>' + money(inv.paid) + '</span></div></div></div>' +
      '</div></div>';
  }

  function invoiceForm() {
    const d = db();
    return pageHead('فاتورة جديدة', 'اختار المريض وأضف البنود — التأمين بيتحسب أوتوماتيك',
      '<a class="btn" href="#/invoices">' + icon('x') + ' رجوع</a>') +
      '<form id="invForm" data-form="invoice" data-live="invCalc" novalidate><div class="split">' +
        '<div class="grid"><div class="card"><div class="card-h"><h2>بيانات الفاتورة</h2></div><div class="card-b"><div class="form-grid">' +
          field({ k: 'patientId', label: 'المريض', type: 'select', req: true, blank: '— اختار المريض —', options: db().patients.filter((p) => p.status !== 'out').map((p) => [p.id, p.name + ' — ' + p.code + ' — ' + ins(p.insuranceId).name + (p.status === 'in' ? ' (منوم)' : '')]) }) +
          field({ k: 'discount', label: 'خصم', type: 'number', min: 0, value: 0 }) +
        '</div></div></div>' +
        '<div class="card"><div class="card-h"><h2>بنود الفاتورة</h2><div class="sp"></div><button type="button" class="btn btn-sm btn-outline" data-act="addItem">' + icon('plus') + ' إضافة بند</button></div>' +
          '<div class="card-b"><div id="itemRows">' + itemRow({}, 0) + itemRow({}, 1) + '</div>' +
          '<div class="tiny muted">التأمين: ٨٠٪ مصر للتأمين، ٧٠٪ ميتلايف، ٩٠٪ أكسا، والنقدي ٠٪. الحساب بيتظبط على حسب تأمين المريض.</div></div></div>' +
        '</div>' +
        '<div class="card"><div class="card-h"><h2>الإجمالي</h2></div><div class="card-b">' +
          '<div class="flex-between" style="font-size:13px;font-weight:700"><span>الإجمالي</span><span id="iSub">0</span></div>' +
          '<div class="flex-between" style="font-size:13px;font-weight:700;margin-top:6px"><span>حصة التأمين</span><span id="iIns">0</span></div>' +
          '<div class="flex-between" style="font-size:13px;font-weight:700;margin-top:6px"><span>الخصم</span><span id="iDisc">0</span></div>' +
          '<div class="flex-between" style="font-size:15px;font-weight:800;margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1"><span>حصة المريض</span><span id="iPat">0</span></div>' +
          '<div class="form-grid one" style="margin-top:12px">' + field({ k: 'paid', label: 'المدفوع الآن', type: 'number', min: 0, value: 0 }) +
          field({ k: 'method', label: 'طريقة الدفع', type: 'select', options: METHODS }) + '</div>' +
          '<button class="btn btn-primary" type="submit" style="width:100%;margin-top:12px">' + icon('check') + ' حفظ الفاتورة</button></div></div>' +
      '</div></form>';
  }
  function itemRow(it, i) {
    const x = it || {};
    return '<div class="grid" data-item-row style="grid-template-columns:1fr 1.4fr .6fr .8fr 34px;gap:6px;margin-bottom:8px;align-items:end">' +
      '<div class="field"><label>القسم</label><select name="it_type_' + i + '">' + ['كشف', 'إقامة', 'عمليات', 'صيدلية', 'تحليل', 'أشعة'].map((s) => '<option' + (x.type === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>البند</label><input name="it_name_' + i + '" value="' + esc(x.name || '') + '" placeholder="كشف باطنة"></div>' +
      '<div class="field"><label>الكمية</label><input name="it_qty_' + i + '" type="number" min="1" value="' + (x.qty || 1) + '"></div>' +
      '<div class="field"><label>السعر</label><input name="it_price_' + i + '" type="number" min="0" value="' + (x.price || 0) + '"></div>' +
      '<button type="button" class="btn btn-sm btn-danger" data-act="delItem">' + icon('trash') + '</button></div>';
  }

  /* ============================================================
     التأمين
     ============================================================ */
  function insurance() {
    const d = db();
    return pageHead('شركات التأمين', 'التغطية وحصة كل شركة',
      '<button class="btn btn-primary" data-act="insForm" data-id="">' + icon('plus') + ' شركة جديدة</button>') +
      '<div class="grid g2" style="margin-bottom:14px">' +
      d.insurance.map((x) => {
        const invs = d.invoices.filter((i) => i.insuranceId === x.id && i.status !== 'canceled');
        const total = sum(invs, (i) => i.subtotal);
        const share = sum(invs, (i) => i.insuranceShare);
        const pts = d.patients.filter((p) => p.insuranceId === x.id).length;
        return '<div class="card"><div class="card-b"><div class="flex-between"><div><div class="strong" style="font-size:14px">' + esc(x.name) + '</div>' +
          '<div class="tiny muted">تغطية ' + x.coverage + '% — ' + pts + ' مريض' + (x.phone ? ' — ' + esc(x.phone) : '') + '</div></div><span class="badge b-brand">' + x.coverage + '%</span></div>' +
          '<div class="hr"></div><div class="flex-between tiny" style="font-weight:700"><span>إجمالي الفواتير</span><span>' + money(total) + '</span></div>' +
          '<div class="flex-between tiny" style="font-weight:700;margin-top:4px"><span>حصة الشركة</span><span>' + money(share) + '</span></div>' +
          (x.policyNo ? '<div class="flex-between tiny muted" style="margin-top:4px"><span>رقم البوليصة</span><span dir="ltr">' + esc(x.policyNo) + '</span></div>' : '') +
          '<div style="margin-top:10px;display:flex;gap:6px"><button class="btn btn-xs btn-outline" data-act="insForm" data-id="' + x.id + '">' + icon('edit') + ' تعديل</button>' +
          (x.id !== 'i0' ? '<button class="btn btn-xs btn-danger" data-act="insDel" data-id="' + x.id + '">حذف</button>' : '') + '</div></div></div>';
      }).join('') + '</div>' +
      '<div class="card"><div class="card-h"><h2>مرضى التأمين</h2></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>المريض</th><th>الشركة</th><th>البوليصة</th><th>الحالة</th></tr></thead><tbody>' +
      d.patients.filter((p) => p.insuranceId !== 'i0').map((p) => '<tr><td><a class="link" href="#/patients/' + p.id + '">' + esc(p.name) + '</a></td><td class="tiny">' + esc(ins(p.insuranceId).name) + '</td><td class="tiny" dir="ltr">' + esc(p.policyNo || '—') + '</td><td>' + (p.status === 'in' ? '<span class="badge b-bad">منوم</span>' : '<span class="badge b-ok">خارجي</span>') + '</td></tr>').join('') +
      '</tbody></table></div></div>';
  }

  /* ============================================================
     التقارير
     ============================================================ */
  function financeReport(r) {
    const m = (r.query && r.query.m) || monthStr();
    const invs = db().invoices.filter((i) => dkey(i.createdAt).slice(0, 7) === m && i.status !== 'canceled');
    const billed = sum(invs, (i) => i.subtotal);
    const insShare = sum(invs, (i) => i.insuranceShare);
    const patShare = sum(invs, (i) => i.total);
    const paid = sum(invs, (i) => i.paid);
    const due = sum(invs, (i) => Math.max(0, i.total - i.paid));
    const [yy, mm] = m.split('-').map(Number);
    const dim = new Date(yy, mm, 0).getDate();
    const rows = [];
    for (let dd = 1; dd <= dim; dd++) {
      const key = m + '-' + pad(dd);
      rows.push({ label: String(dd), value: sum(db().invoices, (i) => sum((i.payments || []).filter((p) => dkey(p.at) === key), (p) => p.amount)) });
    }
    const bySection = {};
    invs.forEach((i) => i.items.forEach((it) => { bySection[it.type] = (bySection[it.type] || 0) + it.price * it.qty; }));
    return pageHead('التقرير المالي', 'شهر ' + mm + ' / ' + yy,
      '<input type="month" value="' + esc(m) + '" data-change="finMonth" style="padding:8px 11px;border:1px solid #cbd5e1;border-radius:10px;font-weight:700">' +
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button>') +
      '<div class="grid g5" style="margin-bottom:14px">' +
        kpi('invoice', 'إجمالي المفوتر', money(billed), invs.length + ' فاتورة') +
        kpi('shield', 'حصة التأمين', money(insShare), 'مستحقة للشركات', 'info') +
        kpi('user', 'حصة المرضى', money(patShare), 'بعد التأمين') +
        kpi('check', 'المحصّل', money(paid), 'من المرضى') +
        kpi('alert', 'المتأخرات', money(due), 'محتاجة تحصيل', 'warn') +
      '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>التحصيل اليومي</h2></div><div class="card-b">' + C.barChart(rows, { fmt: (v) => money(v) }) + '</div></div>' +
      '<div class="split"><div class="card"><div class="card-h"><h2>الإيراد حسب القسم</h2></div><div class="card-b">' +
        Object.keys(bySection).sort((a, b) => bySection[b] - bySection[a]).map((k) => '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(k) + '</span><span>' + money(bySection[k]) + '</span></div>').join('') +
        '</div></div>' +
        '<div class="card"><div class="card-h"><h2>ملخص التأمين</h2></div><div class="card-b">' +
        db().insurance.map((x) => { const list = invs.filter((i) => i.insuranceId === x.id); return '<div class="flex-between" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700"><span>' + esc(x.name) + '</span><span>' + money(sum(list, (i) => i.insuranceShare)) + '</span></div>'; }).join('') +
        '</div></div></div>';
  }

  function occupancyReport() {
    const d = db();
    const total = d.beds.length;
    const inCount = d.patients.filter((p) => p.status === 'in').length;
    const avgStay = inCount ? Math.round(sum(d.patients.filter((p) => p.status === 'in'), (p) => Math.max(1, C.daysBetween(p.admission.date, new Date()))) / inCount) : 0;
    const rows = d.departments.map((dp) => {
      const beds = d.beds.filter((b) => b.deptId === dp.id);
      const o = beds.filter((b) => b.status === 'occ').length;
      const f = beds.filter((b) => b.status === 'free').length;
      const cl = beds.filter((b) => b.status === 'clean').length;
      return '<tr><td class="strong">' + esc(dp.name) + '</td><td class="num">' + beds.length + '</td><td class="num">' + o + '</td><td class="num">' + f + '</td><td class="num">' + cl + '</td>' +
        '<td class="num">' + Math.round(o / beds.length * 100) + '%</td><td><div class="progress" style="width:110px"><i style="width:' + Math.round(o / beds.length * 100) + '%"></i></div></td></tr>';
    }).join('');
    return pageHead('تقرير الإشغال', 'حالة الأسرّة ومتوسط الإقامة',
      '<button class="btn btn-primary" data-act="print">' + icon('print') + ' طباعة</button>') +
      '<div class="grid g4" style="margin-bottom:14px">' +
        kpi('bed', 'نسبة الإشغال', Math.round(occ() / total * 100) + '%', occ() + ' من ' + total, 'warn') +
        kpi('users', 'مرضى منومين', num(inCount), 'داخل المستشفى') +
        kpi('clock', 'متوسط الإقامة', avgStay + ' يوم', 'للمرضى الحاليين') +
        kpi('check', 'أسرّة متاحة', num(d.beds.filter((b) => b.status === 'free').length), 'جاهزة') +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>تفصيل الأقسام</h2></div><div class="tbl-wrap"><table class="tbl">' +
      '<thead><tr><th>القسم</th><th>الأسرّة</th><th>مشغول</th><th>فاضي</th><th>تحت التنظيف</th><th>نسبة الإشغال</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  /* ============================================================
     المستخدمون والإعدادات
     ============================================================ */
  function users() {
    const d = db();
    const matrix = [['لوحة التحكم', 'admin', 'doctor', 'nurse', 'pharmacy', 'accountant', 'reception'], ['المرضى', 'admin', 'doctor', 'nurse', '', 'accountant', 'reception'],
      ['الأسرّة', 'admin', 'doctor', 'nurse', '', '', 'reception'], ['المواعيد', 'admin', 'doctor', '', '', '', 'reception'],
      ['الأوامر الطبية', 'admin', 'doctor', 'nurse', '', '', ''], ['التمريض', 'admin', 'doctor', 'nurse', '', '', ''],
      ['العمليات', 'admin', 'doctor', 'nurse', '', '', ''], ['الصيدلية', 'admin', '', '', 'pharmacy', '', ''],
      ['الفواتير', 'admin', '', '', '', 'accountant', 'reception'], ['التقارير', 'admin', '', '', '', 'accountant', ''],
      ['المستخدمون', 'admin', '', '', '', '', ''], ['الإعدادات', 'admin', '', '', '', '', '']];
    const cols = ['admin', 'doctor', 'nurse', 'pharmacy', 'accountant', 'reception'];
    return pageHead('المستخدمون والصلاحيات', 'كل دور بيشوف الشاشات المسموح له بيها',
      '<a class="btn btn-primary" href="#/users/new">' + icon('plus') + ' مستخدم جديد</a>') +
      '<div class="split"><div class="card"><div class="card-h"><h2>المستخدمون</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الاسم</th><th>الدور</th><th>التليفون</th><th>الحالة</th><th>دخول</th></tr></thead><tbody>' +
        d.users.map((u) => '<tr><td class="strong">' + esc(u.name) + (u.id === d.settings.currentUserId ? ' <span class="badge b-brand">الحالي</span>' : '') + '</td>' +
          '<td><select data-change="role" data-id="' + u.id + '" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:8px;font-weight:700;font-size:12px">' +
          Object.keys(ROLES).map((k) => '<option value="' + k + '"' + (u.role === k ? ' selected' : '') + '>' + ROLES[k] + '</option>').join('') + '</select></td>' +
          '<td dir="ltr" class="tiny">' + esc(u.phone || '—') + '</td><td>' + (u.active ? '<span class="badge b-ok">نشط</span>' : '<span class="badge b-mut">موقوف</span>') + '</td>' +
          '<td><div class="actions"><button class="btn btn-xs" data-act="loginAs" data-id="' + u.id + '">ادخل بيه</button>' +
          '<button class="btn btn-xs btn-outline" data-act="toggleUser" data-id="' + u.id + '">' + (u.active ? 'إيقاف' : 'تنشيط') + '</button></div></td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h2>صلاحيات كل دور</h2></div><div class="tbl-wrap"><table class="tbl">' +
        '<thead><tr><th>الشاشة</th>' + cols.map((c) => '<th class="tiny">' + ROLES[c].split(' ')[0] + '</th>').join('') + '</tr></thead><tbody>' +
        matrix.map((m) => '<tr><td class="strong tiny">' + esc(m[0]) + '</td>' + m.slice(1).map((c) => '<td class="center">' + (c ? '<span style="color:#15803d;font-weight:800">✓</span>' : '<span style="color:#cbd5e1">—</span>') + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div></div></div>';
  }
  function userForm() {
    return pageHead('مستخدم جديد', 'حدد الاسم والدور', '<a class="btn" href="#/users">' + icon('x') + ' رجوع</a>') +
      '<div class="card"><form data-form="user" novalidate><div class="card-b"><div class="form-grid">' +
        field({ k: 'name', label: 'الاسم', req: true }) + field({ k: 'phone', label: 'التليفون', type: 'tel' }) +
        field({ k: 'role', label: 'الدور', type: 'select', options: Object.keys(ROLES).map((k) => [k, ROLES[k]]) }) +
      '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' إضافة</button><a class="btn" href="#/users">إلغاء</a></div></div></form></div>';
  }

  function settings() {
    const s = db().settings;
    const st = window.License.state();
    return pageHead('الإعدادات', 'بيانات المستشفى والنسخ الاحتياطي والتثبيت',
      '<a class="btn btn-outline" href="#/license">' + icon('key') + ' الترخيص والباقات</a>') +
      '<div class="split"><div class="grid">' +
      '<div class="card"><div class="card-h"><h2>بيانات التجربة</h2></div><div class="card-b" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:220px" class="small muted">لو البرنامج فيه بيانات وهمية من التجربة، امسحها كلها بضغطة واحدة وابدأ ببياناتك الحقيقية. بيانات المستشفى والإعدادات بيفضلوا زي ما هما.</div>' +
        '<button class="btn btn-danger" type="button" onclick="WIPE_DEMO(\'هيتم مسح كل البيانات الوهمية نهائي. بيانات المستشفى والإعدادات بيفضلوا زي ما هما. متأكد؟\')">🗑 حذف البيانات الوهمية</button></div></div>' +
        '<div class="card"><div class="card-h"><h2>بيانات المستشفى</h2></div><div class="card-b"><form data-form="settings" novalidate><div class="form-grid">' +
          field({ k: 'hospName', label: 'اسم المستشفى', req: true, value: s.hospName }) +
          field({ k: 'phone', label: 'تليفون المستشفى', value: s.phone }) +
          field({ k: 'address', label: 'العنوان', value: s.address, full: true }) +
          field({ k: 'logoText', label: 'حرف الشعار', value: s.logoText }) +
          field({ k: 'currency', label: 'العملة', value: s.currency }) +
          field({ k: 'currentUserId', label: 'المستخدم الحالي', type: 'select', options: db().users.map((u) => [u.id, u.name + ' — ' + ROLES[u.role]]), value: s.currentUserId }) +
        '</div><div class="form-actions"><button class="btn btn-primary" type="submit">' + icon('check') + ' حفظ الإعدادات</button></div></form></div></div>' +
        '<div class="card"><div class="card-h"><h2>النسخ الاحتياطي والاسترجاع</h2></div><div class="card-b">' +
          '<div class="note" style="margin-bottom:12px">البيانات محفوظة على الجهاز. اعمل نسخة احتياطية كل فترة.</div>' +
          '<div class="flex" style="flex-wrap:wrap"><button class="btn btn-primary" data-act="backup">' + icon('download') + ' تنزيل نسخة احتياطية</button>' +
          '<label class="btn btn-outline" style="cursor:pointer">' + icon('upload') + ' استرجاع من ملف<input type="file" accept=".json,application/json" data-change="restore" style="display:none"></label></div>' +
          '<div class="hr"></div><div class="flex-between"><div><div class="strong" style="font-size:13px">إعادة ضبط البيانات التجريبية</div><div class="tiny muted">يمسح كل حاجة ويرجّع بيانات الديمو</div></div>' +
          '<button class="btn btn-danger btn-sm" data-act="resetDemo">إعادة الضبط</button></div></div></div>' +
      '</div><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>التثبيت على الكمبيوتر والموبايل</h2></div><div class="card-b">' +
          '<div class="tiny" style="line-height:2;font-weight:600">التطبيق بيشتغل أوفلاين بعد أول فتح:<br>• الكمبيوتر: Chrome أو Edge ← أيقونة التثبيت في شريط العنوان ← «تثبيت».<br>• الموبايل: قائمة المتصفح ← «إضافة إلى الشاشة الرئيسية».</div>' +
          '<button class="btn btn-primary" data-act="install" style="width:100%;margin-top:12px">' + icon('install') + ' تثبيت التطبيق</button></div></div>' +
        '<div class="card"><div class="card-h"><h2>الترخيص</h2><div class="sp"></div>' + (st.mode === 'active' ? '<span class="badge b-ok">' + esc(window.License.planLabel()) + '</span>' : '<span class="badge b-warn">تجربة</span>') + '</div><div class="card-b">' +
          '<div class="tiny" style="line-height:2.1;font-weight:600">' + (st.mode === 'active' ? 'مفعّل — ينتهي: <b>' + esc(window.License.expLabel()) + '</b>' : 'فاضل <b>' + window.License.trialDaysLeft() + ' يوم</b> في النسخة التجريبية.') + '</div>' +
          '<a class="btn btn-outline" href="#/license" style="width:100%;margin-top:10px">' + icon('key') + ' إدارة الترخيص</a></div></div>' +
        '<div class="card"><div class="card-h"><h2>عن البرنامج</h2></div><div class="card-b tiny" style="line-height:2.1">' +
          '<div><b>البرنامج:</b> نظام المستشفيات</div><div><b>الإصدار:</b> ' + esc(window.APP.version) + '</div><div><b>إعداد وبرمجة:</b> هاني بكر</div>' +
          '<div><b>للتفعيل والدعم:</b> <span dir="ltr">01008219417</span></div>' +
          '<a class="btn btn-sm btn-outline" href="https://wa.me/201008219417" target="_blank" rel="noopener" style="margin-top:8px">' + wa(16) + ' واتساب</a></div></div>' +
      '</div></div>';
  }

  function licensePage() {
    const st = window.License.state();
    const fp = window.License.fingerprint() || '';
    return pageHead('الترخيص والباقات', 'كل كود تفعيل بيشتغل على جهاز واحد — التحقق على سيرفر الترخيص',
      '<a class="btn" href="#/settings">رجوع</a>') +
      '<div class="split"><div class="grid">' +
        '<div class="card"><div class="card-h"><h2>حالة الترخيص</h2><div class="sp"></div>' + (st.mode === 'active' ? '<span class="badge b-ok">مفعّل</span>' : '<span class="badge b-warn">نسخة تجريبية</span>') + '</div><div class="card-b">' +
          (st.mode === 'active' ? '<div class="grid g3"><div><div class="tiny muted">الباقة</div><div class="strong">' + esc(window.License.planLabel()) + '</div></div><div><div class="tiny muted">الانتهاء</div><div class="strong">' + esc(window.License.expLabel()) + '</div></div><div><div class="tiny muted">الأجهزة</div><div class="strong">جهاز واحد</div></div></div>'
            : '<div class="note warn">فاضل <b>' + window.License.trialDaysLeft() + ' يوم</b> في النسخة التجريبية.</div>') +
          '<div class="hr"></div><div class="tiny muted">معرّف الجهاز:</div><div dir="ltr" class="tiny" style="font-family:monospace;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px;margin-top:4px;word-break:break-all">' + esc(fp) + '</div></div></div>' +
        '<div class="card"><div class="card-h"><h2>تفعيل بكود</h2></div><div class="card-b">' +
          '<div class="form-grid one"><div class="field"><label>كود التفعيل</label><input id="actCode" placeholder="XXXX-XXXX-XXXX" dir="ltr" autocomplete="off"><div class="hint">الكود بيتحول لـ hash ومبيتخزنش كنص.</div></div></div>' +
          '<div class="tiny" id="actErr" style="color:#b91c1c;display:none;font-weight:700;margin-top:6px"></div>' +
          '<button class="btn btn-primary" data-act="activate" style="width:100%;margin-top:12px">' + icon('key') + ' تفعيل النسخة</button></div></div>' +
      '</div><div class="card"><div class="card-h"><h2>الباقات والأسعار</h2></div><div class="card-b">' + C.plansHTML() +
        '<div class="note" style="margin-top:12px">التجربة 7 أيام مجانًا. للدفع والتفعيل: <b dir="ltr">01008219417</b>.</div></div></div></div>';
  }

  /* ============================================================
     الأحداث
     ============================================================ */
  const actions = {
    bedClick: (ds) => bedClick(ds.id),
    setBed: (ds) => {
      const b = bedOf(ds.id);
      if (!b) return;
      if (b.status === 'occ' && b.patientId) return toast('السرير مشغول — اعمل خروج للمريض الأول', 'err');
      b.status = ds.st;
      if (ds.st === 'free') b.patientId = null;
      DB.save(); C.render(); toast('تم تحديث حالة السرير', 'ok');
    },
    discharge: (ds) => {
      const p = find(db().patients, ds.id);
      if (!p || p.status !== 'in') return;
      confirmBox('تسجيل خروج ' + p.name + '؟ السرير هيتحول «تحت التنظيف» والملف يفضل محفوظ.', () => {
        if (p.admission && p.admission.bedId) {
          const b = bedOf(p.admission.bedId);
          if (b) { b.status = 'clean'; b.patientId = null; }
        }
        p.history = p.history || [];
        if (p.admission) {
          const bits = ['دخول ' + dShort(p.admission.date)];
          if (p.admission.diagnosis && p.admission.diagnosis !== '—') bits.push(p.admission.diagnosis);
          const dr = doctor(p.admission.doctorId);
          if (dr && dr.name && dr.name !== '—') bits.push(dr.name);
          bits.push('خروج ' + dShort(new Date()));
          p.history.push(bits.join(' — '));
        }
        p.lastAdmission = p.admission;
        p.admission = null; p.status = 'out';
        DB.save(); C.render(); toast('تم تسجيل الخروج', 'ok');
      }, 'خروج المريض');
    },
    execOrder: (ds) => {
      const o = find(db().orders, ds.id);
      if (!o) return;
      o.status = 'done'; o.doneAt = new Date().toISOString();
      DB.save(); C.render(); toast('تم تنفيذ الأمر الطبي', 'ok');
    },
    apptSet: (ds) => {
      const a = find(db().appointments, ds.id);
      if (!a) return;
      a.status = ds.st; DB.save(); C.render();
      toast(ds.st === 'arrived' ? 'تم تسجيل حضور المريض' : ds.st === 'done' ? 'تم الكشف' : 'تم تسجيل عدم الحضور', 'ok');
    },
    surgSet: (ds) => {
      const s = find(db().surgeries, ds.id);
      if (!s) return;
      s.status = ds.st; DB.save(); C.render();
      toast(ds.st === 'running' ? 'العملية بدأت' : 'تم إنهاء العملية', 'ok');
    },
    filterOrders: (ds) => go('orders?t=' + ds.t),
    nurseFilter: (ds) => go('nursing?p=' + ds.p),
    dispense: (ds) => {
      const m = find(db().pharmacy, ds.id);
      if (!m) return;
      const ov = document.createElement('div');
      ov.className = 'overlay';
      ov.innerHTML = '<div class="modal"><div class="modal-b"><h2 style="margin-bottom:4px">صرف ' + esc(m.name) + '</h2>' +
        '<p class="tiny muted" style="margin-bottom:12px">المتاح: ' + m.qty + ' — السعر: ' + money(m.price) + '</p>' +
        '<div class="form-grid one"><div class="field"><label>المريض</label><select id="dispPatient">' +
        (function () {
          const inn = db().patients.filter((p) => p.status === 'in');
          const vis = db().patients.filter((p) => p.status !== 'in' && p.status !== 'out');
          const opt = (p, tag) => '<option value="' + p.id + '">' + esc(p.name + ' — ' + p.code + ' (' + tag + ')') + '</option>';
          const html = inn.map((p) => opt(p, 'منوم')).join('') + vis.map((p) => opt(p, 'عيادة')).join('');
          return html || '<option value="">— مفيش مرضى متاحين —</option>';
        })() + '</select></div>' +
        '<div class="field"><label>الكمية</label><input id="dispQty" type="number" min="1" max="' + m.qty + '" value="1"></div></div>' +
        '<div class="tiny" id="dispErr" style="color:#b91c1c;display:none;font-weight:700;margin-top:6px"></div></div>' +
        '<div class="modal-f"><button class="btn btn-primary" data-act="doDispense" data-id="' + m.id + '">صرف وإضافته للفاتورة</button><button class="btn" data-no>إلغاء</button></div></div>';
      document.body.appendChild(ov);
      ov.querySelector('[data-no]').onclick = () => ov.remove();
      ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    },
    doDispense: (ds) => {
      const m = find(db().pharmacy, ds.id);
      const pid = (document.getElementById('dispPatient') || {}).value;
      const qty = Number((document.getElementById('dispQty') || {}).value) || 0;
      const err = document.getElementById('dispErr');
      const fail = (msg) => { if (err) { err.textContent = msg; err.style.display = 'block'; } };
      if (!m || !pid) return fail('اختار المريض');
      if (qty <= 0) return fail('اكتب كمية صحيحة');
      if (qty > m.qty) return fail('الكمية المطلوبة أكبر من المتاح (' + m.qty + ')');
      m.qty -= qty;
      const p = patient(pid);
      let inv = db().invoices.filter((i) => i.patientId === pid && i.status !== 'canceled' && i.status !== 'paid').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
      if (!inv) {
        inv = { id: uid('inv'), no: nextNo(db().invoices, 'BIL'), patientId: pid, insuranceId: p.insuranceId || 'i0', items: [], subtotal: 0, insuranceShare: 0, patientShare: 0, discount: 0, total: 0, paid: 0, payments: [], status: 'unpaid', createdAt: new Date().toISOString() };
        db().invoices.push(inv);
      }
      inv.items.push({ type: 'صيدلية', name: m.name, qty: qty, price: m.price });
      recalcInvoice(inv);
      DB.save();
      const ov = document.querySelector('.overlay'); if (ov) ov.remove();
      C.render(); toast('تم صرف ' + qty + ' من ' + m.name, 'ok');
    },
    orderBill: (ds) => {
      const o = find(db().orders, ds.id);
      if (!o || o.status !== 'done' || !(Number(o.cost) > 0)) return;
      const p = patient(o.patientId);
      let inv = db().invoices.filter((i) => i.patientId === o.patientId && i.status !== 'canceled' && i.status !== 'paid').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
      if (!inv) {
        inv = { id: uid('inv'), no: nextNo(db().invoices, 'BIL'), patientId: o.patientId, insuranceId: p.insuranceId || 'i0', items: [], subtotal: 0, insuranceShare: 0, patientShare: 0, discount: 0, total: 0, paid: 0, payments: [], status: 'unpaid', createdAt: new Date().toISOString() };
        db().invoices.push(inv);
      }
      inv.items.push({ type: o.item || o.type, name: o.detail, qty: 1, price: Number(o.cost) || 0 });
      recalcInvoice(inv);
      o.status = 'billed';
      o.invoiceId = inv.id;
      DB.save();
      C.render();
      toast('اتضاف للفاتورة ' + inv.no + ' — ' + money(o.cost), 'ok');
    },
    surgBill: (ds) => {
      const sg = find(db().surgeries, ds.id);
      if (!sg || sg.status !== 'done') return;
      const p = patient(sg.patientId);
      let inv = db().invoices.filter((i) => i.patientId === sg.patientId && i.status !== 'canceled' && i.status !== 'paid').sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
      if (!inv) {
        inv = { id: uid('inv'), no: nextNo(db().invoices, 'BIL'), patientId: sg.patientId, insuranceId: p.insuranceId || 'i0', items: [], subtotal: 0, insuranceShare: 0, patientShare: 0, discount: 0, total: 0, paid: 0, payments: [], status: 'unpaid', createdAt: new Date().toISOString() };
        db().invoices.push(inv);
      }
      inv.items.push({ type: 'عمليات', name: sg.name, qty: 1, price: sg.cost });
      recalcInvoice(inv);
      sg.status = 'billed';
      sg.invoiceId = inv.id;
      DB.save();
      C.render();
      toast('اتضافت للفاتورة ' + inv.no + ' — ' + money(sg.cost), 'ok');
    },
    insForm: (ds) => {
      const x = ds.id ? find(db().insurance, ds.id) : null;
      const ov = document.createElement('div');
      ov.className = 'overlay';
      ov.innerHTML = '<div class="modal"><div class="modal-b"><h2 style="margin-bottom:12px">' + (x ? 'تعديل شركة تأمين' : 'شركة تأمين جديدة') + '</h2>' +
        '<div class="form-grid one">' +
        '<div class="field"><label>اسم الشركة</label><input id="insName" value="' + esc(x ? x.name : '') + '" placeholder="مثال: مصر للتأمين"></div>' +
        '<div class="field"><label>نسبة التغطية %</label><input id="insCov" type="number" min="0" max="100" value="' + (x ? x.coverage : 80) + '"></div>' +
        '<div class="field"><label>رقم البوليصة</label><input id="insPolicy" value="' + esc(x && x.policyNo ? x.policyNo : '') + '" placeholder="رقم البوليصة الافتراضي"></div>' +
        '<div class="field"><label>تليفون الشركة</label><input id="insPhone" value="' + esc(x && x.phone ? x.phone : '') + '"></div>' +
        '</div><div class="tiny" id="insErr" style="color:#b91c1c;display:none;font-weight:700;margin-top:6px"></div></div>' +
        '<div class="modal-f"><button class="btn btn-primary" data-act="insSave" data-id="' + (x ? x.id : '') + '">حفظ</button><button class="btn" data-no>إلغاء</button></div></div>';
      document.body.appendChild(ov);
      ov.querySelector('[data-no]').onclick = () => ov.remove();
      ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    },
    insDel: (ds) => {
      const x = find(db().insurance, ds.id);
      if (!x || x.id === 'i0') return;
      const used = db().patients.filter((p) => p.insuranceId === x.id);
      if (used.length) return toast('مش ممكن حذف «' + x.name + '» — عليها ' + used.length + ' مريض. حوّل المرضى لشركة تانية أو نقدي الأول.', 'err');
      confirmBox('حذف شركة «' + x.name + '» نهائي؟', () => {
        db().insurance = db().insurance.filter((i) => i.id !== x.id);
        DB.save(); C.render(); toast('تم حذف الشركة', 'ok');
      }, 'حذف شركة تأمين');
    },
    insSave: (ds) => {
      const val = (id) => { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
      const name = val('insName');
      const cov = Number(val('insCov'));
      const policy = val('insPolicy');
      const phone = val('insPhone');
      const err = document.getElementById('insErr');
      const fail = (m) => { if (err) { err.textContent = m; err.style.display = 'block'; } };
      if (!name) return fail('اكتب اسم الشركة');
      if (!(cov >= 0 && cov <= 100)) return fail('نسبة التغطية لازم تكون بين 0 و100');
      let x = ds.id ? find(db().insurance, ds.id) : null;
      if (!x) { x = { id: uid('ins'), name: name, coverage: cov, phone: phone, policyNo: policy }; db().insurance.push(x); }
      else { x.name = name; x.coverage = cov; x.phone = phone; x.policyNo = policy; }
      DB.save();
      const ov = document.querySelector('.overlay'); if (ov) ov.remove();
      C.render(); toast('تم حفظ شركة التأمين', 'ok');
    },
    addItem: () => {
      const wrap = document.getElementById('itemRows');
      if (!wrap) return;
      const i = wrap.querySelectorAll('[data-item-row]').length;
      const div = document.createElement('div');
      div.innerHTML = itemRow({}, i);
      wrap.appendChild(div.firstElementChild);
    },
    delItem: (ds, el) => {
      const row = el.closest('[data-item-row]');
      if (row && document.querySelectorAll('[data-item-row]').length > 1) row.remove();
      else toast('لازم بند واحد على الأقل', 'err');
    },
    loginAs: (ds) => { db().settings.currentUserId = ds.id; DB.save(); C.render(); toast('اتغير المستخدم الحالي', 'ok'); },
    toggleUser: (ds) => {
      const u = find(db().users, ds.id);
      if (!u) return;
      if (u.id === db().settings.currentUserId && u.active) return toast('مش ممكن توقف المستخدم الحالي', 'err');
      u.active = !u.active; DB.save(); C.render(); toast('تم تحديث حالة المستخدم', 'ok');
    },
    resetDemo: () => confirmBox('إعادة ضبط البرنامج هتمسح البيانات وترجّع بيانات الديمو. متأكد؟', () => { DB.reset(true); C.render(); toast('تم إرجاع بيانات الديمو', 'ok'); }, 'إعادة الضبط')
  };

  function recalcInvoice(inv) {
    inv.subtotal = sum(inv.items, (it) => it.price * it.qty);
    const cov = ins(inv.insuranceId).coverage;
    inv.insuranceShare = Math.round(inv.subtotal * cov / 100);
    inv.patientShare = inv.subtotal - inv.insuranceShare;
    inv.total = Math.max(0, inv.patientShare - (Number(inv.discount) || 0));
    inv.paid = sum(inv.payments || [], (p) => p.amount);
    inv.status = invStatus(inv);
  }

  /* ============================================================
     النماذج
     ============================================================ */
  const forms = {
    admit: (data, id, form) => {
      if (!validate(form)) return;
      let p = id ? find(db().patients, id) : null;
      if (!p) {
        p = { id: uid('p'), code: nextNo(db().patients.map((x) => ({ no: x.code })), 'MR'), status: 'out', history: [], createdAt: new Date().toISOString() };
        db().patients.push(p);
      }
      Object.assign(p, {
        name: data.name, phone: data.phone, gender: data.gender, birth: data.birth, address: data.address,
        insuranceId: data.insuranceId || 'i0', policyNo: data.policyNo, allergies: data.allergies,
        history: (data.history || '').split(/[،,\n]/).map((s) => s.trim()).filter(Boolean), doctorId: data.doctorId
      });
      if (p.status === 'in') return toast('المريض منوم بالفعل — لازم خروج الأول', 'err');
      if (data.bedId && !data.deptId) return toast('اختار القسم الأول قبل السرير', 'err');
      let bed = null;
      if (data.deptId && data.bedId) {
        bed = bedOf(data.bedId);
        if (!bed) return toast('السرير غير موجود', 'err');
        if (bed.deptId !== data.deptId) return toast('السرير مش تابع للقسم المختار', 'err');
        if (bed.status === 'occ' && bed.patientId && bed.patientId !== p.id) return toast('السرير مشغول بمريض تاني', 'err');
      }
      if (data.deptId) {
        p.status = 'in';
        p.admission = { deptId: data.deptId, bedId: bed ? bed.id : null, doctorId: data.doctorId, date: new Date().toISOString(), diagnosis: data.diagnosis || '—', type: data.type || 'داخلي' };
        if (bed) { bed.status = 'occ'; bed.patientId = p.id; }
      } else {
        p.status = 'out'; p.admission = null;
      }
      const fee = Number(data.fee) || 0;
      if (fee > 0) {
        const inv = { id: uid('inv'), no: nextNo(db().invoices, 'BIL'), patientId: p.id, insuranceId: p.insuranceId, items: [{ type: 'كشف', name: 'كشف ' + (data.type || 'داخلي'), qty: 1, price: fee }], subtotal: 0, insuranceShare: 0, patientShare: 0, discount: 0, total: 0, paid: 0, payments: [], status: 'unpaid', createdAt: new Date().toISOString() };
        recalcInvoice(inv);
        db().invoices.push(inv);
      }
      DB.save(); toast(p.status === 'in' ? 'تم الدخول — ' + (bed ? 'سرير ' + bed.no : 'بدون سرير') : 'تم حفظ المريض كعيادة خارجية', 'ok');
      go('patients/' + p.id);
    },
    doctor: (data, id) => {
      if (!validate(document.querySelector('form[data-form="doctor"]'))) return;
      if (id) {
        Object.assign(find(db().doctors, id), { name: data.name, specialty: data.specialty, phone: data.phone, schedule: data.schedule, fee: Number(data.fee) || 0 });
        toast('تم تحديث الطبيب', 'ok');
      } else {
        db().doctors.push({ id: uid('d'), name: data.name, specialty: data.specialty, phone: data.phone, schedule: data.schedule, fee: Number(data.fee) || 0 });
        toast('تمت إضافة الطبيب', 'ok');
      }
      DB.save(); go('doctors');
    },
    appt: (data, id, form) => {
      if (!validate(form)) return;
      db().appointments.push({ id: uid('ap'), patientId: data.patientId, doctorId: data.doctorId, date: data.date, time: data.time, status: 'booked', reason: data.reason, createdAt: new Date().toISOString() });
      DB.save(); toast('تم حجز الموعد', 'ok'); go('appointments?d=' + data.date);
    },
    order: (data, id, form) => {
      if (!validate(form)) return;
      db().orders.push({ id: uid('ord'), no: nextNo(db().orders, 'MO'), patientId: data.patientId, doctorId: data.doctorId, type: data.type, detail: data.detail, cost: Number(data.cost) || 0, item: data.item || data.type, status: 'new', createdAt: new Date().toISOString() });
      DB.save(); toast('تم حفظ الأمر الطبي', 'ok'); go('orders');
    },
    nursing: (data, id, form) => {
      if (!validate(form)) return;
      db().nursing.push({ id: uid('n'), patientId: data.patientId, date: new Date().toISOString(), shift: data.shift, note: data.note,
        vitals: { bp: data.bp, temp: data.temp, pulse: data.pulse, resp: data.resp, sugar: data.sugar }, by: C.currentUser().name });
      DB.save(); toast('تم حفظ ملاحظة التمريض', 'ok'); go('nursing?p=' + data.patientId);
    },
    surgery: (data, id, form) => {
      if (!validate(form)) return;
      const date = new Date((data.date || todayStr()) + 'T' + (data.time || '09:00') + ':00');
      db().surgeries.push({ id: uid('s'), patientId: data.patientId, doctorId: data.doctorId, name: data.name, room: data.room, date: date.toISOString(), status: 'scheduled', cost: Number(data.cost) || 0, team: data.team });
      DB.save(); toast('تمت إضافة العملية', 'ok'); go('surgeries');
    },
    pharmacy: (data, id) => {
      if (!validate(document.querySelector('form[data-form="pharmacy"]'))) return;
      if (id) {
        Object.assign(find(db().pharmacy, id), { name: data.name, form: data.form, price: Number(data.price) || 0, qty: Number(data.qty) || 0, min: Number(data.min) || 0, expiry: data.expiry });
        toast('تم تحديث الصنف', 'ok');
      } else {
        db().pharmacy.push({ id: uid('m'), code: nextNo(db().pharmacy.map((x) => ({ no: x.code })), 'PH'), name: data.name, form: data.form, price: Number(data.price) || 0, qty: Number(data.qty) || 0, min: Number(data.min) || 0, expiry: data.expiry });
        toast('تمت إضافة الصنف', 'ok');
      }
      DB.save(); go('pharmacy');
    },
    invoice: (data, id, form) => {
      if (!validate(form)) return;
      const items = [];
      form.querySelectorAll('[data-item-row]').forEach((row, i) => {
        const name = ((row.querySelector('[name="it_name_' + i + '"]') || {}).value || '').trim();
        if (!name) return;
        items.push({ type: ((row.querySelector('[name="it_type_' + i + '"]') || {}).value) || 'كشف', name: name, qty: Number((row.querySelector('[name="it_qty_' + i + '"]') || {}).value) || 1, price: Number((row.querySelector('[name="it_price_' + i + '"]') || {}).value) || 0 });
      });
      if (!items.length) return toast('ضيف بند واحد على الأقل', 'err');
      const p = patient(data.patientId);
      const inv = { id: uid('inv'), no: nextNo(db().invoices, 'BIL'), patientId: data.patientId, insuranceId: p.insuranceId || 'i0', items: items, discount: Number(data.discount) || 0, payments: [], createdAt: new Date().toISOString(), status: 'unpaid' };
      const paid = Number(data.paid) || 0;
      if (paid > 0) inv.payments.push({ amount: paid, method: data.method || 'كاش', at: new Date().toISOString(), by: C.currentUser().name });
      recalcInvoice(inv);
      if (paid > inv.total) return toast('المدفوع أكبر من حصة المريض', 'err');
      db().invoices.push(inv);
      DB.save(); toast('تم إنشاء الفاتورة ' + inv.no, 'ok'); go('invoices/' + inv.id);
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
    user: (data, id, form) => {
      if (!validate(form)) return;
      db().users.push({ id: uid('u'), name: data.name, phone: data.phone, role: data.role, active: true });
      DB.save(); toast('تمت إضافة المستخدم', 'ok'); go('users');
    },
    settings: (data) => {
      Object.assign(db().settings, { hospName: data.hospName, phone: data.phone, address: data.address, logoText: data.logoText, currency: data.currency, currentUserId: data.currentUserId });
      db().settings.appName = 'نظام المستشفيات';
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
    invCalc: () => {
      const form = document.getElementById('invForm');
      if (!form) return;
      let sub = 0;
      form.querySelectorAll('[data-item-row]').forEach((row, i) => {
        const qty = Number((row.querySelector('[name="it_qty_' + i + '"]') || {}).value) || 0;
        const price = Number((row.querySelector('[name="it_price_' + i + '"]') || {}).value) || 0;
        sub += qty * price;
      });
      const pid = (form.querySelector('[name="patientId"]') || {}).value;
      const cov = pid ? ins(patient(pid).insuranceId).coverage : 0;
      const insShare = Math.round(sub * cov / 100);
      const disc = Number((form.querySelector('[name="discount"]') || {}).value) || 0;
      const pat = Math.max(0, sub - insShare - disc);
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
      set('iSub', money(sub)); set('iIns', money(insShare)); set('iDisc', money(disc)); set('iPat', money(pat));
    }
  };

  const changes = {
    apptDate: (el) => go('appointments?d=' + el.value),
    finMonth: (el) => go('reports/finance?m=' + el.value),
    role: (el) => {
      const u = find(db().users, el.dataset.id);
      if (!u) return;
      u.role = el.value; DB.save(); toast('تم تغيير دور ' + u.name, 'ok');
      if (u.id === db().settings.currentUserId) C.render();
    },
    restore: (el) => {
      const f = el.files && el.files[0];
      if (!f) return;
      confirmBox('استرجاع النسخة الاحتياطية هيستبدل البيانات الحالية. متأكد؟', () => C.importBackup(f, () => C.render()), 'استرجاع');
    }
  };

  /* ============================================================
     التطبيق
     ============================================================ */
  window.APP = {
    id: 'hospital',
    version: '1.0.2',
    dbKey: 'HOSP_DB_V1',
    pricing: { permanent: 9000, monthly: 1200, yearly: 12000, bundle: 12000, bundleLabel: 'نظام المستشفيات + نظام المعمل', other: 5000, otherLabel: 'نظام معامل التحاليل لوحده' },
    factory() { return { meta: {}, settings: {}, users: [], insurance: [], departments: [], doctors: [], beds: [], patients: [], appointments: [], orders: [], nursing: [], surgeries: [], pharmacy: [], invoices: [] }; },
    seed: seed,
    nav: [
      { title: 'الشغل اليومي', items: [
        { path: 'dashboard', label: 'لوحة التحكم', icon: 'home' },
        { path: 'beds', label: 'الأقسام والأسرّة', icon: 'bed' },
        { path: 'patients', label: 'المرضى', icon: 'users' },
        { path: 'appointments', label: 'المواعيد', icon: 'calendar' }
      ] },
      { title: 'الرعاية الطبية', items: [
        { path: 'orders', label: 'الأوامر الطبية', icon: 'clipboard' },
        { path: 'nursing', label: 'التمريض', icon: 'activity' },
        { path: 'surgeries', label: 'غرف العمليات', icon: 'steth' },
        { path: 'doctors', label: 'الأطباء', icon: 'user' }
      ] },
      { title: 'الصيدلية والحسابات', items: [
        { path: 'pharmacy', label: 'الصيدلية والمخزن', icon: 'pill' },
        { path: 'invoices', label: 'الفواتير', icon: 'invoice' },
        { path: 'insurance', label: 'التأمين', icon: 'shield' },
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
      { path: 'beds', label: 'الأسرّة', icon: 'bed' },
      { path: 'patients', label: 'المرضى', icon: 'users' },
      { path: 'invoices', label: 'الفواتير', icon: 'invoice' },
      { path: 'settings', label: 'الإعدادات', icon: 'settings' }
    ],
    perms: {
      dashboard: ['admin', 'doctor', 'nurse', 'pharmacy', 'accountant', 'reception'],
      beds: ['admin', 'doctor', 'nurse', 'reception'],
      patients: ['admin', 'doctor', 'nurse', 'accountant', 'reception'],
      appointments: ['admin', 'doctor', 'reception'],
      orders: ['admin', 'doctor', 'nurse'],
      nursing: ['admin', 'doctor', 'nurse'],
      surgeries: ['admin', 'doctor', 'nurse'],
      doctors: ['admin', 'doctor', 'reception'],
      pharmacy: ['admin', 'pharmacy', 'nurse'],
      invoices: ['admin', 'accountant', 'reception'],
      insurance: ['admin', 'accountant'],
      reports: ['admin', 'accountant'],
      users: ['admin'],
      license: ['admin', 'doctor', 'nurse', 'pharmacy', 'accountant', 'reception'],
      settings: ['admin']
    },
    titles: {
      dashboard: 'لوحة التحكم', beds: 'الأقسام والأسرّة', patients: 'المرضى', appointments: 'المواعيد',
      orders: 'الأوامر الطبية', nursing: 'التمريض', surgeries: 'غرف العمليات', doctors: 'الأطباء',
      pharmacy: 'الصيدلية والمخزن', invoices: 'الفواتير', insurance: 'التأمين', reports: 'التقارير',
      users: 'المستخدمون', settings: 'الإعدادات', license: 'الترخيص'
    },
    subs: {
      dashboard: 'ملخص المستشفى النهاردة', beds: 'حالة كل سرير', patients: 'ملفات المرضى',
      appointments: 'مواعيد العيادات', orders: 'أوامر الأطباء', nursing: 'العلامات الحيوية والملاحظات',
      surgeries: 'جدول غرف العمليات', doctors: 'الأطباء والمواعيد', pharmacy: 'المخزون والصرف',
      invoices: 'الفواتير والتحصيل', insurance: 'شركات التأمين والتغطية', reports: 'المالية والإشغال',
      users: 'المستخدمون والصلاحيات', settings: 'بيانات المستشفى والنسخ الاحتياطي', license: 'حالة الترخيص والباقات'
    },
    routes: {
      dashboard: dashboard,
      beds: beds,
      patients: (r) => {
        if (r.id === 'new') return admissionForm(r);
        if (r.id) return patientFile(r.id);
        return patients();
      },
      appointments: (r) => (r.id === 'new' ? appointmentForm() : appointments(r)),
      orders: (r) => (r.id === 'new' ? orderForm(r) : orders(r)),
      nursing: (r) => (r.id === 'new' ? nursingForm(r) : nursing(r)),
      surgeries: (r) => (r.id === 'new' ? surgeryForm() : surgeries()),
      doctors: (r) => (r.id ? doctorForm(r.id) : doctors()),
      pharmacy: (r) => (r.id ? pharmacyForm(r.id) : pharmacy()),
      invoices: (r) => (r.id === 'new' ? invoiceForm() : r.id ? invoicePage(r.id) : invoices()),
      insurance: insurance,
      reports: (r) => (r.id === 'occupancy' ? occupancyReport() : financeReport(r)),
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
