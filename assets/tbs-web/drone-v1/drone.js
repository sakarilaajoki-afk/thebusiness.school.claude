/* The drone story: scrolling moves the camera through one lesson.
   241 frames (12 a second, 20 s of the class film) are drawn on a canvas; each
   step of the story owns a stretch of the flight and a stretch of the scroll.
   A step's text, inset or full card (podium, reports) shows while it is on. */
(function start(tries) {
  /* The homepage draws its body after load, so wait for the section. */
  var root = document.querySelector('.dr');
  if (!root) { if ((tries || 0) < 100) setTimeout(function () { start((tries || 0) + 1); }, 100); return; }
  if (root.dataset.on || !window.requestAnimationFrame) return; root.dataset.on = '1';
  var FPS = 12, N = 241, BASE = '/assets/tbs-web/drone-v1/';
  /* f: the flight, seconds from..to; w: its share of the scroll */
  var STEPS = [
    { f: [4.6, 5.6], w: 1 },                                          // your class runs rival firms
    { f: [0.4, 4.1], w: 1.1, ins: ['firms', 440, 159] },              // they join with one PIN
    { f: [4.2, 6.5], w: 1, ins: ['deal', 400, 202] },                 // firms trade
    { f: [6.5, 8.6], w: 1 },                                          // they compete
    { f: [8.6, 11.05], w: 1.2, ins: ['task', 380, 357] },             // tasks on your topic
    { f: [11.15, 16.5], w: 1.3 },                                     // the teacher sees it live
    { f: [16.6, 20.0], w: 1.2, full: 'pod', at: .62 },                // the winner
    { f: [20.0, 20.0], w: 1.5, full: 'rep' },                         // reports
    { f: [20.0, 20.0], w: .9, full: 'pod', at: 0 }                   // two free lessons
  ];
  var texts = root.querySelectorAll('.dr-t'), card = root.querySelector('.dr-card'), cv = card.querySelector('canvas'), cx = cv.getContext('2d');
  var bar = root.querySelector('.dr-bar'), pod = root.querySelector('.dr-full.pod'), rep = root.querySelector('.dr-full.rep');
  var repP = rep.querySelector('.rp'), repC = rep.querySelector('.rc');
  var total = STEPS.reduce(function (a, s) { return a + s.w; }, 0), acc = 0;
  STEPS.forEach(function (s) { s.a = acc / total; acc += s.w; s.b = acc / total; });
  root.style.setProperty('--steps', STEPS.length);

  /* insets, one element each */
  var INS = {};
  STEPS.forEach(function (s) {
    if (!s.ins || INS[s.ins[0]]) return;
    var e = document.createElement('div'); e.className = 'dr-ins';
    e.style.backgroundImage = 'url(' + BASE + s.ins[0] + '.webp)'; e.style.width = (s.ins[1] / 10) + '%'; e.style.aspectRatio = s.ins[1] + '/' + s.ins[2];
    card.insertBefore(e, bar); INS[s.ins[0]] = e;
  });

  /* frames: every eighth first, so the whole flight is rough at once, then the rest */
  var FR = new Array(N), started = false;
  function load() {
    if (started) return; started = true;
    var order = [], seen = {};
    [8, 4, 2, 1].forEach(function (k) { for (var i = 0; i < N; i += k) if (!seen[i]) { seen[i] = 1; order.push(i); } });
    var next = 0, busy = 0;
    function pump() {
      while (busy < 6 && next < order.length) {
        (function (i) {
          var im = new Image(); busy++;
          im.onload = function () { FR[i] = im; busy--; pump(); draw(); };
          im.onerror = function () { busy--; pump(); };
          im.src = BASE + 'f/d' + String(i).padStart(3, '0') + '.webp';
        })(order[next++]);
      }
    }
    pump();
    [repP, repC].forEach(function (im) { if (!im.src) im.src = im.getAttribute('data-src'); });
  }
  function near(i) { for (var d = 0; d < N; d++) { if (FR[i - d]) return i - d; if (FR[i + d]) return i + d; } return -1; }

  function size() {
    var r = card.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  }
  var ft = 4.6;
  function paint() {
    var x = Math.max(0, Math.min(N - 1, ft * FPS)), f = Math.floor(x), fr = x - f;
    var a = near(f); if (a < 0) return;
    cx.globalAlpha = 1; cx.drawImage(FR[a], 0, 0, cv.width, cv.height);
    if (fr > .03 && a === f && FR[f + 1]) { cx.globalAlpha = fr; cx.drawImage(FR[f + 1], 0, 0, cv.width, cv.height); cx.globalAlpha = 1; }
  }
  function seg(v, a, b) { return Math.max(0, Math.min(1, (v - a) / (b - a))); }
  function io(v) { return v < .5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2; }

  var cur = -1, queued = false;
  function draw() {
    queued = false;
    var r = root.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh)));
    var k = 0; while (k < STEPS.length - 1 && p >= STEPS[k].b) k++;
    var s = STEPS[k], u = seg(p, s.a, s.b);
    ft = s.f[0] + (s.f[1] - s.f[0]) * u;
    if (k !== cur) {
      cur = k;
      for (var i = 0; i < texts.length; i++) texts[i].classList.toggle('on', i === k);
      Object.keys(INS).forEach(function (n) { INS[n].classList.toggle('on', !!s.ins && s.ins[0] === n); });
    }
    pod.classList.toggle('on', (s.full === 'pod' && u >= s.at));
    rep.classList.toggle('on', s.full === 'rep');
    if (s.full === 'rep') {
      /* the pupil's report scrolls past, then the class report */
      var cw = card.clientWidth, ch = card.clientHeight, w = s.end ? 1 : u;
      var hp = repP.naturalHeight ? cw / repP.naturalWidth * repP.naturalHeight : cw * 1.15, hc = repC.naturalHeight ? cw / repC.naturalWidth * repC.naturalHeight : cw * 4.5;
      var showC = s.end || w > .45;
      repP.style.display = showC ? 'none' : 'block'; repC.style.display = showC ? 'block' : 'none';
      if (!showC) repP.style.transform = 'translateY(' + (-(hp - ch) * io(seg(w, .05, .42))) + 'px)';
      else repC.style.transform = 'translateY(' + (-(hc - ch) * io(s.end ? 1 : seg(w, .5, 1))) + 'px)';
    }
    bar.style.width = (p * 100).toFixed(2) + '%';
    paint();
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  function onResize() { size(); ask(); }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', onResize);
  /* If the page redraws the section, start again on the new one. */
  var watch = setInterval(function () {
    if (root.isConnected) return;
    clearInterval(watch); window.removeEventListener('scroll', ask); window.removeEventListener('resize', onResize); start(0);
  }, 300);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) load(); }, { rootMargin: '150% 0px' }).observe(root);
  } else load();
  size(); draw();
})(0);
