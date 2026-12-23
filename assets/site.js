// Scripts communs : fond animé, menu, apparitions au défilement, cartes d'offres
(function () {
  // Fond animé : de petites particules floues (blanches, bleues, quelques dorées) tombent lentement
  // en se balançant. Les plus proches sont plus grosses, plus rapides et plus lumineuses.
  (function () {
    var cv = document.getElementById('snow');
    var cx = cv.getContext && cv.getContext('2d');
    if (!cx) return;
    function rand(a, b) { return a + Math.random() * (b - a); }
    // une particule floue pré-dessinée par couleur : bien plus léger qu'un flou calculé à chaque image
    function sprite(color) {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, color); gr.addColorStop(0.28, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return c;
    }
    var WHITE = sprite('rgba(255,255,255,1)'), BLUE = sprite('rgba(140,175,255,1)'), GOLD = sprite('rgba(245,207,90,1)');
    var W = 0, H = 0, flakes = [], t = 0, last = 0, raf = 0;
    function make(anywhere) {
      var z = Math.random(), k = Math.random();
      return {
        x: rand(0, W), y: anywhere ? rand(0, H) : -12,
        r: 1.3 + z * 4.4, v: 9 + z * 32, amp: rand(6, 24), ph: rand(0, 6.28), f: rand(0.2, 0.7),
        a: 0.2 + z * 0.58, s: k < 0.62 ? WHITE : (k < 0.9 ? BLUE : GOLD)
      };
    }
    function size() {
      var d = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      cx.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.min(400, Math.round(W * H / 10000));
      flakes = [];
      for (var i = 0; i < n; i++) flakes.push(make(true));
    }
    function draw(dt) {
      t += dt;
      cx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var p = flakes[i];
        p.y += p.v * dt;
        if (p.y - p.r > H + 10) p = flakes[i] = make(false);
        var x = p.x + Math.sin(t * p.f + p.ph) * p.amp, d = p.r * 2;
        cx.globalAlpha = p.a;
        cx.drawImage(p.s, x - p.r, p.y - p.r, d, d);
      }
      cx.globalAlpha = 1;
    }
    function frame(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    size(); draw(0); start();
    var rt;
    addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        // sur téléphone, la barre d'adresse qui se cache déclenche « resize » : on ne recrée que si la taille change vraiment
        if ((cv.clientWidth || innerWidth) !== W || Math.abs((cv.clientHeight || innerHeight) - H) > 120) { size(); draw(0); }
      }, 150);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  })();

  // Cartes d'offres : le contenu entre en scène à chaque fois que la carte arrive à l'écran
  var cards = document.querySelectorAll('.offer');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.2) e.target.classList.add('on');
        else if (!e.isIntersecting) e.target.classList.remove('on');
      });
    }, { threshold: [0, 0.2] });
    cards.forEach(function (c) { co.observe(c); });
  } else {
    cards.forEach(function (c) { c.classList.add('on'); });
  }

  // Menu latéral
  var root = document.documentElement;
  var menuBtn = document.getElementById('menuBtn');
  var drawer = document.getElementById('drawer');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    drawer.inert = !open;
    if (open) document.getElementById('closeBtn').focus(); else menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () { setMenu(true); });
  document.getElementById('closeBtn').addEventListener('click', function () { setMenu(false); });
  document.getElementById('scrim').addEventListener('click', function () { setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });

  // Apparition des blocs au défilement
  var items = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Boutons « copier » : copient le texte de data-copy et affichent « Copié ! » un instant.
  // Si le navigateur bloque la copie (certaines applis), le texte est sélectionné pour un appui long.
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    var label = b.querySelector('.copy-label');
    var base = label ? label.textContent : '';
    var timer;
    function say(text) {
      if (!label) return;
      label.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(function () { label.textContent = base; }, 1800);
    }
    function legacy(text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) { say('Copié !'); return; }
      if (label) {
        var range = document.createRange();
        range.selectNodeContents(label);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
    b.addEventListener('click', function () {
      var text = b.getAttribute('data-copy');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { say('Copié !'); }, function () { legacy(text); });
      } else {
        legacy(text);
      }
    });
  });
})();
