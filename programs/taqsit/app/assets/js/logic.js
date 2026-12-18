/* ============================================================
   logic.js — دوال الحساب والتواريخ والأكواد (بدون أي اعتماد خارجي)
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
var Logic = (function () {
  'use strict';

  var AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  var AR_DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

  /* ---------------- أرقام ---------------- */
  function num(v, dflt) {
    var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/[^\d.\-]/g, ''));
    return isFinite(n) ? n : (dflt || 0);
  }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function money(n) {
    n = round2(num(n));
    var s = Math.abs(n) % 1 === 0
      ? Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 0 })
      : Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? '-' : '') + s;
  }
  function egp(n, currency) { return money(n) + ' ' + (currency || 'ج.م'); }
  function pct(part, whole) {
    if (!whole) return 0;
    return Math.max(0, Math.min(100, Math.round((part / whole) * 100)));
  }

  /* ---------------- تواريخ (كل التواريخ نصية YYYY-MM-DD) ---------------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).slice(0, 10));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  function isoOf(d) { return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  /** يضيف عدد شهور مع تثبيت يوم الاستحقاق (لو الشهر أقصر ياخد آخر يوم فيه) */
  function addMonthsISO(iso, months, dueDay) {
    var d = parseISO(iso); if (!d) return iso;
    var day = dueDay || d.getUTCDate();
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + months;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    var dd = Math.min(day, daysInMonth(y, m));
    return isoOf(new Date(Date.UTC(y, m, dd)));
  }
  function daysBetween(fromISO, toISO) {
    var a = parseISO(fromISO), b = parseISO(toISO);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }
  function fmtShort(iso) {
    var d = parseISO(iso); if (!d) return '—';
    return pad2(d.getUTCDate()) + '/' + pad2(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear();
  }
  function fmtDate(iso) {
    var d = parseISO(iso); if (!d) return '—';
    return d.getUTCDate() + ' ' + AR_MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function fmtDateFull(iso) {
    var d = parseISO(iso); if (!d) return '—';
    return AR_DAYS[d.getUTCDay()] + ' ' + fmtDate(iso);
  }
  function monthKey(iso) { return String(iso || '').slice(0, 7); }
  function fmtMonth(key) {
    var p = String(key || '').split('-');
    if (p.length < 2) return key || '—';
    return AR_MONTHS[(+p[1] || 1) - 1] + ' ' + p[0];
  }
  function daysLateText(days) {
    if (days <= 0) return 'في الميعاد';
    if (days === 1) return 'متأخر يوم';
    if (days === 2) return 'متأخر يومين';
    if (days <= 10) return 'متأخر ' + days + ' أيام';
    return 'متأخر ' + days + ' يوم';
  }

  /* ---------------- جدول الأقساط ---------------- */
  /**
   * عقد: { total, down, months, firstDue, graceDays }
   * بيرجع مصفوفة أقساط: [{no, due, amount, applied, remaining, status}]
   * توزيع المدفوع بيبدأ من أقدم قسط.
   */
  function buildSchedule(contract, payments, todayInput) {
    var today = todayInput || todayISO();
    var total = round2(num(contract.total));
    var down = round2(num(contract.down));
    var months = Math.max(1, Math.round(num(contract.months, 1)));
    var financedC = Math.max(0, Math.round((total - down) * 100));
    var baseC = Math.floor(financedC / months);
    var lastC = financedC - baseC * (months - 1);
    var paidC = Math.round((payments || []).reduce(function (s, p) { return s + num(p.amount); }, 0) * 100);
    var pool = paidC;
    var firstDue = contract.firstDue || today;
    var dueDay = (parseISO(firstDue) || new Date()).getUTCDate();
    var out = [];
    for (var i = 0; i < months; i++) {
      var amountC = (i === months - 1) ? lastC : baseC;
      var appliedC = Math.min(pool, amountC);
      pool -= appliedC;
      var remainingC = amountC - appliedC;
      var due = i === 0 ? firstDue : addMonthsISO(firstDue, i, dueDay);
      var st;
      if (remainingC <= 0) st = 'paid';
      else if (due < today) st = 'late';
      else if (due === today) st = 'due';
      else st = 'upcoming';
      out.push({
        no: i + 1,
        due: due,
        amount: amountC / 100,
        applied: appliedC / 100,
        remaining: remainingC / 100,
        status: st,
        daysLate: (remainingC > 0 && due < today) ? daysBetween(due, today) : 0
      });
    }
    return out;
  }

  function contractTotals(contract, payments, todayInput) {
    var today = todayInput || todayISO();
    var sched = buildSchedule(contract, payments, today);
    var total = round2(num(contract.total));
    var down = round2(num(contract.down));
    var financed = round2(total - down);
    var paid = round2((payments || []).reduce(function (s, p) { return s + num(p.amount); }, 0));
    var outstanding = round2(Math.max(0, financed - paid));
    var overdueAmount = 0, overdueCount = 0, maxDays = 0, next = null, paidCount = 0;
    sched.forEach(function (r) {
      if (r.status === 'paid') paidCount++;
      if (r.status === 'late') { overdueAmount += r.remaining; overdueCount++; maxDays = Math.max(maxDays, r.daysLate); }
      if (!next && r.remaining > 0) next = r;
    });
    var grace = Math.max(0, Math.round(num(contract.graceDays, 0)));
    var statusKey, statusLabel;
    if (contract.status === 'cancelled') { statusKey = 'cancelled'; statusLabel = 'ملغي'; }
    else if (outstanding <= 0.005) { statusKey = 'closed'; statusLabel = 'مكتمل'; }
    else if (overdueCount && maxDays > grace) { statusKey = 'late'; statusLabel = 'متأخر'; }
    else if (overdueCount) { statusKey = 'due'; statusLabel = 'مستحق (سماح)'; }
    else { statusKey = 'active'; statusLabel = 'منتظم'; }
    return {
      total: total, down: down, financed: financed, paid: paid, outstanding: outstanding,
      schedule: sched, paidCount: paidCount, months: sched.length,
      overdueAmount: round2(overdueAmount), overdueCount: overdueCount, maxDaysLate: maxDays,
      next: next, statusKey: statusKey, statusLabel: statusLabel,
      progress: pct(paid, financed), grace: grace,
      shouldLock: statusKey === 'late'
    };
  }

  /* ---------------- أكواد فتح القفل (HMAC-SHA256) ---------------- */
  var K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function utf8(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        i++;
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function sha256Words(bytes) {
    var l = bytes.length, bitLen = l * 8;
    var total = (((l + 9) + 63) >> 6) << 6;
    var buf = new Uint8Array(total);
    buf.set(bytes);
    buf[l] = 0x80;
    var dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, Math.floor(bitLen / 4294967296));
    dv.setUint32(total - 4, bitLen >>> 0);
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Uint32Array(64);
    for (var off = 0; off < total; off += 64) {
      for (var t = 0; t < 16; t++) w[t] = dv.getUint32(off + t * 4);
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H;
  }
  function wordsToBytes(H) {
    var out = new Uint8Array(32);
    for (var i = 0; i < 8; i++) {
      out[i * 4] = (H[i] >>> 24) & 255; out[i * 4 + 1] = (H[i] >>> 16) & 255;
      out[i * 4 + 2] = (H[i] >>> 8) & 255; out[i * 4 + 3] = H[i] & 255;
    }
    return out;
  }
  function concatBytes(a, b) {
    var out = new Uint8Array(a.length + b.length);
    out.set(a); out.set(b, a.length);
    return out;
  }
  function hmacSha256(keyStr, msgStr) {
    var key = utf8(String(keyStr)), msg = utf8(String(msgStr));
    if (key.length > 64) key = wordsToBytes(sha256Words(key));
    var ipad = new Uint8Array(64), opad = new Uint8Array(64);
    for (var i = 0; i < 64; i++) { ipad[i] = (key[i] || 0) ^ 0x36; opad[i] = (key[i] || 0) ^ 0x5c; }
    var inner = wordsToBytes(sha256Words(concatBytes(ipad, msg)));
    return wordsToBytes(sha256Words(concatBytes(opad, inner)));
  }
  /** كود فتح القفل لقسط رقم n — نفس الحساب في تطبيق الأندرويد */
  function unlockCode(secret, installmentNo) {
    if (!secret) return '--------';
    var mac = hmacSha256(secret, 'INST-' + installmentNo);
    var v = ((mac[0] << 24) >>> 0) + (mac[1] << 16) + (mac[2] << 8) + mac[3];
    var code = String(v % 100000000);
    while (code.length < 8) code = '0' + code;
    return code;
  }
  function sha256Hex(str) {
    var bytes = wordsToBytes(sha256Words(utf8(String(str))));
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += ('0' + bytes[i].toString(16)).slice(-2);
    return out;
  }
  function randomSecret(len) {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    var rnd = new Uint8Array(len || 10);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(rnd);
    else for (var i = 0; i < rnd.length; i++) rnd[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < rnd.length; j++) s += chars[rnd[j] % chars.length];
    return s;
  }

  /* ---------------- تحقق من البيانات ---------------- */
  function imeiCheck(raw) {
    var s = String(raw || '').replace(/\D/g, '');
    if (!s) return { ok: false, empty: true, msg: '' };
    if (s.length !== 15) return { ok: false, msg: 'IMEI لازم يكون 15 رقم (المكتوب ' + s.length + ')' };
    var sum = 0;
    for (var i = 0; i < 15; i++) {
      var d = +s[i];
      if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return sum % 10 === 0 ? { ok: true, msg: 'IMEI سليم' } : { ok: false, msg: 'الرقم مش مطابق لخانة التحقق (راجعه تاني)' };
  }
  var GOVS = {
    '01': 'القاهرة', '02': 'الإسكندرية', '03': 'بورسعيد', '04': 'السويس', '11': 'دمياط', '12': 'الدقهلية',
    '13': 'الشرقية', '14': 'القليوبية', '15': 'كفر الشيخ', '16': 'الغربية', '17': 'المنوفية', '18': 'البحيرة',
    '19': 'الإسماعيلية', '21': 'الجيزة', '22': 'بني سويف', '23': 'الفيوم', '24': 'المنيا', '25': 'أسيوط',
    '26': 'سوهاج', '27': 'قنا', '28': 'أسوان', '29': 'الأقصر', '31': 'البحر الأحمر', '32': 'الوادي الجديد',
    '33': 'مطروح', '34': 'شمال سيناء', '35': 'جنوب سيناء', '88': 'خارج الجمهورية'
  };
  function nidCheck(raw) {
    var s = String(raw || '').replace(/\D/g, '');
    if (!s) return { ok: false, empty: true, msg: '' };
    if (s.length !== 14) return { ok: false, msg: 'الرقم القومي 14 رقم (المكتوب ' + s.length + ')' };
    var c = +s[0];
    if (c !== 2 && c !== 3) return { ok: false, msg: 'أول رقم في الرقم القومي لازم 2 أو 3' };
    var y = (c === 2 ? 1900 : 2000) + +s.slice(1, 3), m = +s.slice(3, 5), d = +s.slice(5, 7);
    if (m < 1 || m > 12 || d < 1 || d > 31) return { ok: false, msg: 'تاريخ الميلاد جوه الرقم غير صحيح' };
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return { ok: false, msg: 'تاريخ الميلاد جوه الرقم غير صحيح' };
    var gov = s.slice(7, 9);
    return {
      ok: true, msg: 'رقم قومي سليم',
      birth: y + '-' + pad2(m) + '-' + pad2(d),
      gov: GOVS[gov] || ('كود ' + gov),
      gender: (+s[12]) % 2 === 1 ? 'ذكر' : 'أنثى'
    };
  }
  function normPhone(raw) {
    var s = String(raw || '').replace(/\D/g, '');
    if (s.indexOf('0020') === 0) s = s.slice(4);
    if (s.indexOf('20') === 0 && s.length === 12) s = '0' + s.slice(2);
    return s;
  }
  function waLink(phone, text) {
    var s = normPhone(phone);
    if (s.indexOf('0') === 0) s = '20' + s.slice(1);
    if (s.length < 8) return '';
    return 'https://wa.me/' + s + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  /* ---------------- نصوص جاهزة ---------------- */
  function reminderText(ctx) {
    var shop = ctx.shopName || 'المحل';
    var shopPhone = ctx.shopPhone || '';
    var name = ctx.customerName || 'عميلنا العزيز';
    var device = ctx.deviceName || 'الجهاز';
    var lines = [];
    if (ctx.kind === 'late') {
      lines.push('السلام عليكم ' + name + '،');
      lines.push('تذكير من ' + shop + ' بخصوص جهاز ' + device + '.');
      lines.push('القسط المستحق: ' + egp(ctx.amount) + ' (' + daysLateText(ctx.daysLate) + ').');
      lines.push('تاريخ الاستحقاق كان ' + fmtShort(ctx.due) + '.');
      if (ctx.outstanding != null) lines.push('إجمالي المتبقي: ' + egp(ctx.outstanding) + '.');
      lines.push('برجاء السداد لتجنب إيقاف الجهاز.');
    } else if (ctx.kind === 'due') {
      lines.push('السلام عليكم ' + name + '،');
      lines.push('تذكير من ' + shop + ': قسط جهاز ' + device + ' مستحق يوم ' + fmtShort(ctx.due) + '.');
      lines.push('المطلوب: ' + egp(ctx.amount) + '.');
      if (ctx.outstanding != null) lines.push('إجمالي المتبقي: ' + egp(ctx.outstanding) + '.');
      lines.push('شكراً لتعاونك.');
    } else {
      lines.push('السلام عليكم ' + name + '،');
      lines.push('شكراً لسدادك. تم تحديث حساب جهاز ' + device + '.');
      if (ctx.outstanding != null) lines.push('المتبقي: ' + egp(ctx.outstanding) + '.');
      lines.push('— ' + shop);
    }
    if (shopPhone) lines.push(shopPhone);
    return lines.join('\n');
  }

  /* ---------------- CSV ---------------- */
  function csvCell(v) {
    var s = v == null ? '' : String(v);
    if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function toCSV(rows) {
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
  }

  /* ---------------- إحصائيات جاهزة ---------------- */
  function monthlyCollections(payments, month) {
    var map = {}, total = 0, count = 0;
    (payments || []).forEach(function (p) {
      if (month && monthKey(p.date) !== month) return;
      map[p.date] = (map[p.date] || 0) + num(p.amount);
      total += num(p.amount); count++;
    });
    var days = Object.keys(map).sort().reverse().map(function (d) { return { date: d, amount: round2(map[d]) }; });
    return { total: round2(total), count: count, days: days };
  }
  function byMethod(payments, month) {
    var map = {};
    (payments || []).forEach(function (p) {
      if (month && monthKey(p.date) !== month) return;
      var k = p.method || 'كاش';
      map[k] = (map[k] || 0) + num(p.amount);
    });
    return Object.keys(map).map(function (k) { return { method: k, amount: round2(map[k]) }; })
      .sort(function (a, b) { return b.amount - a.amount; });
  }

  return {
    AR_MONTHS: AR_MONTHS, AR_DAYS: AR_DAYS,
    num: num, round2: round2, money: money, egp: egp, pct: pct,
    todayISO: todayISO, parseISO: parseISO, isoOf: isoOf, addMonthsISO: addMonthsISO,
    daysBetween: daysBetween, fmtShort: fmtShort, fmtDate: fmtDate, fmtDateFull: fmtDateFull,
    monthKey: monthKey, fmtMonth: fmtMonth, daysLateText: daysLateText,
    buildSchedule: buildSchedule, contractTotals: contractTotals,
    hmacSha256: hmacSha256, unlockCode: unlockCode, randomSecret: randomSecret, sha256Hex: sha256Hex,
    imeiCheck: imeiCheck, nidCheck: nidCheck, normPhone: normPhone, waLink: waLink,
    reminderText: reminderText, toCSV: toCSV, monthlyCollections: monthlyCollections, byMethod: byMethod
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
