/* نظام إدارة المبيعات والمشتريات والمخزون + النظام الذكي — م. هاني بكر */
(function () {
  'use strict';
  var KEY = 'smart.v1';
  var SD = window.SEED_DATA;
  var DB = null;

  /* ---------- أدوات ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(n) { return (Math.round(n || 0)).toLocaleString('en-US'); }
  function money(n) { return num(n) + ' ج.م'; }
  function toast(msg, kind) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast show ' + (kind || '');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.className = 'toast'; }, 2600);
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function mKey(ds) { return String(ds).slice(0, 7); }
  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function mLabel(k) { var p = k.split('-'); return MON[+p[1] - 1] + ' ' + p[0]; }
  function dLabel(ds) { var p = String(ds).split('-'); return (+p[2]) + ' ' + MON[+p[1] - 1]; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.items && o.campaigns && o.inspections && o.production) return o;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(SD));
  }
  function save() { if (guest) return; try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }

  var M = {};
  function maps() {
    M.item = {}; M.cust = {}; M.sup = {}; M.wh = {};
    DB.items.forEach(function (x) { M.item[x.id] = x; });
    DB.customers.forEach(function (x) { M.cust[x.id] = x; });
    DB.suppliers.forEach(function (x) { M.sup[x.id] = x; });
    DB.wh.forEach(function (x) { M.wh[x.id] = x; });
  }
  function it(id) { return M.item[id] || { name: '—', unit: '', cost: 0, price: 0 }; }
  function cu(id) { return M.cust[id] || { name: '—' }; }
  function sp(id) { return M.sup[id] || { name: '—' }; }
  function whName(id) { return (M.wh[id] || { name: '—' }).name; }

  function balances() {
    var b = {};
    DB.moves.forEach(function (m) {
      b[m.item] = b[m.item] || { total: 0, byWh: {} };
      b[m.item].total += m.qty;
      b[m.item].byWh[m.wh] = (b[m.item].byWh[m.wh] || 0) + m.qty;
    });
    return b;
  }
  function stockValue() {
    var b = balances(), v = 0;
    DB.items.forEach(function (x) { v += ((b[x.id] || {}).total || 0) * x.cost; });
    return v;
  }

  /* مبيعات ومشتريات ومصروفات حسب الشهر */
  function monthAgg() {
    var agg = {};
    DB.months.forEach(function (mo) {
      var k = mo.y + '-' + pad(mo.m);
      agg[k] = { key: k, label: mLabel(k), sales: 0, cost: 0, profit: 0, purch: 0, collected: 0, paid: 0, invoices: 0 };
    });
    function slot(k) { if (!agg[k]) { agg[k] = { key: k, label: mLabel(k), sales: 0, cost: 0, profit: 0, purch: 0, collected: 0, paid: 0, invoices: 0 }; } return agg[k]; }
    DB.invoices.forEach(function (iv) {
      var s = slot(mKey(iv.date));
      s.sales += iv.total; s.invoices++; s.collected += iv.paid || 0;
      iv.lines.forEach(function (ln) { s.cost += ln.qty * it(ln.item).cost; });
    });
    DB.returns.forEach(function (rt) {
      var s = slot(mKey(rt.date));
      s.sales -= rt.qty * rt.price;
      s.cost -= rt.qty * it(rt.item).cost;
    });
    DB.purchases.forEach(function (po) {
      var s = slot(mKey(po.date));
      s.purch += po.total;
      if (po.paid) s.paid += po.total;
    });
    Object.keys(agg).forEach(function (k) { agg[k].profit = agg[k].sales - agg[k].cost; });
    return Object.keys(agg).sort().map(function (k) { return agg[k]; });
  }
  function thisMonth() { var a = monthAgg(); return a[a.length - 1] || { sales: 0, profit: 0, purch: 0, collected: 0, invoices: 0 }; }
  function prevMonth() { var a = monthAgg(); return a[a.length - 2] || { sales: 0, profit: 0 }; }

  /* توقع الشهر القادم: متوسط آخر ٣ شهور + ميل بسيط */
  function forecast() {
    var a = monthAgg().slice(-4);
    if (a.length < 3) return 0;
    var last3 = a.slice(-3).map(function (x) { return x.sales; });
    var avg = (last3[0] + last3[1] + last3[2]) / 3;
    var trend = (last3[2] - last3[0]) / 2;
    return Math.max(0, Math.round(avg + trend * 0.8));
  }

  function topItems(n) {
    var t = {};
    DB.invoices.forEach(function (iv) {
      iv.lines.forEach(function (ln) {
        var x = t[ln.item] = t[ln.item] || { id: ln.item, qty: 0, rev: 0, profit: 0 };
        x.qty += ln.qty; x.rev += ln.qty * ln.price * (1 - (ln.disc || 0) / 100);
        x.profit += ln.qty * (ln.price * (1 - (ln.disc || 0) / 100) - it(ln.item).cost);
      });
    });
    return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.rev - a.rev; }).slice(0, n || 5);
  }
  function topCustomers(n) {
    var t = {};
    DB.invoices.forEach(function (iv) {
      var x = t[iv.customer] = t[iv.customer] || { id: iv.customer, rev: 0, inv: 0, due: 0 };
      x.rev += iv.total; x.inv++; x.due += (iv.total - (iv.paid || 0));
    });
    return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b.rev - a.rev; }).slice(0, n || 5);
  }
  function supplierDues() {
    var t = {};
    DB.purchases.forEach(function (po) {
      var x = t[po.supplier] = t[po.supplier] || { id: po.supplier, total: 0, due: 0, orders: 0 };
      x.total += po.total; x.orders++;
      if (!po.paid) x.due += po.total;
    });
    return t;
  }
  /* متوسط الاستهلاك الشهري لكل صنف */
  function avgUse() {
    var u = {}, n = DB.months.length || 1;
    DB.moves.forEach(function (m) { if (m.type === 'out') u[m.item] = (u[m.item] || 0) - m.qty; });
    Object.keys(u).forEach(function (k) { u[k] = u[k] / n; });
    return u;
  }
  function alerts() {
    var b = balances(), use = avgUse(), out = [];
    DB.items.forEach(function (x) {
      var q = (b[x.id] || {}).total || 0;
      var avg = use[x.id] || 0;
      var need = Math.max(x.reorder, Math.ceil(avg * 1.2));
      if (q <= x.reorder) {
        out.push({ kind: q <= Math.ceil(x.reorder / 2) ? 'danger' : 'warn', item: x, qty: q, avg: avg, suggest: Math.max(need - q, 1) });
      }
    });
    return out.sort(function (a, b2) { return a.qty - b2.qty; });
  }

  /* ---------- رسم بياني ---------- */
  function barChart(rows, opt) {
    opt = opt || {};
    var w = 100, h = 40, max = Math.max.apply(null, rows.map(function (r) { return r.value; }).concat([1]));
    var bw = w / rows.length * 0.62, gap = w / rows.length;
    var bars = rows.map(function (r, i) {
      var bh = (r.value / max) * (h - 8);
      var x = i * gap + (gap - bw) / 2;
      return '<rect x="' + x.toFixed(2) + '" y="' + (h - bh - 4).toFixed(2) + '" width="' + bw.toFixed(2) + '" height="' + bh.toFixed(2) +
        '" rx="1.2" fill="' + (i === rows.length - 1 ? '#0d6b5f' : '#9fd6cb') + '"></rect>' +
        '<text x="' + (x + bw / 2).toFixed(2) + '" y="' + (h - 0.4).toFixed(2) + '" font-size="2.6" fill="#5b6b66" text-anchor="middle">' + esc(r.label) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:' + (opt.height || 150) + 'px;display:block" preserveAspectRatio="none">' + bars + '</svg>';
  }

  /* ---------- الأدوار والحماية بكلمة سر ---------- */
  var ROLES = {
    owner: { label: 'مالك', routes: ['dash', 'sales', 'purch', 'stock', 'mkt', 'qual', 'prod', 'smart', 'users', 'guide'], admin: true },
    sales: { label: 'مبيعات', routes: ['dash', 'sales', 'mkt', 'guide'] },
    store: { label: 'أمين مخزن', routes: ['stock', 'purch', 'prod', 'guide'] },
    acc: { label: 'محاسب', routes: ['dash', 'sales', 'purch', 'smart', 'guide'] },
    qual: { label: 'جودة', routes: ['qual', 'prod', 'smart', 'guide'] }
  };
  var AUTH = { user: null };
  var guest = false, ownerDb = null;
  function openGuest() { ownerDb = DB; DB = JSON.parse(JSON.stringify(SD)); guest = true; AUTH.user = {id:'demo',name:'بيانات تجريبية',role:'owner'}; }
  function exitGuest() { if (!guest) return; DB = ownerDb; ownerDb = null; guest = false; AUTH.user = null; }
  function roleOf(u) { return ROLES[u && u.role] || ROLES.sales; }
  function allowed(route) { if (guest && route === 'users') return false; return AUTH.user ? roleOf(AUTH.user).routes.indexOf(route) > -1 : false; }
  function firstRoute() { var r = roleOf(AUTH.user).routes; return r[0] || 'dash'; }
  function sess() { try { return sessionStorage.getItem('smart.sess'); } catch (e) { return null; } }
  function setSess(id) { try { id ? sessionStorage.setItem('smart.sess', id) : sessionStorage.removeItem('smart.sess'); } catch (e) {} }
  function rndSalt() {
    var a = new Uint8Array(16);
    try { crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
    return [].map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function hashPw(pw, salt) {
    var txt = 'smart|' + salt + '|' + pw;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt)).then(function (buf) {
        return [].map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    var h = 5381;
    for (var i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0;
    return Promise.resolve('f' + (h >>> 0).toString(16));
  }

  /* ---------- واجهة ---------- */
  var ROUTES = {
    dash: { t: 'لوحة التحكم', s: 'نظرة سريعة على الشغل' },
    sales: { t: 'المبيعات', s: 'فواتير ومرتجعات' },
    purch: { t: 'المشتريات', s: 'أوامر شراء وموردين' },
    stock: { t: 'المخزون', s: 'أرصدة الأصناف والمخازن' },
    mkt: { t: 'التسويق', s: 'حملات وقنوات وعائد على الإنفاق' },
    qual: { t: 'الجودة', s: 'فحوصات ونسب رفض وإجراءات تصحيحية' },
    prod: { t: 'الإنتاج', s: 'أوامر تشغيل وخطوط ومواد وهالك' },
    smart: { t: 'النظام الذكي', s: 'تنبيهات وتحليلات وتوقعات' },
    users: { t: 'المستخدمين والصلاحيات', s: 'كل مستخدم بيشوف الأقسام المسموح له بيها بس' },
    guide: { t: 'دليل التشغيل', s: 'شرح كل قسم خطوة بخطوة — شغال أوفلاين' }
  };
  var state = { route: 'dash', salesTab: 'inv', q: '', wh: 'all' };

  function parseHash() {
    var h = (location.hash || '#/dash').replace(/^#\/?/, '');
    var p = h.split('?')[0];
    return ROUTES[p] ? p : 'dash';
  }

  function kpi(label, value, sub, tone) {
    return '<div class="kpi ' + (tone || '') + '"><div class="k-l">' + esc(label) + '</div><div class="k-v">' + value + '</div><div class="k-s">' + (sub || '') + '</div></div>';
  }
  function chip(txt, tone) { return '<span class="chip ' + (tone || '') + '">' + esc(txt) + '</span>'; }

  function viewDash() {
    var tm = thisMonth(), pm = prevMonth(), agg = monthAgg();
    var al = alerts();
    var due = topCustomers(99).reduce(function (s, c) { return s + c.due; }, 0);
    var growth = pm.sales ? Math.round(((tm.sales - pm.sales) / pm.sales) * 100) : 0;
    var latest = DB.invoices.slice().sort(function (a, b) { return b.date < a.date ? -1 : 1; }).slice(0, 5);
    return '' +
      '<div class="grid kpis">' +
        kpi('مبيعات الشهر', money(tm.sales), (growth >= 0 ? '▲ ' : '▼ ') + Math.abs(growth) + '% عن الشهر اللي فات', growth >= 0 ? 'ok' : 'bad') +
        kpi('أرباح الشهر', money(tm.profit), tm.sales ? 'هامش ' + Math.round(tm.profit / tm.sales * 100) + '%' : '') +
        kpi('مشتريات الشهر', money(tm.purch), 'مستحق للموردين ' + money(Object.keys(supplierDues()).reduce(function (s, k) { return s + supplierDues()[k].due; }, 0))) +
        kpi('تحصيل الشهر', money(tm.collected), 'مستحق من العملاء ' + money(due), due > 0 ? 'warn' : '') +
        kpi('قيمة المخزون', money(stockValue()), DB.items.length + ' صنف · ' + DB.wh.length + ' مخازن') +
        kpi('تنبيهات النواقص', num(al.length) + ' صنف', al.length ? 'محتاجة إعادة طلب' : 'كل حاجة تمام', al.length ? 'bad' : 'ok') +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>المبيعات آخر ٦ شهور</h2><span class="muted tiny">شهر ' + esc(mLabel(agg[agg.length - 1].key)) + '</span></div>' +
        barChart(agg.map(function (x) { return { label: x.label.split(' ')[0], value: x.sales }; })) +
        '<div class="rowline"><span>إجمالي ٦ شهور</span><b>' + money(agg.reduce(function (s, x) { return s + x.sales; }, 0)) + '</b></div>' +
        '<div class="rowline"><span>توقع الشهر القادم</span><b>' + money(forecast()) + '</b></div>' +
      '</div>' +
      '<div class="two">' +
        '<div class="card"><div class="card-h"><h2>آخر الفواتير</h2><a class="link" href="#/sales">الكل</a></div>' +
          latest.map(function (iv) {
            return '<div class="rowline"><span><b>' + esc(iv.no) + '</b> · ' + esc(cu(iv.customer).name) + '<br><span class="muted tiny">' + dLabel(iv.date) + '</span></span><b>' + money(iv.total) + '</b></div>';
          }).join('') + '</div>' +
        '<div class="card"><div class="card-h"><h2>نواقص محتاجة طلب</h2><a class="link" href="#/smart">التفاصيل</a></div>' +
          (al.length ? al.slice(0, 5).map(function (a) {
            return '<div class="rowline"><span>' + esc(a.item.name) + '<br><span class="muted tiny">رصيد ' + num(a.qty) + ' · حد الطلب ' + num(a.item.reorder) + '</span></span>' + chip('اطلب ' + num(a.suggest), a.kind === 'danger' ? 'bad' : 'warn') + '</div>';
          }).join('') : '<div class="empty">مفيش نواقص دلوقتي</div>') + '</div>' +
      '</div>';
  }

  function viewSales() {
    var tab = state.salesTab;
    var head = '<div class="tabs"><button class="tab ' + (tab === 'inv' ? 'on' : '') + '" data-tab="inv">الفواتير (' + DB.invoices.length + ')</button>' +
      '<button class="tab ' + (tab === 'ret' ? 'on' : '') + '" data-tab="ret">المرتجعات (' + DB.returns.length + ')</button>' +
      '<button class="btn primary ml" id="newInv">+ فاتورة جديدة</button></div>';
    if (tab === 'ret') {
      var rows = DB.returns.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (rt) {
        return '<tr><td><b>' + esc(rt.no) + '</b></td><td>' + dLabel(rt.date) + '</td><td>' + esc(cu(rt.customer).name) + '</td><td>' + esc(it(rt.item).name) + '</td><td>' + num(rt.qty) + '</td><td>' + money(rt.qty * rt.price) + '</td><td class="muted">' + esc(rt.reason) + '</td></tr>';
      }).join('');
      return head + '<div class="card"><table class="tbl"><thead><tr><th>المرتجع</th><th>التاريخ</th><th>العميل</th><th>الصنف</th><th>الكمية</th><th>القيمة</th><th>السبب</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }
    var inv = DB.invoices.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 40).map(function (iv) {
      var due = iv.total - (iv.paid || 0);
      return '<tr><td><b>' + esc(iv.no) + '</b></td><td>' + dLabel(iv.date) + '</td><td>' + esc(cu(iv.customer).name) + '</td><td>' + iv.lines.length + '</td><td><b>' + money(iv.total) + '</b></td><td>' + (due <= 0 ? chip('مدفوعة', 'ok') : chip('باقي ' + money(due), 'warn')) + '</td>' +
        '<td><button class="mini" data-ret="' + iv.id + '">مرتجع</button></td></tr>';
    }).join('');
    return head + '<div class="card"><table class="tbl"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>العميل</th><th>أصناف</th><th>الإجمالي</th><th>الحالة</th><th></th></tr></thead><tbody>' + inv + '</tbody></table>' +
      '<div class="hint">معروض آخر ٤٠ فاتورة من ' + DB.invoices.length + '.</div></div>';
  }

  function viewPurch() {
    var dues = supplierDues();
    var rows = DB.purchases.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 30).map(function (po) {
      return '<tr><td><b>' + esc(po.no) + '</b></td><td>' + dLabel(po.date) + '</td><td>' + esc(sp(po.supplier).name) + '</td><td>' + po.lines.length + '</td><td><b>' + money(po.total) + '</b></td>' +
        '<td>' + (po.received ? chip('مستلم', 'ok') : chip('معلق', 'warn')) + '</td>' +
        '<td>' + (po.paid ? chip('مدفوع', 'ok') : chip('غير مدفوع', 'bad')) + '</td>' +
        '<td>' + (po.received ? '' : '<button class="mini" data-recv="' + po.id + '">استلام</button>') + '</td></tr>';
    }).join('');
    var sup = Object.keys(dues).map(function (k) { return dues[k]; }).sort(function (a, b) { return b.due - a.due; }).map(function (d) {
      return '<div class="rowline"><span>' + esc(sp(d.id).name) + '<br><span class="muted tiny">' + d.orders + ' أمر شراء</span></span><b>' + money(d.due) + '</b></div>';
    }).join('');
    return '<div class="tabs"><button class="btn primary" id="newPO">+ أمر شراء جديد</button></div>' +
      '<div class="card"><div class="card-h"><h2>أوامر الشراء</h2></div><table class="tbl"><thead><tr><th>الأمر</th><th>التاريخ</th><th>المورد</th><th>أصناف</th><th>الإجمالي</th><th>الاستلام</th><th>الدفع</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card"><div class="card-h"><h2>مستحقات الموردين</h2></div>' + sup + '</div>';
  }

  function viewStock() {
    var b = balances();
    var q = state.q.trim();
    var rows = DB.items.filter(function (x) {
      if (q && x.name.indexOf(q) === -1 && x.cat.indexOf(q) === -1) return false;
      if (state.wh !== 'all' && !((b[x.id] || {}).byWh || {})[state.wh]) return false;
      return true;
    }).map(function (x) {
      var bal = b[x.id] || { total: 0, byWh: {} };
      var low = bal.total <= x.reorder;
      var whs = DB.wh.map(function (w) {
        var v = bal.byWh[w.id] || 0;
        if (state.wh !== 'all' && w.id !== state.wh) return '';
        return '<span class="whcell">' + esc(w.name.split(' ')[0]) + ': <b>' + num(v) + '</b></span>';
      }).join('');
      return '<tr><td><b>' + esc(x.name) + '</b><br><span class="muted tiny">' + esc(x.cat) + ' · ' + esc(x.unit) + '</span></td>' +
        '<td>' + whs + '</td><td><b>' + num(bal.total) + '</b></td><td>' + num(x.reorder) + '</td>' +
        '<td>' + money(bal.total * x.cost) + '</td>' +
        '<td>' + (low ? chip('تحت الحد', 'bad') : chip('تمام', 'ok')) + '</td>' +
        '<td><button class="mini" data-adj="' + x.id + '">تسوية</button></td></tr>';
    }).join('');
    return '<div class="card"><div class="card-h"><h2>أرصدة المخزون</h2><span class="muted tiny">قيمة المخزون ' + money(stockValue()) + '</span></div>' +
      '<div class="filters"><input id="q" placeholder="ابحث باسم الصنف أو النوع" value="' + esc(state.q) + '">' +
      '<select id="whf"><option value="all">كل المخازن</option>' + DB.wh.map(function (w) { return '<option value="' + w.id + '"' + (state.wh === w.id ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select></div>' +
      '<table class="tbl"><thead><tr><th>الصنف</th><th>الأرصدة</th><th>الإجمالي</th><th>حد الطلب</th><th>القيمة</th><th>الحالة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function viewSmart() {
    var al = alerts(), agg = monthAgg(), ti = topItems(5), tc = topCustomers(5);
    var cs = DB.campaigns || [], pr = DB.production || [], ins = DB.inspections || [], dfs = DB.defects || [];
    var mSpend = cs.reduce(function (s, c) { return s + c.spend; }, 0);
    var mRev = cs.reduce(function (s, c) { return s + c.revenue; }, 0);
    var mRoi = mSpend ? Math.round((mRev - mSpend) / mSpend * 100) : 0;
    var qSample = ins.reduce(function (s, i) { return s + i.sample; }, 0);
    var qFail = ins.reduce(function (s, i) { return s + i.failed; }, 0);
    var qRate = qSample ? qFail / qSample * 100 : 0;
    var pPlanned = pr.reduce(function (s, p) { return s + p.planned; }, 0);
    var pProduced = pr.reduce(function (s, p) { return s + p.produced; }, 0);
    var pLate = pr.filter(function (p) { return p.status === 'متأخر'; }).length;
    var openDf = dfs.filter(function (d) { return d.status === 'مفتوح'; }).length;
    var cash = agg.reduce(function (s, x) { return s + x.collected - x.paid; }, 0);
    var profit = agg.reduce(function (s, x) { return s + x.profit; }, 0);
    var sales = agg.reduce(function (s, x) { return s + x.sales; }, 0);
    return '<div class="grid kpis">' +
        kpi('إجمالي المبيعات (٦ شهور)', money(sales)) +
        kpi('إجمالي الأرباح', money(profit), sales ? 'هامش ' + Math.round(profit / sales * 100) + '%' : '', 'ok') +
        kpi('التدفق النقدي', money(cash), cash >= 0 ? 'محصل أكتر من المدفوع' : 'مدفوع أكتر من المحصل', cash >= 0 ? 'ok' : 'warn') +
        kpi('توقع الشهر القادم', money(forecast()), 'بناءً على آخر ٣ شهور') +
        kpi('ROI التسويق', mRoi + '%', 'صرف ' + money(mSpend) + ' · إيراد ' + money(mRev), mRoi >= 0 ? 'ok' : 'bad') +
        kpi('نسبة الرفض', qRate.toFixed(2) + '%', openDf + ' عيب مفتوح', qRate > 5 ? 'bad' : (qRate > 2 ? 'warn' : 'ok')) +
        kpi('تحقيق خطة الإنتاج', (pPlanned ? Math.round(pProduced / pPlanned * 100) : 0) + '%', pLate + ' أمر متأخر', pLate ? 'bad' : 'ok') +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>تنبيهات ذكية (نواقص · جودة · إنتاج)</h2></div>' +
        (pLate ? '<div class="rowline"><span>أوامر إنتاج ورا الخطة</span>' + chip(pLate + ' أمر', 'bad') + '</div>' : '') +
        (qRate > 3 ? '<div class="rowline"><span>نسبة الرفض أعلى من ٣٪</span>' + chip(qRate.toFixed(2) + '%', 'bad') + '</div>' : '') +
        (openDf ? '<div class="rowline"><span>عيوب مفتوحة محتاجة إجراء تصحيحي</span>' + chip(openDf + ' عيب', 'warn') + '</div>' : '') +
        (mRoi < 100 ? '<div class="rowline"><span>عائد التسويق أقل من ١٠٠٪</span>' + chip(mRoi + '%', 'warn') + '</div>' : '') +
        '<div class="hint">الأرقام دي بتتحدث مع أي فاتورة أو أمر شراء أو إتمام إنتاج.</div></div>' +
      '<div class="card"><div class="card-h"><h2>تنبيهات النواقص وإعادة الطلب</h2>' + chip(al.length + ' تنبيه', al.length ? 'bad' : 'ok') + '</div>' +
        (al.length ? '<table class="tbl"><thead><tr><th>الصنف</th><th>الرصيد</th><th>حد الطلب</th><th>متوسط الاستهلاك/شهر</th><th>اطلب</th></tr></thead><tbody>' +
          al.map(function (a) {
            return '<tr><td><b>' + esc(a.item.name) + '</b><br><span class="muted tiny">' + esc(a.item.cat) + '</span></td><td><b>' + num(a.qty) + '</b></td><td>' + num(a.item.reorder) + '</td><td>' + num(a.avg) + '</td><td>' + chip('+' + num(a.suggest), a.kind === 'danger' ? 'bad' : 'warn') + '</td></tr>';
          }).join('') + '</tbody></table>' : '<div class="empty">مفيش نواقص — كل الأصناف فوق حد الطلب</div>') +
        '<div class="hint">الاقتراح = متوسط الاستهلاك الشهري × ١.٢ ناقص الرصيد الحالي (بحد أدنى حد الطلب).</div></div>' +
      '<div class="two">' +
        '<div class="card"><div class="card-h"><h2>أفضل الأصناف</h2></div>' +
          ti.map(function (x, i) {
            return '<div class="rowline"><span><b>' + (i + 1) + '.</b> ' + esc(it(x.id).name) + '<br><span class="muted tiny">' + num(x.qty) + ' ' + esc(it(x.id).unit) + ' · ربح ' + money(x.profit) + '</span></span><b>' + money(x.rev) + '</b></div>';
          }).join('') + '</div>' +
        '<div class="card"><div class="card-h"><h2>أفضل العملاء</h2></div>' +
          tc.map(function (x, i) {
            return '<div class="rowline"><span><b>' + (i + 1) + '.</b> ' + esc(cu(x.id).name) + '<br><span class="muted tiny">' + x.inv + ' فاتورة' + (x.due > 0 ? ' · مستحق ' + money(x.due) : '') + '</span></span><b>' + money(x.rev) + '</b></div>';
          }).join('') + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>اتجاه المبيعات والأرباح</h2></div>' +
        barChart(agg.map(function (x) { return { label: x.label.split(' ')[0], value: x.sales }; })) +
        '<div class="legend"><span><i class="dot g"></i>مبيعات</span><span>أرباح آخر شهر: <b>' + money(agg[agg.length - 1].profit) + '</b></span></div>' +
        agg.map(function (x) {
          return '<div class="rowline"><span>' + esc(x.label) + '</span><span class="muted tiny">مبيعات ' + money(x.sales) + ' · ربح ' + money(x.profit) + ' · مشتريات ' + money(x.purch) + '</span></div>';
        }).join('') + '</div>';
  }


  /* ---------- التسويق ---------- */
  function viewMkt() {
    var cs = DB.campaigns || [];
    var spend = cs.reduce(function (s, c) { return s + c.spend; }, 0);
    var rev = cs.reduce(function (s, c) { return s + c.revenue; }, 0);
    var leads = cs.reduce(function (s, c) { return s + c.leads; }, 0);
    var orders = cs.reduce(function (s, c) { return s + c.orders; }, 0);
    var roi = spend ? Math.round((rev - spend) / spend * 100) : 0;
    var byCh = {};
    cs.forEach(function (c) {
      var x = byCh[c.channel] = byCh[c.channel] || { ch: c.channel, n: 0, spend: 0, leads: 0, orders: 0, rev: 0 };
      x.n++; x.spend += c.spend; x.leads += c.leads; x.orders += c.orders; x.rev += c.revenue;
    });
    var chRows = Object.keys(byCh).map(function (k) { return byCh[k]; }).sort(function (a, b) { return b.rev - a.rev; }).map(function (x) {
      var r = x.spend ? Math.round((x.rev - x.spend) / x.spend * 100) : 0;
      return '<tr><td><b>' + esc(x.ch) + '</b></td><td>' + x.n + '</td><td>' + money(x.spend) + '</td><td>' + num(x.leads) + '</td><td>' + num(x.orders) + '</td>' +
        '<td>' + (x.leads ? Math.round(x.orders / x.leads * 100) : 0) + '%</td><td>' + money(x.leads ? x.spend / x.leads : 0) + '</td>' +
        '<td>' + chip(r + '%', r >= 0 ? 'ok' : 'bad') + '</td></tr>';
    }).join('');
    var latest = cs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 12).map(function (c) {
      var r = c.spend ? Math.round((c.revenue - c.spend) / c.spend * 100) : 0;
      return '<tr><td><b>' + esc(c.name) + '</b><br><span class="muted tiny">' + dLabel(c.date) + '</span></td><td>' + esc(c.channel) + '</td><td>' + money(c.budget) + '</td><td>' + money(c.spend) + '</td>' +
        '<td>' + num(c.leads) + '</td><td>' + num(c.orders) + '</td><td>' + money(c.revenue) + '</td><td>' + chip(r + '%', r >= 0 ? 'ok' : 'bad') + '</td></tr>';
    }).join('');
    return '<div class="grid kpis">' +
        kpi('إجمالي الصرف', money(spend), cs.length + ' حملة') +
        kpi('إيراد الحملات', money(rev), 'من ' + num(orders) + ' طلب') +
        kpi('العائد على الإنفاق (ROI)', roi + '%', rev > spend ? 'كل جنيه رجّع ' + (rev / (spend || 1)).toFixed(2) + ' جنيه' : 'خسارة', roi >= 0 ? 'ok' : 'bad') +
        kpi('تكلفة العميل المحتمل', money(leads ? spend / leads : 0), num(leads) + ' عميل محتمل') +
        kpi('تكلفة الطلب', money(orders ? spend / orders : 0), 'تحويل ' + (leads ? Math.round(orders / leads * 100) : 0) + '%') +
      '</div>' +
      '<div class="tabs"><button class="btn primary" id="newCamp" type="button">+ حملة جديدة</button></div>' +
      '<div class="card"><div class="card-h"><h2>أداء القنوات</h2></div><table class="tbl"><thead><tr><th>القناة</th><th>حملات</th><th>صرف</th><th>عملاء محتملين</th><th>طلبات</th><th>تحويل</th><th>تكلفة العميل</th><th>ROI</th></tr></thead><tbody>' + chRows + '</tbody></table></div>' +
      '<div class="card"><div class="card-h"><h2>الحملات</h2><span class="muted tiny">أحدث ١٢ حملة</span></div><table class="tbl"><thead><tr><th>الحملة</th><th>القناة</th><th>الميزانية</th><th>الصرف</th><th>عملاء</th><th>طلبات</th><th>إيراد</th><th>ROI</th></tr></thead><tbody>' + latest + '</tbody></table></div>';
  }

  /* ---------- الجودة ---------- */
  function viewQual() {
    var ins = DB.inspections || [], dfs = DB.defects || [];
    var sample = ins.reduce(function (s, i) { return s + i.sample; }, 0);
    var failed = ins.reduce(function (s, i) { return s + i.failed; }, 0);
    var rate = sample ? failed / sample * 100 : 0;
    var open = dfs.filter(function (d) { return d.status === 'مفتوح'; });
    var byMonth = {};
    ins.forEach(function (i) {
      var k = mKey(i.date);
      var x = byMonth[k] = byMonth[k] || { s: 0, f: 0 };
      x.s += i.sample; x.f += i.failed;
    });
    var trend = Object.keys(byMonth).sort().map(function (k) {
      return { label: mLabel(k).split(' ')[0], value: byMonth[k].s ? (byMonth[k].f / byMonth[k].s * 100) : 0 };
    });
    var maxRate = Math.max.apply(null, trend.map(function (t) { return t.value; }).concat([1]));
    var trendHtml = trend.map(function (t) {
      return '<div class="rowline"><span>' + esc(t.label) + '</span><span class="muted tiny">' + t.value.toFixed(2) + '% رفض</span></div>';
    }).join('');
    var dfRows = dfs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 15).map(function (d) {
      return '<tr><td><b>' + esc(it(d.item).name) + '</b><br><span class="muted tiny">' + esc(d.line) + ' · ' + dLabel(d.date) + '</span></td><td>' + esc(d.type) + '</td><td>' + num(d.qty) + '</td><td>' + esc(d.action) + '</td>' +
        '<td>' + (d.status === 'مغلق' ? chip('مغلق', 'ok') : chip('مفتوح', 'warn')) + '</td><td>' + (d.status === 'مفتوح' ? '<button class="mini" data-close-df="' + d.id + '">إغلاق</button>' : '') + '</td></tr>';
    }).join('');
    var insRows = ins.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 10).map(function (i) {
      var r = i.sample ? i.failed / i.sample * 100 : 0;
      return '<tr><td>' + dLabel(i.date) + '</td><td>' + esc(it(i.item).name) + '</td><td>' + esc(i.line) + '</td><td>' + esc(i.checkpoint) + '</td><td>' + num(i.sample) + '</td><td>' + num(i.failed) + '</td><td>' + chip(r.toFixed(1) + '%', r > 5 ? 'bad' : (r > 2 ? 'warn' : 'ok')) + '</td></tr>';
    }).join('');
    return '<div class="grid kpis">' +
        kpi('نسبة الرفض', rate.toFixed(2) + '%', 'من ' + num(sample) + ' عينة', rate > 5 ? 'bad' : (rate > 2 ? 'warn' : 'ok')) +
        kpi('درجة الجودة', (100 - rate).toFixed(1) + '%', 'نسبة المطابقة') +
        kpi('فحوصات', num(ins.length), 'آخر ٦ شهور') +
        kpi('عيوب مفتوحة', num(open.length), open.length ? 'محتاجة إجراء تصحيحي' : 'كله مقفول', open.length ? 'warn' : 'ok') +
      '</div>' +
      '<div class="two">' +
        '<div class="card"><div class="card-h"><h2>اتجاه نسبة الرفض</h2></div>' + trendHtml +
          '<div class="hint">أعلى نسبة في الشهور دي ' + maxRate.toFixed(2) + '%</div></div>' +
        '<div class="card"><div class="card-h"><h2>إجراءات تصحيحية</h2></div>' +
          (open.length ? open.slice(0, 6).map(function (d) {
            return '<div class="rowline"><span>' + esc(it(d.item).name) + '<br><span class="muted tiny">' + esc(d.type) + ' · ' + num(d.qty) + ' قطعة · ' + esc(d.action) + '</span></span><button class="mini" data-close-df="' + d.id + '">إغلاق</button></div>';
          }).join('') : '<div class="empty">مفيش عيوب مفتوحة</div>') + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>العيوب</h2></div><table class="tbl"><thead><tr><th>الصنف</th><th>النوع</th><th>الكمية</th><th>الإجراء</th><th>الحالة</th><th></th></tr></thead><tbody>' + dfRows + '</tbody></table></div>' +
      '<div class="card"><div class="card-h"><h2>آخر الفحوصات</h2></div><table class="tbl"><thead><tr><th>التاريخ</th><th>الصنف</th><th>الخط</th><th>نقطة الفحص</th><th>العينة</th><th>الرفض</th><th>النسبة</th></tr></thead><tbody>' + insRows + '</tbody></table></div>';
  }

  /* ---------- الإنتاج ---------- */
  function viewProd() {
    var pr = DB.production || [];
    var planned = pr.reduce(function (s, p) { return s + p.planned; }, 0);
    var produced = pr.reduce(function (s, p) { return s + p.produced; }, 0);
    var waste = pr.reduce(function (s, p) { return s + p.waste; }, 0);
    var late = pr.filter(function (p) { return p.status === 'متأخر'; });
    var rows = pr.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 12).map(function (p) {
      var pct = p.planned ? Math.min(100, Math.round(p.produced / p.planned * 100)) : 0;
      var matCost = (p.materials || []).reduce(function (s, m) { return s + m.qty * it(m.item).cost; }, 0);
      var cpu = p.produced ? matCost / p.produced : 0;
      return '<tr><td><b>' + esc(p.no) + '</b><br><span class="muted tiny">' + dLabel(p.date) + ' · ' + esc(p.line) + '</span></td>' +
        '<td>' + esc(it(p.item).name) + '</td>' +
        '<td>' + num(p.planned) + '</td><td>' + num(p.produced) + '</td>' +
        '<td><div class="prog"><i style="width:' + pct + '%"></i></div><span class="muted tiny">' + pct + '%</span></td>' +
        '<td>' + num(p.waste) + '</td><td>' + money(cpu) + '</td>' +
        '<td>' + (p.status === 'مكتمل' ? chip('مكتمل', 'ok') : p.status === 'متأخر' ? chip('متأخر', 'bad') : chip('جاري', 'warn')) + '</td>' +
        '<td>' + (p.status === 'مكتمل' ? '' : '<button class="mini" data-finish="' + p.id + '">إتمام</button>') + '</td></tr>';
    }).join('');
    var byLine = {};
    pr.forEach(function (p) {
      var x = byLine[p.line] = byLine[p.line] || { line: p.line, orders: 0, planned: 0, produced: 0, waste: 0 };
      x.orders++; x.planned += p.planned; x.produced += p.produced; x.waste += p.waste;
    });
    var lineRows = Object.keys(byLine).map(function (k) { return byLine[k]; }).map(function (x) {
      var pct = x.planned ? Math.round(x.produced / x.planned * 100) : 0;
      return '<div class="rowline"><span>' + esc(x.line) + '<br><span class="muted tiny">' + x.orders + ' أمر · هالك ' + num(x.waste) + '</span></span><b>' + pct + '%</b></div>';
    }).join('');
    return '<div class="grid kpis">' +
        kpi('أوامر الإنتاج', num(pr.length), num(late.length) + ' متأخر') +
        kpi('تحقيق الخطة', (planned ? Math.round(produced / planned * 100) : 0) + '%', num(produced) + ' من ' + num(planned)) +
        kpi('الهالك', num(waste), 'نسبة ' + (produced ? (waste / produced * 100).toFixed(2) : 0) + '%') +
        kpi('متأخر', num(late.length), late.length ? 'محتاج متابعة' : 'كله في الخطة', late.length ? 'bad' : 'ok') +
      '</div>' +
      '<div class="card"><div class="card-h"><h2>أوامر التشغيل</h2><span class="muted tiny">«إتمام» بيستهلك المواد ويدخل الإنتاج للمخزن</span></div>' +
        '<table class="tbl"><thead><tr><th>الأمر</th><th>الصنف</th><th>مخطط</th><th>منتج</th><th>التقدم</th><th>هالك</th><th>تكلفة/وحدة</th><th>الحالة</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card"><div class="card-h"><h2>الخطوط</h2></div>' + lineRows + '</div>';
  }


  /* ---------- شاشات الحماية ---------- */
  function authShell(inner) {
    return '<div class="auth"><div class="auth-card"><div class="auth-logo">ذ</div>' + inner + '</div>' +
      '<div class="auth-foot">م. هاني بكر · واتساب <bdi dir="ltr">0100 821 9417</bdi></div></div>';
  }
  function setupHtml() {
    return authShell(
      '<h1>أنشئ كلمة سر المالك</h1>' +
      '<p class="auth-p">دي أول مرة تفتح البرنامج على الجهاز ده. كلمة السر بتحمي بياناتك — من غيرها مفيش حد يفتح البرنامج. متتخزّنش زي ما هي، بيتخزن تشفيرها بس.</p>' +
      '<label>اسم المالك</label><input id="sName" placeholder="مثال: م. هاني بكر" autocomplete="off">' +
      '<label>كلمة السر (٤ حروف أو أرقام على الأقل)</label><input id="sPw" type="password" autocomplete="new-password">' +
      '<label>تأكيد كلمة السر</label><input id="sPw2" type="password" autocomplete="new-password">' +
      '<div class="auth-err" id="sErr"></div>' +
      '<button class="btn primary auth-btn" id="sGo" type="button">حفظ وفتح البرنامج</button><button class="btn ghost auth-btn" id="sDemo" type="button">بيانات تجريبية</button>');
  }
  function loginHtml() {
    var us = DB.users || [];
    return authShell(
      '<h1>البرنامج مقفول</h1>' +
      '<p class="auth-p">اكتب كلمة السر عشان تفتح بياناتك. البيانات دي على الجهاز ده بس — أي جهاز تاني بيبدأ من الأول.</p>' +
      (us.length > 1 ? '<label>المستخدم</label><select id="lUser">' + us.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + ' — ' + esc(roleOf(u).label) + '</option>'; }).join('') + '</select>' : '') +
      '<label>كلمة السر</label><input id="lPw" type="password" autocomplete="current-password">' +
      '<div class="auth-err" id="lErr"></div>' +
      '<button class="btn primary auth-btn" id="lGo" type="button">دخول</button>');
  }
  function bindSetup() {
    var go = $('#sGo'); if (!go) return;
    var demo = $('#sDemo'); if (demo) demo.onclick = function(){ openGuest(); render(); };
    go.onclick = function () {
      var name = ($('#sName').value || '').trim() || 'المالك';
      var pw = $('#sPw').value || '', pw2 = $('#sPw2').value || '', e = $('#sErr');
      e.textContent = '';
      if (pw.length < 4) { e.textContent = 'كلمة السر قصيرة — ٤ حروف على الأقل'; return; }
      if (pw !== pw2) { e.textContent = 'كلمتين السر مش زي بعض'; return; }
      var salt = rndSalt();
      hashPw(pw, salt).then(function (h) {
        DB.users = [{ id: 'u1', name: name, role: 'owner', salt: salt, hash: h, at: Date.now() }];
        AUTH.user = DB.users[0]; setSess('u1');
        save(); render();
      });
    };
  }
  function bindLogin() {
    var go = $('#lGo'); if (!go) return;
    function submit() {
      var us = DB.users || [];
      var id = $('#lUser') ? $('#lUser').value : (us[0] && us[0].id);
      var u = us.filter(function (x) { return x.id === id; })[0];
      var pw = $('#lPw').value || '', e = $('#lErr');
      e.textContent = '';
      if (!u) { e.textContent = 'مفيش مستخدم'; return; }
      hashPw(pw, u.salt).then(function (h) {
        if (h !== u.hash) { e.textContent = 'كلمة السر غلط'; $('#lPw').value = ''; return; }
        AUTH.user = u; setSess(u.id); render();
      });
    }
    go.onclick = submit;
    var inp = $('#lPw'); if (inp) inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') submit(); });
  }
  function viewUsers() {
    var us = DB.users || [];
    return '<div class="card"><div class="card-h"><h2>المستخدمين</h2><span class="muted tiny">' + us.length + ' مستخدم</span></div>' +
      us.map(function (u) {
        return '<div class="rowline"><span><b>' + esc(u.name) + '</b><br><span class="muted tiny">' + esc(roleOf(u).label) + '</span></span>' +
          chip(roleOf(u).label, u.role === 'owner' ? 'ok' : '') + '</div>';
      }).join('') + '</div>' +
      '<div class="card"><div class="card-h"><h2>النسخ الاحتياطي</h2></div>' +
        '<p class="muted tiny" style="margin:0 0 10px;line-height:1.8">نزّل نسخة من كل بياناتك (ملف واحد)، أو رجّع نسخة قديمة. النسخة بتشمل الأصناف والفواتير والمخزون والمستخدمين.</p>' +
        '<button class="btn ghost" id="bkExport" type="button">نزّل نسخة احتياطية</button>' +
        '<label style="display:block;font-size:12.5px;font-weight:800;color:var(--muted);margin:14px 0 6px">استعادة من ملف</label>' +
        '<input type="file" id="bkFile" accept=".json,application/json" style="width:100%;padding:10px;border-radius:12px;border:1.5px solid #d7e0dd;background:#f8fbfa;font-family:inherit;font-size:13.5px">' +
        '<div class="auth-err" id="bkErr"></div></div>' +
      '<div class="card"><div class="card-h"><h2>إضافة مستخدم</h2></div>' +
        '<label>الاسم</label><input id="uName" placeholder="اسم المستخدم">' +
        '<label>الدور</label><select id="uRole">' + Object.keys(ROLES).filter(function (k) { return k !== 'owner'; }).map(function (k) { return '<option value="' + k + '">' + ROLES[k].label + '</option>'; }).join('') + '</select>' +
        '<label>كلمة السر</label><input id="uPw" type="password" autocomplete="new-password">' +
        '<div class="auth-err" id="uErr"></div>' +
        '<button class="btn primary" id="uAdd" type="button" style="margin-top:12px">إضافة</button>' +
        '<div class="hint">كل مستخدم بيشوف الأقسام المسموح له بيها بس، والقوائم بتتغير على حسب دوره.</div></div>';
  }

  /* ---------- دليل التشغيل داخل البرنامج ---------- */
  function viewGuide() {
    var g = window.SMART_GUIDE || [];
    var cur = (location.hash.split('sec=')[1] || '').split('&')[0];
    var map = { dash: 'dash', sales: 'sales', purch: 'purch', stock: 'stock', mkt: 'mkt', qual: 'qual', prod: 'prod', smart: 'smart', users: 'password' };
    var want = cur || map[state.route] || '';
    return '<div class="card"><div class="card-h"><h2>دليل التشغيل</h2><span class="muted tiny">' + g.length + ' قسم · شغال من غير نت</span></div>' +
      '<p class="muted tiny" style="margin:0 0 10px;line-height:1.8">اضغط على أي قسم يفتح تفاصيله. فيه زرار «؟» في كل شاشة بيوديك على شرحها على طول.</p>' +
      g.map(function (sec) {
        var open = sec.id === want;
        return '<details class="gsec" ' + (open ? 'open' : '') + ' id="g-' + sec.id + '"><summary>' + esc(sec.title) + '</summary><ol>' +
          sec.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details>';
      }).join('') + '</div>' +
      '<div class="card"><div class="card-h"><h2>الدليل المصوّر</h2></div><p class="muted tiny" style="line-height:1.8;margin:0 0 8px">فيه نسخة بالصور من شاشات البرنامج على الموقع (محتاجة نت).</p>' +
      '<a class="btn ghost" href="/programs/smart/guide/" target="_blank" rel="noopener">افتح الدليل المصوّر</a></div>';
  }

  /* ---------- نماذج ---------- */
  function modal(title, bodyHtml, onOk, okLabel) {
    var w = document.createElement('div');
    w.className = 'overlay';
    w.innerHTML = '<div class="sheet"><div class="sheet-h"><h3>' + esc(title) + '</h3><button class="x" type="button">×</button></div>' +
      '<div class="sheet-b">' + bodyHtml + '</div>' +
      '<div class="sheet-f"><button class="btn ghost" type="button" data-close>إلغاء</button><button class="btn primary" type="button" data-ok>' + esc(okLabel || 'حفظ') + '</button></div></div>';
    document.body.appendChild(w);
    var chip = document.getElementById('licChip');
    if (chip) chip.style.display = 'none';
    function close() {
      w.remove();
      var c2 = document.getElementById('licChip');
      if (c2) c2.style.display = '';
    }
    w.addEventListener('click', function (e) {
      if (e.target === w || e.target.hasAttribute('data-close') || e.target.classList.contains('x')) close();
      if (e.target.hasAttribute('data-ok')) { if (onOk(w, close) !== false) close(); }
    });
    return w;
  }

  function invoiceForm() {
    var lines = [{ item: DB.items[0].id, qty: 1, price: DB.items[0].price, disc: 0 }];
    function body() {
      return '<label>العميل</label><select id="fCust">' + DB.customers.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select>' +
        '<label>الأصناف</label><div id="lines">' + lines.map(function (ln, i) {
          return '<div class="line" data-i="' + i + '">' +
            '<select data-f="item">' + DB.items.map(function (x) { return '<option value="' + x.id + '"' + (x.id === ln.item ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
            '<input data-f="qty" type="number" min="1" value="' + ln.qty + '">' +
            '<input data-f="price" type="number" min="0" value="' + ln.price + '">' +
            '<input data-f="disc" type="number" min="0" max="50" value="' + ln.disc + '" placeholder="خصم %">' +
            '<button class="mini danger" data-del="' + i + '">حذف</button></div>';
        }).join('') + '</div>' +
        '<button class="btn ghost" id="addLine" type="button">+ صنف</button>' +
        '<div class="totals" id="tot">—</div>' +
        '<label>المدفوع</label><input id="fPaid" type="number" min="0" value="0">';
    }
    var w = modal('فاتورة بيع جديدة', body(), function (w2) {
      var cust = $('#fCust', w2).value;
      var paid = +$('#fPaid', w2).value || 0;
      var total = lines.reduce(function (s, ln) { return s + ln.qty * ln.price * (1 - ln.disc / 100); }, 0);
      if (total <= 0) { toast('الفاتورة فاضية'); return false; }
      var no = 1001 + DB.invoices.length;
      var inv = { id: 'inv' + no, no: 'INV-' + no, date: today(), customer: cust, lines: lines.map(function (l) { return { item: l.item, qty: +l.qty, price: +l.price, disc: +l.disc }; }), total: Math.round(total), paid: Math.min(paid, Math.round(total)), status: 'done' };
      DB.invoices.push(inv);
      inv.lines.forEach(function (ln) {
        var x = it(ln.item);
        DB.moves.push({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), date: inv.date, item: ln.item, wh: x.wh, qty: -ln.qty, type: 'out', ref: inv.no });
      });
      save(); render();
      return true;
    }, 'حفظ الفاتورة');
    function recalc() {
      var total = lines.reduce(function (s, ln) { return s + ln.qty * ln.price * (1 - ln.disc / 100); }, 0);
      $('#tot', w).innerHTML = 'الإجمالي <b>' + money(total) + '</b>';
      $('#fPaid', w).value = Math.round(total);
    }
    w.addEventListener('input', function (e) {
      var lineEl = e.target.closest('.line');
      if (lineEl) {
        var i = +lineEl.getAttribute('data-i'), f = e.target.getAttribute('data-f');
        if (f === 'item') { lines[i].item = e.target.value; lines[i].price = it(e.target.value).price; }
        else lines[i][f] = +e.target.value || 0;
        recalc();
      }
    });
    w.addEventListener('change', function (e) {
      if (e.target.getAttribute('data-f') === 'item') {
        var lineEl = e.target.closest('.line'), i = +lineEl.getAttribute('data-i');
        lines[i].item = e.target.value; lines[i].price = it(e.target.value).price;
        $('[data-f="price"]', lineEl).value = lines[i].price;
        recalc();
      }
    });
    w.addEventListener('click', function (e) {
      if (e.target.id === 'addLine') {
        lines.push({ item: DB.items[0].id, qty: 1, price: DB.items[0].price, disc: 0 });
        $('.sheet-b', w).innerHTML = body(); recalc();
      }
      if (e.target.hasAttribute('data-del')) {
        var i = +e.target.getAttribute('data-del');
        if (lines.length > 1) { lines.splice(i, 1); $('.sheet-b', w).innerHTML = body(); recalc(); }
      }
    });
    recalc();
  }

  function returnForm(invId) {
    var inv = DB.invoices.filter(function (x) { return x.id === invId; })[0];
    if (!inv) return;
    var body = '<label>الفاتورة</label><div class="ro">' + esc(inv.no) + ' · ' + esc(cu(inv.customer).name) + '</div>' +
      '<label>الصنف</label><select id="rItem">' + inv.lines.map(function (ln, i) { return '<option value="' + i + '">' + esc(it(ln.item).name) + ' (متبقي ' + num(ln.qty) + ')</option>'; }).join('') + '</select>' +
      '<label>الكمية</label><input id="rQty" type="number" min="1" value="1">' +
      '<label>السبب</label><select id="rReason"><option>بضاعة تالفة</option><option>طلب العميل</option><option>خطأ في الطلب</option><option>قرب انتهاء الصلاحية</option></select>';
    modal('مرتجع من ' + inv.no, body, function (w) {
      var idx = +$('#rItem', w).value, qty = +$('#rQty', w).value || 1, reason = $('#rReason', w).value;
      var ln = inv.lines[idx];
      if (qty < 1 || qty > ln.qty) { toast('الكمية أكبر من المتبقي في الفاتورة'); return false; }
      var no = 71 + DB.returns.length;
      DB.returns.push({ id: 'ret' + no, no: 'RET-' + no, date: today(), invoice: inv.id, customer: inv.customer, item: ln.item, qty: qty, price: ln.price, reason: reason });
      var x = it(ln.item);
      DB.moves.push({ id: 'm' + Date.now(), date: today(), item: ln.item, wh: x.wh, qty: qty, type: 'ret', ref: 'RET-' + no });
      save(); render();
      return true;
    }, 'تسجيل المرتجع');
  }

  function poForm() {
    var lines = [{ item: DB.items[0].id, qty: 20, cost: DB.items[0].cost }];
    function body() {
      return '<label>المورد</label><select id="pSup">' + DB.suppliers.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + '</option>'; }).join('') + '</select>' +
        '<label>الأصناف</label><div id="plines">' + lines.map(function (ln, i) {
          return '<div class="line" data-i="' + i + '"><select data-f="item">' + DB.items.map(function (x) { return '<option value="' + x.id + '"' + (x.id === ln.item ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
            '<input data-f="qty" type="number" min="1" value="' + ln.qty + '">' +
            '<input data-f="cost" type="number" min="0" value="' + ln.cost + '">' +
            '<button class="mini danger" data-del="' + i + '">حذف</button></div>';
        }).join('') + '</div><button class="btn ghost" id="addPLine" type="button">+ صنف</button><div class="totals" id="ptot"></div>';
    }
    var w = modal('أمر شراء جديد', body(), function (w2) {
      var sup = $('#pSup', w2).value;
      var total = lines.reduce(function (s, ln) { return s + ln.qty * ln.cost; }, 0);
      if (total <= 0) { toast('الأمر فاضي'); return false; }
      var no = 501 + DB.purchases.length;
      DB.purchases.push({ id: 'po' + no, no: 'PO-' + no, date: today(), supplier: sup, lines: lines.map(function (l) { return { item: l.item, qty: +l.qty, cost: +l.cost }; }), total: Math.round(total), received: false, paid: false });
      save(); render();
      return true;
    }, 'حفظ الأمر');
    function recalc() { var t = lines.reduce(function (s, ln) { return s + ln.qty * ln.cost; }, 0); $('#ptot', w).innerHTML = 'الإجمالي <b>' + money(t) + '</b>'; }
    w.addEventListener('input', function (e) {
      var el = e.target.closest('.line'); if (!el) return;
      var i = +el.getAttribute('data-i'), f = e.target.getAttribute('data-f');
      if (f) { lines[i][f] = f === 'item' ? e.target.value : (+e.target.value || 0); if (f === 'item') { lines[i].cost = it(e.target.value).cost; $('[data-f="cost"]', el).value = lines[i].cost; } recalc(); }
    });
    w.addEventListener('click', function (e) {
      if (e.target.id === 'addPLine') { lines.push({ item: DB.items[0].id, qty: 20, cost: DB.items[0].cost }); $('.sheet-b', w).innerHTML = body(); recalc(); }
      if (e.target.hasAttribute('data-del')) { var i = +e.target.getAttribute('data-del'); if (lines.length > 1) { lines.splice(i, 1); $('.sheet-b', w).innerHTML = body(); recalc(); } }
    });
    recalc();
  }


  function campaignForm() {
    var body = '<label>اسم الحملة</label><input id="cName" placeholder="مثال: حملة فيسبوك — ديسمبر">' +
      '<label>القناة</label><select id="cCh">' + (DB.channels || ['فيسبوك', 'جوجل', 'واتساب', 'مندوبين', 'تيك توك']).map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>' +
      '<label>الميزانية</label><input id="cBudget" type="number" min="0" value="5000">' +
      '<label>الصرف الفعلي</label><input id="cSpend" type="number" min="0" value="4000">' +
      '<label>عملاء محتملين</label><input id="cLeads" type="number" min="0" value="60">' +
      '<label>طلبات</label><input id="cOrders" type="number" min="0" value="10">' +
      '<label>إيراد الحملة</label><input id="cRev" type="number" min="0" value="9000">' +
      '<div class="hint">ROI بيتحسب لوحده = (الإيراد − الصرف) ÷ الصرف.</div>';
    modal('حملة تسويق جديدة', body, function (w) {
      var nm = ($('#cName', w).value || '').trim();
      if (!nm) { toast('اكتب اسم الحملة'); return false; }
      DB.campaigns = DB.campaigns || [];
      DB.campaigns.push({
        id: 'cmp' + Date.now(), name: nm, channel: $('#cCh', w).value, date: today(),
        budget: +$('#cBudget', w).value || 0, spend: +$('#cSpend', w).value || 0,
        leads: +$('#cLeads', w).value || 0, orders: +$('#cOrders', w).value || 0,
        revenue: +$('#cRev', w).value || 0
      });
      save(); render();
      return true;
    }, 'حفظ الحملة');
  }

  function adjForm(itemId) {
    var x = it(itemId), b = balances()[itemId] || { total: 0 };
    var body = '<label>الصنف</label><div class="ro">' + esc(x.name) + ' · الرصيد الحالي ' + num(b.total) + ' ' + esc(x.unit) + '</div>' +
      '<label>الكمية (+ إضافة / − خصم)</label><input id="aQty" type="number" value="0">' +
      '<label>المخزن</label><select id="aWh">' + DB.wh.map(function (w) { return '<option value="' + w.id + '"' + (w.id === x.wh ? ' selected' : '') + '>' + esc(w.name) + '</option>'; }).join('') + '</select>' +
      '<label>السبب</label><input id="aReason" value="تسوية جرد">';
    modal('تسوية مخزون — ' + x.name, body, function (w) {
      var q = +$('#aQty', w).value || 0;
      if (!q) { toast('اكتب كمية'); return false; }
      DB.moves.push({ id: 'm' + Date.now(), date: today(), item: itemId, wh: $('#aWh', w).value, qty: q, type: 'adj', ref: $('#aReason', w).value || 'تسوية' });
      save(); render();
      return true;
    }, 'تسجيل');
  }

  /* ---------- تركيب ---------- */
  var app = document.getElementById('app');
  function render() {
    maps();
    if (!guest && (!DB.users || !DB.users.length)) { app.innerHTML = setupHtml(); bindSetup(); return; }
    if (!AUTH.user) {
      var sid = sess();
      var su = (DB.users || []).filter(function (x) { return x.id === sid; })[0];
      if (su) { AUTH.user = su; } else { app.innerHTML = loginHtml(); bindLogin(); return; }
    }
    state.route = parseHash();
    if (!allowed(state.route)) { state.route = firstRoute(); if (location.hash !== '#/' + state.route) location.hash = '#/' + state.route; }
    var r = ROUTES[state.route];
    var body = state.route === 'dash' ? viewDash()
      : state.route === 'sales' ? viewSales()
      : state.route === 'purch' ? viewPurch()
      : state.route === 'stock' ? viewStock()
      : state.route === 'mkt' ? viewMkt()
      : state.route === 'qual' ? viewQual()
      : state.route === 'prod' ? viewProd()
      : state.route === 'users' ? viewUsers()
      : state.route === 'guide' ? viewGuide()
      : viewSmart();
    var helpSec = { dash: 'dash', sales: 'sales', purch: 'purch', stock: 'stock', mkt: 'mkt', qual: 'qual', prod: 'prod', smart: 'smart', users: 'password' }[state.route];
    var helpBtn = helpSec ? '<a class="help" href="#/guide?sec=' + helpSec + '" title="شرح الشاشة دي">؟</a>' : '';
    app.innerHTML = '<div class="page-h"><h1>' + esc(r.t) + '</h1><p>' + esc(r.s) + '</p>' + helpBtn + '</div>' + body;
    $$('.nav a, .bottomnav a').forEach(function (a) {
      var r = a.getAttribute('data-r');
      a.style.display = allowed(r) ? '' : 'none';
      a.classList.toggle('on', r === state.route);
    });
    var who = document.getElementById('whoami');
    if (who) who.textContent = AUTH.user ? AUTH.user.name + ' · ' + roleOf(AUTH.user).label : '';
    var out = document.getElementById('logout');
    if (out) { out.textContent = guest ? 'ابدأ ببياناتك' : 'خروج'; out.onclick = function () { if (guest) exitGuest(); AUTH.user = null; setSess(null); render(); }; }
    bind();
  }
  function bind() {
    var n1 = $('#newInv'); if (n1) n1.onclick = invoiceForm;
    var n2 = $('#newPO'); if (n2) n2.onclick = poForm;
    var nCamp = $('#newCamp'); if (nCamp) nCamp.onclick = campaignForm;
    $$('[data-tab]').forEach(function (b) { b.onclick = function () { state.salesTab = b.getAttribute('data-tab'); render(); }; });
    $$('[data-ret]').forEach(function (b) { b.onclick = function () { returnForm(b.getAttribute('data-ret')); }; });
    $$('[data-adj]').forEach(function (b) { b.onclick = function () { adjForm(b.getAttribute('data-adj')); }; });
    $$('[data-close-df]').forEach(function (b) {
      b.onclick = function () {
        var d = (DB.defects || []).filter(function (x) { return x.id === b.getAttribute('data-close-df'); })[0];
        if (!d) return;
        d.status = 'مغلق'; save(); render();
      };
    });
    $$('[data-finish]').forEach(function (b) {
      b.onclick = function () {
        var p = (DB.production || []).filter(function (x) { return x.id === b.getAttribute('data-finish'); })[0];
        if (!p) return;
        (p.materials || []).forEach(function (m) {
          var x = it(m.item);
          DB.moves.push({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), date: today(), item: m.item, wh: x.wh, qty: -m.qty, type: 'out', ref: p.no });
        });
        var f = it(p.item);
        DB.moves.push({ id: 'm' + Date.now() + 'a', date: today(), item: p.item, wh: f.wh, qty: p.planned, type: 'in', ref: p.no });
        if (p.waste) DB.moves.push({ id: 'm' + Date.now() + 'b', date: today(), item: p.item, wh: f.wh, qty: -p.waste, type: 'adj', ref: 'هالك ' + p.no });
        p.produced = p.planned; p.status = 'مكتمل';
        save(); render();
      };
    });
    $$('[data-recv]').forEach(function (b) {
      b.onclick = function () {
        var po = DB.purchases.filter(function (x) { return x.id === b.getAttribute('data-recv'); })[0];
        if (!po) return;
        po.received = true;
        po.lines.forEach(function (ln) { var x = it(ln.item); DB.moves.push({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 6), date: today(), item: ln.item, wh: x.wh, qty: ln.qty, type: 'in', ref: po.no }); });
        save(); render();
      };
    });
    var qEl = $('#q');
    if (qEl) qEl.oninput = function () {
      state.q = qEl.value;
      var pos = qEl.selectionStart;
      render();
      var n = $('#q');
      if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
    };
    var whEl = $('#whf');
    if (whEl) whEl.onchange = function () { state.wh = whEl.value; render(); };
    var bkExp = $('#bkExport');
    if (bkExp) bkExp.onclick = function () {
      var blob = new Blob([JSON.stringify(DB)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'smart-backup-' + today() + '.json';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    };
    var bkFile = $('#bkFile');
    if (bkFile) bkFile.onchange = function () {
      var f = bkFile.files && bkFile.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var o = JSON.parse(rd.result);
          if (!o || !o.items || !o.users) throw new Error('bad');
          DB = o; save();
          AUTH.user = null; setSess(null); render();
          toast('تمت الاستعادة — ادخل بكلمة السر بتاعتك');
        } catch (e) { var e2 = $('#bkErr'); if (e2) e2.textContent = 'الملف مش نسخة احتياطية صحيحة'; }
      };
      rd.readAsText(f);
    };
    var uAdd = $('#uAdd');
    if (uAdd) uAdd.onclick = function () {
      var nm = ($('#uName').value || '').trim(), role = $('#uRole').value, pw = $('#uPw').value || '', e = $('#uErr');
      e.textContent = '';
      if (!nm) { e.textContent = 'اكتب اسم المستخدم'; return; }
      if (pw.length < 4) { e.textContent = 'كلمة السر قصيرة — ٤ حروف على الأقل'; return; }
      var salt = rndSalt();
      hashPw(pw, salt).then(function (h) {
        DB.users.push({ id: 'u' + (DB.users.length + 1) + Date.now().toString(36), name: nm, role: role, salt: salt, hash: h, at: Date.now() });
        save(); render();
      });
    };
  }
  window.addEventListener('hashchange', render);

  DB = load();
  if (!DB.months || !DB.months.length) DB = JSON.parse(JSON.stringify(SD));
  (function restore() {
    var sid = sess();
    if (sid && DB.users) AUTH.user = DB.users.filter(function (x) { return x.id === sid; })[0] || null;
  })();
  if (!DB.users || !DB.users.length) openGuest();
  render();

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();
