/* ===== نظام الفاتورة الإلكترونية — بيانات تجريبية ===== */
window.EINV_SEED = function () {
  'use strict';
  var VAT = 14;

  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function calc(items, discount) {
    var rows = items.map(function (l) { return { l: l, gross: r2(l.qty * l.price) }; });
    var sub = r2(rows.reduce(function (a, x) { return a + x.gross; }, 0));
    var disc = Math.min(r2(discount || 0), sub);
    var factor = sub > 0 ? (sub - disc) / sub : 0;
    var net = 0, vat = 0;
    rows.forEach(function (x) {
      x.net = r2(x.gross * factor);
      x.vat = r2(x.net * (x.l.vat == null ? VAT : x.l.vat) / 100);
      net = r2(net + x.net); vat = r2(vat + x.vat);
    });
    var d = r2((sub - disc) - net);
    if (rows.length && d) {
      var big = rows.slice().sort(function (a, b) { return b.gross - a.gross; })[0];
      big.net = r2(big.net + d); big.vat = r2(big.net * (big.l.vat == null ? VAT : big.l.vat) / 100);
      net = r2(net + d); vat = r2(rows.reduce(function (a, x) { return a + x.vat; }, 0));
    }
    return { sub: sub, disc: disc, net: net, vat: vat, total: r2(net + vat) };
  }

  var customers = [
    { id: 'C1', name: 'شركة مصر للتوريدات الصناعية', taxId: '200-145-336', phone: '0223456789', email: 'accounts@misr-supply.com', address: '١٢ شارع الجلاء — وسط البلد — القاهرة', gov: 'القاهرة', person: 'أ. طارق عبد العال' },
    { id: 'C2', name: 'مؤسسة الأمل للمقاولات', taxId: '310-882-114', phone: '0237654321', email: 'amal.contracting@mail.com', address: '٧ شارع الهرم — الجيزة', gov: 'الجيزة', person: 'م. سامي فؤاد' },
    { id: 'C3', name: 'محل النور للأدوات الكهربائية', taxId: '', phone: '01001234567', email: '', address: 'شارع السوق التجاري — العبور', gov: 'القليوبية', person: 'أ. محمد النور' },
    { id: 'C4', name: 'شركة دلتا للصناعات الغذائية', taxId: '550-771-902', phone: '0403334455', email: 'finance@deltafoods.com', address: 'المنطقة الصناعية — طنطا', gov: 'الغربية', person: 'أ. هبة الشاذلي' },
    { id: 'C5', name: 'م. أحمد سعيد — مقاول', taxId: '', phone: '01122334455', email: '', address: '١٠ شارع النصر — شبين القناطر', gov: 'القليوبية', person: 'م. أحمد سعيد' },
    { id: 'C6', name: 'شركة الرواد للمستلزمات الطبية', taxId: '620-334-118', phone: '0345566778', email: 'purchase@rowad-med.com', address: '٢١ شارع صفية زغلول — الإسكندرية', gov: 'الإسكندرية', person: 'د. منى عبد الرحمن' },
    { id: 'C7', name: 'سوبر ماركت المدينة', taxId: '', phone: '01099887766', email: '', address: 'الحي الأول — العبور', gov: 'القليوبية', person: 'أ. أشرف كامل' },
    { id: 'C8', name: 'شركة النيل للأثاث المكتبي', taxId: '410-229-877', phone: '0225556677', email: 'sales@nilefurniture.com', address: '٥ شارع مصطفى النحاس — مدينة نصر — القاهرة', gov: 'القاهرة', person: 'أ. وليد شوقي' }
  ];

  var items = [
    { id: 'I1', code: '100001', name: 'ورق طباعة A4 — رزمة ٥٠٠ ورقة', unit: 'رزمة', price: 85, vat: 14 },
    { id: 'I2', code: '100002', name: 'حبر طابعة ليزر أسود', unit: 'خرطوشة', price: 1250, vat: 14 },
    { id: 'I3', code: '100003', name: 'كابل كهرباء ٣×٢.٥ — لفة ١٠٠ متر', unit: 'لفة', price: 2400, vat: 14 },
    { id: 'I4', code: '100004', name: 'لمبة LED ١٢ وات', unit: 'قطعة', price: 45, vat: 14 },
    { id: 'I5', code: '100005', name: 'قفاز حماية — دستة', unit: 'دستة', price: 120, vat: 14 },
    { id: 'I6', code: '100006', name: 'ماسورة PVC ٢ بوصة', unit: 'قطعة', price: 95, vat: 14 },
    { id: 'I7', code: '200001', name: 'خدمة تركيب وصيانة', unit: 'ساعة', price: 250, vat: 14 },
    { id: 'I8', code: '300001', name: 'كرسي مكتبي دوّار', unit: 'قطعة', price: 1800, vat: 14 },
    { id: 'I9', code: '300002', name: 'مكتب خشبي ١٤٠ سم', unit: 'قطعة', price: 3200, vat: 14 },
    { id: 'I10', code: '100007', name: 'مادة لاصقة صناعية — كيلو', unit: 'كيلو', price: 310, vat: 14 },
    { id: 'I11', code: '100008', name: 'سلك لحام ٢ مم — كيلو', unit: 'كيلو', price: 180, vat: 14 },
    { id: 'I12', code: '200002', name: 'خدمة استشارة فنية — زيارة', unit: 'زيارة', price: 900, vat: 14 }
  ];

  function L(itemId, qty, price, vat) {
    var it = null;
    for (var i = 0; i < items.length; i++) if (items[i].id === itemId) it = items[i];
    return { itemId: itemId, code: it.code, name: it.name, unit: it.unit, qty: qty, price: price == null ? it.price : price, vat: vat == null ? it.vat : vat };
  }

  function inv(id, no, date, partyId, pay, lines, discount, paid, notes) {
    var t = calc(lines, discount);
    return {
      id: id, no: no, docNo: no, date: date, partyId: partyId, pay: pay, notes: notes || '',
      items: lines, discount: t.disc, subtotal: t.sub, net: t.net, vat: t.vat, total: t.total,
      paid: paid || 0, uuid: '', etaStatus: 'ready'
    };
  }

  var invoices = [
    inv('IV1', 'INV-2026-0001', '2026-11-03', 'C1', 'credit', [L('I1', 40), L('I2', 4), L('I5', 20)], 0, 0, 'توريد مستلزمات مكتبية — أمر شراء ٤٤١٢'),
    inv('IV2', 'INV-2026-0002', '2026-11-05', 'C3', 'cash', [L('I4', 120), L('I6', 60)], 0, 0, 'بيع نقدي'),
    inv('IV3', 'INV-2026-0003', '2026-11-08', 'C4', 'credit', [L('I5', 45), L('I10', 30), L('I11', 25)], 150, 0, 'مستلزمات خط الإنتاج'),
    inv('IV4', 'INV-2026-0004', '2026-11-11', 'C2', 'credit', [L('I3', 6), L('I7', 16)], 0, 5000, 'أعمال تركيب لوحة توزيع — دفعة مقدمة ٥٠٠٠'),
    inv('IV5', 'INV-2026-0005', '2026-11-14', 'C6', 'bank', [L('I1', 60), L('I5', 40)], 0, 0, 'تحويل بنكي — بنك مصر'),
    inv('IV6', 'INV-2026-0006', '2026-11-17', 'C7', 'cash', [L('I4', 80), L('I11', 10)], 0, 0, ''),
    inv('IV7', 'INV-2026-0007', '2026-11-20', 'C8', 'credit', [L('I8', 12), L('I9', 6)], 800, 0, 'تجهيز مكاتب الإدارة'),
    inv('IV8', 'INV-2026-0008', '2026-11-23', 'C1', 'credit', [L('I3', 4), L('I6', 40), L('I10', 15)], 0, 12000, ''),
    inv('IV9', 'INV-2026-0009', '2026-11-26', 'C5', 'cash', [L('I7', 24), L('I3', 3)], 0, 0, 'أعمال كهرباء موقع العبور'),
    inv('IV10', 'INV-2026-0010', '2026-11-29', 'C4', 'credit', [L('I1', 100), L('I2', 6), L('I5', 30)], 0, 0, ''),
    inv('IV11', 'INV-2026-0011', '2026-12-02', 'C2', 'credit', [L('I7', 32), L('I6', 80)], 0, 8000, 'استكمال أعمال الموقع'),
    inv('IV12', 'INV-2026-0012', '2026-12-04', 'C6', 'bank', [L('I5', 60), L('I10', 20), L('I1', 30)], 0, 0, ''),
    inv('IV13', 'INV-2026-0013', '2026-12-06', 'C3', 'cash', [L('I4', 200), L('I11', 15)], 100, 0, ''),
    inv('IV14', 'INV-2026-0014', '2026-12-08', 'C8', 'credit', [L('I9', 4), L('I8', 8), L('I7', 6)], 0, 0, 'توريد وتركيب أثاث'),
    inv('IV15', 'INV-2026-0015', '2026-12-10', 'C1', 'credit', [L('I2', 3), L('I3', 5), L('I12', 2)], 0, 0, 'استشارة فنية وخط توريد'),
    inv('IV16', 'INV-2026-0016', '2026-12-11', 'C7', 'cash', [L('I4', 60), L('I1', 20), L('I5', 10)], 0, 0, '')
  ];

  function credit(id, no, date, invoiceId, partyId, lines, reason) {
    var t = calc(lines, 0);
    return {
      id: id, no: no, docNo: no, date: date, invoiceId: invoiceId, partyId: partyId, reason: reason,
      items: lines, discount: 0, subtotal: t.sub, net: t.net, vat: t.vat, total: t.total, uuid: '', etaStatus: 'ready'
    };
  }

  var credits = [
    credit('CR1', 'CN-2026-0001', '2026-11-19', 'IV5', 'C6', [L('I5', 10)], 'مرتجع: ١٠ دستات قفاز مقاس غير مطابق'),
    credit('CR2', 'CN-2026-0002', '2026-12-09', 'IV14', 'C8', [L('I8', 2)], 'مرتجع: كرسيين بخلل في القاعدة')
  ];

  return {
    company: {
      name: 'شركة النور للتجارة والتوريدات',
      nameEn: 'Al Nour Trading & Supplies Co.',
      activity: 'تجارة الجملة في مستلزمات المصانع والأدوات الكهربائية',
      activityCode: '4663',
      address: '٢٧ شارع الجيش — العبور — القليوبية',
      gov: 'القليوبية',
      city: 'العبور',
      phone: '0100 821 9417',
      email: 'info@alnour-trade.com',
      cr: '124578',
      taxId: '214-583-770',
      currency: 'EGP'
    },
    settings: {
      vatRate: 14,
      invPrefix: 'INV',
      cnPrefix: 'CN',
      eta: { trn: '214-583-770', activity: '4663', env: 'preprod', clientId: '', clientSecret: '' },
      footerNote: 'هذه الفاتورة صادرة إلكترونيًا — لا يُعتمد عليها إلا بعد سداد المستحق.'
    },
    customers: customers,
    items: items,
    invoices: invoices,
    credits: credits,
    users: [{ name: 'هاني بكر', title: 'مدير المنشأة' }]
  };
};
