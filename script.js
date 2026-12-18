(() => {
  'use strict';

  const WHATSAPP_NUMBER = '5537999976785';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------
     Catálogo: os dados vêm do próprio HTML (data-product / data-price),
     evitando preços duplicados e divergentes entre página e carrinho.
     ------------------------------------------------------------------ */
  const PRODUCTS = {};

  document.querySelectorAll('.basket-section[data-product]').forEach((section) => {
    const id = section.dataset.product;
    const price = Number(section.dataset.price);
    const nameEl = section.querySelector('h2');
    const imgEl = section.querySelector('.image-frame img');

    if (!id || !nameEl || !imgEl || !Number.isFinite(price)) return;

    PRODUCTS[id] = {
      id,
      name: nameEl.textContent.trim(),
      price,
      image: imgEl.getAttribute('src')
    };
  });

  // Estado do carrinho persistido em localStorage
  let cart = loadCart();

  // Elementos do DOM
  const header = document.querySelector('.navbar');
  const mainEl = document.querySelector('main');
  const footerEl = document.querySelector('.site-footer');
  const marqueeEl = document.querySelector('.marquee');
  const progressEl = document.getElementById('scroll-progress');

  const headerCartBtn = document.getElementById('header-cart-btn');
  const floatingCartBtn = document.getElementById('floating-cart-btn');
  const headerCartCount = document.getElementById('header-cart-count');
  const floatingCartCount = document.getElementById('floating-cart-count');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartOverlay = document.getElementById('cart-overlay');
  const cartCloseBtn = document.getElementById('cart-close-btn');
  const cartItemsContainer = document.getElementById('cart-items-container');
  const cartTotalValue = document.getElementById('cart-total-value');
  const cartNotesInput = document.getElementById('cart-notes');
  const checkoutWhatsappBtn = document.getElementById('checkout-whatsapp-btn');
  const toastEl = document.getElementById('toast');

  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');

  let toastTimeout = null;
  let lastFocused = null;
  let lastCartCount = null;
  let bumpTimeout = null;

  /* ------------------------------------------------------------------
     Carrinho
     ------------------------------------------------------------------ */

  function loadCart() {
    try {
      const saved = localStorage.getItem('ana_luiza_cart');
      if (!saved) return {};

      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') return {};

      const clean = {};
      Object.entries(parsed).forEach(([id, qty]) => {
        const amount = Math.floor(Number(qty));
        if (PRODUCTS[id] && Number.isFinite(amount) && amount > 0) {
          clean[id] = amount;
        }
      });
      return clean;
    } catch {
      return {};
    }
  }

  function saveCart() {
    try {
      localStorage.setItem('ana_luiza_cart', JSON.stringify(cart));
    } catch {
      // Ignora erro caso localStorage esteja indisponível
    }
  }

  function formatBRL(value) {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  function bumpBadge(el) {
    if (!el) return;
    el.classList.remove('is-bumped');
    void el.offsetWidth;
    el.classList.add('is-bumped');
    clearTimeout(bumpTimeout);
    bumpTimeout = setTimeout(() => {
      el.classList.remove('is-bumped');
    }, 500);
  }

  function setPageInert(isInert) {
    [header, mainEl, footerEl, floatingCartBtn, marqueeEl].forEach((el) => {
      if (el) el.inert = isInert;
    });
  }

  function getFocusableInDrawer() {
    return Array.from(
      cartDrawer.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.getClientRects().length > 0);
  }

  function openCart() {
    lastFocused = document.activeElement;

    const scrollbarGap = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarGap > 0) {
      document.body.style.paddingRight = `${scrollbarGap}px`;
    }

    cartDrawer.inert = false;
    cartDrawer.classList.add('is-open');
    cartOverlay.classList.add('is-open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setPageInert(true);

    cartCloseBtn.focus({ preventScroll: true });
  }

  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartOverlay.classList.remove('is-open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    setPageInert(false);
    cartDrawer.inert = true;

    if (lastFocused && typeof lastFocused.focus === 'function' && document.contains(lastFocused)) {
      lastFocused.focus({ preventScroll: true });
    }
  }

  function getTotalItems() {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      return PRODUCTS[id] ? sum + qty : sum;
    }, 0);
  }

  function getCartTotal() {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const product = PRODUCTS[id];
      return product ? sum + product.price * qty : sum;
    }, 0);
  }

  function renderCart() {
    const totalItems = getTotalItems();
    headerCartCount.textContent = totalItems;
    floatingCartCount.textContent = totalItems;

    const itemLabel = totalItems === 1 ? '1 item' : `${totalItems} itens`;
    const cartLabel = totalItems > 0
      ? `Abrir carrinho de compras (${itemLabel})`
      : 'Abrir carrinho de compras';
    headerCartBtn.setAttribute('aria-label', cartLabel);
    floatingCartBtn.setAttribute('aria-label', cartLabel);

    if (lastCartCount !== null && lastCartCount !== totalItems) {
      bumpBadge(headerCartCount);
      bumpBadge(floatingCartCount);
    }
    lastCartCount = totalItems;

    const entries = Object.entries(cart).filter(([id, qty]) => PRODUCTS[id] && qty > 0);

    if (entries.length === 0) {
      cartItemsContainer.innerHTML = `
        <div class="cart-empty">
          <strong>Seu carrinho está vazio</strong>
          Escolha uma de nossas cestas para começar seu pedido.
        </div>
      `;
      cartTotalValue.textContent = formatBRL(0);
      return;
    }

    cartItemsContainer.innerHTML = entries
      .map(([id, qty]) => {
        const product = PRODUCTS[id];
        const subtotal = product.price * qty;
        return `
          <div class="cart-item" data-id="${product.id}">
            <img class="cart-item-img" src="${product.image}" alt="${product.name}" width="64" height="64" loading="lazy" decoding="async">
            <div class="cart-item-details">
              <div class="cart-item-top">
                <span class="cart-item-title">${product.name}</span>
                <button type="button" class="cart-item-remove" data-action="remove" data-id="${product.id}">Remover</button>
              </div>
              <div class="cart-item-bottom">
                <div class="qty-controls">
                  <button type="button" class="qty-btn" data-action="decrease" data-id="${product.id}" aria-label="Diminuir quantidade de ${product.name}">-</button>
                  <span class="qty-value">${qty}</span>
                  <button type="button" class="qty-btn" data-action="increase" data-id="${product.id}" aria-label="Aumentar quantidade de ${product.name}">+</button>
                </div>
                <span class="cart-item-subtotal">${formatBRL(subtotal)}</span>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    cartTotalValue.textContent = formatBRL(getCartTotal());
  }

  function addToCart(productId, triggerBtn) {
    if (!PRODUCTS[productId]) return;
    cart[productId] = (cart[productId] || 0) + 1;
    saveCart();
    renderCart();
    showToast(`${PRODUCTS[productId].name} adicionada ao carrinho!`);

    if (triggerBtn) {
      const originalText = triggerBtn.dataset.originalText || triggerBtn.textContent.trim();
      triggerBtn.dataset.originalText = originalText;
      triggerBtn.textContent = '✓ Adicionado!';
      triggerBtn.classList.add('is-added');
      setTimeout(() => {
        triggerBtn.textContent = originalText;
        triggerBtn.classList.remove('is-added');
      }, 1200);
    }
  }

  function updateQuantity(productId, delta) {
    if (!cart[productId]) return;
    const nextQty = cart[productId] + delta;
    if (nextQty <= 0) {
      delete cart[productId];
    } else {
      cart[productId] = nextQty;
    }
    saveCart();
    renderCart();
  }

  function removeFromCart(productId) {
    delete cart[productId];
    saveCart();
    renderCart();
  }

  function openWhatsAppWithMessage(message) {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function buyNowSingle(productId) {
    const product = PRODUCTS[productId];
    if (!product) return;

    const message = [
      'Olá, Ana Luíza! Gostaria de encomendar a seguinte cesta:',
      '',
      `• 1x ${product.name} — ${formatBRL(product.price)}`,
      '',
      `*Total: ${formatBRL(product.price)}*`,
      '',
      'Aguardo informações para entrega ou retirada em Formiga - MG.'
    ].join('\n');

    openWhatsAppWithMessage(message);
  }

  function checkoutWhatsApp() {
    const entries = Object.entries(cart).filter(([id, qty]) => PRODUCTS[id] && qty > 0);
    if (entries.length === 0) {
      showToast('Adicione pelo menos uma cesta ao carrinho.');
      return;
    }

    const lines = entries.map(([id, qty]) => {
      const product = PRODUCTS[id];
      const subtotal = product.price * qty;
      return `• ${qty}x ${product.name} — ${formatBRL(subtotal)}`;
    });

    const notes = cartNotesInput.value.trim();
    const messageParts = [
      'Olá, Ana Luíza! Gostaria de fazer o seguinte pedido de cestas:',
      '',
      ...lines,
      '',
      `*Total do Pedido: ${formatBRL(getCartTotal())}*`
    ];

    if (notes) {
      messageParts.push('', `Observações: ${notes}`);
    }

    messageParts.push('', 'Aguardo para combinarmos a entrega ou retirada em Formiga - MG.');

    openWhatsAppWithMessage(messageParts.join('\n'));
  }

  /* ------------------------------------------------------------------
     Eventos
     ------------------------------------------------------------------ */

  document.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      addToCart(btn.dataset.id, btn);
    });
  });

  document.querySelectorAll('.buy-now-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      buyNowSingle(btn.dataset.id);
    });
  });

  headerCartBtn.addEventListener('click', openCart);
  floatingCartBtn.addEventListener('click', openCart);
  cartCloseBtn.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);
  checkoutWhatsappBtn.addEventListener('click', checkoutWhatsApp);

  cartItemsContainer.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-action]');
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === 'increase') updateQuantity(id, 1);
    if (action === 'decrease') updateQuantity(id, -1);
    if (action === 'remove') removeFromCart(id);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    if (cartDrawer.classList.contains('is-open')) {
      closeCart();
      return;
    }

    if (navLinks.classList.contains('is-open')) {
      closeNav();
      navToggle.focus();
    }
  });

  // Mantém o foco dentro do drawer enquanto ele está aberto
  cartDrawer.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab' || !cartDrawer.classList.contains('is-open')) return;

    const focusable = getFocusableInDrawer();
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ------------------------------------------------------------------
     Menu mobile
     ------------------------------------------------------------------ */

  function closeNav() {
    navLinks.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Abrir menu');
  }

  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Fechar menu' : 'Abrir menu');
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeNav);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 900) closeNav();
  });

  /* ------------------------------------------------------------------
     Progresso de leitura + estado da navbar
     ------------------------------------------------------------------ */

  let scrollTicking = false;

  function updateScrollUI() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0;

    if (progressEl) {
      progressEl.style.transform = `scaleX(${progress})`;
    }
    if (header) {
      header.classList.toggle('is-scrolled', doc.scrollTop > 12);
    }
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }, { passive: true });

  /* ------------------------------------------------------------------
     Link ativo na navegação
     ------------------------------------------------------------------ */

  if ('IntersectionObserver' in window) {
    const navLinksList = Array.from(navLinks.querySelectorAll('a'));
    const sectionToLink = new Map();

    navLinksList.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      if (section) sectionToLink.set(section, link);
    });

    if (sectionToLink.size > 0) {
      const navObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinksList.forEach((link) => link.classList.remove('is-active'));
          const active = sectionToLink.get(entry.target);
          if (active) active.classList.add('is-active');
        });
      }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });

      sectionToLink.forEach((_, section) => navObserver.observe(section));
    }
  }

  /* ------------------------------------------------------------------
     Entrada dos blocos ao rolar
     ------------------------------------------------------------------ */

  function initReveal() {
    if (!('IntersectionObserver' in window)) return;

    const groups = [];

    document.querySelectorAll('.basket-grid').forEach((grid) => {
      const media = grid.querySelector('.basket-media');
      if (media) groups.push([media]);

      const info = grid.querySelector('.basket-info');
      if (info) groups.push(Array.from(info.children));
    });

    groups.push(Array.from(document.querySelectorAll('.step-card')));
    groups.push(Array.from(document.querySelectorAll(
      '.order-container > .eyebrow, .order-container > h2, .order-container > .order-lead, .contact-cta'
    )));

    const targets = [];
    groups.forEach((group) => {
      group.forEach((el, index) => {
        el.classList.add('reveal');
        el.style.setProperty('--reveal-delay', `${index * 70}ms`);
        targets.push(el);
      });
    });

    if (reduceMotion) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

    targets.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------
     Transição dinâmica de cores ao rolar
     ------------------------------------------------------------------ */

  function initThemeTransitions() {
    const themedSections = document.querySelectorAll('.theme-section[data-theme]');
    if (!('IntersectionObserver' in window) || themedSections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const theme = entry.target.dataset.theme;
            if (theme) {
              document.body.setAttribute('data-theme', theme);
            }
          }
        });
      },
      {
        rootMargin: '-35% 0px -35% 0px',
        threshold: 0.01
      }
    );

    themedSections.forEach((section) => observer.observe(section));
  }

  /* ------------------------------------------------------------------
     Inicialização
     ------------------------------------------------------------------ */

  renderCart();
  updateScrollUI();
  initReveal();
  initThemeTransitions();
})();
