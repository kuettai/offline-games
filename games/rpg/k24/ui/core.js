// Pip Knights24 screens (K6): page helpers every screen uses. Browser only (guards keep node requires safe).
// K24UI.h(tag, attrs, kids) builds DOM; K24UI.go(name, args) opens a screen in the main host; K24UI.st is the live save;
// K24UI.save() writes it to the current slot; K24UI.say(text) speaks through the polite live region;
// K24UI.calm() is true under reduced motion (system setting or the in-game Calm switch); K24UI.top(host, title, back)
// draws the top bar with '<- Back' at the top left.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var doc = root.document;

  K24UI.h = function (tag, a, kids) {
    var e = doc.createElement(tag);
    a = a || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'html') e.innerHTML = v;   // only for our own SVG strings, never player text
      else if (k === 'on') Object.keys(v).forEach(function (ev) { e.addEventListener(ev, v[ev]); });
      else if (k === 'class') e.className = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c == null) return; e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
    return e;
  };
  K24UI.btn = function (label, fn, cls, a) {
    var o = a || {}; o.type = 'button'; o.class = 'k24-btn' + (cls ? ' ' + cls : ''); o.text = label; o.on = { click: fn };
    return K24UI.h('button', o);
  };
  K24UI.clear = function (host) { while (host.firstChild) host.removeChild(host.firstChild); host.className = 'k24-main'; return host; };

  K24UI.host = function () { return doc.getElementById('k24'); };
  K24UI.go = function (name, args) {
    var rd = K24UI.walkRedirect && K24UI.walkRedirect(name, args);   // the castle hub opens the walk yard while you walk it (ui/walk.js)
    if (rd) { name = rd[0]; args = rd[1]; }
    var host = K24UI.host();
    K24UI.clear(host);
    K24UI.open(name, host, args || {});
    K24UI.curName = name;
    if (root.scrollTo) root.scrollTo(0, 0);
    var f = host.querySelector('h1, h2, [data-focus]');
    if (f) { f.setAttribute('tabindex', '-1'); try { f.focus({ preventScroll: true }); } catch (e) { /* old browsers */ } }
  };

  K24UI.store = function () { try { return root.localStorage; } catch (e) { return null; } };
  var memStore = { d: {}, getItem: function (k) { return this.d[k] || null; }, setItem: function (k, v) { this.d[k] = String(v); } };
  K24UI.box = function () { return K24UI.store() || memStore; };
  K24UI.slot = 0;   // -1 = a preview save (?demo=): never written
  K24UI.save = function () { if (K24UI.st && K24UI.slot >= 0) K24UI.writeSave(K24UI.D(), K24UI.box(), K24UI.slot, K24UI.st); };
  K24UI.set = function () { return K24UI.readSettings(K24UI.D(), K24UI.box()); };

  // The app-wide Effects switch (js/fx.js, og.fx.v1 { on: false }) sets html.fx-off (same as games/rpg/ui/shell.js),
  // so the CSS calms down and every calm() check below is true while it is off.
  K24UI.fxSync = function () {
    var off = false;
    try { var s = JSON.parse(root.localStorage.getItem('og.fx.v1')); off = !!(s && s.on === false); } catch (e) { /* default: on */ }
    if (doc && doc.documentElement) doc.documentElement.classList[off ? 'add' : 'remove']('fx-off');
    return off;
  };
  if (doc && doc.documentElement && root.addEventListener) {
    K24UI.fxSync();
    root.addEventListener('storage', function (e) { if (!e.key || e.key === 'og.fx.v1') K24UI.fxSync(); });
    root.addEventListener('pageshow', K24UI.fxSync);
  }
  K24UI.calm = function () {
    if (doc && doc.documentElement && doc.documentElement.classList.contains('fx-off')) return true;
    if (K24UI.set().motion === 'calm') return true;
    return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };
  K24UI.say = function (t) { var l = doc.getElementById('k24-live'); if (l) { l.textContent = ''; root.setTimeout(function () { l.textContent = t; }, 30); } };
  var toastT = 0;
  K24UI.toast = function (t) {
    var el = doc.getElementById('k24-toast');
    if (!el) { el = K24UI.h('div', { id: 'k24-toast', class: 'k24-toast', role: 'status' }); doc.body.appendChild(el); }
    el.textContent = t; el.classList.add('on');
    root.clearTimeout(toastT); toastT = root.setTimeout(function () { el.classList.remove('on'); }, 1900);
  };

  // Top bar: '<- Back' top left (deep screens), title, gold on the right.
  K24UI.top = function (host, title, back, extra) {
    var bar = K24UI.h('header', { class: 'k24-top' }, [
      back ? K24UI.btn('\u2190 Back', typeof back === 'function' ? back : function () { K24UI.go(back); }, 'k24-back') : K24UI.h('span', { class: 'k24-back-gap' }),
      K24UI.h('h1', { class: 'k24-title', text: title }),
      extra || (K24UI.st ? K24UI.h('span', { class: 'k24-gold', text: K24UI.st.gold + ' g', 'aria-label': K24UI.st.gold + ' gold' }) : K24UI.h('span'))
    ]);
    host.appendChild(bar);
    return bar;
  };
  // A card list row: title, line, and an optional button.
  K24UI.card = function (title, line, btn, cls) {
    return K24UI.h('div', { class: 'k24-card' + (cls ? ' ' + cls : '') }, [
      K24UI.h('div', { class: 'k24-card-t' }, [K24UI.h('b', { text: title }), line ? K24UI.h('span', { text: line }) : null]), btn || null]);
  };
  // A modal sheet over the screen (Esc / Back closes). Returns { el, close }.
  K24UI.sheet = function (title, kids, onClose) {
    var wrap, close = function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); doc.removeEventListener('keydown', key); if (onClose) onClose(); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    wrap = K24UI.h('div', { class: 'k24-sheet-bg', on: { click: function (e) { if (e.target === wrap) close(); } } }, [
      K24UI.h('div', { class: 'k24-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [
        K24UI.h('div', { class: 'k24-sheet-top' }, [K24UI.h('h2', { text: title }), K24UI.btn('Close', function () { close(); }, 'k24-ghost')])
      ].concat(kids))]);
    doc.body.appendChild(wrap); doc.addEventListener('keydown', key);
    var b = wrap.querySelector('button'); if (b) b.focus();
    return { el: wrap, close: close };
  };
  // An On/Off switch that looks like a real toggle.
  K24UI.toggle = function (label, on, fn) {
    var b = K24UI.h('button', { type: 'button', class: 'k24-toggle', role: 'switch', 'aria-checked': on ? 'true' : 'false' },
      [K24UI.h('span', { class: 'k24-toggle-l', text: label }), K24UI.h('span', { class: 'k24-toggle-k', 'aria-hidden': 'true' })]);
    b.addEventListener('click', function () { var v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v ? 'true' : 'false'); fn(v); });
    return b;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
