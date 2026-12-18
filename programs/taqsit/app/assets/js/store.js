/* ============================================================
   store.js — التخزين المحلي (localStorage) وإدارة البيانات
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
var Store = (function () {
  'use strict';

  var DEMO = !!window.TAQSIT_DEMO;
  var KEY = DEMO ? 'mobile_installments_demo_v1' : 'mobile_installments_v1';
  var MIRROR = KEY + '_mirror';
  var state = null;

  function blank() {
    return {
      v: 1,
      shop: { name: '', phone: '01008219417', phone2: '01222903071', address: '', currency: 'ج.م' },
      settings: { graceDays: 3, defaultMonths: 12, theme: 'light', contractSeq: 1, receiptSeq: 1 },
      trialStart: 0, fp: '', lic: null,
      customers: [], devices: [], contracts: [], payments: []
    };
  }

  function readKey(k) {
    try {
      var raw = localStorage.getItem(k);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      return obj;
    } catch (e) {
      return null;
    }
  }

  function load() {
    var main = readKey(KEY);
    var mirror = readKey(MIRROR);
    var pick = main;
    // النسخة المرآة خطة إنقاذ لو الملف الأساسي اتلف
    if (!pick) pick = mirror;
    else if (mirror && (+mirror.savedAt || 0) > (+main.savedAt || 0)) pick = mirror;
    if (!pick) { state = blank(); return state; }
    state = merge(blank(), pick);
    if (main && mirror && pick === mirror) {
      try { localStorage.setItem(KEY, JSON.stringify(mirror)); } catch (e) {}
    }
    return state;
  }

  function merge(base, saved) {
    var out = base;
    ['shop', 'settings'].forEach(function (k) {
      if (saved[k]) for (var p in saved[k]) if (Object.prototype.hasOwnProperty.call(saved[k], p)) out[k][p] = saved[k][p];
    });
    ['customers', 'devices', 'contracts', 'payments'].forEach(function (k) {
      if (Array.isArray(saved[k])) out[k] = saved[k];
    });
    if (typeof saved.v === 'number') out.v = saved.v;
    if (saved.trialStart) out.trialStart = +saved.trialStart;
    if (saved.fp) out.fp = saved.fp;
    if (saved.lic) out.lic = saved.lic;
    return out;
  }

  function save() {
    try {
      state.savedAt = Date.now();
      var payload = JSON.stringify(state);
      localStorage.setItem(KEY, payload);
      try { localStorage.setItem(MIRROR, payload); } catch (e2) {}
      return true;
    } catch (e) {
      if (typeof UI !== 'undefined') UI.toast('مساحة التخزين اتملّت — نزّل نسخة احتياطية وامسح بيانات قديمة', 'bad');
      return false;
    }
  }

  function s() { return state || load(); }
  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad(n, len) { var t = String(n); while (t.length < len) t = '0' + t; return t; }

  /* ---------------- العملاء ---------------- */
  function customers() { return s().customers.slice(); }
  function customer(id) { return s().customers.filter(function (c) { return c.id === id; })[0] || null; }
  function saveCustomer(data) {
    var st = s();
    if (data.id) {
      var i = st.customers.findIndex(function (c) { return c.id === data.id; });
      if (i > -1) st.customers[i] = Object.assign({}, st.customers[i], data);
    } else {
      data.id = uid('cus');
      data.createdAt = new Date().toISOString();
      st.customers.unshift(data);
    }
    save();
    return data;
  }
  function deleteCustomer(id) {
    var st = s();
    var hasContracts = st.contracts.some(function (c) { return c.customerId === id; });
    if (hasContracts) return false;
    st.customers = st.customers.filter(function (c) { return c.id !== id; });
    save();
    return true;
  }

  /* ---------------- الأجهزة ---------------- */
  function devices() { return s().devices.slice(); }
  function device(id) { return s().devices.filter(function (d) { return d.id === id; })[0] || null; }
  function saveDevice(data) {
    var st = s();
    if (data.id) {
      var i = st.devices.findIndex(function (d) { return d.id === data.id; });
      if (i > -1) st.devices[i] = Object.assign({}, st.devices[i], data);
    } else {
      data.id = uid('dev');
      data.createdAt = new Date().toISOString();
      if (!data.status) data.status = 'stock';
      st.devices.unshift(data);
    }
    save();
    return data;
  }
  function deleteDevice(id) {
    var st = s();
    var used = st.contracts.some(function (c) { return c.deviceId === id && c.status !== 'cancelled'; });
    if (used) return false;
    st.devices = st.devices.filter(function (d) { return d.id !== id; });
    save();
    return true;
  }
  function deviceLabel(d) {
    if (!d) return 'جهاز محذوف';
    return [d.brand, d.model, d.storage].filter(Boolean).join(' ');
  }

  /* ---------------- العقود ---------------- */
  function contracts() { return s().contracts.slice(); }
  function contract(id) { return s().contracts.filter(function (c) { return c.id === id; })[0] || null; }
  function nextContractCode() {
    var st = s();
    var code = 'C-' + pad(st.settings.contractSeq, 4);
    st.settings.contractSeq = (st.settings.contractSeq || 1) + 1;
    return code;
  }
  function saveContract(data) {
    var st = s();
    if (data.id) {
      var i = st.contracts.findIndex(function (c) { return c.id === data.id; });
      if (i > -1) st.contracts[i] = Object.assign({}, st.contracts[i], data);
      save();
      return st.contracts[i];
    }
    data.id = uid('con');
    data.code = data.code || nextContractCode();
    data.createdAt = new Date().toISOString();
    data.status = data.status || 'active';
    data.lockState = data.lockState || 'unknown';
    data.deviceSecret = data.deviceSecret || Logic.randomSecret(10);
    st.contracts.unshift(data);
    // الجهاز يتحول لمبيوع
    var dv = st.devices.filter(function (d) { return d.id === data.deviceId; })[0];
    if (dv) dv.status = 'sold';
    save();
    return data;
  }
  function cancelContract(id) {
    var st = s();
    var c = st.contracts.filter(function (x) { return x.id === id; })[0];
    if (!c) return false;
    c.status = 'cancelled';
    var dv = st.devices.filter(function (d) { return d.id === c.deviceId; })[0];
    if (dv) dv.status = 'stock';
    save();
    return true;
  }
  function paymentsOf(contractId) {
    return s().payments.filter(function (p) { return p.contractId === contractId; })
      .sort(function (a, b) { return (a.date < b.date) ? -1 : (a.date > b.date) ? 1 : 0; });
  }
  function totalsOf(c) { return Logic.contractTotals(c, paymentsOf(c.id)); }

  /* ---------------- المدفوعات ---------------- */
  function payments() {
    return s().payments.slice().sort(function (a, b) {
      return (a.date === b.date) ? (b.createdAt || '').localeCompare(a.createdAt || '') : (a.date < b.date ? 1 : -1);
    });
  }
  function addPayment(data) {
    var st = s();
    var p = {
      id: uid('pay'),
      contractId: data.contractId,
      date: data.date || Logic.todayISO(),
      amount: Logic.round2(Logic.num(data.amount)),
      method: data.method || 'كاش',
      note: data.note || '',
      receiptNo: 'R-' + pad(st.settings.receiptSeq, 5),
      createdAt: new Date().toISOString()
    };
    st.settings.receiptSeq = (st.settings.receiptSeq || 1) + 1;
    st.payments.unshift(p);
    save();
    return p;
  }
  function deletePayment(id) {
    var st = s();
    var before = st.payments.length;
    st.payments = st.payments.filter(function (p) { return p.id !== id; });
    save();
    return st.payments.length < before;
  }
  function payment(id) { return s().payments.filter(function (p) { return p.id === id; })[0] || null; }

  /* ---------------- إعدادات ---------------- */
  function setShop(data) { Object.assign(s().shop, data); save(); }
  function setSettings(data) { Object.assign(s().settings, data); save(); }

  /* ---------------- نسخ احتياطي ---------------- */
  function exportJSON() { return JSON.stringify(s(), null, 2); }
  function importJSON(text) {
    var parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') throw new Error('الملف غير صالح');
    if (!Array.isArray(parsed.contracts) && !Array.isArray(parsed.customers)) throw new Error('الملف مش نسخة احتياطية من البرنامج');
    state = merge(blank(), parsed);
    save();
    return true;
  }
  function wipe() {
    var keep = { trialStart: s().trialStart, fp: s().fp, lic: s().lic };
    state = blank();
    state.trialStart = keep.trialStart; state.fp = keep.fp; state.lic = keep.lic;
    save();
  }
  function sizeKB() {
    try { return Math.round((localStorage.getItem(KEY) || '').length / 1024); } catch (e) { return 0; }
  }

  /* ---------------- بيانات تجريبية ---------------- */
  function seedDemo() {
    var t = Logic.todayISO();
    var keep = { trialStart: s().trialStart, fp: s().fp, lic: s().lic };
    var firstDueAgo = Logic.addMonthsISO(t, -3, 5);
    state = blank();
    state.trialStart = keep.trialStart; state.fp = keep.fp; state.lic = keep.lic;
    state.shop.name = 'محل تجريبي للموبايلات';
    state.shop.address = 'شارع الجيش — العبور';
    state.settings.contractSeq = 5;
    state.settings.receiptSeq = 9;

    var c1 = { id: uid('cus'), name: 'أحمد سيد محمد', nid: '', phone: '', phone2: '', address: 'الحي الأول — العبور', job: 'موظف', notes: '', createdAt: new Date().toISOString() };
    var c2 = { id: uid('cus'), name: 'منى إبراهيم حسن', nid: '', phone: '', phone2: '', address: 'الحي الثاني — العبور', job: 'مدرّسة', notes: '', createdAt: new Date().toISOString() };
    var c3 = { id: uid('cus'), name: 'مصطفى كامل عبد الله', nid: '', phone: '', phone2: '', address: 'مدينة نصر — القاهرة', job: 'سواق', notes: '', createdAt: new Date().toISOString() };
    var c4 = { id: uid('cus'), name: 'هدى فتحي السيد', nid: '', phone: '', phone2: '', address: 'الحي الثالث — العبور', job: 'صيدلانية', notes: '', createdAt: new Date().toISOString() };
    state.customers = [c1, c2, c3, c4];

    var d1 = { id: uid('dev'), brand: 'سامسونج', model: 'Galaxy A15', storage: '128 جيجا', color: 'أسود', imei: '', serial: '', cost: 7200, cashPrice: 8200, supplier: 'تاجر الجملة', status: 'sold', notes: '', createdAt: new Date().toISOString() };
    var d2 = { id: uid('dev'), brand: 'شاومي', model: 'Redmi 13C', storage: '128 جيجا', color: 'أزرق', imei: '', serial: '', cost: 5400, cashPrice: 6200, supplier: 'تاجر الجملة', status: 'sold', notes: '', createdAt: new Date().toISOString() };
    var d3 = { id: uid('dev'), brand: 'أوبو', model: 'A78', storage: '256 جيجا', color: 'أخضر', imei: '', serial: '', cost: 8900, cashPrice: 10200, supplier: 'تاجر الجملة', status: 'sold', notes: '', createdAt: new Date().toISOString() };
    var d4 = { id: uid('dev'), brand: 'ريلمي', model: 'C55', storage: '128 جيجا', color: 'ذهبي', imei: '', serial: '', cost: 5100, cashPrice: 5900, supplier: 'تاجر الجملة', status: 'stock', notes: 'جهاز متاح للبيع', createdAt: new Date().toISOString() };
    state.devices = [d1, d2, d3, d4];

    var k1 = {
      id: uid('con'), code: 'C-0001', customerId: c1.id, deviceId: d1.id,
      cashPrice: 8200, total: 9800, down: 1800, months: 8,
      firstDue: Logic.addMonthsISO(t, -2, 5), graceDays: 3,
      deviceSecret: 'K7M4Q2XW9B', status: 'active', lockState: 'unknown',
      notes: 'القسط يوم 5 كل شهر', createdAt: new Date().toISOString()
    };
    var k2 = {
      id: uid('con'), code: 'C-0002', customerId: c2.id, deviceId: d2.id,
      cashPrice: 6200, total: 7400, down: 1400, months: 10,
      firstDue: Logic.addMonthsISO(t, -3, 2), graceDays: 3,
      deviceSecret: 'R3T8Y5U1P6', status: 'active', lockState: 'locked',
      notes: '', createdAt: new Date().toISOString()
    };
    var k3 = {
      id: uid('con'), code: 'C-0003', customerId: c3.id, deviceId: d3.id,
      cashPrice: 10200, total: 12600, down: 3000, months: 12,
      firstDue: Logic.addMonthsISO(t, -1, 20), graceDays: 5,
      deviceSecret: 'H2J9L4N7V3', status: 'active', lockState: 'unknown',
      notes: '', createdAt: new Date().toISOString()
    };
    state.contracts = [k1, k2, k3];

    function pay(cid, monthsBack, amount, method, note) {
      var p = {
        id: uid('pay'), contractId: cid, date: Logic.addMonthsISO(t, -monthsBack, 6),
        amount: amount, method: method, note: note || '',
        receiptNo: 'R-' + pad(state.settings.receiptSeq++, 5), createdAt: new Date().toISOString()
      };
      state.payments.push(p);
    }
    // عقد 1: قسطين مدفوعين، والتالت متأخر 9 أيام
    pay(k1.id, 2, 1000, 'كاش');
    pay(k1.id, 0, 1000, 'فودافون كاش');
    // عقد 2: 3 أقساط مدفوعين، والرابع متأخر
    pay(k2.id, 3, 600, 'كاش');
    pay(k2.id, 2, 600, 'كاش');
    pay(k2.id, 0, 600, 'انستاباي');
    // عقد 3: منتظم
    pay(k3.id, 1, 800, 'انستاباي');
    pay(k3.id, 0, 800, 'كاش');

    save();
    return state;
  }

  return {
    load: load, save: save, state: s, blank: blank,
    customers: customers, customer: customer, saveCustomer: saveCustomer, deleteCustomer: deleteCustomer,
    devices: devices, device: device, saveDevice: saveDevice, deleteDevice: deleteDevice, deviceLabel: deviceLabel,
    contracts: contracts, contract: contract, saveContract: saveContract, cancelContract: cancelContract,
    paymentsOf: paymentsOf, totalsOf: totalsOf,
    payments: payments, addPayment: addPayment, deletePayment: deletePayment, payment: payment,
    setShop: setShop, setSettings: setSettings,
    exportJSON: exportJSON, importJSON: importJSON, wipe: wipe, sizeKB: sizeKB, seedDemo: seedDemo,
    uid: uid
  };
})();
