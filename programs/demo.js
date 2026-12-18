(function () {
  var FOCUS = [[50, 46, 1], [74, 40, 1.75], [38, 62, 1.6], [62, 34, 1.8], [46, 58, 1.55]];
  var HOLD = 6500, MAXSCENE = 13000;
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function init(box) {
    var data;
    try { data = JSON.parse(box.querySelector('script[type="application/json"]').textContent); } catch (e) { return; }
    var btn = box.querySelector('.play'), running = false, muted = false, current = null;
    if (btn) btn.addEventListener('click', function () { if (running) return; running = true; play(); });

    function stopAudio() { if (current) { try { current.pause(); } catch (e) {} current = null; } }

    function play() {
      stopAudio();
      box.classList.add('on');
      box.innerHTML = '';
      var stage = el('div', 'stage');
      var frame = el('div', 'frame');
      var im = new Image(); im.src = data.img; im.alt = data.name; im.className = 'shot'; im.decoding = 'async';
      frame.appendChild(im);
      var cur = el('div', 'cur'), cap = el('div', 'cap');
      var bar = el('div', 'bar'), fill = el('i'); bar.appendChild(fill);
      var head = el('div', 'dhead', '<b>' + data.name + '</b><span>شرح سريع</span>');
      var auds = data.audio || [];
      if (auds.length) {
        var snd = el('button', 'snd', muted ? '🔇' : '🔊');
        snd.type = 'button';
        snd.setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
        snd.addEventListener('click', function () {
          muted = !muted;
          snd.innerHTML = muted ? '🔇' : '🔊';
          snd.setAttribute('aria-label', muted ? 'تشغيل الصوت' : 'كتم الصوت');
          if (current) { try { current.muted = muted; } catch (e) {} }
        });
        head.appendChild(snd);
      }
      stage.appendChild(frame); stage.appendChild(cur); stage.appendChild(cap);
      stage.appendChild(head); stage.appendChild(bar);
      box.appendChild(stage);
      var scenes = data.scenes || [], i = 0, timer = null, live = true;

      function setBar(ms) {
        fill.style.transition = 'none';
        fill.style.width = '0%';
        requestAnimationFrame(function () {
          fill.style.transition = 'width ' + (ms / 1000) + 's linear';
          fill.style.width = '100%';
        });
      }

      (function next() {
        if (!live) return;
        if (i >= scenes.length) { end(); return; }
        var s = scenes[i], f = FOCUS[i % FOCUS.length], idx = i;
        frame.style.transformOrigin = f[0] + '% ' + f[1] + '%';
        frame.style.transform = 'scale(' + f[2] + ')';
        cur.style.left = (f[0] - 5) + '%';
        cur.style.top = (f[1] + 5) + '%';
        cap.classList.remove('in');
        setTimeout(function () { cap.textContent = s.cap; cap.classList.add('in'); }, 420);
        setTimeout(function () { cur.classList.add('tap'); }, 1500);
        setTimeout(function () { cur.classList.remove('tap'); }, 1950);
        i++;
        var done = false, guard = null;
        function advance() { if (done || !live) return; done = true; if (guard) { clearTimeout(guard); guard = null; } timer = setTimeout(next, 120); }
        var src = auds[idx];
        setBar(HOLD);
        guard = setTimeout(advance, HOLD);
        if (src) {
          try {
            var a = new Audio();
            a.preload = 'auto';
            a.muted = muted;
            a.src = src;
            current = a;
            a.addEventListener('loadedmetadata', function () {
              var d = 0; try { d = a.duration; } catch (e) {}
              if (d && isFinite(d) && d > 0) {
                var ms = Math.round(d * 1000) + 450;
                if (ms < 1800) ms = 1800;
                if (ms > MAXSCENE) ms = MAXSCENE;
                if (!done) { if (guard) clearTimeout(guard); guard = setTimeout(advance, ms); setBar(ms); }
              }
            });
            a.addEventListener('ended', advance);
            var pr = a.play();
            if (pr && pr.catch) { pr.catch(function () {}); }
          } catch (e) {}
        }
      })();

      function end() {
        live = false;
        if (timer) clearTimeout(timer);
        stopAudio();
        frame.style.transform = 'scale(1)';
        var card = el('div', 'dcard');
        card.innerHTML = '<b>' + data.name + '</b><span class="dprice">' + data.price + ' <small>جنيه · دفعة واحدة</small></span>' +
          '<span class="drow"><a class="btn wa sm" href="' + data.wa + '" target="_blank" rel="noopener">اطلب على واتساب</a>' +
          (data.trial ? '<a class="btn ghost sm" href="' + data.trial + '" target="_blank" rel="noopener">جرّب البرنامج</a>' : '') + '</span>' +
          '<button class="btn g sm replay" type="button">إعادة التشغيل</button>';
        stage.appendChild(card);
        requestAnimationFrame(function () { card.classList.add('in'); });
        card.querySelector('.replay').addEventListener('click', function () { live = false; play(); });
      }
    }
  }
  var boxes = document.querySelectorAll('.demo');
  for (var i = 0; i < boxes.length; i++) init(boxes[i]);
})();
