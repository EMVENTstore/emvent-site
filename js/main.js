/* ── CART STATE ── */
const cart = {
  items: JSON.parse(localStorage.getItem('emvent_cart') || '[]'),

  save() { localStorage.setItem('emvent_cart', JSON.stringify(this.items)); },

  add(product) {
    const existing = this.items.find(i =>
      i.id === product.id && i.size === product.size
    );
    if (existing) {
      existing.qty++;
    } else {
      this.items.push({ ...product, qty: 1 });
    }
    this.save();
    this.render();
    updateCartCount();
    showToast(`${product.name} ajouté au panier`);
  },

  remove(id, size) {
    this.items = this.items.filter(i => !(i.id === id && i.size === size));
    this.save();
    this.render();
    updateCartCount();
  },

  updateQty(id, size, delta) {
    const item = this.items.find(i => i.id === id && i.size === size);
    if (!item) return;
    item.qty = Math.max(0, item.qty + delta);
    if (item.qty === 0) this.remove(id, size);
    else { this.save(); this.render(); }
    updateCartCount();
  },

  total() {
    return this.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  },

  count() {
    return this.items.reduce((sum, i) => sum + i.qty, 0);
  },

  render() {
    const el = document.getElementById('cart-items');
    const emptyEl = document.getElementById('cart-empty');
    const totalEl = document.getElementById('cart-total');
    const shippingEl = document.getElementById('cart-shipping-note');
    if (!el) return;

    if (this.items.length === 0) {
      el.innerHTML = '';
      if (emptyEl) emptyEl.style.display = 'block';
    } else {
      if (emptyEl) emptyEl.style.display = 'none';
      el.innerHTML = this.items.map(item => `
        <div class="cart-item">
          <div class="cart-item-image ${item.colorClass}"></div>
          <div class="cart-item-info">
            <div class="cart-item-name">${item.name}</div>
            <div class="cart-item-meta">${item.colorway} · Taille ${item.size}</div>
            <div class="cart-item-controls">
              <div class="cart-qty">
                <button class="cart-qty-btn" onclick="cart.updateQty('${item.id}','${item.size}',-1)">−</button>
                <span class="cart-qty-num">${item.qty}</span>
                <button class="cart-qty-btn" onclick="cart.updateQty('${item.id}','${item.size}',1)">+</button>
              </div>
              <span class="cart-item-price">${(item.price * item.qty).toFixed(2)} €</span>
            </div>
            <button class="cart-remove" onclick="cart.remove('${item.id}','${item.size}')">Retirer</button>
          </div>
        </div>
      `).join('');
    }

    const t = this.total();
    if (totalEl) totalEl.textContent = t.toFixed(2) + ' €';

    if (shippingEl) {
      const remaining = 50 - t;
      if (t >= 50) {
        shippingEl.textContent = '🎉 Livraison offerte !';
      } else {
        shippingEl.textContent = `Plus que ${remaining.toFixed(2)} € pour la livraison gratuite`;
      }
    }
  }
};

/* ── NAV SCROLL ── */
function initNav() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ── HAMBURGER ── */
function initHamburger() {
  const btn = document.getElementById('hamburger');
  const menu = document.getElementById('nav-mobile');
  const close = document.getElementById('mobile-close');
  if (!btn || !menu) return;
  btn.addEventListener('click', () => menu.classList.add('open'));
  close?.addEventListener('click', () => menu.classList.remove('open'));
}

/* ── CART SIDEBAR ── */
function openCart() {
  document.getElementById('cart-overlay')?.classList.add('open');
  cart.render();
}

function closeCart() {
  document.getElementById('cart-overlay')?.classList.remove('open');
}

function initCart() {
  document.getElementById('cart-backdrop')?.addEventListener('click', closeCart);
  updateCartCount();
}

function updateCartCount() {
  const c = cart.count();
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = c > 0 ? `(${c})` : '';
  });
}

/* ── TOAST ── */
function showToast(msg) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

/* ── SIZE BUTTONS ── */
function initSizeButtons() {
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const group = btn.closest('.size-selector');
      group.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}

