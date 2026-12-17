(() => {
  'use strict';

  const WHATSAPP_NUMBER = '5537999976785';

  const PRODUCTS = {
    felicidade: {
      id: 'felicidade',
      name: 'Cesta da Felicidade',
      price: 80,
      image: './imagens/cesta-felicidade.jpg'
    },
    amor: {
      id: 'amor',
      name: 'Cesta do Amor',
      price: 80,
      image: './imagens/cesta-amor.jpg'
    },
    natal: {
      id: 'natal',
      name: 'Cesta Natal',
      price: 120,
      image: './imagens/cesta-natal.jpg'
    },
    'felicidade-max': {
      id: 'felicidade-max',
      name: 'Cesta da Felicidade MAX',
      price: 150,
      image: './imagens/cesta-felicidade-max.jpg'
    },
    fitness: {
      id: 'fitness',
      name: 'Cesta Fitness',
      price: 150,
      image: './imagens/cesta-fitness.jpg'
    }
  };

  // Estado do carrinho persistido em localStorage
  let cart = loadCart();

  // Elementos do DOM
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

  let toastTimeout = null;

  function loadCart() {
    try {
      const saved = localStorage.getItem('ana_luiza_cart');
      return saved ? JSON.parse(saved) : {};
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

  function openCart() {
    cartDrawer.classList.add('is-open');
    cartOverlay.classList.add('is-open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartOverlay.classList.remove('is-open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function getTotalItems() {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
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
            <img class="cart-item-img" src="${product.image}" alt="${product.name}">
            <div class="cart-item-details">
              <div class="cart-item-top">
                <span class="cart-item-title">${product.name}</span>
                <button type="button" class="cart-item-remove" data-action="remove" data-id="${product.id}">Remover</button>
              </div>
              <div class="cart-item-bottom">
                <div class="qty-controls">
                  <button type="button" class="qty-btn" data-action="decrease" data-id="${product.id}" aria-label="Diminuir quantidade">-</button>
                  <span class="qty-value">${qty}</span>
                  <button type="button" class="qty-btn" data-action="increase" data-id="${product.id}" aria-label="Aumentar quantidade">+</button>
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
      messageParts.push('', `Observações / Cartão: ${notes}`);
    }

    messageParts.push('', 'Aguardo para combinarmos a entrega ou retirada em Formiga - MG.');

    openWhatsAppWithMessage(messageParts.join('\n'));
  }

  // Eventos dos botões das cestas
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

  // Eventos do carrinho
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
    if (event.key === 'Escape' && cartDrawer.classList.contains('is-open')) {
      closeCart();
    }
  });

  // Transição dinâmica de cores ao rolar com IntersectionObserver
  const themedSections = document.querySelectorAll('.theme-section[data-theme]');
  if ('IntersectionObserver' in window && themedSections.length > 0) {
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

  // Render inicial
  renderCart();
})();
