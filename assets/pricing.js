/* ===== طرق الدفع: شهري / سنوي / مدى الحياة — موديول مشترك لصفحات البرامج =====
   بيرسم بلوك الدفع جوه قسم الشراء (.pbuy) في أي صفحة برنامج.
   - الشهري: 300 جنيه (برامج المحلات) — يمكن تخصيصه لكل برنامج من MONTHLY.
   - السنوي: **متسيب عمدًا فاضي** لحد ما م. هاني يحدد الرقم. متحطش رقم من عندك.
   - مدى الحياة: بيتقرأ من سعر الصفحة نفسها (.price) عشان مايتكررش رقمين مختلفين.
   لتحديد السنوي: حط الرقم في YEARLY مرة واحدة هنا — كل الصفحات هتتحدث. */
(function () {
  'use strict';
  var YEARLY = 0;               // السنوي: متسيّب فاضي — مفيش سعر سنوي مسجّل لبرامج المحلات
  var MONTHLY = 300;            // شهري (سجل الأسعار: 300 لبرامج المحلات) — بيظهر بس في صفحة بتقول إيجار شهري
  /* باقات خاصة ببرنامج معيّن (تحديد م. هاني — 14 ديسمبر 2026) */
  var PLANS = { delivery: { m: 700, y: 7000 }, bosma: { m: 500 } };
  var PID = (location.pathname.match(/\/programs\/([a-z0-9-]+)\//) || [])[1] || '';
  var PLAN = PLANS[PID] || {};
  var WA = '201008219417';

  function digits(s) {
    var m = String(s || '').replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .match(/[\d,]+(\.\d+)?/);
    return m ? m[0].replace(/,/g, '') : '';
  }
  function fmt(n) {
    var s = String(n).split('.');
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s.join('.');
  }
  function waHref(plan, name, price) {
    var txt = 'السلام عليكم، عاوز أطلب برنامج ' + name + ' — باقة ' + plan + (price ? ' (' + price + ')' : '') + '.';
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(txt);
  }
  function programName() {
    var h1 = document.querySelector('h1');
    if (h1 && h1.textContent.trim()) return h1.textContent.trim();
    var t = document.title.split('|')[0].split('—')[0];
    return t.trim() || 'البرنامج';
  }

  function build() {
    var pbuy = document.querySelector('.pbuy');
    if (!pbuy || document.getElementById('pay3')) return;
    var priceEl = pbuy.querySelector('.price');
    var life = priceEl ? digits(priceEl.textContent) : '';
    if (!life) { var m = document.body.textContent.match(/([\d,]{3,})\s*جنيه/); life = m ? m[1].replace(/,/g, '') : ''; }
    var name = programName();
    /* صفحات بتقول بالنص إن مفيش اشتراك شهري/باقات — دي تتعرض فيها باقة «مدى الحياة» بس */
    var bodyTxt = document.body ? document.body.textContent : '';
    var lifeNum = +String(life || '').replace(/[^\d.]/g, '') || 0;
    /* مفيش اشتراك شهري/باقات في نص الصفحة، أو سعر مدى الحياة 1,000 أو أقل — يبقى «مدى الحياة» بس */
    var lifeOnly = /مفيش\s*اشتراك\s*شهري/.test(bodyTxt) || /مفيش\s*باقات/.test(bodyTxt) || !lifeNum || lifeNum <= 1000;
    /* ومفيش باقة اشتراك أغلى من الدفعة الواحدة */
    var pm = PLAN.m || MONTHLY, py = PLAN.y || YEARLY;
    /* الشهري بيظهر بس لو البرنامج له سعر شهري مسجّل، أو الصفحة نفسها بتقول «إيجار شهري» */
    var monthlyAllowed = !!PLAN.m || /إيجار\s*شهري|ايجار\s*شهري|شهريًا|شهريا/.test(bodyTxt);
    var showMonthly = !lifeOnly && monthlyAllowed && (!lifeNum || pm < lifeNum);
    var showYearly = !lifeOnly && !!py && (!lifeNum || py < lifeNum);

    var card = function (title, price, per, note, best) {
      return '<div class="p3c' + (best ? ' best' : '') + '">' +
        (best ? '<span class="p3b">الأوفر</span>' : '') +
        '<div class="p3t">' + title + '</div>' +
        '<div class="p3p">' + (price ? (fmt(price) + ' <small>جنيه' + (per || '') + '</small>') : '<span class="p3na">يحددها م. هاني</span>') + '</div>' +
        '<div class="p3n">' + note + '</div>' +
        (price
          ? '<a class="p3btn" href="' + waHref(title, name, fmt(price) + ' جنيه' + (per || '')) + '" target="_blank" rel="noopener">اطلب ' + title + '</a>'
          : '<a class="p3btn ghost" href="' + waHref(title, name, '') + '" target="_blank" rel="noopener">اسأل على السعر</a>') +
        '</div>';
    };

    var block = document.createElement('div');
    block.id = 'pay3';
    var onlyLife = !showMonthly && !showYearly;
    block.className = onlyLife ? 'life' : '';
    block.innerHTML =
      '<div class="p3head">' + (onlyLife ? 'الدفع — سعر واحد' : 'طرق الدفع — اختار اللي يناسبك') + '</div>' +
      '<div class="p3grid">' +
      (showMonthly ? card('شهري', pm, ' / شهر', 'اشتراك شهري — تقدر توقف في أي وقت.', false) : '') +
      (showYearly ? card('سنوي', py, ' / سنة', 'إيجار سنوي — سنة كاملة بسعر أوفر من الشهري.', false) : '') +
      card('مدى الحياة', life, ' مرة واحدة', 'دفعة واحدة — ترخيص دائم بدون تجديد.', !onlyLife) +
      '</div>' +
      '<div class="p3note">' + (onlyLife
        ? 'ترخيص دائم — دفعة واحدة بدون تجديد، والتجربة 7 أيام مجانًا قبل أي دفع. الدفع فودافون كاش أو إنستاباي.'
        : 'كل الباقات فيها نفس البرنامج وكل مميزاته، والتجربة 7 أيام مجانًا قبل أي دفع. الدفع فودافون كاش أو إنستاباي.') + '</div>';

    var st = document.createElement('style');
    st.textContent =
      '#pay3{margin:16px 0 0;width:100%}' +
      '#pay3 .p3head{font-size:17px;font-weight:900;color:var(--ink,#0c1526);margin-bottom:10px;text-align:center}' +
      '#pay3 .p3grid{display:grid;gap:10px;grid-template-columns:1fr}' +
      '@media(min-width:700px){#pay3 .p3grid{grid-template-columns:repeat(3,1fr)}}' +
      '#pay3 .p3c{position:relative;border:1px solid rgba(34,197,94,.35);border-radius:18px;padding:14px;background:rgba(34,197,94,.06);text-align:center}' +
      '#pay3 .p3c.best{border-color:rgba(251,191,36,.65);background:rgba(251,191,36,.10)}' +
      '#pay3 .p3b{position:absolute;inset-inline-end:12px;top:-10px;background:#fbbf24;color:#3b2606;font-size:11.5px;font-weight:900;border-radius:999px;padding:3px 10px}' +
      '#pay3 .p3t{font-size:15px;font-weight:900;color:var(--ink,#0c1526)}' +
      '#pay3 .p3p{font-size:22px;font-weight:900;color:var(--ink,#0c1526);margin:4px 0 2px}' +
      '#pay3 .p3p small{font-size:12.5px;font-weight:700;color:var(--muted,#4d5f78)}' +
      '#pay3 .p3na{font-size:14.5px;color:var(--muted,#4d5f78);font-weight:800}' +
      '#pay3 .p3n{font-size:12.5px;color:var(--muted,#4d5f78);line-height:1.7;min-height:34px}' +
      '#pay3 .p3btn{display:inline-block;margin-top:8px;padding:10px 14px;border-radius:999px;background:linear-gradient(135deg,#22c55e,#16a34a);color:#04120a;font-weight:900;font-size:13.5px;text-decoration:none}' +
      '#pay3 .p3btn.ghost{background:rgba(255,255,255,.12);color:var(--ink,#0c1526);border:1px solid rgba(34,197,94,.45)}' +
      '#pay3 .p3note{font-size:12.5px;color:var(--muted,#4d5f78);text-align:center;margin-top:10px;line-height:1.7}' +
      '#pay3.life .p3grid{grid-template-columns:1fr;max-width:460px;margin:0 auto}';
    document.head.appendChild(st);

    var anchor = priceEl ? priceEl.nextSibling : pbuy.firstChild;
    if (priceEl && anchor) pbuy.insertBefore(block, anchor);
    else pbuy.appendChild(block);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  window.PAY3 = { yearly: function (v) { YEARLY = v; var e = document.getElementById('pay3'); if (e) e.remove(); build(); } };
})();
