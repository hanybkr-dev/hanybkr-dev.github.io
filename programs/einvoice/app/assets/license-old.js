/* ===== نظام الفاتورة الإلكترونية — الترخيص والتجربة (١٤ يوم) ===== */
(function () {
  'use strict';
  var TRIAL_DAYS = 14;
  var LIC_PUB = { kty: 'EC', crv: 'P-256', x: 'B9vYoa-jcFPWqLfkMGPJ0pUmOFE_Rh4Ez8UTqFStdFA', y: 'FnAPqQw2AHRWLHvkdL9VYMe180llYwluIOXqY3b4Owo' };
  /* لو حابب نربط بكود قصير (K7QF-2M4P) زي باقي البرامج: حط رابط الـlicense worker هنا */
  var LIC_API = 'https://lic-api.pages.dev/api/validate';
  var K_LIC = 'einvoice_lic_v1', K_TRIAL = 'einvoice_trial_v1', K_FP = 'einvoice_fp_v1', K_TRIAL2 = 'einvoice_trial_bak';
  var WA = 'https://wa.me/201008219417';
  var SIG_OK = false, CACHE = null;

function sha256hex(s){
  var K=('428a2f98 71374491 b5c0fbcf e9b5dba5 3956c25b 59f111f1 923f82a4 ab1c5ed5 '+
    'd807aa98 12835b01 243185be 550c7dc3 72be5d74 80deb1fe 9bdc06a7 c19bf174 '+
    'e49b69c1 efbe4786 0fc19dc6 240ca1cc 2de92c6f 4a7484aa 5cb0a9dc 76f988da '+
    '983e5152 a831c66d b00327c8 bf597fc7 c6e00bf3 d5a79147 06ca6351 14292967 '+
    '27b70a85 2e1b2138 4d2c6dfc 53380d13 650a7354 766a0abb 81c2c92e 92722c85 '+
    'a2bfe8a1 a81a664b c24b8b70 c76c51a3 d192e819 d6990624 f40e3585 106aa070 '+
    '19a4c116 1e376c08 2748774c 34b0bcb5 391c0cb3 4ed8aa4a 5b9cca4f 682e6ff3 '+
    '748f82ee 78a5636f 84c87814 8cc70208 90befffa a4506ceb bef9a3f7 c67178f2').split(' ').map(function(x){return parseInt(x,16)});
  var H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  function rr(n,x){return (x>>>n)|(x<<(32-n))}
  var b=[],i,c;
  for(i=0;i<s.length;i++){
    c=s.charCodeAt(i);
    if(c<128)b.push(c);
    else if(c<2048){b.push(192|(c>>6),128|(c&63))}
    else if(c<55296||c>57343){b.push(224|(c>>12),128|((c>>6)&63),128|(c&63))}
    else{b.push(63,63,63)}
  }
  var bits=b.length*8;
  b.push(128);
  while(b.length%64!==56)b.push(0);
  var hi=Math.floor(bits/4294967296),lo=bits>>>0;
  b.push((hi>>>24)&255,(hi>>>16)&255,(hi>>>8)&255,hi&255,(lo>>>24)&255,(lo>>>16)&255,(lo>>>8)&255,lo&255);
  var w=new Array(64),t;
  for(var j=0;j<b.length;j+=64){
    for(t=0;t<16;t++)w[t]=((b[j+t*4]<<24)|(b[j+t*4+1]<<16)|(b[j+t*4+2]<<8)|b[j+t*4+3])|0;
    for(t=16;t<64;t++){
      var s0=rr(7,w[t-15])^rr(18,w[t-15])^(w[t-15]>>>3);
      var s1=rr(17,w[t-2])^rr(19,w[t-2])^(w[t-2]>>>10);
      w[t]=(w[t-16]+s0+w[t-7]+s1)|0;
    }
    var a=H[0],bb=H[1],cc=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
    for(t=0;t<64;t++){
      var S1=rr(6,e)^rr(11,e)^rr(25,e);
      var ch=(e&f)^(~e&g);
      var t1=(h+S1+ch+K[t]+w[t])|0;
      var S0=rr(2,a)^rr(13,a)^rr(22,a);
      var mj=(a&bb)^(a&cc)^(bb&cc);
      var t2=(S0+mj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=cc;cc=bb;bb=a;a=(t1+t2)|0;
    }
    H[0]=(H[0]+a)|0;H[1]=(H[1]+bb)|0;H[2]=(H[2]+cc)|0;H[3]=(H[3]+d)|0;
    H[4]=(H[4]+e)|0;H[5]=(H[5]+f)|0;H[6]=(H[6]+g)|0;H[7]=(H[7]+h)|0;
  }
  return H.map(function(x){return ('00000000'+(x>>>0).toString(16)).slice(-8)}).join('');
}

function b64uDec(s){
  s=String(s).replace(/-/g,'+').replace(/_/g,'/');
  while(s.length%4)s+='=';
  var bin=atob(s),a=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
  return a;
}
function verifyToken(tok){
  return new Promise(function(res){
    try{
      if(!tok||String(tok).indexOf('.')<0)return res(null);
      var parts=String(tok).split('.'),p64=parts[0];
      var data=new TextEncoder().encode(p64),sig=b64uDec(parts[1]);
      crypto.subtle.importKey('jwk',LIC_PUB,{name:'ECDSA',namedCurve:'P-256'},false,['verify']).then(function(key){
        return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,data);
      }).then(function(ok){
        if(!ok)return res(null);
        try{res(JSON.parse(new TextDecoder().decode(b64uDec(p64))))}catch(e){res(null)}
      }).catch(function(){res(null)});
    }catch(e){res(null)}
  });
}

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function deviceFp() {
    var v = lsGet(K_FP);
    if (v) return v;
    var s = [navigator.userAgent, navigator.language, screen.width + 'x' + screen.height, screen.colorDepth, (new Date()).getTimezoneOffset(), navigator.hardwareConcurrency || 0, navigator.platform || ''].join('|');
    v = sha256hex('kzf|' + s).slice(0, 32);
    lsSet(K_FP, v);
    return v;
  }
  function trialStart() {
    var a = +lsGet(K_TRIAL) || 0, b = +lsGet(K_TRIAL2) || 0;
    var s = 0;
    if (a && b) s = Math.min(a, b); else s = a || b;
    if (!s) { s = Date.now(); lsSet(K_TRIAL, s); lsSet(K_TRIAL2, s); }
    else { if (!a) lsSet(K_TRIAL, s); if (!b) lsSet(K_TRIAL2, s); }
    return s;
  }
  function lic() {
    var raw = lsGet(K_LIC);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function info() {
    if (CACHE) return CACHE;
    var L = lic(), now = Date.now(), out;
    if (L && (SIG_OK || L.tok === 'api') && (L.exp || L.perp)) {
      var exp = +L.exp || 0;
      if (L.perp) out = { mode: 'lic', perp: true, exp: 0, days: 0, expired: false, warn: false };
      else { var left = Math.ceil((exp - now) / 86400000); out = { mode: 'lic', perp: false, exp: exp, days: Math.max(0, left), expired: left <= 0, warn: left > 0 && left <= 7 }; }
    } else {
      var st = trialStart(), used = Math.max(0, Math.floor((now - st) / 86400000)), left = TRIAL_DAYS - used;
      out = { mode: 'trial', start: st, used: Math.max(0, used), days: Math.max(0, left), expired: left <= 0 };
    }
    CACHE = out; return out;
  }
  function reset() { CACHE = null; }
  function locked() { var s = info(); return s.expired; }

  function chipHtml() {
    var s = info();
    if (s.mode === 'lic') {
      return '<div class="trial-chip lic" title="النسخة مفعّلة"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M20 6 9 17l-5-5"/></svg><span class="c-lbl">' + (s.perp ? 'نسخة مفعّلة' : 'مفعّل حتى') + '</span>' + (s.perp ? '' : '<span class="c-date">' + dstr(s.exp) + '</span>') + '</div>';
    }
    var cls = s.days <= 3 ? 'warn' : '';
    return '<div class="trial-chip ' + cls + '" title="فترة تجريبية" onclick="App.trialHelp()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>تجربة: ' + s.days + ' يوم</span></div>';
  }
  function dstr(ms) { if (!ms) return '—'; var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }

  function lockHtml() {
    var s = info();
    return '<div class="lock-wrap"><div class="lock-card">' +
      '<div class="lock-brand"><img src="assets/hany.webp" alt="م. هاني بكر"><div><b>برمجة مهندس / هاني بكر</b><span>نظام الفاتورة الإلكترونية — فواتير وضريبة</span></div></div>' +
      '<div class="lock-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h2>انتهت فترة التجربة</h2>' +
      '<p class="lock-sub">فترة تجربة نظام الفاتورة الإلكترونية (' + TRIAL_DAYS + ' يوم) خلصت. بيانات منشأتك وفواتيرك كلها موجودة زي ما هي — محتاج كود تفعيل بس عشان تكمل.</p>' +
      '<div class="lock-field"><label>كود التفعيل</label><input id="licInput" placeholder="اكتب الكود اللي وصلك" autocomplete="off" spellcheck="false"></div>' +
      '<div id="licMsg" class="lock-msg"></div>' +
      '<button class="btn btn-pri lock-btn" id="licBtn" onclick="LIC.activate()">تفعيل النسخة</button>' +
      '<a class="btn wa lock-wa" href="' + WA + '" target="_blank" rel="noopener"><svg viewBox="0 0 32 32" fill="#25D366" width="18" height="18"><path d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99zm5.48-7.48c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.27-.47-2.42-1.49-.9-.8-1.5-1.79-1.68-2.09-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z"/></svg>اطلب كود تفعيل على واتساب</a>' +
      '<a class="btn wa lock-wa" href="https://wa.me/201222903071" target="_blank" rel="noopener"><svg viewBox="0 0 32 32" fill="#25D366" width="18" height="18"><path d="M16.04 3C9.4 3 4 8.4 4 15.04c0 2.12.56 4.2 1.62 6.03L4 29l8.1-1.58a12.02 12.02 0 0 0 3.94.65h.01C22.68 28.07 28.08 22.67 28.08 16.03 28.08 8.4 22.68 3 16.04 3zm0 22.06h-.01a9.98 9.98 0 0 1-3.5-.64l-.25-.1-4.8.94.96-4.68-.16-.26a9.96 9.96 0 0 1-1.53-5.32c0-5.51 4.48-9.99 9.99-9.99 2.67 0 5.18 1.04 7.07 2.93a9.93 9.93 0 0 1 2.93 7.07c0 5.51-4.48 9.99-9.99 9.99z"/></svg>واتساب 0122 290 3071</a>' +
      '<div class="lock-phone">للتفعيل اتصل على <b>0100 821 9417</b> · <b>0122 290 3071</b></div>' +
      '<div class="lock-dev">رقم الجهاز: <b>' + deviceFp().slice(0, 12).toUpperCase().replace(/(.{4})(?=.)/g, '$1-') + '</b></div>' +
      '<div class="lock-foot">النسخة التجريبية: ' + TRIAL_DAYS + ' يوم من أول تشغيل على الجهاز ده. البيانات محفوظة على المتصفح ولا تُحذف.</div>' +
      '</div></div>';
  }

  function activate() {
    var el = document.getElementById('licInput'), msg = document.getElementById('licMsg'), btn = document.getElementById('licBtn');
    var v = (el && el.value || '').trim();
    if (!v) { if (msg) msg.textContent = 'اكتب كود التفعيل'; return; }
    if (msg) msg.textContent = '';
    if (btn) { btn.disabled = true; btn.textContent = 'بيتفعّل...'; }
    var done = function (ok, text) {
      if (btn) { btn.disabled = false; btn.textContent = 'تفعيل النسخة'; }
      if (!ok) { if (msg) msg.textContent = text; return; }
      CACHE = null;
      try { location.reload(); } catch (e) {}
    };
    if (v.indexOf('.') > -1) {
      verifyToken(v).then(function (pay) {
        if (!pay) return done(false, 'الكود غير صالح — راجع الكود أو كلّم هاني');
        if (pay.fp && pay.fp !== deviceFp()) return done(false, 'الكود ده متسجل لجهاز تاني — كلّم هاني');
        if (!pay.perp && (!pay.exp || +pay.exp < Date.now())) return done(false, 'الكود ده منتهي — محتاج كود جديد');
        lsSet(K_LIC, JSON.stringify({ token: v, code: pay.lic || '', exp: pay.perp ? 0 : +pay.exp, perp: pay.perp ? 1 : 0, at: Date.now() }));
        SIG_OK = true; done(true);
      });
      return;
    }
    var code = v.toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (code.length < 6) return done(false, 'الكود ناقص — اكتبه كامل');
    if (!LIC_API) return done(false, 'التفعيل محتاج نت. كلّم هاني على واتساب 0100 821 9417');
    fetch(LIC_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code, program: "einvoice" }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        var okRes = !!r && (r.valid === true || r.ok === true);
        if (!okRes) {
          var e = (r && r.error) || '';
          var m = e === 'invalid' ? 'الكود غير صحيح — راجع الحروف أو كلّم هاني'
            : e === 'expired' ? 'الكود ده انتهت صلاحيته — محتاج كود جديد'
            : e === 'revoked' ? 'الكود ده ملغي — كلّم هاني'
            : e === 'wrong_program' ? 'الكود ده لبرنامج تاني — محتاج كود خاص بنظام الفاتورة الإلكترونية'
            : e === 'unknown_program' ? 'البرنامج ده لسه مش مضاف في مولّد الأكواد — كلّم هاني على واتساب 0100 821 9417'
            : 'الكود غير صحيح — راجع الحروف أو كلّم هاني';
          return done(false, m);
        }
        var exp = +r.exp || +((r.license && r.license.exp) || 0);
        var rec = { code: code, exp: exp, perp: exp ? 0 : 1, name: r.name || (r.license && r.license.name) || '', at: Date.now(), tok: 'api' };
        lsSet(K_LIC, JSON.stringify(rec));
        SIG_OK = true; CACHE = null;
        if (typeof window.onLicensed === 'function') window.onLicensed(rec);
        done(true);
      })
      .catch(function () { done(false, 'مفيش رد من مولّد الأكواد — جرّب تاني بعد شوية أو كلّم هاني على واتساب 0100 821 9417'); });
  }

  function revalidate() {
    var L = lic();
    if (!L || L.tok !== 'api' || !L.code) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    fetch(LIC_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: L.code, program: "einvoice" }) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        var okRe = !!r && (r.valid === true || r.ok === true);
        if (okRe) { var e2 = +(r.exp || (r.license && r.license.exp) || 0); if (e2 && e2 !== +L.exp) { L.exp = e2; lsSet(K_LIC, JSON.stringify(L)); CACHE = null; } }
        else if (r && (r.valid === false || r.ok === false) && (r.error === 'invalid' || r.error === 'expired' || r.error === 'revoked' || r.error === 'wrong_program' || r.error === 'not_found')) {
          try { localStorage.removeItem(K_LIC); } catch (e) {}
          CACHE = null;
          if (window.LIC && window.LIC.info().expired) location.reload();
        }
      })
      .catch(function () {});
  }

  function boot(cb) {
    var L = lic();
    if (L && L.tok === 'api') { SIG_OK = true; CACHE = null; setTimeout(revalidate, 1500); cb(); return; }
    if (L && L.token) {
      verifyToken(L.token).then(function (pay) {
        if (pay && (pay.exp || pay.perp)) {
          L.exp = pay.exp ? +pay.exp : 0; L.perp = pay.perp ? 1 : 0; L.code = pay.lic || L.code || '';
          SIG_OK = true; lsSet(K_LIC, JSON.stringify(L));
        } else { SIG_OK = false; }
        CACHE = null; cb();
      });
    } else { SIG_OK = false; CACHE = null; cb(); }
  }

  window.LIC = { boot: boot, revalidate: revalidate, info: info, locked: locked, chipHtml: chipHtml, lockHtml: lockHtml, activate: activate, deviceFp: deviceFp, reset: reset, TRIAL_DAYS: TRIAL_DAYS, dstr: dstr };

})();
