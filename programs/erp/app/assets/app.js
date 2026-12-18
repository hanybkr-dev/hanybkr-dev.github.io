(function () {
  'use strict';
  var D = window.DATA;

  /* ---------------- SHA-256 (for activation codes) ---------------- */
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
           0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
           0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
           0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
           0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
           0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
           0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
           0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];

  function rotr(x, n) { return ((x >>> n) | (x << (32 - n))) >>> 0; }

  function sha256Hex(msg) {
    var bytes = new TextEncoder().encode(msg);
    var len = bytes.length;
    var total = Math.ceil((len + 9) / 64) * 64;
    var buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    var view = new DataView(buf.buffer);
    var bits = len * 8;
    view.setUint32(total - 8, Math.floor(bits / 4294967296));
    view.setUint32(total - 4, bits >>> 0);
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var w = new Uint32Array(64);
    for (var i = 0; i < total; i += 64) {
      for (var t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4);
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = (rotr(w[t2-15],7) ^ rotr(w[t2-15],18) ^ (w[t2-15] >>> 3)) >>> 0;
        var s1 = (rotr(w[t2-2],17) ^ rotr(w[t2-2],19) ^ (w[t2-2] >>> 10)) >>> 0;
        w[t2] = (w[t2-16] + s0 + w[t2-7] + s1) >>> 0;
      }
      var a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (var t3 = 0; t3 < 64; t3++) {
        var S1 = (rotr(e,6) ^ rotr(e,11) ^ rotr(e,25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var t1 = (h + S1 + ch + K[t3] + w[t3]) >>> 0;
        var S0 = (rotr(a,2) ^ rotr(a,13) ^ rotr(a,22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t4 = (S0 + maj) >>> 0;
        h=g; g=f; f=e; e=(d+t1)>>>0; d=c; c=b; b=a; a=(t1+t4)>>>0;
      }
      H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,(H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0];
    }
    return H.map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }

  /* ---------------- codes ---------------- */
  var CODES = window.CODES || [];
  var TRIAL_DAYS = 2;
  var KEY = 'erp-demo.trial.v3';
  var USED_KEY = 'erp-demo.used.v1';
  /* أنواع الأكواد: تجربة / شهري / سنوي / مدى الحياة */
  var PLAN_DAYS = { trial: TRIAL_DAYS, m: 30, y: 365, life: 0 };
  var PLAN_LABEL = { trial: 'نسخة تجريبية', m: 'اشتراك شهري', y: 'اشتراك سنوي', life: 'مدى الحياة' };

  function loadUsed() {
    try { var raw = window.localStorage.getItem(USED_KEY); var o = raw ? JSON.parse(raw) : {}; return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
  }
  function markUsed(h, t) {
    try { var o = loadUsed(); o[h] = t; window.localStorage.setItem(USED_KEY, JSON.stringify(o)); } catch (e) { /* memory only */ }
  }
  function hadTrial(used) {
    for (var k in used) { if (used[k] === 'trial') return true; }
    return false;
  }

  function loadTrial() {
    try { var raw = window.localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function saveTrial(t) {
    try { window.localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { /* memory only */ }
  }

  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function arDate(ts) { var d = new Date(ts); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  /* المتبقي في الشريط: أيام صحيحة — 30 يوم تظهر 30 مش 29 */
  function planLeft(ms) {
    if (ms <= 0) return '0 يوم';
    var d = Math.ceil(ms / 86400000);
    if (d >= 1) return d + ' يوم';
    var h = Math.ceil(ms / 3600000);
    return (h > 0 ? h + ' ساعة' : Math.ceil(ms / 60000) + ' دقيقة');
  }
  function remaining(until, now) {
    var ms = until - now;
    if (ms <= 0) return null;
    var days = Math.floor(ms / 86400000);
    var hours = Math.floor((ms % 86400000) / 3600000);
    var mins = Math.floor((ms % 3600000) / 60000);
    if (days > 0) return days + ' يوم و' + hours + ' ساعة';
    if (hours > 0) return hours + ' ساعة و' + mins + ' دقيقة';
    return mins + ' دقيقة';
  }

  /* ---------------- small render helpers ---------------- */
  function esc(s) { if (s === null || s === undefined) return ''; return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function kpis(items) {
    return '<div class="kpis">' + items.map(function (k) {
      return '<div class="kpi"><div class="l">' + esc(k.label) + '</div><div class="v">' + esc(k.value) + '</div>' +
        (k.note ? '<div class="n ' + (k.tone || '') + '">' + esc(k.note) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function chip(text, tone) { return '<span class="chip ' + (tone || '') + '">' + esc(text) + '</span>'; }
  function bar(pct) {
    return '<span class="bar"><span class="track"><span class="fill" style="width:' + pct + '%"></span></span><span class="pct">' + pct + '%</span></span>';
  }
  function table(cols, rows, hide) {
    hide = hide || [];
    var head = '<thead><tr>' + cols.map(function (c, i) { return '<th class="' + (hide.indexOf(i) > -1 ? 'hide-sm' : '') + '">' + esc(c) + '</th>'; }).join('') + '</tr></thead>';
    var body = '<tbody>' + rows.map(function (row) {
      return '<tr>' + row.map(function (cell, j) {
        return '<td data-label="' + esc(cols[j]) + '" class="' + (hide.indexOf(j) > -1 ? 'hide-sm' : '') + '">' + cell + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    return '<div class="tw"><table>' + head + body + '</table></div>';
  }
  function rows(items) {
    return '<div class="rows">' + items.map(function (r) {
      var head = (r.name !== undefined && r.name !== null) ? r.name : ((r.title !== undefined && r.title !== null) ? r.title : r.label);
      return '<div class="row"><div><b>' + esc(head) + '</b>' + (r.detail ? '<div class="d">' + esc(r.detail) + '</div>' : '') + '</div>' +
        (r.value ? '<div class="v">' + esc(r.value) + '</div>' : '') + '</div>';
    }).join('') + '</div>';
  }

  /* أرقام التواصل — بتظهر في شاشة التنشيط وشاشة انتهاء التجربة */
  function contactBlock() {
    var wa = '<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><path fill="#0b3d18" d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99zm5.48-7.48c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.68-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"/></svg>';
    return '<div class="contact">' +
      '<div class="contact-t">للتفعيل أو كود جديد</div>' +
      '<div class="contact-b">' +
        '<a class="wa" href="https://wa.me/201008219417" target="_blank" rel="noopener">' + wa + '<span>واتساب <bdi dir="ltr">0100 821 9417</bdi></span></a>' +
        '<a class="wa" href="https://wa.me/201222903071" target="_blank" rel="noopener">' + wa + '<span>واتساب <bdi dir="ltr">0122 290 3071</bdi></span></a>' +
      '</div>' +
      '<div class="contact-h">اضغط على الرقم وابعت رسالة — هيرد عليك م. هاني بكر.</div>' +
    '</div>';
  }
  function columns(items, max, unit) {
    return '<div class="chart"><div class="cap">' + esc(unit) + '</div><div class="cols">' + items.map(function (it) {
      var h = Math.round((it.value / max) * 100);
      return '<div class="col"><span class="v">' + esc(it.valueLabel || it.value) + '</span><span class="b" style="height:' + h + '%"></span></div>';
    }).join('') + '</div><div class="xlab">' + items.map(function (it) { return '<span>' + esc(it.label) + '</span>'; }).join('') + '</div></div>';
  }
  function hbars(items, max) {
    return '<div class="hbars">' + items.map(function (it) {
      var w = Math.round((it.value / max) * 100);
      return '<div class="hbar"><span class="hl">' + esc(it.label) + '</span><span class="ht"><span class="hf" style="width:' + w + '%"></span></span><span class="hv">' + esc(it.valueLabel || it.value) + (it.note ? ' · ' + esc(it.note) : '') + '</span></div>';
    }).join('') + '</div>';
  }
  function stack(parts) {
    var shades = ['#73a89a', '#a9c4bc', '#cfd8d4', '#e2e0de', '#f0eeec'];
    var bars = parts.map(function (p, i) { return '<div style="width:' + p.share + '%;background:' + shades[i % shades.length] + '"></div>'; }).join('');
    var legend = parts.map(function (p, i) { return '<span><i style="background:' + shades[i % shades.length] + '"></i>' + esc(p.label) + ' ' + p.share + '%</span>'; }).join('');
    return '<div class="stack">' + bars + '</div><div class="legend">' + legend + '</div>';
  }
  function chain(items) {
    return '<div class="chain">' + items.map(function (s, i) {
      return '<div class="step"><div class="dept">' + esc(s.dept) + '</div><div class="item">' + esc(s.item) + '</div></div>' +
        (i < items.length - 1 ? '<span class="arrow">←</span>' : '');
    }).join('') + '</div>';
  }
  function callout(title, text) { return '<div class="callout"><b>' + esc(title) + '</b>' + esc(text) + '</div>'; }
  function group(label, heading, body) {
    return '<section class="group"><p class="label">' + esc(label) + '</p><h2>' + esc(heading) + '</h2>' + body + '</section>';
  }

  /* ---------------- sections ---------------- */
  var DEMO = 'أرقام وأسماء تجريبية للعرض فقط — ليست بيانات عميل حقيقي.';

  function ceo() {
    return group('نظرة شاملة', 'لوحة المدير العام', kpis(D.ceoKpis) + '<p class="muted">ديسمبر 2026 · ' + DEMO + '</p>') +
      group('الإيراد', 'الإيراد يتجه صاعدًا',
        columns(D.revenueByMonth, 1845, 'الإيراد الشهري (بالألف جنيه)') +
        '<div class="chart"><div class="cap">الإيراد حسب القسم (بالألف جنيه)</div>' + hbars(D.revenueByDept, 720) + '</div>') +
      group('التكامل', 'قرار واحد يمر على كل الأقسام', chain(D.integrationChain) +
        '<p>عميل واحد يسجّل من حملة تسويق، يتحول لصفقة مبيعات، ثم لمتدرب في دفعة، وفاتورة في المالية، وتقييم في الجودة — كله على نفس السجل ومن غير إدخال مكرر.</p>') +
      group('يحتاج قرارك', 'أربعة أمور تحتاج انتباه', rows(D.ceoAlerts)) +
      group('مسار البيع', 'من عميل محتمل إلى مسجل',
        rows(D.funnel.map(function (f) { return { name: f.stage, value: String(f.count) }; })) +
        '<p class="muted">معدل التحويل من المؤهل إلى مسجل: 19.9%.</p>');
  }

  function sales() {
    return group('المبيعات', 'خط الصفقات', kpis(D.salesKpis)) +
      group('الصفقات المفتوحة والمغلقة', 'كل صفقة بمرحلتها',
        table(['العميل', 'البرنامج', 'القيمة (ج.م)', 'المرحلة', 'المندوب', 'آخر تواصل'],
          D.pipeline.map(function (p) {
            var tone = p.stage.indexOf('فاز') > -1 ? 'ok' : (p.stage === 'تفاوض' ? 'warn' : '');
            return ['<b>' + esc(p.client) + '</b>', esc(p.program), esc(p.value), chip(p.stage, tone), esc(p.owner), esc(p.last)];
          }), [5]) +
        '<p class="muted">' + DEMO + '</p>') +
      group('الأداء', 'مبيعات كل مندوب (بالألف جنيه)',
        '<div class="chart">' + hbars(D.repsPerformance, 214) + '</div>');
  }

  function crm() {
    return group('العملاء', 'ملف واحد لكل عميل',
        table(['العميل', 'النوع', 'جهة الاتصال', 'عميل من', 'برامج', 'إجمالي التعامل (ج.م)', 'الحالة'],
          D.accounts.map(function (a) {
            return ['<b>' + esc(a.name) + '</b>', esc(a.type), esc(a.contact), esc(a.since), esc(a.programs), esc(a.value), chip(a.health, a.health === 'قوي' ? 'ok' : 'warn')];
          }), [1, 3]) + '<p class="muted">' + DEMO + '</p>') +
      group('شركة دلتا للأغذية', 'سجل التعامل كامل في مكان واحد',
        rows(D.crmTimeline.map(function (t) { return { name: t.what, detail: t.when + ' · ' + t.who }; })) +
        callout('الربط بين الأقسام', 'نفس العميل يظهر في المبيعات والمالية والأكاديمي: صفقته في المبيعات، وفواتيره في المالية، ومتدربوه في الأكاديمي — بدون ملفات منفصلة.'));
  }

  function marketing() {
    return group('التسويق', 'الحملات وتكلفة العميل المحتمل', kpis(D.marketingKpis)) +
      group('الحملات', 'أداء كل حملة',
        table(['الحملة', 'القناة', 'الإنفاق (ج.م)', 'عملاء محتملون', 'تكلفة العميل', 'التحويل'],
          D.campaigns.map(function (c) {
            return ['<b>' + esc(c.name) + '</b>', esc(c.channel), esc(c.spend), esc(c.leads), esc(c.cpl), chip(c.conv, parseInt(c.conv, 10) >= 12 ? 'ok' : '')];
          }), [4]) + '<p class="muted">' + DEMO + '</p>') +
      group('القنوات', 'من أين يأتي العملاء المحتملون',
        '<div class="chart">' + hbars(D.leadsByChannel, 118) + '</div>' +
        callout('ما يقوله الرقم', 'واتساب مباشر أقل قناة في الإنفاق وأعلاها تحويلًا (21%)، وتيك توك تجيب حجمًا كبيرًا بتحويل 6% — إعادة توزيع 5,000 ج.م من تيك توك إلى واتساب وجوجل مقترح للشهر القادم.'));
  }

  function academic() {
    return group('الأكاديمي', 'البرامج والدفعات', kpis(D.academicKpis)) +
      group('البرامج', 'تقدم كل دفعة',
        table(['البرنامج', 'المدرب', 'الدفعة', 'الجلسات', 'التقدم', 'متدربون', 'الفرع'],
          D.programs.map(function (p) {
            return ['<b>' + esc(p.name) + '</b>', esc(p.trainer), esc(p.cohort), esc(p.sessions), bar(p.progress), esc(p.students), esc(p.branch)];
          }), [3]) + '<p class="muted">' + DEMO + '</p>') +
      group('جلسات اليوم', 'جدول اليوم في الفروع',
        rows(D.todaySessions.map(function (s) { return { name: s.program, detail: s.time + ' · ' + s.room + ' · ' + s.trainer }; })));
  }

  var studentFilter = 'الكل';
  function students() {
    var list = D.students.filter(function (s) { return studentFilter === 'الكل' || s.status === studentFilter; });
    var filter = '<div class="filter">' + ['الكل', 'منتظم', 'متعثر', 'مكتمل', 'منسحب'].map(function (f) {
      return '<button type="button" data-filter="' + f + '" aria-pressed="' + (f === studentFilter) + '">' + f + '</button>';
    }).join('') + '</div>';
    return group('الطلاب', 'ملف المتدرب', kpis(D.studentsKpis)) +
      group('سجل المتدربين', list.length + ' متدربًا معروضًا',
        filter + table(['الاسم', 'الكود', 'البرنامج', 'الحضور', 'الدرجة', 'الحالة'],
          list.map(function (s) {
            var tone = (s.status === 'منتظم' || s.status === 'مكتمل') ? 'ok' : (s.status === 'منسحب' ? 'bad' : 'warn');
            return ['<b>' + esc(s.name) + '</b>', esc(s.code), esc(s.program), esc(s.attendance), esc(s.grade), chip(s.status, tone)];
          }), [1]) + '<p class="muted">' + DEMO + '</p>');
  }

  function quality() {
    return group('الجودة', 'قياس الرضا ومتابعة الشكاوى', kpis(D.qualityKpis)) +
      group('التقييمات', 'متوسط تقييم كل معيار من 5',
        '<div class="chart">' + hbars(D.qualityScores, 5) + '</div><p class="muted">من 214 تقييمًا هذا الشهر.</p>') +
      group('الشكاوى', 'آخر ثلاث شكاوى',
        rows(D.complaints.map(function (c) { return { name: c.title, detail: c.dept + ' · ' + c.age, value: c.status }; })) +
        callout('الربط مع الأكاديمي', 'كل شكوى مرتبطة بدفعة ومدرب وجلسة محددة، فتقارير الجودة تصل لصاحب القرار مباشرة.'));
  }

  var invoiceFilter = 'الكل';
  function finance() {
    var list = D.invoices.filter(function (i) { return invoiceFilter === 'الكل' || i.status === invoiceFilter; });
    var filter = '<div class="filter">' + ['الكل', 'مدفوعة', 'مستحقة', 'متأخرة'].map(function (f) {
      return '<button type="button" data-invfilter="' + f + '" aria-pressed="' + (f === invoiceFilter) + '">' + f + '</button>';
    }).join('') + '</div>';
    return group('المالية', 'الإيراد والتحصيل', kpis(D.financeKpis)) +
      group('الفواتير', list.length + ' فاتورة معروضة',
        filter + table(['العميل', 'رقم الفاتورة', 'المبلغ (ج.م)', 'الاستحقاق', 'الحالة'],
          list.map(function (i) {
            var tone = i.status === 'مدفوعة' ? 'ok' : (i.status === 'متأخرة' ? 'bad' : 'warn');
            return ['<b>' + esc(i.client) + '</b>', esc(i.no), esc(i.amount), esc(i.due), chip(i.status, tone)];
          }), [1]) + '<p class="muted">' + DEMO + '</p>') +
      group('المصروفات', 'توزيع مصروفات الشهر', stack(D.expenses));
  }

  function hr() {
    return group('الموارد البشرية', 'الفريق والحضور', kpis(D.hrKpis)) +
      group('الفريق', 'الموظفون حسب القسم والفرع',
        table(['الاسم', 'الوظيفة', 'القسم', 'الفرع', 'نوع الدوام', 'الحضور'],
          D.staff.map(function (s) { return ['<b>' + esc(s.name) + '</b>', esc(s.role), esc(s.dept), esc(s.branch), esc(s.type), esc(s.attendance)]; }), [4]) +
        '<p class="muted">' + DEMO + '</p>') +
      group('الطلبات', 'طلبات بانتظار موافقة',
        rows(D.hrRequests.map(function (r) { return { name: r.title, detail: r.who, value: r.status }; })));
  }

  function admin() {
    return group('الإدارة', 'الفروع والصلاحيات',
        table(['الفرع', 'القاعات', 'الموظفون', 'الإشغال', 'البرامج'],
          D.branchTable.map(function (b) { return ['<b>' + esc(b.name) + '</b>', esc(b.rooms), esc(b.staff), esc(b.occupancy), esc(b.programs)]; }))) +
      group('الأدوار', 'كل دور يرى ما يخصه',
        table(['الدور', 'عدد المستخدمين', 'ما يراه'],
          D.roles.map(function (r) { return ['<b>' + esc(r.name) + '</b>', esc(r.users), esc(r.scope)]; })) +
        '<p class="muted">' + DEMO + '</p>') +
      group('الموافقات', 'طلبات تحتاج توقيعًا',
        rows(D.approvals.map(function (a) { return { name: a.title, detail: a.who + ' · ' + a.value, value: a.status }; })));
  }

  var TABS = [
    { id: 'ceo', label: 'لوحة CEO', render: ceo },
    { id: 'sales', label: 'المبيعات', render: sales },
    { id: 'crm', label: 'العملاء', render: crm },
    { id: 'marketing', label: 'التسويق', render: marketing },
    { id: 'academic', label: 'الأكاديمي', render: academic },
    { id: 'students', label: 'الطلاب', render: students },
    { id: 'quality', label: 'الجودة', render: quality },
    { id: 'finance', label: 'المالية', render: finance },
    { id: 'hr', label: 'الموارد البشرية', render: hr },
    { id: 'admin', label: 'الإدارة', render: admin }
  ];

  var state = { tab: 'ceo' };
  var app = document.getElementById('app');

  /* ---------------- lock ---------------- */
  /* تفعيل كود: نوعه بيحدد المدة — والتجربة مش بتتجدد على نفس الجهاز، وكل كود مرة واحدة */
  function activateCode(raw, errEl) {
    var code = String(raw || '').trim().toUpperCase();
    errEl.textContent = '';
    if (!code) { errEl.textContent = 'اكتب كود التنشيط الأول.'; return; }
    var h = sha256Hex(code);
    var entry = null;
    for (var i = 0; i < CODES.length; i++) if (CODES[i].h === h) entry = CODES[i];
    if (!entry) { errEl.textContent = 'الكود غير صحيح. راجع الكود أو اطلب كودًا جديدًا.'; return; }
    var type = entry.t || 'trial';
    var used = loadUsed();
    if (used[h]) { errEl.textContent = 'الكود ده استُخدم قبل كده على الجهاز ده — كل كود بيتفعّل مرة واحدة.'; return; }
    if (type === 'trial' && hadTrial(used)) {
      errEl.textContent = 'التجربة استُخدمت على الجهاز ده قبل كده — كود التجربة بيفتح على جهاز تاني.';
      return;
    }
    var codeEnd = new Date(entry.exp + 'T23:59:59').getTime();
    var now = Date.now();
    if (now > codeEnd) { errEl.textContent = 'انتهت صلاحية هذا الكود في ' + arDate(codeEnd) + '.'; return; }
    var until = 0;
    if (type !== 'life') until = Math.min(now + (PLAN_DAYS[type] || TRIAL_DAYS) * 86400000, codeEnd);
    saveTrial({ h: h, t: type, at: now, until: until });
    markUsed(h, type);
    render();
  }

  function renderLock(note) {
    app.innerHTML =
      '<div class="lock">' +
        '<div class="lock-icon"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">' +
          '<rect x="4.5" y="10.5" width="15" height="9.5" rx="2.5"></rect><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"></path>' +
          '<circle cx="12" cy="15.3" r="1.2" fill="currentColor" stroke="none"></circle></svg></div>' +
        '<h2>تنشيط النسخة التجريبية</h2>' +
        '<p>النظام محمي بكود تنشيط. أدخل الكود الذي وصلك لتبدأ التجربة على بيانات تجريبية.</p>' +
        (note ? '<p class="note">' + esc(note) + '</p>' : '') +
        '<label for="code">كود التنشيط</label>' +
        '<input id="code" dir="ltr" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX">' +
        '<p class="err" id="err"></p>' +
        '<button class="btn" id="go" type="button">تنشيط وفتح النظام</button>' +
        '<p class="hint">مدة التجربة مكتوبة داخل الكود نفسه. بعد تاريخ الانتهاء يتوقف النظام تلقائيًا، ومسح بيانات المتصفح لا يمدد المدة.</p>' +
        contactBlock() +
      '</div>';

    var input = document.getElementById('code');
    var err = document.getElementById('err');
    function submit() { activateCode(input.value, err); }
    document.getElementById('go').addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
    input.focus();
  }

  function renderExpired() {
    app.innerHTML =
      (function () {
        var t = loadTrial() || {};
        var ty = t.t || 'trial';
        var title = ty === 'trial' ? 'انتهت فترة التجربة' : (ty === 'm' ? 'انتهى الاشتراك الشهري' : 'انتهى الاشتراك السنوي');
        var msg = ty === 'trial'
          ? 'انتهت مدة التجربة على هذا الجهاز. كود التجربة بيفتح على جهاز تاني، والتجربة مش بتتجدد على نفس الجهاز.'
          : 'انتهت مدة الاشتراك. فعّل بكود جديد عشان تكمّل على نفس البيانات — بياناتك كلها موجودة زي ما هي.';
        return '<div class="lock"><h2>' + title + '</h2><p>' + msg + '</p>';
      })() +
      '<label for="code2">كود تنشيط جديد</label>' +
      '<input id="code2" dir="ltr" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX">' +
      '<p class="err" id="err2"></p>' +
      '<button class="btn" id="go2" type="button">تفعيل</button>' +
      '<p class="hint">لو محتاج تجربة تانية على نفس الجهاز، اطلب من مسؤول الحساب يفتحها.</p>' +
      contactBlock() + '</div>';
    var input = document.getElementById('code2');
    var err = document.getElementById('err2');
    function submit() { activateCode(input.value, err); }
    document.getElementById('go2').addEventListener('click', submit);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------------- shell ---------------- */
  function renderApp(trial) {
    var ptype = trial.t || 'trial';
    var left = ptype === 'life' ? '' : planLeft(trial.until - Date.now());
    var planText = ptype === 'life'
      ? '<span>مفيش تاريخ انتهاء — مش بيتقفل</span>'
      : '<span>' + (ptype === 'trial' ? 'متبقٍ ' : 'باقي ') + left + ' · ' + (ptype === 'trial' ? 'تنتهي ' : 'ينتهي ') + arDate(trial.until) + '</span>';
    var active = TABS.filter(function (t) { return t.id === state.tab; })[0] || TABS[0];

    app.innerHTML =
      '<div class="topbar">' +
        '<div class="brand"><span class="mark">ن</span><span><b>' + esc(D.org.name) + '</b><span class="sub">نظام واحد: مبيعات · أكاديمي · مالية · موارد بشرية</span></span></div>' +
        '<div class="trial">' + chip(PLAN_LABEL[ptype] || PLAN_LABEL.trial, ptype === 'trial' ? 'warn' : 'ok') + planText + '<button type="button" id="install" class="btn ghost small" hidden onclick="erpInstall()">تسطيب</button></div>' +
      '</div>' +
      '<div class="tabs" role="tablist">' + TABS.map(function (t) {
        return '<button type="button" class="tab" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === state.tab) + '">' + t.label + '</button>';
      }).join('') + '</div>' +
      '<div id="panel">' + active.render() + '</div>' +
      '<div class="foot">الفروع: 3 فروع — المعادي، الدقي، سموحة · المستخدمون: 86 مستخدمًا بصلاحيات مختلفة · الفترة: ' + esc(D.org.period) + '</div>';

    app.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-tab');
        render();
      });
    });
    app.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        studentFilter = btn.getAttribute('data-filter');
        render();
      });
    });
    app.querySelectorAll('[data-invfilter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        invoiceFilter = btn.getAttribute('data-invfilter');
        render();
      });
    });
  }

  function render() {
    if (window.LICENCE) {
      /* القفل والتفعيل بقوا من موديول الترخيص المشترك اللي بيتحقق من السيرفر */
      var s = window.LICENCE.state();
      if (s.mode === 'life') renderApp({ t: 'life', until: 0 });
      else if (s.mode === 'plan') renderApp({ t: s.rec.t, until: s.rec.until });
      else app.innerHTML = '';
      return;
    }
    var trial = loadTrial();
    var now = Date.now();
    if (trial && (trial.t === 'life' || trial.until > now)) renderApp(trial);
    else if (trial) renderExpired();
    else renderLock('');
  }
  window.onLicenceChange = function () { try { render(); } catch (e) {} };

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* offline support unavailable */ });
    });
  }

  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvt = e;
    var b = document.getElementById('install');
    if (b) b.hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    var b = document.getElementById('install');
    if (b) b.hidden = true;
    installEvt = null;
  });
  window.erpInstall = function () {
    if (!installEvt) return;
    installEvt.prompt();
    installEvt.userChoice.finally(function () { installEvt = null; });
  };

  render();
  setInterval(function () { if (loadTrial()) render(); }, 60000);
})();
