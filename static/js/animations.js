/* ============================================================
   STAGEOPPORT — animations.js
   Animations au scroll, compteurs, effets visuels
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     1. ANIMATIONS AU SCROLL — Intersection Observer
     ============================================================ */
  function initScrollAnimations () {
    const elements = document.querySelectorAll('.animate-on-scroll');
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            /* Une fois visible, ne plus observer */
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,       /* Déclencher quand 12% de l'élément est visible */
        rootMargin: '0px 0px -40px 0px'  /* Déclencher un peu avant le bas */
      }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ============================================================
     2. COMPTEURS ANIMÉS — Stats de la page d'accueil
     ============================================================ */
  function initCounters () {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (el) {
      observer.observe(el);
    });
  }

  function animateCounter (el) {
    const target   = parseInt(el.getAttribute('data-count'), 10);
    const duration = 2000; /* ms */
    const steps    = 60;
    const stepTime = duration / steps;
    let current    = 0;
    let step       = 0;

    const timer = setInterval(function () {
      step++;
      /* Ease-out cubique */
      const progress = 1 - Math.pow(1 - step / steps, 3);
      current = Math.round(target * progress);
      el.textContent = formatNumber(current);

      if (step >= steps) {
        clearInterval(timer);
        el.textContent = formatNumber(target);
      }
    }, stepTime);
  }

  function formatNumber (n) {
    if (n >= 1000) {
      return n.toLocaleString('fr-FR');
    }
    return n.toString();
  }

  /* ============================================================
     3. NAVBAR — Effet de scroll
     ============================================================ */
  function initNavbarScroll () {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    let lastY = 0;
    let ticking = false;

    window.addEventListener('scroll', function () {
      lastY = window.scrollY;
      if (!ticking) {
        requestAnimationFrame(function () {
          if (lastY > 50) {
            navbar.classList.add('scrolled');
          } else {
            navbar.classList.remove('scrolled');
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ============================================================
     4. PARALLAX LÉGER — Hero blobs
     ============================================================ */
  function initParallax () {
    const blobs = document.querySelectorAll('.hero .blob');
    if (!blobs.length) return;

    let ticking = false;

    window.addEventListener('scroll', function () {
      if (!ticking) {
        requestAnimationFrame(function () {
          const scrollY = window.scrollY;
          blobs.forEach(function (blob, i) {
            const speed = 0.08 + i * 0.03;
            blob.style.transform = `translateY(${scrollY * speed}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ============================================================
     5. LOGOS MARQUEE — Pause au hover (déjà géré en CSS)
     Vitesse dynamique selon viewport
     ============================================================ */
  function initMarquee () {
    const track = document.querySelector('.logos-track__inner');
    if (!track) return;

    /* Ajuster la vitesse selon le contenu */
    const totalWidth = track.scrollWidth;
    const duration   = totalWidth / 60; /* px/s */
    track.style.animationDuration = duration + 's';
  }

  /* ============================================================
     6. HERO SCROLL INDICATOR
     ============================================================ */
  function initScrollIndicator () {
    const indicator = document.querySelector('.hero__scroll');
    if (!indicator) return;

    window.addEventListener('scroll', function () {
      if (window.scrollY > 100) {
        indicator.style.opacity = '0';
        indicator.style.pointerEvents = 'none';
      } else {
        indicator.style.opacity = '1';
        indicator.style.pointerEvents = 'auto';
      }
    }, { passive: true });
  }

  /* ============================================================
     7. COMPLETION BAR — Animation à l'entrée
     ============================================================ */
  function initCompletionBars () {
    const bars = document.querySelectorAll('.completion-bar__fill');
    if (!bars.length) return;

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const bar = entry.target;
            const parent = bar.closest('[role="progressbar"]');
            const value  = parent
              ? parent.getAttribute('aria-valuenow')
              : bar.style.width;

            /* Réinitialiser puis animer */
            bar.style.width = '0%';
            setTimeout(function () {
              bar.style.width = (value || '0') + (value && value.includes('%') ? '' : '%');
            }, 200);

            observer.unobserve(bar);
          }
        });
      },
      { threshold: 0.3 }
    );

    bars.forEach(function (bar) { observer.observe(bar); });
  }

  /* ============================================================
     8. PASSWORD STRENGTH METER
     ============================================================ */
  function initPasswordStrength () {
    const passwordInput = document.getElementById('id_password1');
    const strengthFill  = document.getElementById('strengthFill');
    const strengthLabel = document.getElementById('strengthLabel');

    if (!passwordInput || !strengthFill || !strengthLabel) return;

    passwordInput.addEventListener('input', function () {
      const score  = getPasswordScore(this.value);
      const levels = [
        { width: '0%',   color: '#E5E7EB', label: 'Saisissez un mot de passe' },
        { width: '25%',  color: '#EF4444', label: 'Très faible' },
        { width: '50%',  color: '#F59E0B', label: 'Faible' },
        { width: '75%',  color: '#3B82F6', label: 'Moyen' },
        { width: '100%', color: '#22C55E', label: 'Fort ✓' },
      ];

      const level = levels[score];
      strengthFill.style.width      = level.width;
      strengthFill.style.background = level.color;
      strengthLabel.textContent     = level.label;
      strengthLabel.style.color     = score >= 3 ? '#22C55E' : score === 2 ? '#F59E0B' : '#EF4444';
    });
  }

  function getPasswordScore (pwd) {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8)                 score++;
    if (/[A-Z]/.test(pwd))              score++;
    if (/[0-9]/.test(pwd))              score++;
    if (/[^A-Za-z0-9]/.test(pwd))       score++;
    return Math.min(score, 4);
  }

  /* ============================================================
     9. ACTIVE OFFER TAB — Scroll spy
     ============================================================ */
  function initOfferTabsSpy () {
    const tabs     = document.querySelectorAll('.offer-tab[href^="#"]');
    const sections = document.querySelectorAll('.offer-section[id]');

    if (!tabs.length || !sections.length) return;

    /* Clic sur un onglet → scroll fluide */
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (!target) return;

        const offset = 100; /* Compenser la navbar */
        const top    = target.getBoundingClientRect().top + window.scrollY - offset;

        window.scrollTo({ top, behavior: 'smooth' });
      });
    });

    /* Scroll spy */
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const id  = entry.target.getAttribute('id');
          const tab = document.querySelector(`.offer-tab[href="#${id}"]`);
          if (!tab) return;

          tabs.forEach(t => t.classList.remove('offer-tab--active'));
          tab.classList.add('offer-tab--active');
        });
      },
      {
        rootMargin: '-30% 0px -60% 0px',
        threshold: 0
      }
    );

    sections.forEach(s => observer.observe(s));
  }

  /* ============================================================
     10. FILE UPLOAD — Drag & Drop visuel
     ============================================================ */
  function initFileUpload () {
    const uploadAreas = document.querySelectorAll('.file-upload');

    uploadAreas.forEach(function (area) {
      const label = area.querySelector('.file-upload__label');
      const input = area.querySelector('.file-upload__input');
      const text  = area.querySelector('.file-upload__text');

      if (!label || !input) return;

      /* Drag events */
      ['dragenter', 'dragover'].forEach(function (evt) {
        label.addEventListener(evt, function (e) {
          e.preventDefault();
          label.classList.add('drag-over');
        });
      });

      ['dragleave', 'drop'].forEach(function (evt) {
        label.addEventListener(evt, function (e) {
          e.preventDefault();
          label.classList.remove('drag-over');
        });
      });

      /* Drop */
      label.addEventListener('drop', function (e) {
        const files = e.dataTransfer?.files;
        if (files && files.length) {
          input.files = files;
          updateFileLabel(text, files[0]);
        }
      });

      /* Sélection normale */
      input.addEventListener('change', function () {
        if (this.files && this.files.length) {
          updateFileLabel(text, this.files[0]);
        }
      });
    });
  }

  function updateFileLabel (textEl, file) {
    if (!textEl || !file) return;
    const size = (file.size / 1024 / 1024).toFixed(2);
    textEl.innerHTML = `<strong>${file.name}</strong> (${size} Mo) — Prêt à envoyer`;
  }

  /* ============================================================
     11. SHARE BUTTONS
     ============================================================ */
  function initShareButtons () {
    const shareButtons = document.querySelectorAll('.share-btn');

    shareButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const platform = this.dataset.platform;
        const url      = encodeURIComponent(window.location.href);
        const title    = encodeURIComponent(document.title);

        let shareUrl = '';

        switch (platform) {
          case 'linkedin':
            shareUrl = `https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=${title}`;
            break;
          case 'twitter':
            shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
            break;
          case 'copy':
            navigator.clipboard.writeText(window.location.href).then(function () {
              showToast('Lien copié dans le presse-papiers !', 'success');
            }).catch(function () {
              /* Fallback */
              const ta = document.createElement('textarea');
              ta.value = window.location.href;
              document.body.appendChild(ta);
              ta.select();
              document.execCommand('copy');
              document.body.removeChild(ta);
              showToast('Lien copié !', 'success');
            });
            return;
        }

        if (shareUrl) {
          window.open(shareUrl, '_blank', 'width=600,height=450,noopener,noreferrer');
        }
      });
    });
  }

  /* ============================================================
     12. MARK ALL NOTIFICATIONS READ
     ============================================================ */
  function initNotifications () {
    const markAllBtn = document.getElementById('markAllReadBtn');
    if (!markAllBtn) return;

    markAllBtn.addEventListener('click', function () {
      const unread = document.querySelectorAll('.notif-item--unread');
      unread.forEach(function (item) {
        item.classList.remove('notif-item--unread');
        item.querySelector('.notif-dot')?.style.setProperty('background', 'var(--gray-200)');
      });

      /* Mettre à jour via fetch si Django est connecté */
      fetch('/dashboard/notifications/mark-read/', {
        method: 'POST',
        headers: {
          'X-CSRFToken': getCsrfToken(),
          'Content-Type': 'application/json',
        },
      }).catch(() => { /* Silencieux si pas de backend */ });

      showToast('Toutes les notifications marquées comme lues.', 'success');
    });
  }

  /* ============================================================
     13. ROLE SELECTOR — Inscription
     ============================================================ */
  function initRoleSelector () {
    const radios     = document.querySelectorAll('.role-radio');
    const hiddenRole = document.getElementById('hiddenRole');

    if (!radios.length) return;

    radios.forEach(function (radio) {
      radio.addEventListener('change', function () {
        if (hiddenRole) hiddenRole.value = this.value;
      });
    });
  }

  /* ============================================================
     14. TEXTAREA CHARACTER COUNTER
     ============================================================ */
  function initTextareaCounters () {
    const textareas = document.querySelectorAll('textarea[maxlength]');

    textareas.forEach(function (ta) {
      const counterId = ta.id + '_count' in document
        ? ta.id + '_count'
        : 'charCount';
      const counter   = document.getElementById(counterId)
                     || document.getElementById('charCount');
      if (!counter) return;

      ta.addEventListener('input', function () {
        const len = this.value.length;
        const max = parseInt(this.getAttribute('maxlength'), 10);
        counter.textContent = len;

        /* Avertissement si proche de la limite */
        if (len > max * 0.9) {
          counter.style.color = '#EF4444';
        } else if (len > max * 0.75) {
          counter.style.color = '#F59E0B';
        } else {
          counter.style.color = '';
        }
      });
    });
  }

  /* ============================================================
     15. SMOOTH ANCHOR SCROLL
     ============================================================ */
  function initSmoothScroll () {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        const href   = this.getAttribute('href');
        if (href === '#') return;
        const target = document.querySelector(href);
        if (!target) return;

        e.preventDefault();
        const offset = 88;
        const top    = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      });
    });
  }

  /* ============================================================
     16. UTILITAIRES
     ============================================================ */

  /* Récupérer le token CSRF Django */
  function getCsrfToken () {
    const meta = document.querySelector('[name=csrfmiddlewaretoken]');
    if (meta) return meta.value;
    const cookie = document.cookie.split(';').find(c => c.trim().startsWith('csrftoken='));
    return cookie ? cookie.trim().split('=')[1] : '';
  }

  /* Exposer showToast globalement (utilisé par main.js aussi) */
  window.showToast = function showToast (message, type = 'info', duration = 4000) {
    let container = document.getElementById('toastContainer');

    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }

    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    const toast  = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
      <span class="toast__icon" aria-hidden="true">${icons[type] || icons.info}</span>
      <p class="toast__message">${message}</p>
      <button class="toast__close" aria-label="Fermer">✕</button>
    `;

    container.appendChild(toast);

    /* Fermeture manuelle */
    toast.querySelector('.toast__close').addEventListener('click', function () {
      dismissToast(toast);
    });

    /* Auto-fermeture */
    const timer = setTimeout(function () { dismissToast(toast); }, duration);

    /* Pause au hover */
    toast.addEventListener('mouseenter', () => clearTimeout(timer));
    toast.addEventListener('mouseleave', () => {
      setTimeout(() => dismissToast(toast), 1500);
    });
  };

  function dismissToast (toast) {
    if (!toast.parentNode) return;
    toast.classList.add('removing');
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 350);
  }

  /* ============================================================
     17. INITIALISATION
     ============================================================ */
  function init () {
    initScrollAnimations();
    initCounters();
    initNavbarScroll();
    initParallax();
    initMarquee();
    initScrollIndicator();
    initCompletionBars();
    initPasswordStrength();
    initOfferTabsSpy();
    initFileUpload();
    initShareButtons();
    initNotifications();
    initRoleSelector();
    initTextareaCounters();
    initSmoothScroll();
  }

  /* Lancer après le chargement du DOM */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
