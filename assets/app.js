(function () {
  var d = document, root = d.documentElement;

  /* ---- theme ---- */
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    var ico = d.getElementById('favIco'), png = d.getElementById('favPng');
    if (ico) ico.href = ico.href.replace(/favicon(-light)?\.ico/, t === 'light' ? 'favicon-light.ico' : 'favicon.ico');
    if (png) png.href = png.href.replace(/favicon(-light)?-32\.png/, t === 'light' ? 'favicon-light-32.png' : 'favicon-32.png');
    var b = d.getElementById('themeBtn');
    if (b) {
      b.setAttribute('aria-label', t === 'light' ? 'Dark mode' : 'Light mode');
      b.innerHTML = t === 'light'
        ? '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M21 13.2A9.2 9.2 0 1110.8 3a7.2 7.2 0 0010.2 10.2z"/></svg>'
        : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/></svg>';
    }
  }
  var saved = null;
  try { saved = localStorage.getItem('hb-theme'); } catch (e) {}
  var theme = saved || (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  applyTheme(theme);
  var tb = d.getElementById('themeBtn');
  if (tb) tb.addEventListener('click', function () {
    theme = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    try { localStorage.setItem('hb-theme', theme); } catch (e) {}
  });

  /* ---- mobile menu ---- */
  var mb = d.getElementById('menuBtn'), nav = d.getElementById('nav');
  if (mb && nav) mb.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* ---- reveal on scroll ---- */
  var items = [].slice.call(d.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  setTimeout(function () { items.forEach(function (el) { el.classList.add('in'); }); }, 1200);

  /* ---- list filter ---- */
  var s = d.getElementById('search'), list = d.getElementById('list');
  if (s && list) {
    var cards = [].slice.call(list.children), count = d.getElementById('count'), empty = d.getElementById('empty');
    var base = count ? count.textContent : '';
    s.addEventListener('input', function () {
      var q = s.value.trim().toLowerCase(), n = 0;
      cards.forEach(function (c) {
        var hit = !q || c.textContent.toLowerCase().indexOf(q) > -1;
        c.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      if (count) count.textContent = q ? n + ' / ' + cards.length : base;
      if (empty) empty.hidden = n > 0;
    });
  }
})();



/* --- site chat widget (chat.js) --- */
(function(){if(window.__hanyChatBooted)return;window.__hanyChatBooted=1;var s=document.createElement('script');s.src='/chat.js?v=3';s.defer=1;document.head.appendChild(s);})();
