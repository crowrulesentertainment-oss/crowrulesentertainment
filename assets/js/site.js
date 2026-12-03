(() => {
  const header = document.querySelector('.site-header');
  const megaTrigger = document.querySelector('.mega-trigger');
  const megaWrap = document.querySelector('.nav-explore');
  if (megaTrigger && megaWrap) megaTrigger.addEventListener('click', () => {
    const open = megaWrap.classList.toggle('open');
    megaTrigger.setAttribute('aria-expanded', String(open));
  });
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      nav.classList.toggle('open', open);
    });
    nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation');
      nav.classList.remove('open');
    }));
  }
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
  const progress = document.querySelector('.scroll-progress');
  const updateProgress = () => {
    if (!progress) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (total > 0 ? window.scrollY / total * 100 : 0) + '%';
  };
  window.addEventListener('scroll', () => {
    updateProgress();
    if (header) header.classList.toggle('scrolled', window.scrollY > 30);
  }, { passive: true });
  updateProgress();
  if (header) header.classList.toggle('scrolled', window.scrollY > 30);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && megaWrap) {
      megaWrap.classList.remove('open');
      if (megaTrigger) megaTrigger.setAttribute('aria-expanded', 'false');
    }
  });
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else revealItems.forEach(item => item.classList.add('visible'));
})();