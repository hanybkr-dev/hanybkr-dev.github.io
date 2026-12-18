/* ============================================================
   ui.js — أدوات الواجهة: نوافذ، تنبيهات، طباعة، تحميل ملفات
   إعداد وبرمجة هاني بكر — 01008219417
   ============================================================ */
var UI = (function () {
  'use strict';

  var modalEl = null, toastsEl = null, printEl = null;
  var onCloseCb = null;

  var ICONS = {
    home:'<path d="M3 10.6 12 3.5l9 7.1"/><path d="M5.4 9.4V20.5h13.2V9.4"/><path d="M9.8 20.5v-6.2h4.4v6.2"/>',
    doc:'<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4"/><path d="M9.6 12h5"/><path d="M9.6 15.4h5"/>',
    users:'<circle cx="9" cy="8.6" r="3.1"/><path d="M3.6 20c0-3.2 2.4-5.2 5.4-5.2s5.4 2 5.4 5.2"/><path d="M16.2 6.2a3 3 0 0 1 0 5.8"/><path d="M17.6 14.9c1.7.5 2.9 1.9 2.9 3.9"/>',
    box:'<path d="M12 3.2 20 7v10l-8 3.8L4 17V7z"/><path d="M4 7l8 3.8L20 7"/><path d="M12 10.8V20"/>',
    cash:'<rect x="3" y="6.5" width="18" height="11" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.2 9.6v4.8"/><path d="M17.8 9.6v4.8"/>',
    alert:'<path d="M12 4.2 21 19.6H3z"/><path d="M12 9.4v4.4"/><circle cx="12" cy="16.6" r=".9"/>',
    chart:'<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="3" height="5"/><rect x="12" y="8.5" width="3" height="8.5"/><rect x="17" y="10.5" width="3" height="6.5"/>',
    lock:'<rect x="5" y="10.4" width="14" height="10" rx="2.2"/><path d="M8.2 10.4V7.9a3.8 3.8 0 0 1 7.6 0v2.5"/><circle cx="12" cy="15.4" r="1.3"/>',
    gear:'<circle cx="12" cy="12" r="3.1"/><path d="M12 3.4v2.4M12 18.2v2.4M4.6 12H2.2M21.8 12h-2.4M6.7 6.7 5 5M19 19l-1.7-1.7M6.7 17.3 5 19M19 5l-1.7 1.7"/>',
    moon:'<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M5.4 18.6 7 17M17 7l1.6-1.6"/>',
    plus:'<path d="M12 5.5v13M5.5 12h13"/>',
    print:'<path d="M7 8.5V3.8h10v4.7"/><rect x="3.6" y="8.5" width="16.8" height="7.6" rx="1.8"/><path d="M7 13.4h10v6.8H7z"/>',
    chat:'<path d="M20.4 12.3c0 4-3.8 7.2-8.4 7.2-1 0-2-.1-2.9-.4L4.4 20.6l1.3-3.6c-1.3-1.3-2.1-2.9-2.1-4.7 0-4 3.8-7.2 8.4-7.2s8.4 3.2 8.4 7.2z"/>',
    phone:'<path d="M8.2 3.8 6 6.6c-.6.7-.6 1.7-.2 2.6 2 4.2 5 7.2 9.2 9.2.9.4 1.9.4 2.6-.2l2.8-2.2-3.4-3.4-2 1.6c-1.9-1.1-3.4-2.6-4.5-4.5l1.6-2z"/>',
    copy:'<rect x="8.6" y="8.6" width="11.8" height="11.8" rx="2"/><path d="M15.4 5.6H6a2 2 0 0 0-2 2v9.4"/>',
    check:'<path d="M4.5 12.5 9.5 17.5 19.5 6.5"/>',
    search:'<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 20.5 20.5"/>',
    arrow:'<path d="M14 5.5 20.5 12 14 18.5"/><path d="M20.5 12h-17"/>',
    calendar:'<rect x="3.6" y="5" width="16.8" height="15" rx="2"/><path d="M3.6 9.6h16.8M8 3.4v3.2M16 3.4v3.2"/>',
    download:'<path d="M12 3.6v11"/><path d="M7.4 10.4 12 15l4.6-4.6"/><path d="M4.6 19.4h14.8"/>',
    upload:'<path d="M12 20.4v-11"/><path d="M7.4 13.6 12 9l4.6 4.6"/><path d="M4.6 4.6h14.8"/>'
  };
  function icon(name, size) {
    var d = ICONS[name];
    if (!d) return '';
    var s = size || 18;
    return '<svg class="ic-svg" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function attr(s) { return esc(s).replace(/\n/g, ' '); }

  function toast(msg, type, ms) {
    toastsEl = toastsEl || $('#toasts');
    if (!toastsEl) return;
    var t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = msg;
    toastsEl.appendChild(t);
    setTimeout(function () {
      t.style.transition = 'opacity .25s';
      t.style.opacity = '0';
      setTimeout(function () { t.remove(); }, 260);
    }, ms || 2400);
  }

  function openModal(opts) {
    modalEl = modalEl || $('#modal');
    onCloseCb = opts.onClose || null;
    var foot = opts.footer === false ? '' :
      '<div class="sheet-f">' +
        (opts.footer || '<button class="btn ghost" type="button" data-action="close-modal">إغلاق</button>') +
      '</div>';
    modalEl.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true">' +
        '<div class="sheet-h"><h3>' + esc(opts.title || '') + '</h3>' +
        '<button class="x" type="button" data-action="close-modal" aria-label="إغلاق">✕</button></div>' +
        '<div class="sheet-b">' + (opts.body || '') + '</div>' + foot +
      '</div>';
    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
    if (typeof opts.onMount === 'function') opts.onMount(modalEl);
    var first = modalEl.querySelector('input:not([type=hidden]),select,textarea');
    if (first && opts.autofocus !== false) setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.hidden = true;
    modalEl.innerHTML = '';
    document.body.style.overflow = '';
    if (onCloseCb) { var cb = onCloseCb; onCloseCb = null; cb(); }
  }

  function confirmBox(opts) {
    return new Promise(function (resolve) {
      openModal({
        title: opts.title || 'تأكيد',
        body: '<p style="margin:0 0 4px">' + esc(opts.message || '') + '</p>' +
          (opts.detail ? '<p class="small muted" style="margin:0">' + esc(opts.detail) + '</p>' : ''),
        footer: '<button class="btn ghost" type="button" data-confirm="0">' + esc(opts.cancelText || 'إلغاء') + '</button>' +
                '<button class="btn ' + (opts.danger ? 'danger' : '') + '" type="button" data-confirm="1">' + esc(opts.okText || 'تأكيد') + '</button>',
        onMount: function (root) {
          $$('[data-confirm]', root).forEach(function (b) {
            b.addEventListener('click', function () {
              closeModal();
              resolve(b.getAttribute('data-confirm') === '1');
            });
          });
        },
        onClose: function () { resolve(false); }
      });
    });
  }

  function field(opts) {
    var id = opts.id || ('f_' + Math.random().toString(36).slice(2, 8));
    var req = opts.required ? ' required' : '';
    var val = opts.value == null ? '' : opts.value;
    var help = opts.help ? '<span class="help">' + esc(opts.help) + '</span>' : '';
    var err = '<span class="err">' + esc(opts.err || '') + '</span>';
    var input;
    if (opts.type === 'select') {
      input = '<select id="' + id + '" name="' + attr(opts.name || id) + '"' + req + '>' +
        (opts.options || []).map(function (o) {
          var v = typeof o === 'string' ? o : o.value;
          var l = typeof o === 'string' ? o : o.label;
          return '<option value="' + attr(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>';
        }).join('') + '</select>';
    } else if (opts.type === 'textarea') {
      input = '<textarea id="' + id + '" name="' + attr(opts.name || id) + '" placeholder="' + attr(opts.placeholder || '') + '"' + req + '>' + esc(val) + '</textarea>';
    } else {
      input = '<input id="' + id + '" name="' + attr(opts.name || id) + '" type="' + (opts.type || 'text') + '"' +
        (opts.inputmode ? ' inputmode="' + attr(opts.inputmode) + '"' : '') +
        (opts.step ? ' step="' + attr(opts.step) + '"' : '') +
        (opts.min != null ? ' min="' + attr(opts.min) + '"' : '') +
        (opts.max != null ? ' max="' + attr(opts.max) + '"' : '') +
        ' value="' + attr(val) + '" placeholder="' + attr(opts.placeholder || '') + '"' + req +
        (opts.readonly ? ' readonly' : '') + '>';
    }
    return '<div class="field" data-field="' + attr(opts.name || id) + '"' + (opts.wide ? ' style="grid-column:1/-1"' : '') + '>' +
      (opts.label ? '<label for="' + id + '">' + esc(opts.label) + '</label>' : '') + input + help + err + '</div>';
  }

  function formData(form) {
    var out = {};
    $$('input,select,textarea', form).forEach(function (el) {
      if (!el.name) return;
      out[el.name] = el.value;
    });
    return out;
  }

  function markError(form, name, msg) {
    var f = form.querySelector('[data-field="' + name + '"]');
    if (!f) return;
    f.classList.add('bad');
    var e = f.querySelector('.err');
    if (e && msg) e.textContent = msg;
    var input = f.querySelector('input,select,textarea');
    if (input) { try { input.focus(); } catch (x) {} }
  }
  function clearErrors(form) {
    $$('.field.bad', form).forEach(function (f) { f.classList.remove('bad'); });
  }

  function copy(text) {
    var done = function () { toast('اتنسخ ✓', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('مقدرتش أنسخ، انسخ يدوي', 'bad'); }
      ta.remove();
    }
  }

  function print(html) {
    printEl = printEl || $('#print-area');
    printEl.innerHTML = html;
    setTimeout(function () { window.print(); }, 80);
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1200);
  }

  function pickFile(accept) {
    return new Promise(function (resolve) {
      var inp = document.createElement('input');
      inp.type = 'file';
      if (accept) inp.accept = accept;
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        if (!f) return resolve(null);
        var fr = new FileReader();
        fr.onload = function () { resolve({ name: f.name, text: String(fr.result) }); };
        fr.onerror = function () { resolve(null); };
        fr.readAsText(f);
      });
      inp.click();
    });
  }

  function badge(kind, label) {
    var map = { late: 'bad', due: 'warn', active: 'ok', closed: 'brand', cancelled: '', locked: 'bad', unlocked: 'ok', unknown: '' };
    return '<span class="badge ' + (map[kind] != null ? map[kind] : '') + '">' + esc(label) + '</span>';
  }

  function statusBadge(totals) {
    var map = { late: 'bad', due: 'warn', active: 'ok', closed: 'brand', cancelled: 'muted' };
    return '<span class="badge ' + (map[totals.statusKey] || '') + '">' + esc(totals.statusLabel) + '</span>';
  }

  return {
    $: $, $$: $$, esc: esc, attr: attr, toast: toast, icon: icon,
    openModal: openModal, closeModal: closeModal, confirm: confirmBox,
    field: field, formData: formData, markError: markError, clearErrors: clearErrors,
    copy: copy, print: print, download: download, pickFile: pickFile,
    badge: badge, statusBadge: statusBadge
  };
})();