/* ── ADD TO CART (product pages) ── */
function addToCart(productId, name, colorway, colorClass, price) {
  const group = document.getElementById(`sizes-${productId}`);
  const activeSize = group?.querySelector('.size-btn.active');
  if (!activeSize) {
    showToast('Veuillez sélectionner une taille');
    group?.querySelectorAll('.size-btn').forEach(b => {
      b.style.borderColor = 'var(--coral)';
      setTimeout(() => b.style.borderColor = '', 1200);
    });
    return;
  }
  cart.add({ id: productId, name, colorway, colorClass, price, size: activeSize.dataset.size });
}

/* ── QUICK ADD (grid) ── */
function quickAdd(productId, name, colorway, colorClass, price, size) {
  cart.add({ id: productId, name, colorway, colorClass, price, size });
}

/* ── FAQ ACCORDION ── */
function initFaq() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const answer = item.querySelector('.faq-answer');
      const isOpen = item.classList.contains('open');

      document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('open');
        i.querySelector('.faq-answer').style.maxHeight = '';
      });

      if (!isOpen) {
        item.classList.add('open');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });
}

/* ── PARTICLES ── */
function initParticles() {
  const container = document.querySelector('.hero-particles');
  if (!container) return;
  const colors = ['#81D8D0', '#FF6F61', '#ffffff'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 4 + 1;
    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${Math.random() * 100}%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration: ${Math.random() * 12 + 8}s;
      animation-delay: ${Math.random() * 8}s;
    `;
    container.appendChild(p);
  }
}

/* ── CHECKOUT via Stripe ── */
async function checkout() {
  if (cart.items.length === 0) return;

  const btn = document.querySelector('.cart-checkout-btn');
  if (btn) { btn.textContent = 'REDIRECTION…'; btn.disabled = true; }

  try {
    const res = await fetch('/.netlify/functions/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart.items })
    });
    const data = await res.json();
    if (data.url) {
      window.location.href = data.url;
    } else {
      throw new Error(data.error || 'Erreur inconnue');
    }
  } catch (e) {
    showToast('Erreur paiement : ' + e.message);
    if (btn) { btn.textContent = 'PAYER'; btn.disabled = false; }
  }
}

/* ── WAITLIST FORM → Brevo via Netlify Function ── */
function initWaitlist() {
  const form = document.getElementById('waitlist-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    btn.textContent = 'ENVOI…';
    btn.disabled = true;

    const fd = new FormData(form);
    const payload = {
      prenom:   fd.get('prenom')   || '',
      email:    fd.get('email')    || '',
      genre:    fd.get('genre')    || '',
      colorway: fd.get('colorway') || '',
    };

    try {
      const res = await fetch('/.netlify/functions/subscribe-waitlist', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Erreur serveur');

      document.getElementById('waitlist-success').classList.add('visible');
      form.style.display = 'none';
    } catch (err) {
      showToast(err.message || 'Erreur réseau, réessayez.');
      btn.textContent = 'REJOINDRE';
      btn.disabled = false;
    }
  });
}

/* ── REVEAL ON SCROLL (visuel uniquement) ──
   Ajoute .reveal-item aux blocs et les révèle à l'entrée dans le viewport.
   Repli sûr : sans IntersectionObserver ou en motion réduit, rien n'est masqué. */
function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = document.querySelectorAll(
    '.section-header, .product-card, .collection-card, .colorway-panel, .waitlist-card, .faq-item'
  );
  if (targets.length === 0) return;

  /* Active le mode reveal (le CSS ne masque qu'à partir d'ici) */
  document.documentElement.classList.add('has-reveal');

  /* Décalage en cascade au sein d'un même parent */
  const siblingsIndex = new Map();
  targets.forEach(el => {
    const parent = el.parentElement;
    const i = siblingsIndex.get(parent) || 0;
    el.style.setProperty('--reveal-delay', `${Math.min(i * 0.08, 0.4)}s`);
    siblingsIndex.set(parent, i + 1);
    el.classList.add('reveal-item');
  });

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => io.observe(el));
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initHamburger();
  initCart();
  initSizeButtons();
  initFaq();
  initParticles();
  initWaitlist();
  initReveal();
});
