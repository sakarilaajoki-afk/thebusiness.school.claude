/* Cookie choice, the Meta pixel and PostHog (owner 1.12.2026).

   One choice covers both. Under UK rules nothing non-essential loads before
   "Accept", and "Decline" is as easy as "Accept". The choice is kept in this
   browser (localStorage "tbs-consent": "yes" or "no"); the bar shows once.

   Also kept here, without any cookie: utm_source, utm_medium, utm_campaign and
   utm_content from the landing URL, for this visit only (sessionStorage), so
   the trial form can say which request came from an ad.

   window.tbsConsent.lead(key)     Meta's Lead event, once per licence key
   window.tbsConsent.trial(info)   when a trial key shows: the Lead event, and in
                                   PostHog identify(email) and "trial_requested"
   window.tbsConsent.reset()       shows the choice again (privacy page)

   Not on /get/ pages: their address is a private download link. */
(function () {
  var PIXEL = '1142662585246416', KEY = 'tbs-consent', UTM = 'tbs-utm';
  /* PostHog EU project (owner's "Default project"). A project key is public by design. */
  var PH_KEY = 'phc_Cfxph7jqUFJULhKxjmmKkRdfQgLxejjcBWDhDQbL7vYs', PH_HOST = 'https://eu.i.posthog.com';
  function read(store, k) { try { return window[store].getItem(k); } catch (_) { return null; } }
  function write(store, k, v) { try { window[store].setItem(k, v); } catch (_) {} }
  function consented() { return read('localStorage', KEY) === 'yes'; }

  try {
    var q = new URLSearchParams(location.search), utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (n) { var v = q.get(n); if (v) utm[n] = v.slice(0, 100); });
    if (Object.keys(utm).length) write('sessionStorage', UTM, JSON.stringify(utm));
  } catch (_) {}

  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    /* Meta's own loader, as Events Manager gives it. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
    /* PostHog's own loader snippet (posthog-js from its EU asset host). */
    !function (t, e) { var o, n, p, r; e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) { function g(t, e) { var o = e.split('.'); 2 == o.length && (t = t[o[0]], e = o[1]), t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; } (p = t.createElement('script')).type = 'text/javascript', p.crossOrigin = 'anonymous', p.async = !0, p.src = s.api_host.replace('.i.posthog.com', '-assets.i.posthog.com') + '/static/array.js', (r = t.getElementsByTagName('script')[0]).parentNode.insertBefore(p, r); var u = e; for (void 0 !== a ? u = e[a] = [] : a = 'posthog', u.people = u.people || [], u.toString = function (t) { var e = 'posthog'; return 'posthog' !== a && (e += '.' + a), t || (e += ' (stub)'), e; }, u.people.toString = function () { return u.toString(1) + '.people (stub)'; }, o = 'init capture register register_once unregister identify alias set_config reset opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing startSessionRecording stopSessionRecording people.set people.set_once'.split(' '), n = 0; n < o.length; n++) g(u, o[n]); e._i.push([i, s, a]); }, e.__SV = 1); }(document, window.posthog || []);
    window.posthog.init(PH_KEY, {
      api_host: PH_HOST,
      autocapture: true,
      capture_pageview: true,
      capture_pageleave: true,
      persistence: 'localStorage+cookie',
      disable_session_recording: /^\/get\//.test(location.pathname),
      session_recording: { maskAllInputs: true }
    });
  }

  function eventId(key) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('tbs-lead:' + key)).then(function (buf) {
      return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  /* The bar: small, fixed to the bottom, page fully usable behind it. Both
     buttons look the same. While it shows, the page gets room below it so the
     form's submit button is never hidden. */
  var bar = null;
  function hide() { if (bar) { bar.remove(); bar = null; document.documentElement.style.paddingBottom = ''; } }
  function choose(yes) { write('localStorage', KEY, yes ? 'yes' : 'no'); hide(); if (yes) load(); }
  function ask() {
    if (bar || !document.body) return;
    bar = document.createElement('div');
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Cookie choice');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;gap:10px 18px;flex-wrap:wrap;padding:10px 16px;background:#fff;color:#16233f;border-top:1px solid #dce3ed;box-shadow:0 -4px 16px rgba(14,32,56,.06);font:14px/1.4 Inter,system-ui,sans-serif';
    var btn = 'min-width:96px;padding:8px 16px;border-radius:6px;border:1px solid #0e2038;background:#fff;color:#0e2038;font:600 14px/1.2 Inter,system-ui,sans-serif;cursor:pointer';
    bar.innerHTML = '<p style="margin:0;flex:1 1 260px;max-width:620px">We use cookies to see how teachers find and use the site. Accept or decline. <a href="' + (/^\/us\//.test(location.pathname) ? '/us/privacy/#cookies' : '/privacy/#cookies') + '" style="color:#0a6b73;text-underline-offset:3px">Privacy</a></p>'
      + '<span style="display:flex;gap:8px"><button type="button" data-c="yes" style="' + btn + '">Accept</button><button type="button" data-c="no" style="' + btn + '">Decline</button></span>';
    bar.addEventListener('click', function (e) { var c = e.target && e.target.getAttribute && e.target.getAttribute('data-c'); if (c) choose(c === 'yes'); });
    document.body.appendChild(bar);
    var room = function () { if (bar) document.documentElement.style.paddingBottom = bar.offsetHeight + 'px'; };
    room(); window.addEventListener('resize', room);
  }

  function lead(key) {
    if (!consented() || !window.fbq || !key) return;
    if (read('sessionStorage', 'tbs-lead') === key) return;
    write('sessionStorage', 'tbs-lead', key);
    /* The event id is a hash of the key, not the key: Meta never sees a key
       that starts a lesson. The server sends the same hash (trial-request.mjs),
       so Meta counts the Lead once. */
    eventId(key).then(function (id) { window.fbq('track', 'Lead', { content_name: 'trial_licence' }, { eventID: id }); }, function () {});
  }

  window.tbsConsent = {
    utm: function () { try { return JSON.parse(read('sessionStorage', UTM) || '{}'); } catch (_) { return {}; } },
    lead: lead,
    trial: function (info) {
      info = info || {};
      lead(info.key);
      if (!consented() || !window.posthog || !info.email) return;
      if (read('sessionStorage', 'tbs-ph-trial') === info.key) return;
      write('sessionStorage', 'tbs-ph-trial', info.key || '1');
      var u = window.tbsConsent.utm();
      window.posthog.identify(String(info.email).trim().toLowerCase(), { name: info.name || '', school: info.school || '', role: info.role || '', course: info.course || '' });
      window.posthog.capture('trial_requested', { course: info.course || '', utm_source: u.utm_source || '', utm_campaign: u.utm_campaign || '', utm_content: u.utm_content || '' });
    },
    reset: function () { try { localStorage.removeItem(KEY); } catch (_) {} ask(); }
  };

  var choice = read('localStorage', KEY);
  if (choice === 'yes') load();
  else if (choice !== 'no') { if (document.body) ask(); else document.addEventListener('DOMContentLoaded', ask); }
})();
