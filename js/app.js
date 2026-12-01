// Shared bootstrap: registers the ONE root service worker from any page.
// Each page sets data-root on this script tag to the relative path of the app root.
(function () {
  'use strict';
  var script = document.currentScript;
  var root = (script && script.dataset.root) || './';
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register(root + 'sw.js', { scope: root }).then(function () {
      return navigator.serviceWorker.ready;
    }).then(function () {
      var el = document.getElementById('offline-status');
      if (el) el.textContent = 'Ready to play offline';
    }).catch(function (err) {
      console.warn('Service worker registration failed:', err);
    });
  });
})();
