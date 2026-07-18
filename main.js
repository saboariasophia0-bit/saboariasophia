import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

// Registrar ScrollTrigger
gsap.registerPlugin(ScrollTrigger);

// Configurações
const isMobile = window.innerWidth <= 768;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Inicialização do Lenis (Smooth Scroll)
let lenis;
if (!prefersReducedMotion) {
  lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 2,
    infinite: false,
  });

  // Conectar Lenis ao ScrollTrigger
  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  gsap.ticker.lagSmoothing(0);
}

// Lógica do Canvas e GSAP
if (isMobile || prefersReducedMotion) {
  // Fallback Mobile/Acessibilidade: Apenas remove o preloader
  const preloader = document.getElementById('preloader');
  const progressBar = document.getElementById('progress-bar');
  if (progressBar) progressBar.style.width = '100%';
  setTimeout(() => {
    if (preloader) preloader.classList.add('fade-out');
  }, 1000);
} else {
  // Desktop: Experiência Completa
  const canvas = document.getElementById('canvas-scroll');
  const context = canvas.getContext('2d');

  const imageSources = [
    '/assets/hero_workspace.png',
    '/assets/ingredients_blend.png',
    '/assets/sabonete_bela_flor.png',
    '/assets/vela_catedral.png',
    '/assets/embalagem_luxo.png',
    '/assets/rosana_evangelista.png'
  ];

  const images = [];
  let loadedCount = 0;
  const canvasProgress = { val: 0 };

  // Pré-carregamento de Imagens
  function preloadImages(callback) {
    const progressBar = document.getElementById('progress-bar');
    const preloader = document.getElementById('preloader');

    imageSources.forEach((src, index) => {
      const img = new Image();
      img.src = src;
      img.onload = () => {
        images[index] = img;
        loadedCount++;
        
        const percent = Math.round((loadedCount / imageSources.length) * 100);
        if (progressBar) progressBar.style.width = percent + '%';

        if (loadedCount === imageSources.length) {
          setTimeout(() => {
            if (preloader) preloader.classList.add('fade-out');
            callback();
          }, 800);
        }
      };
    });
  }

  // Desenhar imagem com proporção "cover" e suporte a zoom
  function drawCoverImage(img, opacity = 1, scale = 1) {
    if (!img) return;
    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    const canvasRatio = canvasWidth / canvasHeight;
    const imgRatio = imgWidth / imgHeight;
    
    let drawWidth = canvasWidth;
    let drawHeight = canvasHeight;
    let offsetX = 0;
    let offsetY = 0;
    
    if (canvasRatio > imgRatio) {
      drawHeight = canvasWidth / imgRatio;
      offsetY = (canvasHeight - drawHeight) / 2;
    } else {
      drawWidth = canvasHeight * imgRatio;
      offsetX = (canvasWidth - drawWidth) / 2;
    }
    
    const zoomedWidth = drawWidth * scale;
    const zoomedHeight = drawHeight * scale;
    const zoomOffsetX = offsetX - (zoomedWidth - drawWidth) / 2;
    const zoomOffsetY = offsetY - (zoomedHeight - drawHeight) / 2;

    context.globalAlpha = opacity;
    context.drawImage(img, zoomOffsetX, zoomOffsetY, zoomedWidth, zoomedHeight);
  }

  // Renderizar frames mesclados no Canvas
  function renderCanvas() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    
    const val = canvasProgress.val;
    const index = Math.floor(val);
    const nextIndex = Math.min(index + 1, images.length - 1);
    const blend = val - index;
    
    // Zoom sutil e contínuo durante o scroll
    const scaleCurrent = 1 + (1 - blend) * 0.04;
    const scaleNext = 1.04 - (1 - blend) * 0.04;

    if (index === nextIndex) {
      drawCoverImage(images[index], 1, scaleCurrent);
    } else {
      drawCoverImage(images[index], 1, scaleCurrent);
      drawCoverImage(images[nextIndex], blend, scaleNext);
    }
  }

  // Ajustar dimensões do Canvas
  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    renderCanvas();
  }

  window.addEventListener('resize', resizeCanvas);

  // Iniciar Animação após carregamento
  preloadImages(() => {
    resizeCanvas();

    const sections = document.querySelectorAll('.scroll-section');
    const totalFrames = images.length - 1; // 5 transições para 6 imagens

    // Configurar estados iniciais dos textos
    sections.forEach((sec, idx) => {
      if (idx !== 0) {
        gsap.set(sec, { opacity: 0, y: 50, display: 'none' });
      } else {
        gsap.set(sec, { opacity: 1, y: 0, display: 'flex' });
        sec.classList.add('active');
      }
    });

    // Timeline principal acoplada ao ScrollTrigger
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '#scroll-story',
        start: 'top top',
        end: `+=${totalFrames * 100}%`,
        scrub: true,
        pin: true,
        onUpdate: (self) => {
          canvasProgress.val = self.progress * totalFrames;
          renderCanvas();
        }
      }
    });

    // Encadear transição das seções de texto na timeline
    sections.forEach((sec, idx) => {
      if (idx === 0) {
        // Hero desaparece
        tl.to(sec, { 
          opacity: 0, 
          y: -50, 
          duration: 0.4, 
          onComplete: () => {
            sec.style.display = 'none';
            sec.classList.remove('active');
          },
          onReverseComplete: () => {
            sec.style.display = 'flex';
            sec.classList.add('active');
          }
        }, 0.1);
      } else if (idx === sections.length - 1) {
        // Último surge e permanece
        tl.set(sec, { display: 'flex' }, idx - 0.45);
        tl.to(sec, { 
          opacity: 1, 
          y: 0, 
          duration: 0.4,
          onStart: () => sec.classList.add('active'),
          onReverseComplete: () => sec.classList.remove('active')
        }, idx - 0.45);
      } else {
        // Intermediários: surgem e depois desaparecem
        tl.set(sec, { display: 'flex' }, idx - 0.45);
        tl.to(sec, { 
          opacity: 1, 
          y: 0, 
          duration: 0.4,
          onStart: () => sec.classList.add('active'),
          onReverseComplete: () => sec.classList.remove('active')
        }, idx - 0.45);
        
        tl.to(sec, { 
          opacity: 0, 
          y: -50, 
          duration: 0.4,
          onComplete: () => {
            sec.style.display = 'none';
            sec.classList.remove('active');
          },
          onReverseComplete: () => {
            sec.style.display = 'flex';
            sec.classList.add('active');
          }
        }, idx + 0.15);
      }
    });

    // Recalcular posições de todos os triggers após criar o pin timeline
    ScrollTrigger.refresh();
  });
}

