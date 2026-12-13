/* Picks one of three stylesheets for the whole site.
   A fresh visit or a reload draws one at random (never the one you just saw).
   Clicking around the site keeps the same one, so a project page matches the home page.
   #margins, #glossary or #patch-notes in the address forces one. */
(function () {
  var EDS = ['margins', 'glossary', 'patch-notes'];
  var NAMES = { 'margins': 'Margins', 'glossary': 'Glossary', 'patch-notes': 'Patch Notes' };
  var root = document.documentElement;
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
  document.write('<link id="edition" rel="stylesheet" href="' + base + 'themes/' + pick + '.css">');

  function show(ed) {
    var link = document.getElementById('edition');
    root.setAttribute('data-edition', ed);
    if (link) link.href = base + 'themes/' + ed + '.css';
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
