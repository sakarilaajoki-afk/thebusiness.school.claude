/* Home page opening (owner 28.11.2026): "The Business School", then "simulation",
   then the navy hero.
   Loaded by a plain <script> right after <body>, so the layer is on screen before the
   x-dc template renders. It never touches the template's DOM: it builds #tbs-op beside
   it, and for the hero it only puts tbs-op-* classes on <html> that opening.css reads.
   Plays once per browser session. Skipped for reduced motion, for a #hash and for
   back/forward. Any click, tap, wheel, swipe or key ends it at once.
   Variants to compare on the preview: ?intro=a (default), ?intro=b, ?intro=c and
   ?intro=off. A link with ?intro=a, b or c plays every time, so they can be compared. */
(function () {
  'use strict';
  var w = window, d = document, html = d.documentElement;
  var KEY = 'tbs-opening';
  /* The same font stylesheet the page loads, so the browser shares the download. */
  var FONT_CSS = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&family=Roboto+Mono:wght@500;600&display=swap';
  var FONT_WAIT = 700;
  var E_OUT = 'cubic-bezier(.2,.75,.2,1)', E_IO = 'cubic-bezier(.65,0,.35,1)';
  /* Milliseconds from the start: words, letters, bar, boom, the layer going. */
  var TIMES = {
    a: { w0: 60, ws: 90, wd: 680, l0: 640, ls: 48, ld: 300, b0: 1120, bd: 340, boom: 1540, out: 2100, od: 500 },
    b: { w0: 60, ws: 90, wd: 680, l0: 600, ls: 48, ld: 300, b0: 1080, bd: 320, boom: 1480, out: 1840, od: 560 },
    c: { w0: 60, ws: 80, wd: 600, l0: 500, ls: 42, ld: 260, boom: 1160, reveal: 1280, out: 1840, od: 160 }
  };

  var want = '';
  try { want = (new URLSearchParams(location.search).get('intro') || '').toLowerCase(); } catch (e) {}
  var forced = want === 'a' || want === 'b' || want === 'c';
  try {
    if (want === 'off' || location.hash.length > 1 || !d.body || !d.body.animate || !w.matchMedia ||
        w.matchMedia('(prefers-reduced-motion: reduce)').matches || backForward() || (!forced && played())) return;
  } catch (e) { return; }
  var V = forced ? want : 'a', T = TIMES[V];
  remember();

  var state = 0; /* 0 waiting, 1 playing, 2 ending, 3 done */
  var root, layer, title, bar, fill, flash, line, skip, link, outAnim, raf = 0, revealAt = 0;
  var words = [], letters = [], waves = [], timers = [];
  var EV = ['pointerdown', 'mousedown', 'touchstart', 'wheel', 'touchmove', 'keydown', 'click'];

  try {
    listen(true);
    w.addEventListener('pagehide', onHide);
    link = d.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT_CSS;
    d.head.appendChild(link);
    if (V === 'c') {
      html.classList.add('tbs-op-c');
      waitForHeadline(0);
    } else {
      build();
      whenFonts(function () { whenVisible(startFull); }, FONT_WAIT);
    }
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
    root = el('div', 'tbs-op--' + V);
    root.id = 'tbs-op';
    layer = el('div', 'tbs-op-layer', root);
    layer.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'tbs-op-stage', layer);
    if (V === 'c') flash = el('div', 'tbs-op-flash', stage);
    title = el('div', 'tbs-op-title', stage);
    var t1 = el('div', 'tbs-op-t1', title);
    ['The', 'Business', 'School'].forEach(function (s, i) {
      if (i) t1.appendChild(d.createTextNode(' '));
      words.push(el('span', '', el('span', 'tbs-op-w', t1), s));
    });
    var t2 = el('div', 'tbs-op-t2', title);
    'simulation'.split('').forEach(function (ch) { letters.push(el('span', '', t2, ch)); });
    if (V !== 'c') bar = el('div', 'tbs-op-bar', title);
    if (V === 'a') fill = el('div', 'tbs-op-fill', stage);
    if (V !== 'c') waves.push(wave(stage));
    if (V === 'b') {
      waves.push(wave(stage));
      flash = el('div', 'tbs-op-flash', stage);
    }
    if (V === 'c') line = el('div', 'tbs-op-line', stage);
    skip = el('button', 'tbs-op-skip', root);
    skip.type = 'button';
    skip.setAttribute('aria-label', 'Skip intro');
    skip.innerHTML = 'Skip<svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2 2.5 5.5 6 2 9.5M6.5 2.5 10 6 6.5 9.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
    d.body.insertBefore(root, d.body.firstChild);
  }
  function wave(parent) {
    var e = el('div', 'tbs-op-wave', parent);
    ['h', 'h', 'v', 'v'].forEach(function (c) { el('i', c, e); });
    return e;
  }

  /* ---------- waiting: fonts, a visible tab, and for c the headline ---------- */
  function whenFonts(cb, wait) {
    var fired = false;
    function go() { if (!fired) { fired = true; if (state === 0) safe(cb); } }
    later(go, wait);
    if (!d.fonts || !d.fonts.load) return go();
    function faces() {
      Promise.all([
        d.fonts.load('700 48px Inter', 'The Business School'),
        d.fonts.load('600 16px "Roboto Mono"', 'SIMULATION SKIP')
      ]).then(go, go);
    }
    if (link.sheet) faces();
    link.addEventListener('load', faces);
    link.addEventListener('error', go);
  }
  function whenVisible(cb) {
    if (d.visibilityState !== 'hidden') return cb();
    d.addEventListener('visibilitychange', function f() {
      if (d.visibilityState === 'hidden') return;
      d.removeEventListener('visibilitychange', f);
      if (state === 0) safe(cb);
    });
  }
  /* Only the rendered page counts: until React boots, the raw template (hidden in
     <x-dc>) holds a #tbs-home of its own. */
  function headline() { return d.querySelector('#dc-root #tbs-home h1'); }
  function waitForHeadline(n) {
    if (state !== 0) return;
    var h1 = headline();
    if (h1) return whenFonts(startHeadline, 400);
    if (n > 160) return done();
    later(function () { waitForHeadline(n + 1); }, 50);
  }

  /* ---------- playing ---------- */
  function A(e, kf, delay, dur, ease) {
    var a = e.animate(kf, { delay: delay, duration: dur, easing: ease || 'linear', fill: 'both' });
    return a;
  }
  /* A square (or for c, a frame) that grows from s0 to W x H around the centre;
     it fades out over the part of the run after `hold`. */
  function grow(e, W, H, s0, delay, dur, ease, peak, hold) {
    var c = e.children, kx = (s0 / W).toFixed(4), ky = (s0 / H).toFixed(4), h0 = s0 / 2;
    e.style.setProperty('--w', W.toFixed(1) + 'px');
    e.style.setProperty('--h', H.toFixed(1) + 'px');
    A(c[0], [{ transform: 'translateY(' + -h0 + 'px) scaleX(' + kx + ')' }, { transform: 'translateY(' + (-H / 2).toFixed(1) + 'px) scaleX(1)' }], delay, dur, ease);
    A(c[1], [{ transform: 'translateY(' + h0 + 'px) scaleX(' + kx + ')' }, { transform: 'translateY(' + (H / 2).toFixed(1) + 'px) scaleX(1)' }], delay, dur, ease);
    A(c[2], [{ transform: 'translateX(' + -h0 + 'px) scaleY(' + ky + ')' }, { transform: 'translateX(' + (-W / 2).toFixed(1) + 'px) scaleY(1)' }], delay, dur, ease);
    A(c[3], [{ transform: 'translateX(' + h0 + 'px) scaleY(' + ky + ')' }, { transform: 'translateX(' + (W / 2).toFixed(1) + 'px) scaleY(1)' }], delay, dur, ease);
    A(e, [{ opacity: 0 }, { opacity: peak, offset: 0.04 }, { opacity: peak * 0.85, offset: hold || 0.4 }, { opacity: 0 }], delay, dur);
  }
  /* Timers that follow the animations' own clock. The animations start on the next
     free frame, which can be a few hundred ms after they are made while the page
     renders under the layer; setTimeout from "now" would run ahead of them. */
  function onClock(anchor, plan) {
    anchor.ready.then(function () {
      if (state !== 1) return;
      var t0 = anchor.startTime == null ? d.timeline.currentTime : anchor.startTime;
      plan(function (ms, fn) { later(fn, Math.max(0, t0 + ms - d.timeline.currentTime)); });
    }, function () {});
  }
  function titleIn() {
    var anchor = A(skip, [{ opacity: 0 }, { opacity: 1 }], 0, 260);
    words.forEach(function (s, i) {
      A(s, [{ transform: 'translateY(150%)' }, { transform: 'translateY(0)' }], T.w0 + i * T.ws, T.wd, E_OUT);
    });
    letters.forEach(function (s, i) {
      A(s, [{ opacity: 0, transform: 'translateY(.35em)' }, { opacity: 1, transform: 'translateY(0)' }], T.l0 + i * T.ls, T.ld, E_OUT);
    });
    if (bar) A(bar, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], T.b0, T.bd, E_IO);
    return anchor;
  }
  function startFull() {
    state = 1;
    root.style.animation = 'none';
    var M = Math.max(w.innerWidth || 0, w.innerHeight || 0, 320);
    var anchor = titleIn();
    if (V === 'a') {
      /* BOOM: the title flies past and fades, a small square wave runs out, and the
         navy square follows inside it on the same curve (140vmax, so the screen is
         covered well before the curve slows). */
      A(title, [{ transform: 'scale(1)' }, { transform: 'scale(2)' }], T.boom, 440, 'cubic-bezier(.5,0,.85,.35)');
      A(title, [{ opacity: 1 }, { opacity: 0 }], T.boom, 280, 'cubic-bezier(.4,0,.8,.5)');
      grow(waves[0], 1.9 * M, 1.9 * M, 12, T.boom, 700, E_IO, 0.9);
      A(fill, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], T.boom + 120, 580, E_IO);
    } else {
      /* BOOM: a short flash, two teal square rings run out, and the title is blown away. */
      A(title, [{ opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' }, { opacity: 0, transform: 'scale(1.06)', filter: 'blur(10px)' }], T.boom, 300, 'cubic-bezier(.2,.6,.4,1)');
      grow(waves[0], 1.7 * M, 1.7 * M, 14, T.boom, 800, 'cubic-bezier(.1,.6,.25,1)', 1);
      grow(waves[1], 1.7 * M, 1.7 * M, 14, T.boom + 90, 800, 'cubic-bezier(.1,.6,.25,1)', 0.55);
      A(flash, [{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: 0.12, easing: 'cubic-bezier(.25,0,.4,1)' }, { opacity: 0 }], T.boom, 380);
    }
    outAnim = A(root, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }], T.out, T.od, 'cubic-bezier(.4,0,.2,1)');
    outAnim.finished.then(finished, function () {});
    onClock(anchor, function (at) { at(T.out - 40, beginOut); });
    later(finished, T.out + T.od + 3000);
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
        if (heroContent()) {
          html.classList.add('tbs-op-rise');
          setTimeout(function () { html.classList.remove('tbs-op-rise'); }, 900);
        }
        if (outAnim.playState === 'paused') outAnim.play();
        later(finished, 40 + T.od + 400);
        return;
      }
      waited += 60;
      later(check, 60);
    })();
  }

  function startHeadline() {
    if (state !== 0) return;
    var h1 = headline(), hd = d.querySelector('#dc-root #tbs-home header');
    if (!h1 || d.visibilityState === 'hidden') return done();
    var r = h1.getBoundingClientRect(), top = hd ? hd.getBoundingClientRect().bottom : 0;
    if (r.width < 40 || r.top < top - 1 || r.bottom > (w.innerHeight || html.clientHeight)) return done();
    build();
    state = 1;
    root.style.animation = 'none';
    title.style.setProperty('--h1', w.getComputedStyle(h1).fontSize);
    place();
    raf = w.requestAnimationFrame(follow);
    var anchor = titleIn();
    /* BOOM: a thin line of light shoots out from the centre with a soft flash,
       our title goes, and the real headline comes into focus. */
    A(title, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.04)' }], T.boom, 200, 'ease-out');
    A(line, [{ transform: 'scaleX(.04)' }, { transform: 'scaleX(1)' }], T.boom, 260, 'cubic-bezier(.15,.7,.3,1)');
    A(line, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], T.boom, 460);
    A(flash, [{ opacity: 0, easing: 'ease-out' }, { opacity: 1, offset: 0.2, easing: 'cubic-bezier(.25,0,.4,1)' }, { opacity: 0 }], T.boom, 420);
    onClock(anchor, function (at) {
      at(T.reveal, function () {
        if (state !== 1) return;
        revealAt = Date.now();
        html.classList.add('tbs-op-c-in');
        html.classList.remove('tbs-op-c');
      });
    });
    outAnim = A(root, [{ opacity: 1, visibility: 'visible' }, { opacity: 0, visibility: 'hidden' }], T.out, T.od);
    outAnim.finished.then(finished, function () {});
    later(finished, T.out + T.od + 2500);
  }
  /* c: keep the layer on the headline, wherever the page puts it. */
  var lastBox = '';
  function place() {
    var h1 = headline();
    if (!h1 || !root || !root.parentNode) return;
    var r = h1.getBoundingClientRect(), o = root.getBoundingClientRect(), cw = html.clientWidth || w.innerWidth;
    var L = Math.max(0, r.left - 10), R = Math.min(cw, r.right + 10);
    var box = [L - o.left, r.top - 10 - o.top, R - L, r.height + 20].map(function (v) { return v.toFixed(1); });
    if (box.join() === lastBox) return;
    lastBox = box.join();
    layer.style.left = box[0] + 'px';
    layer.style.top = box[1] + 'px';
    layer.style.width = box[2] + 'px';
    layer.style.height = box[3] + 'px';
  }
  function follow() {
    if (state !== 1 && state !== 2) return;
    place();
    raf = w.requestAnimationFrame(follow);
  }

  /* ---------- ending ---------- */
  function onUser(e) {
    if (state > 1) return;
    var t = e.type, inside = !!(root && e.target && e.target.nodeType === 1 && root.contains(e.target));
    end(t === 'pointerdown' || t === 'mousedown' || t === 'touchstart', inside);
  }
  /* Any click, tap, wheel, swipe or key: end at once. In c the page stays live, so a
     click on the page itself simply goes through. A press on our own layer or Skip
     button keeps them for a 200 ms fade, so its click lands on them, not on a link. */
  function end(byPointer, inside) {
    if (state > 1) return;
    if (!root || (V === 'c' && !inside)) return done();
    state = 2;
    clearTimers();
    if (V === 'c') {
      layer.style.visibility = 'hidden';
      html.classList.remove('tbs-op-c', 'tbs-op-c-in');
    }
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
  /* A press that ends the opening must not also press the link that was under it. */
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
  /* natural: the opening ran to its end, so a headline still settling (c) may finish. */
  function done(natural) {
    if (state === 3) return;
    state = 3;
    clearTimers();
    if (raf) w.cancelAnimationFrame(raf);
    listen(false);
    w.removeEventListener('pagehide', onHide);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    html.classList.remove('tbs-op-c');
    var left = natural === true && revealAt ? 660 - (Date.now() - revealAt) : 0;
    if (left > 0) setTimeout(function () { html.classList.remove('tbs-op-c-in'); }, left);
    else html.classList.remove('tbs-op-c-in');
    dropFonts();
  }
  function finished() { done(true); }
  function onHide() {
    done();
    html.classList.remove('tbs-op-rise', 'tbs-op-c-in');
  }
  function fail() {
    try { done(); html.classList.remove('tbs-op-rise'); } catch (e) {}
  }
  /* The page adds the same font stylesheet itself when it renders; ours can go then. */
  function dropFonts() {
    if (!link || !link.parentNode) return;
    var all = d.querySelectorAll('link[rel="stylesheet"]'), n = 0;
    for (var i = 0; i < all.length; i++) if (all[i].href === link.href) n++;
    if (n > 1) link.parentNode.removeChild(link);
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
