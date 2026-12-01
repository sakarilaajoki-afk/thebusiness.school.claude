/* Cookie choice and the Meta pixel (owner 1.12.2026, Meta ad test).

   The Meta pixel is a marketing cookie, so under UK rules it loads only after
   the visitor presses "Accept". Until then nothing goes to Meta. The choice is
   kept in this browser (localStorage "tbs-consent": "yes" or "no").

   Also kept here, without any cookie: utm_source, utm_medium and utm_campaign
   from the landing URL, for this visit only (sessionStorage), so the trial form
   can say which request came from an ad.

   window.tbsConsent.lead(key)  the Lead event, once per licence key, only
                                with consent (trial/index.html, trial/thanks/)
   window.tbsConsent.reset()    shows the choice again (privacy page)

   Not on /get/ pages: their address is a private download link. */
(function () {
  var PIXEL = '1142662585246416', KEY = 'tbs-consent', UTM = 'tbs-utm';
  function read(store, k) { try { return window[store].getItem(k); } catch (_) { return null; } }
  function write(store, k, v) { try { window[store].setItem(k, v); } catch (_) {} }

  try {
    var q = new URLSearchParams(location.search), utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (n) { var v = q.get(n); if (v) utm[n] = v.slice(0, 100); });
    if (Object.keys(utm).length) write('sessionStorage', UTM, JSON.stringify(utm));
  } catch (_) {}

  var loaded = false;
  function pixel() {
    if (loaded) return; loaded = true;
    /* Meta's own loader, as Events Manager gives it. */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
  }

  function eventId(key) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('tbs-lead:' + key)).then(function (buf) {
      return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  var bar = null;
  function hide() { if (bar) { bar.remove(); bar = null; } }
  function choose(yes) { write('localStorage', KEY, yes ? 'yes' : 'no'); hide(); if (yes) pixel(); }
  function ask() {
    if (bar || !document.body) return;
    bar = document.createElement('div');
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Cookie choice');
    bar.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;padding:16px 18px;background:#fff;color:#0e2038;border:1px solid #dce3ed;border-radius:14px;box-shadow:0 12px 32px rgba(14,32,56,.18);font:15px/1.45 Inter,system-ui,sans-serif';
    bar.innerHTML = '<p style="margin:0 0 12px">We would like to use a Meta pixel to see which of our ads bring teachers here. It sets marketing cookies. <a href="/privacy/#cookies" style="color:#0a6b73">Privacy</a></p>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-c="yes" style="flex:1 1 120px;padding:10px 16px;border-radius:10px;border:1px solid #0e2038;background:#0e2038;color:#fff;font:600 15px Inter,system-ui,sans-serif;cursor:pointer">Accept</button>'
      + '<button type="button" data-c="no" style="flex:1 1 120px;padding:10px 16px;border-radius:10px;border:1px solid #0e2038;background:#fff;color:#0e2038;font:600 15px Inter,system-ui,sans-serif;cursor:pointer">Decline</button></div>';
    bar.addEventListener('click', function (e) { var c = e.target && e.target.getAttribute && e.target.getAttribute('data-c'); if (c) choose(c === 'yes'); });
    document.body.appendChild(bar);
  }

  window.tbsConsent = {
    utm: function () { try { return JSON.parse(read('sessionStorage', UTM) || '{}'); } catch (_) { return {}; } },
    lead: function (key) {
      if (read('localStorage', KEY) !== 'yes' || !window.fbq || !key) return;
      if (read('sessionStorage', 'tbs-lead') === key) return;
      write('sessionStorage', 'tbs-lead', key);
      /* The event id is a hash of the key, not the key: Meta never sees a key
         that starts a lesson. The server sends the same hash (trial-request.mjs),
         so Meta counts the Lead once. */
      eventId(key).then(function (id) { window.fbq('track', 'Lead', { content_name: 'trial_licence' }, { eventID: id }); }, function () {});
    },
    reset: function () { try { localStorage.removeItem(KEY); } catch (_) {} ask(); }
  };

  var choice = read('localStorage', KEY);
  if (choice === 'yes') pixel();
  else if (choice !== 'no') { if (document.body) ask(); else document.addEventListener('DOMContentLoaded', ask); }
})();
