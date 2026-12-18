/* ===== نظام الفاتورة الإلكترونية — تسطيب البرنامج (PWA) + التشغيل من غير نت ===== */
(function () {
  'use strict';
  var deferred = null, installed = false, registered = false;

  function standalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
    } catch (e) { }
    return navigator.standalone === true;
  }
  function isIOS() { return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream; }
  function refresh() {
    try {
      if (window.EINV && EINV.render && !(window.LIC && LIC.locked())) EINV.render();
    } catch (e) { }
  }

  var PWA = {
    available: function () { return !!deferred && !standalone(); },
    installed: function () { return installed || standalone(); },
    iosHint: function () { return isIOS() && !standalone(); },
    install: function () {
      if (!deferred) return false;
      var d = deferred;
      deferred = null;
      try { d.prompt(); } catch (e) { }
      if (d.userChoice && d.userChoice.then) {
        d.userChoice.then(function () { deferred = null; refresh(); });
      }
      refresh();
      return true;
    },
    status: function () {
      if (installed || standalone()) return { k: 'ok', t: 'البرنامج مسطّب على الجهاز ويفتح من غير نت' };
      if (deferred) return { k: 'ready', t: 'المتصفح جاهز لتسطيب البرنامج' };
      if (isIOS()) return { k: 'ios', t: 'من Safari: زرار المشاركة ← إضافة إلى الشاشة الرئيسية' };
      return { k: 'none', t: 'التسطيب بيظهر في كروم وإيدج لما تفتح البرنامج من اللينك (https) — أو من قائمة المتصفح «تثبيت التطبيق»' };
    },
    refresh: refresh,
    /* للتجربة: محاكاة حدث beforeinstallprompt */
    simulate: function () {
      var ev = { prompt: function () { PWA.prompted = true; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) };
      deferred = ev;
      refresh();
      return true;
    },
    prompted: false
  };
  window.PWA = PWA;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    refresh();
  });
  window.addEventListener('appinstalled', function () {
    deferred = null; installed = true;
    try { if (window.App && App.toast) App.toast('تم تسطيب برنامج الفاتورة الإلكترونية على الجهاز', 'ok'); } catch (e) { }
    refresh();
  });

  if ('serviceWorker' in navigator) {
    var reg = function () {
      navigator.serviceWorker.register('sw.js').then(function (r) {
        registered = true;
        if (r && r.update) { try { r.update(); } catch (e) { } }
      }).catch(function () { });
    };
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg);
  }
})();
