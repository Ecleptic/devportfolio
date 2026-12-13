/* Runs inline in every page's head, before the body exists, so the page's very
   first paint already has its edition. The three editions' styles are inline
   too (only the picked one is switched on), so there is nothing to download
   before the page can draw. A fresh visit or a reload draws an edition at
   random (never the one you just saw); clicking around keeps the same one;
   #margins, #glossary or #patch-notes forces one. The body stays hidden until
   the edition's fonts load, two seconds at the most. Without JavaScript the
   page shows the Margins edition. */
(function () {
  var E = ['margins', 'glossary', 'patch-notes'], F = __FONTS__;
  var d = document, r = d.documentElement, shown = false;
  function get(t, k) { try { return window[t].getItem(k); } catch (e) { return null; } }
  function put(t, k, v) { try { window[t].setItem(k, v); } catch (e) {} }
  var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  var reloaded = !!nav && nav.type === 'reload';
  var cur = get('sessionStorage', 'cg-edition');
  var last = cur || get('localStorage', 'cg-edition');
  var asked = location.hash.slice(1), pick;
  if (E.indexOf(asked) > -1) pick = asked;
  else if (cur && !reloaded && E.indexOf(cur) > -1) pick = cur;
  else {
    var pool = E.filter(function (x) { return x !== last; });
    pick = pool[Math.floor(Math.random() * pool.length)];
  }
  put('sessionStorage', 'cg-edition', pick);
  put('localStorage', 'cg-edition', pick);
  r.setAttribute('data-edition', pick);
  for (var i = 0; i < E.length; i++) {
    var el = d.getElementById('ed-' + E[i]);
    if (el) el.media = E[i] === pick ? 'all' : 'not all';
  }
  if (d.fonts && d.fonts.load && window.Promise) {
    r.className += ' cg-wait';
    var show = function () {
      if (shown) return;
      shown = true;
      r.className = r.className.replace(/(^| )cg-wait\b/g, '');
    };
    setTimeout(show, 2000);
    Promise.all(F[pick].map(function (f) { return d.fonts.load(f).catch(function () {}); })).then(show, show);
  }
})();
