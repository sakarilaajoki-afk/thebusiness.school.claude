/* Home page opening (owner 28.11.2026): "The Business School", then "simulation",
   then the navy hero.
   Loaded by a plain <script> right after <body>, so the layer is on screen before the
   x-dc template renders. It never touches the template's DOM: it builds #tbs-op beside
   it.
   Plays once per browser session. Skipped for reduced motion, for a #hash and for
   back/forward. Any click, tap, wheel, swipe or key ends it at once.
   ?intro=a replays it every time (for showing it); ?intro=off turns it off.
   The motion: the title fades in, a small teal square and "simulation" follow, then
   the square grows from its place into the whole screen and turns navy, and the navy
   screen gives way to the hero. Only transform and opacity are animated, and every
   step is scheduled at the start, so the browser runs it on the GPU even while the
   page is still rendering underneath. */
(function () {
  'use strict';
  var w = window, d = document, html = d.documentElement;
  var KEY = 'tbs-opening';
  /* The page's own fonts, asked for with display=block: the title stays hidden until
     Inter has arrived instead of showing in another font and changing mid-animation.
     The font files are the same as the page's, so the download is shared. */
  var FONT_CSS = 'https://fonts.googleapis.com/css2?family=Inter:wght@700&family=Roboto+Mono:wght@500&display=block';
  var E_OUT = 'cubic-bezier(.22,.61,.36,1)', E_IN = 'cubic-bezier(.55,0,1,.45)', E_GROW = 'cubic-bezier(.76,0,.24,1)';
  /* Milliseconds from the first frame. The short pause at the start gives the font
     time to arrive. */
  var T = { t1: 180, t1d: 560, sq: 500, sqd: 340, word: 580, wordd: 520, boom: 1280, grow: 640, navy0: 140, navyd: 380, od: 280 };
  T.out = T.boom + T.grow;

  var want = '';
  try { want = (new URLSearchParams(location.search).get('intro') || '').toLowerCase(); } catch (e) {}
  var forced = want !== '' && want !== 'off';
  try {
    if (want === 'off' || location.hash.length > 1 || !d.body || !d.body.animate || !w.matchMedia ||
        w.matchMedia('(prefers-reduced-motion: reduce)').matches || backForward() || (!forced && played())) return;
  } catch (e) { return; }
  remember();

  var state = 0; /* 0 waiting, 1 playing, 2 ending, 3 done */
  var root, layer, t1, t2, sq, word, panel, navy, skip, link, outAnim, grow;
  var timers = [];
  var EV = ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'touchmove', 'keydown', 'click'];

  try {
    listen(true);
    w.addEventListener('pagehide', onHide);
    link = d.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_CSS;
    d.head.appendChild(link);
    build();
    /* Start now, before the page renders its template (a long task): animations made
       now run on the GPU through that task, while timers would wait for it. */
    whenVisible(start);
  } catch (e) { fail(); }

  /* ---------- when to play ---------- */
  function backForward() {
    var p = w.performance, n = p && p.getEntriesByType && p.getEntriesByType('navigation')[0];
    if (n) return n.type === 'back_forward';
    return !!(p && p.navigation && p.navigation.type === 2);
  }
  function played() { try { return w.sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function remember() { try { w.sessionStorage.setItem(KEY, '1'); } catch (e) {} }

  /* ---------- the layer ---------- */
  function el(tag, cls, parent, text) {
    var e = d.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function build() {
    root = el('div', '');
    root.id = 'tbs-op';
    layer = el('div', 'tbs-op-layer', root);
    layer.setAttribute('aria-hidden', 'true');
    var title = el('div', 'tbs-op-title', layer);
    t1 = el('div', 'tbs-op-t1', title, 'The Business School');
    t2 = el('div', 'tbs-op-t2', title);
    sq = el('span', 'tbs-op-sq', t2);
    word = el('span', 'tbs-op-word', t2, 'simulation');
    panel = el('div', 'tbs-op-panel', layer);
    navy = el('div', 'tbs-op-navy', panel);
    skip = el('button', 'tbs-op-skip', root);
    skip.type = 'button';
    skip.setAttribute('aria-label', 'Skip intro');
    skip.innerHTML = 'Skip<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2 2.5 5.5 6 2 9.5M6.5 2.5 10 6 6.5 9.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    d.body.insertBefore(root, d.body.firstChild);
  }

  /* ---------- waiting for a visible tab ---------- */
  function whenVisible(cb) {
    if (d.visibilityState !== 'hidden') return cb();
    d.addEventListener('visibilitychange', function f() {
      if (d.visibilityState === 'hidden') return;
      d.removeEventListener('visibilitychange', f);
      if (state === 0) safe(cb);
    });
  }

  /* ---------- playing ---------- */
  function A(e, kf, delay, dur, ease, fill) {
    return e.animate(kf, { delay: delay, duration: dur, easing: ease || 'linear', fill: fill || 'both' });
  }
  /* Timers that follow the animations' own clock: the animations start on the next
     free frame, which can come late while the page renders under the layer. */
  function onClock(anchor, plan) {
    anchor.ready.then(function () {
      if (state !== 1) return;
      var t0 = anchor.startTime == null ? d.timeline.currentTime : anchor.startTime;
      plan(function (ms, fn) { later(fn, Math.max(0, t0 + ms - d.timeline.currentTime)); });
    }, function () {});
  }
  function start() {
    state = 1;
    root.style.animation = 'none';
    /* Where the small square sits: its centre from the layout (it is scaled to 0 for
       now, which keeps the centre) and its size from the stylesheet. */
    var from = squareAt();
    panel.style.transform = from;
    var anchor = A(skip, [{ opacity: 0 }, { opacity: 1 }], 300, 300);
    /* In: the title, then the square and "simulation". */
    A(t1, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], T.t1, T.t1d, E_OUT);
    A(sq, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], T.sq, T.sqd, E_OUT);
    A(word, [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], T.word, T.wordd, E_OUT);
    /* Boom: the square becomes the panel and grows into the whole screen, turning
       navy, while the words step back. Forwards fill only, so nothing shows early. */
    A(sq, [{ opacity: 1 }, { opacity: 0 }], T.boom, 1, 'linear', 'forwards');
    A(panel, [{ opacity: 0 }, { opacity: 1 }], T.boom, 1, 'linear', 'forwards');
    grow = A(panel, [{ transform: from }, { transform: 'none' }], T.boom, T.grow, E_GROW, 'forwards');
    A(navy, [{ opacity: 0 }, { opacity: 1 }], T.boom + T.navy0, T.navyd, 'ease-in-out', 'forwards');
    A(t1, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], T.boom, 260, E_IN, 'forwards');
    A(word, [{ opacity: 1 }, { opacity: 0 }], T.boom, 200, E_IN, 'forwards');
    /* Out: the navy screen gives way to the hero. */
    outAnim = A(root, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }], T.out, T.od, 'cubic-bezier(.4,0,.2,1)', 'forwards');
    outAnim.finished.then(finished, function () {});
    onClock(anchor, function (at) {
      at(T.boom - 90, reaim);
      at(T.out - 40, beginOut);
    });
    later(finished, T.out + T.od + 3500);
  }
  /* The panel starts exactly on the small square. Measured at the start, and again
     just before the boom in case the font arrived late and moved the title. */
  function squareAt() {
    var r = sq.getBoundingClientRect(), lr = layer.getBoundingClientRect();
    var W = lr.width || w.innerWidth, H = lr.height || w.innerHeight, s = sq.offsetWidth || 10;
    var dx = (r.left + r.width / 2 - lr.left) - W / 2, dy = (r.top + r.height / 2 - lr.top) - H / 2;
    return 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + (s / W).toFixed(5) + ',' + (s / H).toFixed(5) + ')';
  }
  function reaim() {
    if (state !== 1 || !grow || !grow.effect || !grow.effect.setKeyframes) return;
    var from = squareAt();
    if (from === panel.style.transform) return;
    panel.style.transform = from;
    grow.effect.setKeyframes([{ transform: from }, { transform: 'none' }]);
  }
  /* Just before the layer goes: the hero must be there. If the page is slow to
     render, hold the navy screen a little (at most 1.5 s). */
  function heroContent() { return d.querySelector('#dc-root #tbs-home>section:first-of-type>div:nth-child(2)'); }
  function beginOut() {
    if (state !== 1) return;
    var waited = 0;
    if (!heroContent()) outAnim.pause();
    (function check() {
      if (state !== 1) return;
      if (heroContent() || waited >= 1500) {
        if (outAnim.playState === 'paused') outAnim.play();
        later(finished, 40 + T.od + 400);
        return;
      }
      waited += 60;
      later(check, 60);
    })();
  }

  /* ---------- ending ---------- */
  function onUser(e) {
    if (state > 1) return;
    var t = e.type;
    end(t === 'pointerdown' || t === 'mousedown' || t === 'touchstart');
  }
  /* Any click, tap, wheel, swipe or key: end at once, with a 200 ms fade. A press
     that ends it must not also press the link that was under the layer. */
  function end(byPointer) {
    if (state > 1) return;
    if (!root) return done();
    state = 2;
    clearTimers();
    var op = 1;
    try { op = parseFloat(w.getComputedStyle(root).opacity); } catch (e) {}
    if (!(op >= 0)) op = 1;
    try { d.getAnimations().forEach(function (a) { if (root.contains(a.effect && a.effect.target)) a.pause(); }); } catch (e) {}
    root.style.animation = 'none';
    var q = root.animate([{ opacity: op }, { opacity: 0, visibility: 'hidden' }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
    q.finished.then(done, function () {});
    later(done, 450);
    if (byPointer) swallowClick();
  }
  function swallowClick() {
    var until = Date.now() + 700;
    function f(e) {
      w.removeEventListener('click', f, true);
      if (Date.now() > until || (root && root.contains(e.target))) return;
      e.preventDefault();
      e.stopPropagation();
    }
    w.addEventListener('click', f, true);
    setTimeout(function () { w.removeEventListener('click', f, true); }, 800);
  }
  function done() {
    if (state === 3) return;
    state = 3;
    clearTimers();
    listen(false);
    w.removeEventListener('pagehide', onHide);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    dropFonts();
  }
  function finished() { done(); }
  function onHide() { done(); }
  function fail() {
    try { done(); } catch (e) {}
  }
  /* The page loads its own font stylesheet when it renders; ours can go then. */
  function dropFonts() {
    if (!link || !link.parentNode) return;
    var all = d.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
    for (var i = 0; i < all.length; i++) if (all[i] !== link) { link.parentNode.removeChild(link); return; }
    setTimeout(dropFonts, 2000);
  }

  /* ---------- small helpers ---------- */
  function listen(on) {
    EV.forEach(function (t) {
      if (on) w.addEventListener(t, onUser, { capture: true, passive: true });
      else w.removeEventListener(t, onUser, { capture: true, passive: true });
    });
  }
  function safe(fn) { try { fn(); } catch (e) { fail(); } }
  function later(fn, ms) { timers.push(setTimeout(function () { safe(fn); }, ms)); }
  function clearTimers() { while (timers.length) clearTimeout(timers.pop()); }
})();
