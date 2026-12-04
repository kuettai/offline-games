// Small shared UI helpers for Middle Letter, Codewords and Word Hunt:
// the game clock, the toast, Share, and the Enter # dialog.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  function fmt(ms) {
    var t = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  var toastTimer = 0;
  function toast(msg) {
    var el = $('status');
    el.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.textContent = ''; }, 3500);
  }

  // The clock adds wall time to state.elapsed while running. It stops when the
  // page is hidden and starts again when it is shown (unless paused or over).
  // opts: { state(): S, running(S): bool, tick(), save(), hidden() }
  function clock(opts) {
    var since = 0, lastSave = 0;
    function sync() {
      var S = opts.state();
      if (!S || !since) return;
      var now = Date.now();
      S.elapsed += now - since;
      since = now;
    }
    function start() {
      var S = opts.state();
      if (S && opts.running(S) && !since && document.visibilityState !== 'hidden') since = Date.now();
      opts.tick();
    }
    function stop() { sync(); since = 0; }
    setInterval(function () {
      if (!since) return;
      sync();
      opts.tick();
      if (Date.now() - lastSave > 5000) { lastSave = Date.now(); opts.save(); }
    }, 250);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { stop(); if (opts.hidden) opts.hidden(); opts.save(); }
      else start();
    });
    window.addEventListener('pagehide', function () { opts.save(); });
    document.addEventListener('og:exit', function () { stop(); if (opts.hidden) opts.hidden(); opts.save(); });
    return { start: start, stop: stop, sync: sync, on: function () { return !!since; } };
  }

  // Share the code as a link that opens it (works offline: the service worker ignores ?p=).
  function share(title, text, code) {
    var url = new URL('./?p=' + code, location.href).href;
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () { /* cancelled */ });
      return;
    }
    var all = text + ' ' + url;
    var shown = function () { toast('Code ' + code + ' · ' + url); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(all).then(function () { toast('Copied: ' + all); }, shown);
    else shown();
  }

  // Enter #: opts { parse(text) -> {code} | null, play(code), error }.
  function codeDialog(opts) {
    var ov = $('code-ov'), input = $('code-input'), err = $('code-err');
    function open() {
      input.value = ''; err.textContent = ''; input.removeAttribute('aria-invalid');
      ov.classList.add('show'); input.focus();
    }
    function close() { ov.classList.remove('show'); }
    $('code-cancel').addEventListener('click', close);
    $('code-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var c = opts.parse(input.value);
      if (!c) {
        err.textContent = opts.error;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      close();
      opts.play(c.code);
    });
    return { open: open, close: close, shown: function () { return ov.classList.contains('show'); } };
  }

  window.WGKit = { fmt: fmt, toast: toast, clock: clock, share: share, codeDialog: codeDialog };
})();
