/* Site header brand block: logo slot, credit line, WhatsApp contact.
   Bilingual without the dictionary (CSS shows the right span), theme-aware.
   Logo slots, filled once the designer's files land:
     window.BRAND_MARK_DARK  = '/assets/brand-mark-dark.png'   (small mark, header 46px)
     window.BRAND_MARK_LIGHT = '/assets/brand-mark-light.png'
     window.HERO_MEDALLION   = { dark:'/assets/medallion-dark.png', light:'/assets/medallion-light.png' }
     window.SITE_FAVICON     = '/assets/favicon-32.png'        (small mark, 32px tab icon)
   Nothing is stretched or recoloured: images keep their own colours, object-fit:contain. */
(function () {
  var PHONE = '201008219417', PHONE2 = '01222903071';
  /* designer files, already in /assets/logo/ */
  window.BRAND_MARK_DARK  = window.BRAND_MARK_DARK  || '/assets/logo/small-gold-512.png';
  window.BRAND_MARK_LIGHT = window.BRAND_MARK_LIGHT || '/assets/logo/small-deepgold-512.png';
  window.HERO_MEDALLION   = window.HERO_MEDALLION   || { dark: '/assets/logo/medallion-dark-480.png', light: '/assets/logo/medallion-light-480.png' };
  window.SITE_FAVICON     = window.SITE_FAVICON     || '/assets/logo/favicon-32.png';
  var WA = '<svg viewBox="0 0 24 24" aria-hidden="true" style="width:18px;height:18px;fill:#25d366;flex:0 0 auto"><path d="M17.5 14.4c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.1-.2.3-.7 1-.7 1-.2.2-.4.2-.7.1-1.6-.8-2.7-1.9-3.4-3.4-.1-.3 0-.5.1-.6.2-.2.5-.6.7-.8.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.2-.7-1.8-.9-2.4-.2-.5-.4-.5-.6-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 1.9 3 4.7 4.1 1.7.7 2.3.7 3 .6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.2-.2-.5-.3z"/><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>';

  function setNavH() {
    var nav = document.getElementById('nav') || document.querySelector('.nav');
    if (nav) document.documentElement.style.setProperty('--navh', nav.offsetHeight + 'px');
  }

  var T = function () { return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; };

  /* --- header small mark (44-48px) --------------------------------------- */
  function applyMark() {
    var tile = document.querySelector('.nav .brand .logo') || document.querySelector('.brand .logo');
    if (!tile) return;
    var marks = { dark: window.BRAND_MARK_DARK || window.BRAND_LOGO || null,
                  light: window.BRAND_MARK_LIGHT || window.BRAND_LOGO || null };
    var url = marks[T()] || marks.dark || marks.light;
    if (!url) return;
    var img = tile.querySelector('img.brand-mark');
    if (!img) {
      tile.classList.add('has-mark');
      tile.innerHTML = '';
      img = document.createElement('img');
      img.className = 'brand-mark';
      img.alt = '';
      img.decoding = 'async';
      tile.appendChild(img);
    }
    if (img.getAttribute('src') !== url) img.src = url;
  }

  /* --- hero full medallion ------------------------------------------------ */
  function applyMedallion() {
    var med = window.HERO_MEDALLION;
    if (!med) return;
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var url = (typeof med === 'string') ? med : (med[T()] || med.dark || med.light);
    if (!url) return;
    var img = hero.querySelector('img.hero-medallion');
    if (!img) {
      img = document.createElement('img');
      img.className = 'hero-medallion';
      img.alt = 'ابني بإيدك';
      var pill = hero.querySelector('.pill');
      if (pill && pill.parentNode) pill.parentNode.insertBefore(img, pill);
      else { var wrap = hero.querySelector('.wrap') || hero.querySelector('.w') || hero; wrap.insertBefore(img, wrap.firstChild); }
    }
    if (img.getAttribute('src') !== url) img.src = url;
  }

  /* --- tab icon from the small mark -------------------------------------- */
  function applyFavicon() {
    var f = window.SITE_FAVICON;
    if (!f) return;
    if (document.querySelector('link[data-brand-favicon]')) return;
    var l = document.createElement('link');
    l.rel = 'icon';
    l.type = /svg/.test(f) ? 'image/svg+xml' : 'image/png';
    l.href = f;
    l.setAttribute('data-brand-favicon', '1');
    document.head.appendChild(l);
  }

  function paintBrandArt() { applyMark(); applyMedallion(); applyFavicon(); }

  function watchTheme() {
    var html = document.documentElement;
    if (!window.MutationObserver) return;
    new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) if (m[i].attributeName === 'data-theme') { paintBrandArt(); return; }
    }).observe(html, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function build() {
    var brand = document.querySelector('.nav .brand') || document.querySelector('.brand');
    if (!brand || document.getElementById('brandCredit')) return;
    var wrap = document.createElement('div');
    wrap.id = 'brandCredit';
    wrap.className = 'brand-credit';
    wrap.innerHTML =
      '<span class="bc-line"><span class="l-ar">البروفيسير / هاني بكر</span><span class="l-en">Professor / Hany Bakr</span></span>' +
      '<a class="bc-wa" href="https://wa.me/' + PHONE + '" target="_blank" rel="noopener" aria-label="WhatsApp">' + WA +
      '<span class="bc-num" dir="ltr">0100 821 9417</span>' +
      '<span class="bc-sep">·</span>' +
      '<span class="bc-num" dir="ltr">0122 290 3071</span></a>';
    brand.appendChild(wrap);
    setNavH();
    window.addEventListener('resize', setNavH);
    paintBrandArt();
    watchTheme();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
