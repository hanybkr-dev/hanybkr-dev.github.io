/* ===== تسطيب البرنامج على الجهاز (PWA) ===== */
(function () {
  'use strict';

  /* 1) تسجيل service worker عشان البرنامج يفتح من غير نت */
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
    });
  }

  var deferred = null, btn = null;

  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    } catch (e) { return false; }
  }

  function build() {
    if (btn) return btn;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pwaInstall';
    btn.className = 'pwa-install';
    btn.title = 'تسطيب البرنامج على الجهاز — يفتح من غير نت';
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M12 3v11"/><path d="M8 11l4 4 4-4"/><path d="M4 19h16"/></svg><span>تسطيب البرنامج</span>';
    btn.addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function (r) {
        if (r && r.outcome === 'accepted') hide();
        deferred = null;
      });
    });
    return btn;
  }

  function place() {
    if (standalone()) return;
    var b = build();
    if (b.parentNode) return;
    var bar = document.getElementById('topbar');
    if (bar) { bar.appendChild(b); }
    else { b.classList.add('pwa-install-fixed'); document.body.appendChild(b); }
  }

  function hide() { if (btn) btn.remove(); }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    place();
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    hide();
    try { if (window.App && App.toast) App.toast('تم تسطيب البرنامج على جهازك'); } catch (err) {}
  });

  /* لو المتصفح رجّع الحدث قبل ما الهيدر يتعمل */
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { if (deferred) place(); }, 600);
  });

  window.PWA = { place: place, hide: hide, canInstall: function () { return !!deferred; } };
})();
