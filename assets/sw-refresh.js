/* تحديث تلقائي للـservice worker — لما نسخة جديدة تاخد السيطرة الصفحة تعمل ريلود مرة واحدة */
(function () {
  if (!('serviceWorker' in navigator)) return;
  var KEY = 'sw.reloaded';
  navigator.serviceWorker.addEventListener('controllerchange', function () {
    try { if (sessionStorage.getItem(KEY) === '1') return; sessionStorage.setItem(KEY, '1'); } catch (e) {}
    location.reload();
  });
  function ping() {
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (reg && reg.update) return reg.update();
    }).catch(function () {});
  }
  window.addEventListener('load', ping);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') ping(); });
  setInterval(ping, 30 * 60 * 1000);
})();
