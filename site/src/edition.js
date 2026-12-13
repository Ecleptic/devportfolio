/* Picks one of three stylesheets for the whole site.
   A fresh visit or a reload draws one at random (never the one you just saw).
   Clicking around the site keeps the same one, so a project page matches the home page.
   #margins, #glossary or #patch-notes in the address forces one. */
(function () {
  var EDS = ['margins', 'glossary', 'patch-notes'];
  var NAMES = { 'margins': 'Margins', 'glossary': 'Glossary', 'patch-notes': 'Patch Notes' };
  // Font stylesheets for each edition. They load beside the theme file, not
  // through @import inside it, so a slow font host can't hold up the theme.
  var FONTS = {
    'margins': 'https://fonts.googleapis.com/css2?family=Young+Serif&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=IBM+Plex+Mono:wght@400;500&family=Caveat:wght@500;700&display=swap',
    'glossary': 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=EB+Garamond:ital,wght@0,400;0,500;1,400;1,500&display=swap',
    'patch-notes': 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Hanken+Grotesk:ital,wght@0,400;0,500;0,700;1,400&display=swap'
  };
  var root = document.documentElement;

  // No unstyled flash: the page's inline style hides the body while
  // html has the cg-wait class. It comes off once the edition's stylesheet
  // and fonts are in, or after 2.5 seconds at the most, so a slow or failed
  // file never leaves the page blank. Without JavaScript the class is never
  // set, and the noscript stylesheet shows the Margins edition.
  root.className += ' cg-wait';
  var waiting = 2, shown = false;
  function reveal() {
    if (shown) return;
    shown = true;
    root.className = root.className.replace(/(^| )cg-wait\b/g, '');
  }
  setTimeout(reveal, 2500);
  window.__cgLoaded = function () {
    if (--waiting > 0 || shown) return;
    // Give the font files themselves a moment, so text doesn't visibly swap.
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(reveal);
      setTimeout(reveal, 700);
    } else reveal();
  };
  // Theme files sit beside this script, so pages at any depth find them.
  var me = document.currentScript && document.currentScript.getAttribute('src');
  var base = me ? me.replace(/edition\.js(\?.*)?$/, '') : '';

  function get(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function set(store, key, val) { try { window[store].setItem(key, val); } catch (e) {} }

  var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  var reloaded = !!nav && nav.type === 'reload';
  var current = get('sessionStorage', 'cg-edition');
  var last = current || get('localStorage', 'cg-edition');
  var asked = location.hash.slice(1);
  var pick;

  if (EDS.indexOf(asked) > -1) pick = asked;
  else if (current && !reloaded) pick = current;
  else {
    var pool = EDS.filter(function (x) { return x !== last; });
    pick = pool[Math.floor(Math.random() * pool.length)];
  }

  set('sessionStorage', 'cg-edition', pick);
  set('localStorage', 'cg-edition', pick);
  root.setAttribute('data-edition', pick);
  document.write(
    '<link id="edition-fonts" rel="stylesheet" href="' + FONTS[pick] + '" onload="__cgLoaded()" onerror="__cgLoaded()">' +
    '<link id="edition" rel="stylesheet" href="' + base + 'themes/' + pick + '.css" onload="__cgLoaded()" onerror="__cgLoaded()">'
  );

  // Switching editions loads the new files first and drops the old ones only
  // once they're in, so the page never sits unstyled between two editions.
  function swap(id, href) {
    var old = document.getElementById(id);
    if (!old || old.getAttribute('href') === href) return;
    var next = document.createElement('link');
    next.rel = 'stylesheet';
    next.href = href;
    var done = false;
    function drop() {
      if (done) return;
      done = true;
      if (old.parentNode) old.parentNode.removeChild(old);
      next.id = id;
    }
    next.onload = drop;
    next.onerror = drop;
    old.parentNode.insertBefore(next, old.nextSibling);
  }

  function show(ed) {
    swap('edition-fonts', FONTS[ed]);
    swap('edition', base + 'themes/' + ed + '.css');
    root.setAttribute('data-edition', ed);
    set('sessionStorage', 'cg-edition', ed);
    set('localStorage', 'cg-edition', ed);
    var label = document.getElementById('edname');
    if (label) label.textContent = 'the ' + NAMES[ed] + ' edition';
    var buttons = document.querySelectorAll('.editions button');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-ed') === ed));
  }

  document.addEventListener('DOMContentLoaded', function () {
    show(pick);
    var buttons = document.querySelectorAll('.editions button');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () { show(this.getAttribute('data-ed')); });
    }
  });

  // The easter egg: the Konami code flips to the next edition.
  var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var at = 0;
  addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = k === code[at] ? at + 1 : (k === code[0] ? 1 : 0);
    if (at === code.length) {
      at = 0;
      var now = root.getAttribute('data-edition');
      show(EDS[(EDS.indexOf(now) + 1) % EDS.length]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
})();
