// Pip Tints: the picture picker. A card a picture: the picture so far (coloured parts in colour, the rest as
// faint lines), its name, its spots and level, a progress bar, and a tick when it is done.
//   PipTintsPicker.draw(host, pics, saveOf(id) -> { filled, pct, done }, onPick(id))
(function (root) {
  'use strict';
  var V = root.PipTintsView, PT = root.PipTints;
  var LV = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  function draw(host, pics, saveOf, onPick) {
    while (host.firstChild) host.removeChild(host.firstChild);
    pics.forEach(function (pic) {
      var sv = saveOf(pic.id), pct = Math.round(sv.pct * 100);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pcard' + (sv.done ? ' done' : ''); b.setAttribute('data-id', pic.id);
      var lvl = PT.level(pic);
      b.setAttribute('aria-label', pic.name + ', ' + LV[lvl] + ', ' + pic.shapes.length + ' spots, ' + (sv.done ? 'done' : pct + '% coloured'));
      var fr = document.createElement('span'); fr.className = 'frame';
      fr.appendChild(V.thumb(pic, sv.filled));
      if (!sv.started && !sv.done) fr.classList.add('new');
      if (sv.done) { var t = document.createElement('span'); t.className = 'tick'; t.textContent = '\u2713'; fr.appendChild(t); }
      b.appendChild(fr);
      var nm = document.createElement('span'); nm.className = 'pname'; nm.textContent = pic.name; b.appendChild(nm);
      var info = document.createElement('span'); info.className = 'pinfo';
      info.innerHTML = '<span class="lv lv-' + lvl + '">' + LV[lvl] + '</span> ' + pic.shapes.length + ' spots';
      b.appendChild(info);
      var bar = document.createElement('span'); bar.className = 'pbar'; bar.innerHTML = '<i style="width:' + (sv.done ? 100 : pct) + '%"></i>';
      b.appendChild(bar);
      b.addEventListener('click', function () { onPick(pic.id); });
      host.appendChild(b);
    });
  }
  root.PipTintsPicker = { draw: draw };
})(window);
