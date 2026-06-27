/* ============================================================
   STAGEOPPORT — cursor.js
   Curseur personnalisé : point + halo lumineux
   Effets : attraction sur éléments interactifs, particules
   ============================================================ */

(function () {
  'use strict';

  /* --- Détection mobile : pas de curseur custom sur touch --- */
  const isTouchDevice = () =>
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window;

  if (isTouchDevice()) return;

  /* --- Éléments DOM --- */
  const dot  = document.getElementById('cursor-dot');
  const glow = document.getElementById('cursor-glow');

  if (!dot || !glow) return;

  /* --- État interne --- */
  let mouseX = -100, mouseY = -100;   // Position souris
  let glowX  = -100, glowY  = -100;   // Position halo (lissée)
  let rafId  = null;
  let isVisible = false;
  let isHovering = false;             // Sur un élément interactif ?
  let isClicking = false;

  /* --- Constantes --- */
  const GLOW_LERP    = 0.12;          // Vitesse de lissage du halo
  const PARTICLE_MAX = 12;            // Nombre de particules max
  const INTERACTIVE  = [
    'a', 'button', 'input', 'textarea', 'select', 'label',
    '[role="button"]', '[tabindex]', '.btn', '.nav-link',
    '.offer-card', '.category-card', '.tag-chip', '.skill-tag',
    '.btn-favorite', '.btn-icon', '.share-btn', '.view-toggle__btn',
    '.pagination__btn', '.pagination__page', '.dropdown-item',
    '.mobile-nav-link', '.dashboard-nav__link', '.similar-offer__link',
    '.recommended-title', '.offer-card__title a'
  ].join(',');

  /* ============================================================
     Conteneur de particules
     ============================================================ */
  const particleContainer = document.createElement('div');
  particleContainer.id = 'cursor-particles';
  particleContainer.setAttribute('aria-hidden', 'true');
  particleContainer.style.cssText = `
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 99997;
    overflow: hidden;
  `;
  document.body.appendChild(particleContainer);

  /* ============================================================
     Appliquer les styles du curseur
     ============================================================ */
  function applyStyles () {
    dot.style.cssText = `
      position: fixed;
      width: 8px;
      height: 8px;
      background: #2D7DD2;
      border-radius: 50%;
      pointer-events: none;
      z-index: 99999;
      transform: translate(-50%, -50%);
      transition: width .2s ease, height .2s ease, background .2s ease, opacity .3s ease;
      will-change: transform;
      left: -100px; top: -100px;
    `;

    glow.style.cssText = `
      position: fixed;
      width: 40px;
      height: 40px;
      background: rgba(45,125,210,0.12);
      border: 1px solid rgba(45,125,210,0.3);
      border-radius: 50%;
      pointer-events: none;
      z-index: 99998;
      transform: translate(-50%, -50%);
      transition: width .3s ease, height .3s ease, background .3s ease,
                  border-color .3s ease, opacity .3s ease;
      will-change: transform;
      left: -100px; top: -100px;
    `;
  }

  applyStyles();

  /* ============================================================
     Cacher le curseur natif sur tout le document
     ============================================================ */
  document.documentElement.style.cursor = 'none';

  const styleTag = document.createElement('style');
  styleTag.textContent = `
    *, *::before, *::after { cursor: none !important; }
  `;
  document.head.appendChild(styleTag);

  /* ============================================================
     Boucle d'animation (RAF)
     ============================================================ */
  function animateLoop () {
    /* Interpolation du halo vers la souris */
    glowX += (mouseX - glowX) * GLOW_LERP;
    glowY += (mouseY - glowY) * GLOW_LERP;

    /* Positionner le point exactement sur la souris */
    dot.style.left  = mouseX + 'px';
    dot.style.top   = mouseY + 'px';

    /* Positionner le halo avec le lissage */
    glow.style.left = glowX + 'px';
    glow.style.top  = glowY + 'px';

    rafId = requestAnimationFrame(animateLoop);
  }

  /* ============================================================
     États visuels du curseur
     ============================================================ */

  /* État normal */
  function setNormal () {
    dot.style.width  = '8px';
    dot.style.height = '8px';
    dot.style.background = '#2D7DD2';
    dot.style.borderRadius = '50%';

    glow.style.width  = '40px';
    glow.style.height = '40px';
    glow.style.background = 'rgba(45,125,210,0.12)';
    glow.style.borderColor = 'rgba(45,125,210,0.3)';
    glow.style.borderRadius = '50%';
  }

  /* État hover (sur un élément interactif) */
  function setHover () {
    dot.style.width  = '12px';
    dot.style.height = '12px';
    dot.style.background = '#7AB8F5';

    glow.style.width  = '56px';
    glow.style.height = '56px';
    glow.style.background = 'rgba(45,125,210,0.08)';
    glow.style.borderColor = 'rgba(45,125,210,0.5)';
  }

  /* État clic */
  function setClick () {
    dot.style.width  = '6px';
    dot.style.height = '6px';
    dot.style.background = '#4A9AE8';

    glow.style.width  = '32px';
    glow.style.height = '32px';
    glow.style.background = 'rgba(45,125,210,0.25)';
  }

  /* État sur input texte */
  function setTextInput () {
    dot.style.width  = '2px';
    dot.style.height = '20px';
    dot.style.background = '#2D7DD2';
    dot.style.borderRadius = '1px';

    glow.style.width  = '30px';
    glow.style.height = '36px';
    glow.style.background = 'rgba(45,125,210,0.06)';
    glow.style.borderColor = 'rgba(45,125,210,0.2)';
    glow.style.borderRadius = '6px';
  }

  /* ============================================================
     Suivi de la souris
     ============================================================ */
  document.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;

    /* Apparition au premier mouvement */
    if (!isVisible) {
      isVisible = true;
      dot.style.opacity  = '1';
      glow.style.opacity = '1';
      if (!rafId) animateLoop();
    }

    /* Particule légère au mouvement (1 sur 8 événements) */
    if (Math.random() < 0.125 && isHovering) {
      spawnParticle(e.clientX, e.clientY);
    }
  }, { passive: true });

  /* Masquer quand la souris sort de la fenêtre */
  document.addEventListener('mouseleave', function () {
    dot.style.opacity  = '0';
    glow.style.opacity = '0';
    isVisible = false;
  });

  document.addEventListener('mouseenter', function () {
    dot.style.opacity  = '1';
    glow.style.opacity = '1';
    isVisible = true;
  });

  /* ============================================================
     Détection des éléments interactifs
     ============================================================ */
  document.addEventListener('mouseover', function (e) {
    const target = e.target.closest(INTERACTIVE);
    if (!target) return;

    isHovering = true;

    /* Différencier les inputs texte */
    const tag = target.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea') {
      const type = target.getAttribute('type') || 'text';
      if (['text','email','password','search','url','tel','number'].includes(type) || tag === 'textarea') {
        setTextInput();
        return;
      }
    }

    setHover();
  }, { passive: true });

  document.addEventListener('mouseout', function (e) {
    const target = e.target.closest(INTERACTIVE);
    if (!target) return;

    isHovering = false;
    if (!isClicking) setNormal();
  }, { passive: true });

  /* ============================================================
     Effet de clic
     ============================================================ */
  document.addEventListener('mousedown', function (e) {
    isClicking = true;
    setClick();

    /* Particules de clic */
    for (let i = 0; i < 6; i++) {
      setTimeout(() => spawnParticle(e.clientX, e.clientY, true), i * 30);
    }
  });

  document.addEventListener('mouseup', function () {
    isClicking = false;
    if (isHovering) setHover();
    else setNormal();
  });

  /* ============================================================
     Système de particules
     ============================================================ */
  let particleCount = 0;

  function spawnParticle (x, y, burst = false) {
    if (particleCount >= PARTICLE_MAX) return;

    particleCount++;

    const p = document.createElement('div');

    /* Taille et angle aléatoires */
    const size    = burst ? (Math.random() * 5 + 3) : (Math.random() * 3 + 1);
    const angle   = Math.random() * Math.PI * 2;
    const speed   = burst ? (Math.random() * 60 + 30) : (Math.random() * 30 + 10);
    const dx      = Math.cos(angle) * speed;
    const dy      = Math.sin(angle) * speed;
    const opacity = burst ? 0.9 : (Math.random() * 0.5 + 0.2);
    const life    = burst ? 600 : 400;

    /* Couleurs variées de la palette bleue */
    const colors  = ['#2D7DD2', '#4A9AE8', '#7AB8F5', '#B8D9F8', '#EDF4FF'];
    const color   = colors[Math.floor(Math.random() * colors.length)];

    p.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border-radius: 50%;
      pointer-events: none;
      opacity: ${opacity};
      transform: translate(-50%, -50%);
      transition: transform ${life}ms ease-out, opacity ${life}ms ease-out;
      will-change: transform, opacity;
    `;

    particleContainer.appendChild(p);

    /* Déclencher l'animation dans le prochain frame */
    requestAnimationFrame(() => {
      p.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      p.style.opacity   = '0';
    });

    /* Nettoyer après la fin de l'animation */
    setTimeout(() => {
      if (p.parentNode) p.parentNode.removeChild(p);
      particleCount--;
    }, life + 50);
  }

  /* ============================================================
     Accessibilité : désactiver si préférence reduced-motion
     ============================================================ */
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function handleReducedMotion (mq) {
    if (mq.matches) {
      /* Rétablir le curseur natif */
      document.documentElement.style.cursor = '';
      styleTag.textContent = '';
      dot.style.display  = 'none';
      glow.style.display = 'none';
      particleContainer.style.display = 'none';
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }
  }

  reducedMotion.addEventListener('change', handleReducedMotion);
  handleReducedMotion(reducedMotion);

  /* ============================================================
     Démarrage de la boucle
     ============================================================ */
  if (!reducedMotion.matches) {
    animateLoop();
  }

})();
