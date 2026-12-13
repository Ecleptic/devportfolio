/* The edition switcher in the footer, and the easter egg. The edition itself is
   picked by the inline script in each page's head (src/pick.js) before the page
   first draws; this file only handles switching afterwards. */
(function () {
  var EDS = ['margins', 'glossary', 'patch-notes'];
  var NAMES = { 'margins': 'Margins', 'glossary': 'Glossary', 'patch-notes': 'Patch Notes' };
  var FONTS = window.__cgFonts || {};
  var root = document.documentElement;

  function put(t, k, v) { try { window[t].setItem(k, v); } catch (e) {} }

  function label(ed) {
    var name = document.getElementById('edname');
    if (name) name.textContent = 'the ' + NAMES[ed] + ' edition';
    var buttons = document.querySelectorAll('.editions button');
    for (var i = 0; i < buttons.length; i++) buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-ed') === ed));
  }

  // Load the new edition's fonts first (a second at most), then switch its
  // styles on in one step, so the page never shows a half-made edition.
  function show(ed) {
    if (EDS.indexOf(ed) < 0 || root.getAttribute('data-edition') === ed) return;
    var done = false;
    function flip() {
      if (done) return;
      done = true;
      for (var i = 0; i < EDS.length; i++) {
        var el = document.getElementById('ed-' + EDS[i]);
        if (el) el.media = EDS[i] === ed ? 'all' : 'not all';
      }
      root.setAttribute('data-edition', ed);
      put('sessionStorage', 'cg-edition', ed);
      put('localStorage', 'cg-edition', ed);
      label(ed);
    }
    if (document.fonts && document.fonts.load && window.Promise && FONTS[ed]) {
      setTimeout(flip, 1000);
      Promise.all(FONTS[ed].map(function (f) { return document.fonts.load(f).catch(function () {}); })).then(flip, flip);
    } else flip();
  }

  label(root.getAttribute('data-edition') || 'margins');
  var buttons = document.querySelectorAll('.editions button');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () { show(this.getAttribute('data-ed')); });
  }

  // The Konami code flips to the next edition.
  var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var at = 0;
  addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = k === code[at] ? at + 1 : (k === code[0] ? 1 : 0);
    if (at === code.length) {
      at = 0;
      var now = root.getAttribute('data-edition') || 'margins';
      show(EDS[(EDS.indexOf(now) + 1) % EDS.length]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
})();
