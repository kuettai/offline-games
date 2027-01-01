// Pip Farm scenery (v1.346.0, offline-apps-design/new-ideas/pipfarm-field-plants): each field look has its own plants
// and scenery. Reads the look from the lk-field-<id> class js/looks-auto.js puts on <html> (Meadow when none), puts it
// on the farm as data-look (css/scenery.css: the ground and the plot touch), redraws the sky's backdrop and draws the
// edge strip at the bottom of the farm. Art only: a look never changes a crop, a rule or a save. Drawn once per look
// and size: nothing moves while the farm is idle. Hooks: P.ui.on (pipfarm-ui.js).
(function () {
  'use strict';
  var P = PipFarm, U = P.ui, A = window.PipFarmArt;
  var html = document.documentElement, farm = document.getElementById('farm'), cv = document.getElementById('edge');
  var key = '';

  function look() {
    var m = html.className.match(/\blk-field-(\w+)/), id = m ? m[1] : 'meadow';
    return A.scenery.LOOKS.indexOf(id) >= 0 ? id : 'meadow';
  }
  function drawEdge() {
    var r = cv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) return;
    var lk = look(), dpr = Math.min(2, window.devicePixelRatio || 1), k = [w, h, dpr, lk].join(',');
    if (k === key) return;
    key = k;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    A.scenery.edge(g, w, h, lk);
  }
  function draw() {
    var lk = look();
    if (farm.dataset.look !== lk) farm.dataset.look = lk;
    drawEdge();
    if (P.scene) P.scene.drawSky(false);   // its key holds the look: redraws only on a change
  }

  new MutationObserver(draw).observe(html, { attributes: true, attributeFilter: ['class'] });
  U.on('draw', draw);
  window.addEventListener('resize', drawEdge);
  P.scenery = { look: look, draw: draw };
  draw();
})();
