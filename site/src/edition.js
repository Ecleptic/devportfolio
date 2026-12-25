/* The edition switcher in the footer, and the easter egg (the Konami code lets
   HIRE ME fall like snow, as on the old site). The edition itself is picked by
   the inline script in each page's head (src/pick.js) before the page first
   draws; this file only handles switching afterwards. */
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

  // The Konami code lets HIRE ME fall like snow. Enter it again, or press
  // Escape, to stop it.
  var WORDS = ['HIRE', 'ME', 'HIRE', 'CAMERON', 'HIRE', 'GREEN', 'HIRE', 'CAMERON', 'HIRE', 'HIRE', 'ME', 'HIRE', 'ME', 'HIRE', 'ME', 'HIRE', 'ME', 'HIRE', 'ME', 'HIRE'];
  var snow = null;
  function letItSnow(on) {
    if (!on) {
      if (snow) snow.remove();
      snow = null;
      return;
    }
    if (snow) return;
    snow = document.createElement('div');
    snow.className = 'hire';
    snow.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < WORDS.length; i++) {
      var w = document.createElement('i');
      w.textContent = WORDS[i];
      w.style.left = ((i * 47) % 96 + 1) + '%';
      w.style.setProperty('--y', (8 + (i * 37) % 84) + '%');
      w.style.animationDelay = ((i * 2.3) % 12).toFixed(1) + 's, ' + ((i * 0.7) % 3).toFixed(1) + 's';
      snow.appendChild(w);
    }
    document.body.appendChild(snow);
  }

  var code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  var at = 0;
  addEventListener('keydown', function (e) {
    if (!e.key) return;
    if (e.key === 'Escape') letItSnow(false);
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    at = k === code[at] ? at + 1 : (k === code[0] ? 1 : 0);
    if (at === code.length) {
      at = 0;
      letItSnow(!snow);
    }
  });
  if (window.console && console.info) console.info('Psst... try the Konami code.');
})();
