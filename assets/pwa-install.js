/* زر التسطيب — بيظهر لما المتصفح يسمح بالتسطيب، ومش بيعطل أي حاجة لو مش مدعوم */
(function () {
  'use strict';
  var deferred = null, K = 'pwa_hide', shown = false;
  function hidden() { try { return localStorage.getItem(K) === '1'; } catch (e) { return false; } }
  function btn() {
    var b = document.getElementById('pwa-install-btn');
    if (b) return b;
    b = document.createElement('button');
    b.id = 'pwa-install-btn';
    b.type = 'button';
    b.textContent = 'ثبّت البرنامج على جهازك';
    var hasNav = !!document.querySelector('nav.bottom,nav[class*="bottom"],.bottom-nav,#bottomNav,.tabbar');
    var bottom = hasNav ? 'bottom:84px' : 'bottom:14px';
    b.style.cssText = 'position:fixed;inset-inline-start:10px;' + bottom + ';z-index:9997;border:0;border-radius:999px;' +
      'max-width:62vw;padding:10px 14px;font:inherit;font-size:13px;font-weight:900;cursor:pointer;color:#04120a;' +
      'background:linear-gradient(135deg,#22c55e,#86efac);box-shadow:0 10px 26px -10px rgba(34,197,94,.9);display:none';
    document.body.appendChild(b);
    return b;
  }
  var autoHide = null;
  function show(text, onClick) {
    if (hidden()) return;
    if (sheetOpen()) return;
    var b = btn(); b.textContent = text || 'ثبّت البرنامج على جهازك'; b.style.display = 'block';
    b.onclick = onClick; shown = true;
    if (autoHide) clearTimeout(autoHide);
    autoHide = setTimeout(function () { hide(); }, 12000);
  }
  function hide() { var b = document.getElementById('pwa-install-btn'); if (b) b.style.display = 'none'; }
  /* أي شريط عائم (تسطيب/دليل) يختفي والشيت مفتوح */
  try {
    var css = document.createElement('style'); css.id = 'pwa-overlay-guard';
    css.textContent = 'body:has(.modal) #instBar,body:has(.modal) #guideBar,body:has(.modal) #pwa-install-btn,' +
      'body:has(.sheet) #instBar,body:has(.sheet) #guideBar{display:none!important}';
    document.head.appendChild(css);
  } catch (e) {}

  /* ميعرضش الزرار وهو فوق شيت أو نافذة مفتوحة */
  function sheetOpen() {
    var sels = ['.modal', '.sheet', '#modalHost > *', '.overlay', '.drawer', '.sheetwrap'];
    for (var i = 0; i < sels.length; i++) {
      var els = document.querySelectorAll(sels[i]);
      for (var j = 0; j < els.length; j++) {
        var cs = getComputedStyle(els[j]);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        var r = els[j].getBoundingClientRect();
        if (r.width > 4 && r.height > 4) return true;
      }
    }
    return false;
  }
  function guard() {
    var b = document.getElementById('pwa-install-btn');
    if (b && sheetOpen() && b.style.display !== 'none') b.style.display = 'none';
  }
  setInterval(guard, 500);
  try {
    new MutationObserver(guard).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    show('ثبّت البرنامج على جهازك', async function () {
      if (!deferred) return;
      deferred.prompt();
      try { await deferred.userChoice; } catch (err) {}
      deferred = null; hide();
    });
  });
  window.addEventListener('appinstalled', function () { hide(); try { localStorage.setItem(K, '1'); } catch (e) {} });

  // آيفون/آيباد: مفيش beforeinstallprompt — نظهر تعليمات
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (ios && !standalone) {
    window.addEventListener('load', function () {
      setTimeout(function () {
        show('ثبّت البرنامج: مشاركة ← إضافة إلى الشاشة الرئيسية', function () { hide(); });
      }, 2500);
    });
  }
  window.PWA_INSTALL = { show: show, hide: hide };
})();
