// Face-to-face view, shared by Chinese Chess, Cup Cover and Five Moves: the phone lies
// flat between two players, Player 1 at the bottom, Player 2 at the top. Each game turns
// its own top strip; this file adds what they share: the default, and a second, upside-down
// copy of the messages both players need (toasts, the end-of-game dialog text, the win
// banner). The copies are aria-hidden; the game's own live regions still say everything once.
(function () {
  'use strict';
  var root = document.documentElement;
  function on() { return root.classList.contains('ftf-on'); }

  // ON when the player has never saved a view setting; a saved choice is kept.
  function initial(saved) { return saved ? !!saved.ftf && !saved.rotate : true; }
  function apply(v) { root.classList.toggle('ftf-on', !!v); }

  // A toast at the bottom for Player 1 and, face-to-face, the same words at the top for Player 2.
  function toast() {
    var el = document.createElement('p'), top = document.createElement('p'), t = 0;
    el.className = 'toast'; el.setAttribute('role', 'status');
    top.className = 'toast ftf-toast'; top.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    document.body.appendChild(top);
    return function (msg) {
      el.textContent = top.textContent = msg;
      clearTimeout(t);
      t = setTimeout(function () { el.textContent = top.textContent = ''; }, 2200);
    };
  }

  // The end-of-game dialog: its buttons stay with Player 1; its title and text are copied
  // above it, upside down, for Player 2. Call after the game has filled #ov-title / #ov-text.
  function dialog(ov) {
    var copy = ov.querySelector('.ftf-copy'), panel = ov.querySelector('.panel');
    if (!copy) {
      copy = document.createElement('div');
      copy.className = 'ftf-copy';
      copy.setAttribute('aria-hidden', 'true');
      ov.insertBefore(copy, panel);
    }
    copy.textContent = '';
    ['h2', 'p'].forEach(function (tag) {
      var src = panel.querySelector(tag);
      if (!src) return;
      var c = src.cloneNode(true);
      c.removeAttribute('id');
      copy.appendChild(c);
    });
  }

  // The win banner over the board (js/fx.js). Face-to-face: one copy over the lower half
  // for Player 1 and one, upside down, over the upper half for Player 2. FX.badge only reads
  // the anchor's box, so two stand-in anchors are enough.
  function badge(anchor, text, opts) {
    var FX = window.FX;
    if (!FX || !anchor) return null;
    if (!on()) return FX.badge(anchor, text, opts);
    var half = function (lower) {
      var k = lower ? '_ftfLo' : '_ftfHi';
      if (!anchor[k]) anchor[k] = { getBoundingClientRect: function () {
        var r = anchor.getBoundingClientRect(), h = r.height / 2;
        return { left: r.left, right: r.right, width: r.width, height: h, top: lower ? r.top + h : r.top, bottom: lower ? r.bottom : r.top + h };
      } };
      return anchor[k];
    };
    var o = {}, k;
    for (k in opts) o[k] = opts[k];
    var lo = FX.badge(half(true), text, opts);
    o.cls = (o.cls ? o.cls + ' ' : '') + 'fx-ftf';
    FX.badge(half(false), text, o);
    return lo;
  }

  window.FaceToFace = { initial: initial, apply: apply, on: on, toast: toast, dialog: dialog, badge: badge };
})();
