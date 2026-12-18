/* apps-api client — نسخة واحدة تتستخدم في كل البرامج
 *
 * الاستخدام:
 *   <script src="apps-api-client.js"></script>
 *   await AppsApi.init({ base: 'https://apps-api.fullstack908070.workers.dev', program: 'kasir' });
 *   var st = AppsApi.state;                 // {locked, days_left, licensed, tenant_id}
 *   var r  = await AppsApi.read('catalog'); // {version, doc}
 *   await AppsApi.write('catalog', doc, r.version);
 *   AppsApi.queue('catalog', doc);          // أوفلاين: بيتحفظ محلي ويتزامن لوحده لما النت يرجع
 *
 * القواعد:
 *  - الـtoken والـdevice_id بيتحفظوا في localStorage (لو اتمسحوا، السيرفر بيرجّع نفس ساعة التجربة
 *    لنفس الجهاز/المتصفح، فمفيش إعادة تصفير للتجربة).
 *  - أي رد 402 معناه التجربة خلصت: التطبيق لازم يقفل الشغل ويعرض شاشة كود الترخيص.
 *  - أي رد 409 معناه فيه نسخة أحدث على السيرفر: بنرجّع doc السيرفر وتعمله دمج وتعيد الإرسال.
 */
(function (global) {
  var CFG = { base: '', program: '', appVersion: 1 };
  var K = {
    token: 'appsapi_token',
    device: 'appsapi_device',
    queue: 'appsapi_queue_'
  };
  var state = {
    ready: false, tenant_id: '', token: '', device_id: '',
    locked: false, days_left: 0, licensed: false, trial_ends_at: null,
    online: true, pending: 0, last_error: '',
    office_token: '', office_readonly: false
  };
  var listeners = [];

  function emit(ev) { listeners.forEach(function (f) { try { f(ev, state); } catch (e) {} }); }
  function on(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function opId() { return 'op-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9); }

  /* توكن مكتب المحاسبة: بييجي في الـhash زي  page.html#ot=XXXX
     قراءة بس — السيرفر بيرفض أي كتابة بيه (403)، فالعميل بيبعته للقراءة وخلاص. */
  function officeTokenFromUrl() {
    try {
      var h = String((global.location && global.location.hash) || '');
      var m = h.match(/[#&]ot=([^&]+)/);
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) { return ''; }
  }
  function useOfficeToken() {
    var t = officeTokenFromUrl();
    state.office_token = t;
    state.office_readonly = !!t;
    return t;
  }

  function countPending() {
    var n = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(K.queue) === 0) { try { n += (JSON.parse(localStorage.getItem(k)) || []).length; } catch (e) {} }
      }
    } catch (e) {}
    state.pending = n;
    return n;
  }

  function api(path, opt) {
    opt = opt || {};
    var headers = { 'content-type': 'application/json' };
    var isRead = !opt.method && !opt.body;
    var usedOffice = !!(isRead && state.office_token);
    var tok = usedOffice ? state.office_token : state.token;
    if (tok) headers.authorization = 'Bearer ' + tok;
    if (state.device_id) headers['x-apps-device'] = state.device_id;
    return fetch(CFG.base + path, {
      method: opt.method || (opt.body ? 'POST' : 'GET'),
      headers: headers,
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        j.__status = r.status;
        if (r.status === 402) { state.locked = true; emit('locked'); }
        if (r.status === 401 && path.indexOf('/v1/session') !== 0 && !usedOffice) { state.ready = false; del(K.token); }
        return j;
      });
    }, function (e) {
      state.online = false;
      emit('offline');
      var err = new Error('offline');
      err.offline = true;
      throw err;
    });
  }

  function init(cfg) {
    CFG.base = String(cfg.base || '').replace(/\/+$/, '');
    CFG.program = String(cfg.program || '').toLowerCase();
    if (cfg.appVersion) CFG.appVersion = cfg.appVersion;
    state.device_id = load(K.device);
    state.token = load(K.token);
    state.online = navigator.onLine !== false;
    useOfficeToken();
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('online', function () { state.online = true; emit('online'); flush(); });
      window.addEventListener('offline', function () { state.online = false; emit('offline'); });
      window.addEventListener('hashchange', function () { useOfficeToken(); });
    }
    return session();
  }

  // POST /v1/session — هوية العميل + التجربة من السيرفر
  function session() {
    return api('/v1/session', { body: { program: CFG.program, device_id: state.device_id || undefined, app_version: CFG.appVersion } })
      .then(function (j) {
        if (!j.ok) { state.last_error = j.error || 'session_failed'; emit('error'); throw Object.assign(new Error(j.error || 'session_failed'), j); }
        state.token = j.token; state.tenant_id = j.tenant_id; state.device_id = j.device_id;
        state.days_left = j.trial.days_left; state.locked = !!j.trial.locked;
        state.licensed = !!j.trial.licensed; state.trial_ends_at = j.trial.ends_at;
        state.ready = true;
        store(K.token, j.token); store(K.device, j.device_id);
        countPending();
        emit(state.locked ? 'locked' : 'ready');
        return state;
      });
  }

  // GET /v1/doc/:app
  function read(app) {
    return api('/v1/doc/' + encodeURIComponent(app)).then(function (j) {
      if (!j.ok) throw Object.assign(new Error(j.error || 'read_failed'), j);
      return { version: j.version || 0, doc: j.exists ? j.doc : null, updated_at: j.updated_at || null };
    });
  }

  // GET /v1/doc — كل المستندات بأرقام نسخها
  function list() {
    return api('/v1/doc').then(function (j) {
      if (!j.ok) throw Object.assign(new Error(j.error || 'list_failed'), j);
      return j.docs || [];
    });
  }

  // PUT /v1/doc/:app — base_version لازم يكون آخر نسخة قريتها (0 لأول مرة)
  function write(app, doc, baseVersion, opid) {
    return api('/v1/doc/' + encodeURIComponent(app), {
      method: 'PUT',
      body: { base_version: baseVersion || 0, doc: doc, op_id: opid || opId() }
    }).then(function (j) {
      if (j.ok) return { ok: true, version: j.version, duplicate: !!j.duplicate };
      if (j.__status === 409) return { ok: false, conflict: true, version: j.version, doc: j.doc, updated_at: j.updated_at };
      throw Object.assign(new Error(j.error || 'write_failed'), j);
    });
  }

  // POST /v1/sync/:app — إرسال طابور أوفلاين مرة واحدة
  function sync(app, ops) {
    return api('/v1/sync/' + encodeURIComponent(app), { body: { ops: ops } }).then(function (j) {
      if (!j.ok) throw Object.assign(new Error(j.error || 'sync_failed'), j);
      return j;
    });
  }

  // أوفلاين: بنحتفظ بآخر نسخة من المستند لكل app (الكتابة الأخيرة هي اللي تهم)
  function queue(app, doc) {
    var k = K.queue + app;
    var q = [];
    try { q = JSON.parse(load(k) || '[]'); } catch (e) { q = []; }
    q.push({ op_id: opId(), doc: doc, at: Date.now() });
    if (q.length > 5) q = q.slice(-5);
    store(k, JSON.stringify(q));
    countPending();
    emit('queued');
    return q.length;
  }

  function pendingApps() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(K.queue) === 0) out.push(k.slice(K.queue.length));
      }
    } catch (e) {}
    return out;
  }

  // بيبعت الطابور: أول عملية بتحتاج base_version الصح، فبنسأل السيرفر عن النسخة الأول
  function flush() {
    if (!state.ready || state.locked || !state.online) return Promise.resolve({ flushed: 0 });
    var apps = pendingApps();
    var done = 0;
    return apps.reduce(function (p, app) {
      return p.then(function () {
        var k = K.queue + app;
        var q = [];
        try { q = JSON.parse(load(k) || '[]'); } catch (e) { q = []; }
        if (!q.length) { del(k); return; }
        return read(app).then(function (cur) {
          var ops = [], v = cur.version;
          for (var i = 0; i < q.length; i++) { ops.push({ op_id: q[i].op_id, base_version: v, doc: q[i].doc }); v++; }
          return sync(app, ops).then(function (res) {
            if (res.conflict) {
              emit('conflict', { app: app, server_version: res.version, server_doc: res.doc });
              // نسيب الطابور للعميل يحل التعارض، بس بنشيل اللي اترفض
              var left = q.filter(function (o) { return (res.failed || []).some(function (f) { return f.op_id === o.op_id; }); });
              if (left.length) store(k, JSON.stringify(left)); else del(k);
            } else {
              del(k); done += (res.applied || []).length;
              emit('synced', { app: app, version: res.version });
            }
            countPending();
          });
        });
      });
    }, Promise.resolve()).then(function () {
      countPending();
      return { flushed: done };
    }).catch(function (e) {
      if (e && e.offline) return { flushed: done, offline: true };
      throw e;
    });
  }

  // تفعيل بكود الترخيص
  // لو الكود مربوط بعميل تاني (جهاز جديد/ذاكرة متمسوحة)، السيرفر بيرجّع توكن جديد
  // لنفس العميل القديم وبياناته — بنخزنه وبقول للبرنامج moved علشان يمسح الكاش ويعيد التحميل.
  function activate(code) {
    return api('/v1/licence', { body: { code: code } }).then(function (j) {
      if (!j.ok) throw Object.assign(new Error(j.error || 'code_failed'), j);
      var moved = !!j.moved;
      if (moved && j.token) {
        state.token = j.token; store(K.token, j.token);
        state.tenant_id = j.tenant_id;
      }
      state.locked = !!j.trial.locked; state.licensed = !!j.trial.licensed; state.days_left = j.trial.days_left;
      emit(moved ? 'moved' : 'activated', { moved: moved, tenant_id: j.tenant_id, previous_tenant_id: j.previous_tenant_id || '' });
      return { trial: j.trial, moved: moved, tenant_id: j.tenant_id };
    });
  }

  global.AppsApi = {
    init: init, session: session, read: read, list: list, write: write, sync: sync,
    queue: queue, flush: flush, activate: activate, on: on,
    state: state, pending: countPending
  };
})(typeof window !== 'undefined' ? window : globalThis);
