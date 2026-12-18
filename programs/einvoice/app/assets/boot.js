/* ===== نظام الفاتورة الإلكترونية — التشغيل والقفل ===== */
(function (P) {
  'use strict';
  var started = false;
  function start() {
    if (started) return;
    started = true;
    /* الرسم مالوش علاقة بالترخيص: البرنامج بيرسم نفسه دايمًا، وشاشة القفل
       بتيجي فوقه من موديول الترخيص لو التجربة خلصت. */
    P.routeFromHash();
    P.render();
    window.addEventListener('hashchange', function () { P.routeFromHash(); P.render(); });
    window.onLicensed = function () { };
  }
  function boot() {
    // بوابة السيرفر (مطفية افتراضيًا): لو متاحة بتتأكد من التجربة قبل التشغيل
    if (window.CLOUDGATE && window.CLOUD_CONFIG && CLOUD_CONFIG.enabled) {
      CLOUDGATE.init('einvoice').then(function () { bootInner(); }).catch(function () { bootInner(); });
      return;
    }
    bootInner();
  }
  function bootInner() {
    P.loadDB();
    if (P.DB.users && P.DB.users[0]) { P.ST.user = P.DB.users[0].name; P.ST.role = P.DB.users[0].title || 'مدير النظام'; }
    if (window.LIC && typeof LIC.boot === 'function') {
      try { LIC.boot(function () { start(); }); } catch (e) { }
    }
    start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.EINV);
