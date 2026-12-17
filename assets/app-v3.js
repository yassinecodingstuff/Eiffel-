(function () {
  'use strict';

  /* Adresse de la billetterie en ligne. Tant qu'elle est vide, les boutons mènent aux infos. */
  var BILLETTERIE_URL = '';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (BILLETTERIE_URL) {
    $$('[data-billet]').forEach(function (a) { a.href = BILLETTERIE_URL; a.target = '_blank'; a.rel = 'noopener'; });
  }

  /* ---------- Menu mobile ---------- */
  var brule = $('.brule'), menu = $('#menu');
  function ouvrirMenu(ouvert) {
    menu.hidden = !ouvert;
    brule.setAttribute('aria-expanded', String(ouvert));
    brule.lastElementChild.textContent = ouvert ? 'Fermer' : 'Menu';
    document.documentElement.style.overflow = ouvert ? 'hidden' : '';
  }
  brule.addEventListener('click', function () { ouvrirMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) ouvrirMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { ouvrirMenu(false); brule.focus(); }
  });
  window.matchMedia('(min-width: 1061px)').addEventListener('change', function (e) { if (e.matches) ouvrirMenu(false); });

  /* ---------- Vues : l'accueil et les pages annexes partagent le document ---------- */
  var PAGES = ['reserver-groupe', 'privatisation', 'mentions-legales', 'confidentialite'];
  var vues = $$('[data-vue]');
  var courante = 'accueil';
  function router() {
    var id = decodeURIComponent(location.hash.slice(1));
    var page = PAGES.indexOf(id) > -1 ? id : 'accueil';
    var change = page !== courante;
    vues.forEach(function (v) { v.hidden = v.dataset.vue !== page; });
    courante = page;
    ouvrirMenu(false);
    if (page !== 'accueil') { window.scrollTo(0, 0); rafraichir(); return; }
    var cible = id && document.getElementById(id);
    if (change) {
      requestAnimationFrame(function () {
        if (cible) cible.scrollIntoView({ behavior: 'auto' }); else window.scrollTo(0, 0);
        rafraichir();
      });
    } else if (cible) {
      cible.scrollIntoView({ behavior: calme ? 'auto' : 'smooth' });
    }
  }
  window.addEventListener('hashchange', router);

  /* ---------- Barre : fond au défilement, rubrique active ---------- */
  var barre = $('[data-barre]');
  var liens = $$('.barre a[class^="nav-"]');
  var sections = liens.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var attente = false;
  function rafraichir() {
    attente = false;
    var y = window.scrollY;
    barre.classList.toggle('posee', y > 40 || courante !== 'accueil');
    var repere = y + window.innerHeight * 0.35, actif = -1;
    if (courante === 'accueil') {
      sections.forEach(function (s, i) {
        if (s && s.offsetTop <= repere && s.offsetTop + s.offsetHeight > repere) actif = i;
      });
    }
    liens.forEach(function (a, i) {
      if (i === actif) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () {
    if (!attente) { attente = true; requestAnimationFrame(rafraichir); }
  }, { passive: true });
  window.addEventListener('resize', rafraichir);

  /* ---------- Revue de presse ---------- */
  $$('[data-carrousel]').forEach(function (racine) {
    var piste = $('[data-piste]', racine), prec = $('[data-prec]', racine), suiv = $('[data-suiv]', racine);
    var items = Array.prototype.slice.call(piste.children);
    function pas() { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : piste.clientWidth; }
    function index() { return Math.min(items.length - 1, Math.round(piste.scrollLeft / pas())); }
    function aller(i) { piste.scrollTo({ left: i * pas(), behavior: calme ? 'auto' : 'smooth' }); }
    function etat() {
      var max = piste.scrollWidth - piste.clientWidth;
      prec.disabled = piste.scrollLeft <= 2;
      suiv.disabled = piste.scrollLeft >= max - 2;
    }
    prec.addEventListener('click', function () { aller(Math.max(0, index() - 1)); });
    suiv.addEventListener('click', function () { aller(index() + 1); });
    piste.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); aller(index() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); aller(Math.max(0, index() - 1)); }
    });
    var tic = false;
    piste.addEventListener('scroll', function () {
      if (!tic) { tic = true; requestAnimationFrame(function () { tic = false; etat(); }); }
    }, { passive: true });
    window.addEventListener('resize', etat);
    etat();
  });

  /* ---------- Onglets des questions ---------- */
  var onglets = $$('[role="tab"]');
  function choisir(onglet, focus) {
    onglets.forEach(function (o) {
      var actif = o === onglet;
      o.setAttribute('aria-selected', String(actif));
      o.tabIndex = actif ? 0 : -1;
      document.getElementById(o.getAttribute('aria-controls')).hidden = !actif;
    });
    if (focus) onglet.focus();
  }
  onglets.forEach(function (o, i) {
    o.addEventListener('click', function () { choisir(o); });
    o.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        choisir(onglets[(i + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length], true);
      }
    });
  });

  /* ---------- La loupe ---------- */
  var loupe = $('.loupe');
  if (loupe && loupe.showModal) {
    var grande = $('img', loupe), legende = $('figcaption span', loupe);
    $$('[data-img]').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = $('img', b);
        grande.src = img.currentSrc || img.src;
        grande.alt = img.alt.replace(' Agrandir.', '');
        legende.textContent = b.dataset.legende || '';
        loupe.showModal();
      });
    });
    loupe.addEventListener('click', function (e) { if (e.target === loupe) loupe.close(); });
  }

  /* ---------- Formulaires (maquette : aucune donnée n'est envoyée) ---------- */
  $$('.form').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var merci = form.nextElementSibling;
      form.hidden = true; merci.hidden = false; merci.focus();
    });
  });

  /* ---------- Cookies ---------- */
  var bandeau = $('.cookies'), CLE = 'ge-cookies-v3', choix = null;
  try { choix = localStorage.getItem(CLE); } catch (err) { choix = null; }
  if (!choix) bandeau.hidden = false;
  $$('[data-cookies]').forEach(function (b) {
    b.addEventListener('click', function () {
      try { localStorage.setItem(CLE, b.dataset.cookies); } catch (err) { /* stockage indisponible : le choix vaut pour la visite */ }
      bandeau.hidden = true;
    });
  });
  $('[data-cookies-ouvrir]').addEventListener('click', function (e) {
    e.preventDefault(); bandeau.hidden = false; $('button', bandeau).focus();
  });

  router();
  rafraichir();
})();