// Animações para Conteúdo Estático (Apenas se não for reduced-motion)
if (!prefersReducedMotion) {
  // Fade do Header
  ScrollTrigger.create({
    start: '100 top',
    end: 99999,
    onToggle: (self) => {
      const header = document.querySelector('.main-header');
      if (self.isActive) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }
  });

  // Revelação dos Cards de Kits
  gsap.from('.kit-card', {
    scrollTrigger: {
      trigger: '.kits-section',
      start: 'top 80%',
    },
    opacity: 0,
    y: 50,
    duration: 0.8,
    stagger: 0.15,
    ease: 'power3.out'
  });

  // Revelação da seção Sobre
  gsap.from('.about-image-container', {
    scrollTrigger: {
      trigger: '.about-section',
      start: 'top 85%',
    },
    opacity: 0,
    x: -50,
    duration: 1,
    ease: 'power3.out'
  });

  gsap.from('.about-text-content', {
    scrollTrigger: {
      trigger: '.about-section',
      start: 'top 85%',
    },
    opacity: 0,
    x: 50,
    duration: 1,
    ease: 'power3.out'
  });

  // Revelação dos Depoimentos
  gsap.from('.testimonial-card', {
    scrollTrigger: {
      trigger: '.testimonials-section',
      start: 'top 85%',
    },
    opacity: 0,
    y: 30,
    duration: 0.8,
    stagger: 0.15,
    ease: 'power3.out'
  });
}

