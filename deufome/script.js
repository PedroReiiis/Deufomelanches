/* =========================================================
   DeuFome Lanches - Scripts (Vanilla JS)
   ========================================================= */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Status de funcionamento ----------
     Terça (2) a Domingo (0), das 18:00 às 23:00. Segunda (1) fechado. */
  var OPEN_HOUR = 18;
  var CLOSE_HOUR = 23;
  var statusFirstRun = true;

  function updateStatus() {
    var badge = document.getElementById('statusBadge');
    if (!badge) return;
    var now = new Date();
    var day = now.getDay();
    var hour = now.getHours() + now.getMinutes() / 60;
    var isOpen = day !== 1 && hour >= OPEN_HOUR && hour < CLOSE_HOUR;

    badge.classList.remove('is-loading');
    badge.classList.toggle('is-open', isOpen);
    badge.classList.toggle('is-closed', !isOpen);
    badge.textContent = isOpen
      ? '🟢 Aberto agora • Peça seu delivery ou retirada'
      : '🔴 Fechado no momento • Abrimos de Terça a Domingo, das 18h às 23h';

    if (statusFirstRun) { // transição suave só na primeira troca
      statusFirstRun = false;
      badge.classList.remove('is-ready');
      void badge.offsetWidth;
      badge.classList.add('is-ready');
    }
  }
  // Mantém o skeleton visível por um instante antes de mostrar o status real
  if (reduceMotion) { updateStatus(); } else { setTimeout(updateStatus, 450); }
  setInterval(updateStatus, 60000);

  /* ---------- 2. Menu hambúrguer ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('menu');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  burger.addEventListener('click', function () {
    setMenu(!nav.classList.contains('is-open'));
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      setMenu(false);
      toggleA11y(false);
    }
  });

  /* ---------- 3. Header: sombra ao rolar ---------- */
  var header = document.getElementById('topo');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 4. Compartilhar (Web Share API + fallback) ---------- */
  var shareBtn = document.getElementById('btnShare');
  var shareData = {
    title: 'DeuFome Lanches',
    text: 'Bateu a fome? Peça na DeuFome Lanches: lanches, pastéis e tapiocas!',
    url: location.href
  };

  function copyLink() {
    function done() {
      var old = shareBtn.innerHTML;
      shareBtn.textContent = 'Link copiado!';
      setTimeout(function () { shareBtn.innerHTML = old; }, 2000);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(shareData.url).then(done).catch(legacyCopy);
    } else {
      legacyCopy();
    }
    function legacyCopy() {
      var t = document.createElement('textarea');
      t.value = shareData.url;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); done(); } catch (e) { window.prompt('Copie o link:', shareData.url); }
      document.body.removeChild(t);
    }
  }

  shareBtn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share(shareData).catch(function (err) {
        if (err && err.name !== 'AbortError') copyLink();
      });
    } else {
      copyLink();
    }
  });

  /* ---------- 5. Filtro do cardápio (abas) ---------- */
  var tabs = document.querySelectorAll('.tab');
  var cards = document.querySelectorAll('#menuGrid .card');

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var filter = tab.dataset.filter;
      tabs.forEach(function (t) {
        var active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      cards.forEach(function (card, i) {
        var show = filter === 'todos' || card.dataset.category === filter;
        card.hidden = !show;
        if (show) { // reinicia a animação de entrada, em cascata
          card.classList.remove('is-entering');
          card.style.animationDelay = (i * 60) + 'ms';
          void card.offsetWidth;
          card.classList.add('is-entering');
        }
      });
    });
  });

  /* ---------- 6. Fallback para imagens ausentes ---------- */
  document.querySelectorAll('img[data-fallback]').forEach(function (img) {
    img.addEventListener('error', function () {
      var div = document.createElement('div');
      div.className = 'img-fallback';
      div.setAttribute('role', 'img');
      div.setAttribute('aria-label', img.alt);
      div.textContent = img.dataset.fallback;
      if (img.parentNode) img.replaceWith(div);
    }, { once: true });
  });

  /* ---------- 7. Skeleton das imagens dos cards ----------
     Remove o shimmer e revela a foto (opacity 0 → 1) quando carregar,
     inclusive imagens que já estavam em cache. */
  document.querySelectorAll('.card__img').forEach(function (box) {
    var img = box.querySelector('img');
    if (!img) { box.classList.add('is-loaded'); return; }
    function done() { box.classList.add('is-loaded'); }
    if (img.complete) { done(); return; } // cache (ou erro já ocorrido)
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });

  /* ---------- 8. Skeleton do mapa ---------- */
  var mapBox = document.getElementById('mapBox');
  if (mapBox) {
    var frame = mapBox.querySelector('iframe');
    var mapDone = function () { mapBox.classList.add('is-loaded'); };
    if (frame) {
      frame.addEventListener('load', mapDone, { once: true });
      setTimeout(mapDone, 8000); // segurança: nunca deixa o mapa invisível
    } else { mapDone(); }
  }

  /* ---------- 9. Scroll reveal com stagger (IntersectionObserver) ---------- */
  (function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    var selectors = [
      '.section__head', '#menuGrid .card', '.reviews .review', '.note', '.insta',
      '.loc > *', '.footer__grid > *'
    ];
    var counters = new Map(); // índice por container, para o atraso em cascata
    var targets = [];

    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        var parent = el.parentElement;
        var key = parent;
        var i = counters.get(key) || 0;
        counters.set(key, i + 1);
        el.classList.add('reveal');
        el.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms');
        targets.push(el);
      });
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        el.classList.add('is-visible');
        var wait = (parseInt(el.style.getPropertyValue('--d'), 10) || 0) + 800;
        // Ao terminar, devolve o controle de transform ao hover do elemento
        setTimeout(function () {
          el.classList.remove('reveal', 'is-visible');
          el.style.removeProperty('--d');
        }, wait);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- 10. Widget de acessibilidade (localStorage) ---------- */
  var KEY = 'deufome_a11y';
  var MIN = 80, MAX = 150, STEP = 10;
  var state = { font: 100, contrast: false };

  var toggleBtn = document.getElementById('a11yToggle');
  var panel = document.getElementById('a11yPanel');
  var contrastBtn = document.getElementById('contrastBtn');

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved) state = { font: saved.font || 100, contrast: !!saved.contrast };
    } catch (e) { /* localStorage indisponível */ }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignora */ }
  }
  function apply() {
    document.documentElement.style.fontSize = state.font + '%';
    document.body.classList.toggle('high-contrast', state.contrast);
    contrastBtn.setAttribute('aria-pressed', String(state.contrast));
  }
  function toggleA11y(open) {
    var willOpen = typeof open === 'boolean' ? open : panel.hidden;
    panel.hidden = !willOpen;
    toggleBtn.setAttribute('aria-expanded', String(willOpen));
    toggleBtn.setAttribute('aria-label', willOpen ? 'Fechar opções de acessibilidade' : 'Abrir opções de acessibilidade');
  }

  toggleBtn.addEventListener('click', function () { toggleA11y(); });
  document.getElementById('fontPlus').addEventListener('click', function () {
    state.font = Math.min(MAX, state.font + STEP); apply(); save();
  });
  document.getElementById('fontMinus').addEventListener('click', function () {
    state.font = Math.max(MIN, state.font - STEP); apply(); save();
  });
  contrastBtn.addEventListener('click', function () {
    state.contrast = !state.contrast; apply(); save();
  });
  document.getElementById('resetBtn').addEventListener('click', function () {
    state = { font: 100, contrast: false }; apply();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignora */ }
  });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !document.getElementById('a11y').contains(e.target)) toggleA11y(false);
  });

  load();
  apply();

  /* ---------- 11. Ano no rodapé ---------- */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();
})();