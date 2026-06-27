/* ============================================================
   STAGEOPPORT — main.js
   Interactions principales : menu mobile, user menu, favoris,
   filtres, recherche dynamique, validation formulaires, toasts
   ============================================================ */

(function () {
  'use strict';

  /* ============================================================
     1. MENU MOBILE — Hamburger
     ============================================================ */
  function initMobileMenu () {
    const hamburger  = document.getElementById('hamburgerBtn');
    const mobileMenu = document.getElementById('mobileMenu');

    if (!hamburger || !mobileMenu) return;

    hamburger.addEventListener('click', function () {
      const isOpen = mobileMenu.classList.toggle('open');
      hamburger.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', isOpen.toString());
      mobileMenu.setAttribute('aria-hidden', (!isOpen).toString());

      /* Bloquer le scroll du body quand le menu est ouvert */
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    /* Fermer si on clique sur un lien mobile */
    mobileMenu.querySelectorAll('.mobile-nav-link, .btn').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      });
    });

    /* Fermer si on clique en dehors */
    document.addEventListener('click', function (e) {
      if (!mobileMenu.contains(e.target) && !hamburger.contains(e.target)) {
        if (mobileMenu.classList.contains('open')) {
          mobileMenu.classList.remove('open');
          hamburger.classList.remove('open');
          hamburger.setAttribute('aria-expanded', 'false');
          mobileMenu.setAttribute('aria-hidden', 'true');
          document.body.style.overflow = '';
        }
      }
    });

    /* Fermer avec la touche Escape */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
        mobileMenu.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        hamburger.focus();
      }
    });
  }

  /* ============================================================
     2. USER MENU DROPDOWN — Desktop
     ============================================================ */
  function initUserMenu () {
    const userMenu    = document.getElementById('userMenu');
    const userMenuBtn = document.getElementById('userMenuBtn');

    if (!userMenu || !userMenuBtn) return;

    userMenuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      const isOpen = userMenu.classList.toggle('open');
      userMenuBtn.setAttribute('aria-expanded', isOpen.toString());
  });

    /* Fermer si clic en dehors */
    document.addEventListener('click', function (e) {
      if (!userMenu.contains(e.target) && !userMenuBtn.contains(e.target)) {
          userMenu.classList.remove('open');
          userMenuBtn.setAttribute('aria-expanded', 'false');
      }
  });

    /* Fermer avec Escape */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        userMenu.classList.remove('open');
        userMenuBtn.setAttribute('aria-expanded', 'false');
        userMenuBtn.focus();
      }
    });

    /* Navigation clavier dans le dropdown */
    const items = userMenu.querySelectorAll('.dropdown-item');
    items.forEach(function (item, i) {
      item.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          items[(i + 1) % items.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          items[(i - 1 + items.length) % items.length].focus();
        }
      });
    });
  }

  /* ============================================================
     3. SYSTÈME DE FAVORIS — Boutons cœur
     ============================================================ */
  function initFavorites () {
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('.btn-favorite, .btn-favorite-lg');
      if (!btn) return;

      e.preventDefault();
      const offerId = btn.dataset.offerId;
      if (!offerId) return;

      toggleFavorite(btn, offerId);
    });
  }

  function toggleFavorite (btn, offerId) {
    const isActive = btn.classList.contains('btn-favorite--active')
                  || btn.classList.contains('btn-favorite-lg--active');

    const activeClass = btn.classList.contains('btn-favorite-lg')
      ? 'btn-favorite-lg--active'
      : 'btn-favorite--active';

    /* Optimistic UI — mettre à jour immédiatement */
    btn.classList.toggle(activeClass, !isActive);

    const msg = isActive
      ? 'Offre retirée des favoris.'
      : 'Offre sauvegardée dans vos favoris !';

    btn.setAttribute('aria-label',
      isActive ? 'Ajouter aux favoris' : 'Retirer des favoris'
    );

    /* Animation de rebond */
    btn.style.transform = 'scale(1.3)';
    setTimeout(() => { btn.style.transform = ''; }, 200);

    /* Afficher un toast */
    if (typeof window.showToast === 'function') {
      window.showToast(msg, isActive ? 'info' : 'success');
    }

    /* Requête API Django */
    fetch(`/offers/${offerId}/favorite/`, {
      method: 'POST',
      headers: {
        'X-CSRFToken': getCsrfToken(),
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    })
    .then(function (res) {
      if (!res.ok) throw new Error('Network error');
      return res.json();
    })
    .then(function (data) {
      /* Synchroniser avec la réponse serveur */
      btn.classList.toggle(activeClass, data.is_favorite);
    })
    .catch(function () {
      /* Rollback si erreur */
      btn.classList.toggle(activeClass, isActive);
      if (typeof window.showToast === 'function') {
        window.showToast('Vous devez être connecté(e) pour sauvegarder des offres.', 'warning');
      }
    });
  }

  /* ============================================================
     4. RECHERCHE DYNAMIQUE — Suggestions auto-complétion
     ============================================================ */
  function initSearchAutocomplete () {
    const searchInput = document.querySelector('.search-bar__input[name="q"]');
    if (!searchInput) return;

    let debounceTimer = null;
    let dropdown      = null;

    searchInput.addEventListener('input', function () {
      const query = this.value.trim();

      clearTimeout(debounceTimer);
      removeDropdown();

      if (query.length < 2) return;

      debounceTimer = setTimeout(function () {
        fetchSuggestions(query, searchInput);
      }, 300);
    });

    /* Fermer le dropdown si clic en dehors */
    document.addEventListener('click', function (e) {
      if (!searchInput.contains(e.target) && (!dropdown || !dropdown.contains(e.target))) {
        removeDropdown();
      }
    });

    function fetchSuggestions (query, input) {
      fetch(`/offers/search/?q=${encodeURIComponent(query)}&format=json`, {
        headers: { 'X-Requested-With': 'XMLHttpRequest' }
      })
      .then(res => res.ok ? res.json() : null)
      .then(function (data) {
        if (!data || !data.suggestions) {
          showLocalSuggestions(query, input);
          return;
        }
        renderDropdown(data.suggestions, input);
      })
      .catch(function () {
        showLocalSuggestions(query, input);
      });
    }

    /* Suggestions locales (fallback sans backend) */
    function showLocalSuggestions (query, input) {
      const local = [
        'Développeur Web', 'Développeur Mobile', 'Data Analyst',
        'Marketing Digital', 'Finance Analyste', 'Chef de Projet',
        'Designer UI/UX', 'Stage Informatique', 'Bourse UNESCO',
        'Volontariat ONG', 'Emploi Banque', 'Formation Leadership',
      ].filter(s => s.toLowerCase().includes(query.toLowerCase()));

      if (local.length) renderDropdown(local.slice(0, 5), input);
    }

    function renderDropdown (suggestions, input) {
      removeDropdown();
      if (!suggestions.length) return;

      dropdown = document.createElement('div');
      dropdown.className = 'search-dropdown';
      dropdown.setAttribute('role', 'listbox');
      dropdown.setAttribute('aria-label', 'Suggestions de recherche');

      Object.assign(dropdown.style, {
        position:       'absolute',
        top:            '100%',
        left:           '0',
        right:          '0',
        background:     '#FFFFFF',
        border:         '1.5px solid #DDE4EE',
        borderRadius:   '12px',
        marginTop:      '4px',
        boxShadow:      '0 10px 40px rgba(10,22,40,0.15)',
        zIndex:         '1001',
        overflow:       'hidden',
        listStyle:      'none',
        padding:        '6px',
      });

      suggestions.forEach(function (sug) {
        const item = document.createElement('div');
        item.className = 'search-dropdown__item';
        item.setAttribute('role', 'option');
        item.textContent = sug;

        Object.assign(item.style, {
          padding:      '10px 16px',
          fontSize:     '0.875rem',
          color:        '#243547',
          cursor:       'pointer',
          borderRadius: '8px',
          transition:   'background 0.15s ease',
        });

        item.addEventListener('mouseenter', () => { item.style.background = '#EDF4FF'; });
        item.addEventListener('mouseleave', () => { item.style.background = ''; });

        item.addEventListener('click', function () {
          input.value = sug;
          removeDropdown();
          input.closest('form')?.submit();
        });

        dropdown.appendChild(item);
      });

      /* Placer le dropdown par rapport à la search bar */
      const parent = input.closest('.search-bar') || input.parentElement;
      parent.style.position = 'relative';
      parent.appendChild(dropdown);
    }

    function removeDropdown () {
      if (dropdown && dropdown.parentNode) {
        dropdown.parentNode.removeChild(dropdown);
        dropdown = null;
      }
    }
  }

  /* ============================================================
     5. FILTRES DE LA PAGE OFFRES — Vue grille/liste
     ============================================================ */
  function initViewToggle () {
    const gridBtn  = document.getElementById('gridViewBtn');
    const listBtn  = document.getElementById('listViewBtn');
    const grid     = document.getElementById('offersGrid');

    if (!gridBtn || !listBtn || !grid) return;

    /* Restaurer la préférence sauvegardée */
    const saved = localStorage.getItem('stageopport_view') || 'grid';
    applyView(saved);

    gridBtn.addEventListener('click', function () {
      applyView('grid');
      localStorage.setItem('stageopport_view', 'grid');
    });

    listBtn.addEventListener('click', function () {
      applyView('list');
      localStorage.setItem('stageopport_view', 'list');
    });

    function applyView (view) {
      if (view === 'list') {
        grid.classList.add('offers-grid--list');
        grid.classList.remove('offers-grid--page');
        listBtn.classList.add('view-toggle__btn--active');
        listBtn.setAttribute('aria-pressed', 'true');
        gridBtn.classList.remove('view-toggle__btn--active');
        gridBtn.setAttribute('aria-pressed', 'false');
      } else {
        grid.classList.remove('offers-grid--list');
        grid.classList.add('offers-grid--page');
        gridBtn.classList.add('view-toggle__btn--active');
        gridBtn.setAttribute('aria-pressed', 'true');
        listBtn.classList.remove('view-toggle__btn--active');
        listBtn.setAttribute('aria-pressed', 'false');
      }
    }
  }

  /* ============================================================
     6. FILTRES MOBILE — Sidebar repliable
     ============================================================ */
  function initMobileFilters () {
    const sidebarCards = document.querySelectorAll('.offers-sidebar .sidebar-card');

    sidebarCards.forEach(function (card) {
      const header = card.querySelector('.sidebar-card__header');
      const form   = card.querySelector('.filters-form');

      if (!header || !form) return;

      /* Sur mobile (< 768px), rendre collapsible */
      if (window.innerWidth < 768) {
        card.addEventListener('click', function (e) {
          if (!header.contains(e.target)) return;
          card.classList.toggle('open');
          form.classList.toggle('open');
        });
      }
    });
  }

  /* ============================================================
     7. TOGGLE MOT DE PASSE — Afficher/Masquer
     ============================================================ */
  function initPasswordToggle () {
    document.querySelectorAll('.toggle-password').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const input   = this.closest('.input-wrapper').querySelector('input');
        const showIcon = this.querySelector('.eye-icon--show');
        const hideIcon = this.querySelector('.eye-icon--hide');

        if (!input) return;

        if (input.type === 'password') {
          input.type = 'text';
          if (showIcon) showIcon.style.display = 'none';
          if (hideIcon) hideIcon.style.display = 'block';
          btn.setAttribute('aria-label', 'Masquer le mot de passe');
        } else {
          input.type = 'password';
          if (showIcon) showIcon.style.display = 'block';
          if (hideIcon) hideIcon.style.display = 'none';
          btn.setAttribute('aria-label', 'Afficher le mot de passe');
        }
      });
    });
  }

  /* ============================================================
     8. VALIDATION FORMULAIRE — Connexion & Inscription
     ============================================================ */
  function initFormValidation () {
    const forms = document.querySelectorAll('.auth-form, .apply-form');

    forms.forEach(function (form) {
      form.addEventListener('submit', function (e) {
        let isValid = true;

        /* Valider chaque champ requis */
        form.querySelectorAll('[required]').forEach(function (field) {
          clearFieldError(field);

          if (!field.value.trim()) {
            showFieldError(field, 'Ce champ est obligatoire.');
            isValid = false;
          } else if (field.type === 'email' && !isValidEmail(field.value)) {
            showFieldError(field, 'Veuillez saisir une adresse e-mail valide.');
            isValid = false;
          } else if (field.type === 'password' && field.id === 'id_password1' && field.value.length < 8) {
            showFieldError(field, 'Le mot de passe doit contenir au moins 8 caractères.');
            isValid = false;
          }
        });

        /* Vérifier que les mots de passe correspondent */
        const pwd1 = form.querySelector('#id_password1');
        const pwd2 = form.querySelector('#id_password2, [name="password2"]');

        if (pwd1 && pwd2 && pwd1.value !== pwd2.value) {
          showFieldError(pwd2, 'Les mots de passe ne correspondent pas.');
          isValid = false;
        }

        /* Vérifier l'acceptation des CGU */
        const terms = form.querySelector('[name="terms"]');
        if (terms && !terms.checked) {
          if (typeof window.showToast === 'function') {
            window.showToast('Vous devez accepter les conditions d\'utilisation.', 'warning');
          }
          isValid = false;
        }

        if (!isValid) {
          e.preventDefault();
          /* Scroll vers la première erreur */
          const firstError = form.querySelector('.form-group--error');
          if (firstError) {
            firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });

      /* Validation en temps réel sur blur */
      form.querySelectorAll('input, textarea').forEach(function (field) {
        field.addEventListener('blur', function () {
          clearFieldError(this);

          if (this.required && !this.value.trim()) {
            showFieldError(this, 'Ce champ est obligatoire.');
          } else if (this.type === 'email' && this.value && !isValidEmail(this.value)) {
            showFieldError(this, 'Adresse e-mail invalide.');
          }
        });

        /* Effacer l'erreur quand l'utilisateur tape */
        field.addEventListener('input', function () {
          if (this.closest('.form-group--error')) {
            clearFieldError(this);
          }
        });
      });
    });
  }

  function showFieldError (field, message) {
    const group = field.closest('.form-group');
    if (!group) return;

    group.classList.add('form-group--error');
    field.setAttribute('aria-invalid', 'true');

    let errorEl = group.querySelector('.form-error');
    if (!errorEl) {
      errorEl = document.createElement('p');
      errorEl.className = 'form-error';
      errorEl.setAttribute('role', 'alert');
      group.appendChild(errorEl);
    }
    errorEl.textContent = message;
  }

  function clearFieldError (field) {
    const group = field.closest('.form-group');
    if (!group) return;

    group.classList.remove('form-group--error');
    field.setAttribute('aria-invalid', 'false');

    const errorEl = group.querySelector('.form-error');
    if (errorEl) errorEl.remove();
  }

  function isValidEmail (email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /* ============================================================
     9. TOASTS — Fermeture des toasts Django existants
     ============================================================ */
  function initExistingToasts () {
    const toasts = document.querySelectorAll('.toast');

    toasts.forEach(function (toast) {
      /* Auto-fermeture après 5s */
      const timer = setTimeout(function () { dismissToast(toast); }, 5000);

      /* Bouton de fermeture */
      const closeBtn = toast.querySelector('.toast__close');
      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          clearTimeout(timer);
          dismissToast(toast);
        });
      }
    });
  }

  function dismissToast (toast) {
    if (!toast.parentNode) return;
    toast.style.animation = 'slideOutRight 0.3s ease forwards';
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 350);
  }

  /* ============================================================
     10. ALERT — Créer une alerte (page détail offre)
     ============================================================ */
  function initCreateAlert () {
    const alertBtn = document.getElementById('createAlertBtn');
    if (!alertBtn) return;

    alertBtn.addEventListener('click', function () {
      fetch('/dashboard/alerts/create/', {
        method: 'POST',
        headers: {
          'X-CSRFToken': getCsrfToken(),
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          keyword: document.title,
          page_url: window.location.href,
        }),
      })
      .then(res => res.ok ? res.json() : null)
      .then(function (data) {
        if (data && data.success) {
          alertBtn.textContent = '✓ Alerte créée !';
          alertBtn.disabled    = true;
          alertBtn.style.opacity = '0.7';
          if (typeof window.showToast === 'function') {
            window.showToast('Alerte créée ! Vous serez notifié(e) des nouvelles offres similaires.', 'success');
          }
        }
      })
      .catch(function () {
        if (typeof window.showToast === 'function') {
          window.showToast('Une erreur est survenue. Veuillez réessayer.', 'error');
        }
      });
    });
  }

  /* ============================================================
     11. AVATAR UPLOAD — Prévisualisation
     ============================================================ */
  function initAvatarUpload () {
    const avatarInput = document.getElementById('avatarUpload');
    const avatarEl    = document.querySelector('.profile-avatar');

    if (!avatarInput || !avatarEl) return;

    avatarInput.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        if (typeof window.showToast === 'function') {
          window.showToast('Veuillez sélectionner une image valide.', 'error');
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = function (e) {
        /* Afficher la prévisualisation */
        let img = avatarEl.querySelector('img');
        if (!img) {
          img = document.createElement('img');
          img.style.cssText = 'width:100%;height:100%;object-fit:cover;';
          avatarEl.innerHTML = '';
          avatarEl.appendChild(img);
        }
        img.src = e.target.result;
        img.alt = 'Photo de profil';
      };
      reader.readAsDataURL(file);

      /* Upload automatique */
      const formData = new FormData();
      formData.append('avatar', file);
      formData.append('csrfmiddlewaretoken', getCsrfToken());

      fetch('/accounts/upload-avatar/', {
        method: 'POST',
        body: formData,
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      })
      .then(res => res.ok ? res.json() : null)
      .then(function (data) {
        if (data && data.success) {
          if (typeof window.showToast === 'function') {
            window.showToast('Photo de profil mise à jour !', 'success');
          }
        }
      })
      .catch(function () {
        if (typeof window.showToast === 'function') {
          window.showToast('Erreur lors de l\'upload. Réessayez.', 'error');
        }
      });
    });
  }

  /* ============================================================
     12. SIDEBAR MOBILE — Filtres collapsibles
     ============================================================ */
  function initSidebarToggle () {
    if (window.innerWidth >= 768) return;

    const cards = document.querySelectorAll('.offers-sidebar .sidebar-card');
    cards.forEach(function (card) {
      const header = card.querySelector('.sidebar-card__header');
      if (!header) return;

      header.style.cursor = 'pointer';
      const form = card.querySelector('.filters-form');
      if (!form) return;

      /* Fermer par défaut sur mobile */
      form.style.display = 'none';

      header.addEventListener('click', function () {
        const isOpen = form.style.display !== 'none';
        form.style.display = isOpen ? 'none' : 'flex';
        card.classList.toggle('open', !isOpen);
      });
    });
  }

  /* ============================================================
     13. BACK TO TOP — Bouton retour en haut
     ============================================================ */
  function initBackToTop () {
    /* Créer le bouton dynamiquement */
    const btn = document.createElement('button');
    btn.id = 'backToTop';
    btn.setAttribute('aria-label', 'Retour en haut de page');
    btn.innerHTML = '↑';
    btn.style.cssText = `
      position: fixed;
      bottom: 2rem;
      right: 2rem;
      width: 44px;
      height: 44px;
      background: #2D7DD2;
      color: white;
      border: none;
      border-radius: 50%;
      font-size: 1.2rem;
      cursor: pointer;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.3s ease, visibility 0.3s ease, transform 0.2s ease;
      box-shadow: 0 4px 16px rgba(45,125,210,0.4);
      z-index: 998;
      display: flex;
      align-items: center;
      justify-content: center;
    `;

    document.body.appendChild(btn);

    /* Afficher après 400px de scroll */
    window.addEventListener('scroll', function () {
      if (window.scrollY > 400) {
        btn.style.opacity     = '1';
        btn.style.visibility  = 'visible';
      } else {
        btn.style.opacity     = '0';
        btn.style.visibility  = 'hidden';
      }
    }, { passive: true });

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    btn.addEventListener('mouseenter', function () {
      this.style.transform = 'translateY(-3px)';
    });

    btn.addEventListener('mouseleave', function () {
      this.style.transform = '';
    });
  }

  /* ============================================================
     14. LAZY LOADING DES IMAGES
     ============================================================ */
  function initLazyImages () {
    const images = document.querySelectorAll('img[data-src]');
    if (!images.length) return;

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
            observer.unobserve(img);
          }
        });
      });

      images.forEach(img => observer.observe(img));
    } else {
      /* Fallback */
      images.forEach(img => { img.src = img.dataset.src; });
    }
  }

  /* ============================================================
     15. UTILITAIRES
     ============================================================ */
  function getCsrfToken () {
    const meta = document.querySelector('[name=csrfmiddlewaretoken]');
    if (meta) return meta.value;
    const cookie = document.cookie.split(';').find(c => c.trim().startsWith('csrftoken='));
    return cookie ? cookie.trim().split('=')[1] : '';
  }

  /* ============================================================
     16. INITIALISATION
     ============================================================ */
  function init () {
    initMobileMenu();
    initUserMenu();
    initFavorites();
    initSearchAutocomplete();
    initViewToggle();
    initMobileFilters();
    initPasswordToggle();
    initFormValidation();
    initExistingToasts();
    initCreateAlert();
    initAvatarUpload();
    initSidebarToggle();
    initBackToTop();
    initLazyImages();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