// Acordeão FAQ Interativo
const faqTriggers = document.querySelectorAll('.faq-trigger');
faqTriggers.forEach(trigger => {
  trigger.addEventListener('click', () => {
    const parent = trigger.parentElement;
    const content = parent.querySelector('.faq-content');
    const isActive = parent.classList.contains('active');
    
    // Fechar outros itens abertos
    document.querySelectorAll('.faq-item').forEach(item => {
      item.classList.remove('active');
      item.querySelector('.faq-content').style.maxHeight = null;
      item.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
    });
    
    if (!isActive) {
      parent.classList.add('active');
      content.style.maxHeight = content.scrollHeight + 'px';
      trigger.setAttribute('aria-expanded', 'true');
    }
  });
});

// Menu Mobile
const menuBtn = document.querySelector('.mobile-menu-btn');
const mobileMenu = document.querySelector('.mobile-menu');
const mobileLinks = document.querySelectorAll('.mobile-nav a');

if (menuBtn && mobileMenu) {
  menuBtn.addEventListener('click', () => {
    const isActive = menuBtn.classList.toggle('active');
    mobileMenu.classList.toggle('active');
    
    if (isActive && lenis) {
      lenis.stop();
    } else if (lenis) {
      lenis.start();
    }
  });

  try {
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        menuBtn.classList.remove('active');
        mobileMenu.classList.remove('active');
        if (lenis) lenis.start();
        
        // Suporte para âncoras suaves com Lenis
        const targetId = link.getAttribute('href');
        if (targetId.startsWith('#') && lenis) {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            lenis.scrollTo(targetEl);
          }
        }
      });
    });
  } catch (err) {
    console.error("Erro no menu mobile", err);
  }
}

// Rolagem Suave para âncoras no Desktop
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    
    const targetEl = document.querySelector(targetId);
    if (targetEl) {
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl, { offset: -50 });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    }
  });
});

// ==========================================================================
// CARRINHO DE COMPRAS & INTEGRAÇÃO WHATSAPP
// ==========================================================================

// Estado do Carrinho (Carrega do localStorage se existir)
let cart = JSON.parse(localStorage.getItem('sab_sophia_cart')) || [];

// Seletores DOM
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-drawer-overlay');
const cartCloseBtn = document.getElementById('cart-drawer-close');
const headerCartBtn = document.getElementById('header-cart-btn');
const floatingCartBtn = document.getElementById('floating-cart-btn');
const mobileCartBtn = document.getElementById('mobile-menu-cart-btn');
const cartItemsContainer = document.getElementById('cart-items-container');
const cartTotalPrice = document.getElementById('cart-total-price');
const checkoutWhatsappBtn = document.getElementById('checkout-whatsapp-btn');

// Abrir / Fechar Carrinho
function toggleCart(isOpen) {
  if (isOpen) {
    cartDrawer.classList.add('active');
    if (lenis) lenis.stop();
  } else {
    cartDrawer.classList.remove('active');
    if (lenis) lenis.start();
  }
}

// Event Listeners para Abrir/Fechar
if (headerCartBtn) headerCartBtn.addEventListener('click', () => toggleCart(true));
if (floatingCartBtn) floatingCartBtn.addEventListener('click', () => toggleCart(true));
if (cartCloseBtn) cartCloseBtn.addEventListener('click', () => toggleCart(false));
if (cartOverlay) cartOverlay.addEventListener('click', () => toggleCart(false));

if (mobileCartBtn) {
  mobileCartBtn.addEventListener('click', () => {
    // Fechar menu mobile primeiro
    if (menuBtn && mobileMenu) {
      menuBtn.classList.remove('active');
      mobileMenu.classList.remove('active');
    }
    toggleCart(true);
  });
}

