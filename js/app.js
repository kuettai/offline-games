// Shared bootstrap: registers the ONE root service worker from any page.
// Each page sets data-root on this script tag to the relative path of the app root.
// When a new version has installed and is waiting, shows a small banner; the
// new worker takes over only when the user taps "Reload".
(function () {
  'use strict';
  var script = document.currentScript;
  var root = (script && script.dataset.root) || './';
  if (!('serviceWorker' in navigator)) return;

  var sw = navigator.serviceWorker;
  var reloading = false;
  var banner = null;

  function showBanner(reg) {
    if (banner) return;
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.className = 'update-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = '<span>New version ready</span>' +
      '<button type="button" class="btn primary" id="update-reload">Reload</button>' +
      '<button type="button" class="update-x" id="update-dismiss" aria-label="Dismiss">\u00d7</button>';
    document.body.appendChild(banner);
    document.getElementById('update-reload').addEventListener('click', function () {
      if (reg.waiting) {
        reloading = true;
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else {
        // Another tab already switched versions; this page just needs a reload.
        location.reload();
      }
    });
    document.getElementById('update-dismiss').addEventListener('click', function () {
      banner.remove();
    });
  }

  // Reload once, and only after this page asked for the switch.
  sw.addEventListener('controllerchange', function () {
    if (!reloading) return;
    reloading = false;
    location.reload();
  });

  function watch(reg) {
    // A waiting worker only matters if an older one controls this page.
    if (reg.waiting && sw.controller) showBanner(reg);
    reg.addEventListener('updatefound', function () {
      var nw = reg.installing;
      if (!nw) return;
      nw.addEventListener('statechange', function () {
        if (nw.state === 'installed' && sw.controller) showBanner(reg);
      });
    });
    // An installed app may stay open for days: check again when it comes back.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') reg.update().catch(function () {});
    });
  }

  window.addEventListener('load', function () {
    sw.register(root + 'sw.js', { scope: root }).then(function (reg) {
      watch(reg);
      return sw.ready;
    }).then(function () {
      var el = document.getElementById('offline-status');
      if (el) el.textContent = 'Ready to play offline';
    }).catch(function (err) {
      console.warn('Service worker registration failed:', err);
    });
  });
})();
