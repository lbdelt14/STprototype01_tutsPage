/* STRANGEVERSE pitch — two small behaviours, nothing else.
   1) scroll reveal: adds .in to .reveal elements as they enter the viewport
   2) top bar: marks the link of the section currently on screen + section-title label under the numbers
   The page is complete without this file (the hidden state only applies under html.js). */
(function () {
  'use strict';
  // 0) CRT de tubo (botón CRT de la barra): prendido por defecto; se recuerda en este navegador
  (function () {
    var btn = document.querySelector('.topbar__crt');
    if (!btn) return;
    // CRT apagado por ahora (sin botón ni efecto): CRT_ENABLED = true lo vuelve
    var CRT_ENABLED = false;
    if (!CRT_ENABLED) { btn.style.display = 'none'; document.documentElement.classList.remove('crt'); return; }
    var glass = document.createElement('div'); glass.className = 'crt-glass'; glass.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glass);
    var on = true;
    try { on = localStorage.getItem('pitch_crt') !== '0'; } catch (e) {}
    function set(v) {
      on = v; document.documentElement.classList.toggle('crt', v); btn.setAttribute('aria-pressed', v ? 'true' : 'false');
      try { localStorage.setItem('pitch_crt', v ? '1' : '0'); } catch (e) {}
    }
    set(on);
    btn.addEventListener('click', function () { set(!on); });
  })();
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  // 1) reveal once, then stop watching
  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { reveal.observe(el); });

  // 2) active section link in the top bar
  var links = {};
  document.querySelectorAll('.topbar__nav a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  // 3) cartelito con el título de la sección: HOME en la portada, si no el texto del kicker ("02 · BYOD" -> "BYOD")
  var here = document.querySelector('.topbar__here');
  function titleOf(sec) {
    if (sec.id === 's00') return 'HOME';
    var k = sec.querySelector('.kicker');
    if (!k) return '';
    var t = k.textContent.split('·');
    return t[t.length - 1].trim();
  }
  var pending = 'HOME', timer = 0;
  function setHere(text) {
    if (!here || !text || pending === text) return;
    pending = text;                                   // siempre gana el último pedido
    here.classList.add('is-swapping');
    clearTimeout(timer);
    timer = setTimeout(function () { here.textContent = pending; here.classList.remove('is-swapping'); }, 180);
  }
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      setHere(titleOf(e.target));
      var a = links[e.target.id];
      Object.keys(links).forEach(function (k) { links[k].classList.remove('is-active'); });
      if (a) a.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });
  // 4) THE IDEA: cada ficha de género pone su imagen de FONDO en toda la sección (mouse, foco o toque), con fundido entre
  //    dos capas. Sin ficha elegida (al salir de las fichas) queda la primera imagen muy tenue (.is-idle).
  //    La versión anterior (recuadro a la izquierda) está en Backups/pitch_idea_recuadro_v01_bkup.
  var idea = document.querySelector('.idea');
  var bgs = idea ? idea.querySelectorAll('.idea__bgimg') : [];
  var chipsP = document.querySelectorAll('.idea__eras li[data-peek]');
  if (idea && bgs.length === 2 && chipsP.length) {
    var cap = idea.querySelector('.idea__cap'), hint = cap ? cap.innerHTML : '';
    var top = 0, curSrc = '';
    var pre = false;   // precarga de los 6 fondos recién cuando el mouse/dedo llega a las fichas (página liviana)
    function preload() { if (pre) return; pre = true; chipsP.forEach(function (li) { var i = new Image(); i.src = li.getAttribute('data-peek'); }); }
    function setBg(src) {
      if (src === curSrc) return;
      curSrc = src;
      var next = bgs[1 - top];
      next.onload = function () { next.classList.add('is-in'); bgs[top].classList.remove('is-in'); top = 1 - top; };
      next.src = src;
    }
    function show(li) {
      chipsP.forEach(function (c) { c.classList.toggle('is-on', c === li); });
      idea.classList.remove('is-idle');
      setBg(li.getAttribute('data-peek'));
      if (cap) cap.innerHTML = '<b>' + li.textContent + '</b> — ' + li.getAttribute('data-cap');
    }
    function idle() {
      chipsP.forEach(function (c) { c.classList.remove('is-on'); });
      idea.classList.add('is-idle');
      setBg(chipsP[0].getAttribute('data-peek'));
      if (cap) cap.innerHTML = hint;
    }
    chipsP.forEach(function (li) {
      li.addEventListener('mouseenter', function () { show(li); });
      li.addEventListener('focus', function () { show(li); });
      // en el celu no hay hover: tocar elige; tocar la misma otra vez vuelve al fondo tenue
      li.addEventListener('click', function () { if (li.classList.contains('is-on') && !matchMedia('(hover: hover)').matches) idle(); else show(li); });
    });
    var list = idea.querySelector('.idea__eras');
    if (list) { list.addEventListener('pointerenter', preload); list.addEventListener('touchstart', preload, { passive: true }); list.addEventListener('focusin', preload); }
    if (list) list.addEventListener('mouseleave', function () { if (matchMedia('(hover: hover)').matches) idle(); });
    idle();
  }
  // 5) 04 · QR JOIN: el nombre se escribe letra por letra (img[data-frames]); se queda un rato en el último cuadro y vuelve
  //    a empezar. Con reduced-motion queda fijo el último (el src del HTML).
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('img[data-frames]').forEach(function (img) {
    var frames = img.getAttribute('data-frames').split(/\s+/);
    if (reduce || frames.length < 2) return;
    frames.forEach(function (f) { var i = new Image(); i.src = f; });   // precarga: sin parpadeo entre cuadros
    var k = frames.length - 1;
    (function tick() {
      k = (k + 1) % frames.length;
      img.src = frames[k];
      setTimeout(tick, k === frames.length - 1 ? 1800 : k === 0 ? 650 : 380);
    })();
  });
})();