// Renderizar itens do carrinho
function renderCart() {
  if (!cartItemsContainer) return;

  // Limpar container
  cartItemsContainer.innerHTML = '';

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = '<div class="cart-empty-message">Seu carrinho está vazio. Adicione algum presente especial de Dia das Mães!</div>';
    if (cartTotalPrice) cartTotalPrice.textContent = 'R$ 0';
    if (checkoutWhatsappBtn) {
      checkoutWhatsappBtn.disabled = true;
      checkoutWhatsappBtn.classList.remove('btn-pulse');
    }
    updateBadges(0);
    return;
  }

  let total = 0;
  let totalCount = 0;

  cart.forEach(item => {
    total += item.price * item.quantity;
    totalCount += item.quantity;

    const itemHtml = `
      <div class="cart-item">
        <img src="${item.img}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-details">
          <h4 class="cart-item-title">${item.name}</h4>
          <div class="cart-item-price">R$ ${item.price}</div>
          <button class="cart-item-remove" data-id="${item.id}">Remover</button>
        </div>
        <div class="cart-item-qty">
          <button class="cart-qty-btn qty-minus" data-id="${item.id}">-</button>
          <span class="cart-qty-val">${item.quantity}</span>
          <button class="cart-qty-btn qty-plus" data-id="${item.id}">+</button>
        </div>
      </div>
    `;
    cartItemsContainer.insertAdjacentHTML('beforeend', itemHtml);
  });

  if (cartTotalPrice) cartTotalPrice.textContent = `R$ ${total}`;
  if (checkoutWhatsappBtn) {
    checkoutWhatsappBtn.disabled = false;
    checkoutWhatsappBtn.classList.add('btn-pulse');
  }

  updateBadges(totalCount);
  setupCartItemListeners();
}

// Atualizar contadores
function updateBadges(count) {
  const badgeCounts = document.querySelectorAll('.cart-count-badge');
  const floatingBadge = document.getElementById('cart-badge-count');

  badgeCounts.forEach(badge => {
    badge.textContent = count;
  });

  if (floatingBadge) {
    floatingBadge.textContent = count;
    // Ocultar botão flutuante se o carrinho estiver vazio
    if (count === 0) {
      floatingCartBtn.style.display = 'none';
    } else {
      floatingCartBtn.style.display = 'flex';
    }
  }
}

// Listener para botões dentro de itens do carrinho
function setupCartItemListeners() {
  // Remover Item
  document.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.getAttribute('data-id');
      removeFromCart(id);
    });
  });

  // Diminuir Quantidade
  document.querySelectorAll('.qty-minus').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      changeQuantity(id, -1);
    });
  });

  // Aumentar Quantidade
  document.querySelectorAll('.qty-plus').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      changeQuantity(id, 1);
    });
  });
}

// Adicionar produto ao carrinho
function addToCart(product) {
  const existing = cart.find(item => item.id === product.id);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      img: product.img,
      quantity: 1
    });
  }

  saveCart();
  renderCart();
  toggleCart(true); // Abre o carrinho automaticamente para feedback visual
}

// Remover produto do carrinho
function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

// Alterar quantidade
function changeQuantity(id, change) {
  const item = cart.find(item => item.id === id);
  if (!item) return;

  item.quantity += change;
  if (item.quantity <= 0) {
    removeFromCart(id);
  } else {
    saveCart();
    renderCart();
  }
}

// Salvar no localStorage
function saveCart() {
  localStorage.setItem('sab_sophia_cart', JSON.stringify(cart));
}

// Vincular botões de "Adicionar ao Carrinho" nos cards de produtos
document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const id = e.currentTarget.getAttribute('data-id');
    const name = e.currentTarget.getAttribute('data-name');
    const price = parseFloat(e.currentTarget.getAttribute('data-price'));
    const img = e.currentTarget.getAttribute('data-img');

    addToCart({ id, name, price, img });
  });
});

// Finalização da Encomenda e envio para WhatsApp
if (checkoutWhatsappBtn) {
  checkoutWhatsappBtn.addEventListener('click', () => {
    if (cart.length === 0) return;

    let message = 'Olá Rosana Evangelista! Gostaria de encomendar os seguintes presentes da Saboaria Sophia para o Dia das Mães:\n\n';
    let total = 0;

    cart.forEach(item => {
      const subtotal = item.price * item.quantity;
      total += subtotal;
      message += `- *${item.quantity}x* ${item.name} (R$ ${item.price} cada) = R$ ${subtotal}\n`;
    });

    message += `\n*Total dos produtos:* R$ ${total}\n\n`;
    message += 'Pode me confirmar a disponibilidade e dados para entrega/pagamento? Obrigado!';

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?phone=5521981286569&text=${encodedMessage}`;
    
    // Abrir o WhatsApp
    window.open(whatsappUrl, '_blank');
  });
}

// Inicializar renderização do carrinho (carrega se houver itens salvos anteriormente)
renderCart();
