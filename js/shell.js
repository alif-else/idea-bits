(() => {
  const heroes = [];
  window.HERO_REGISTRY = heroes;

  window.registerHero = (definition) => {
    if (!definition || !definition.id || typeof definition.mount !== 'function') return;
    heroes.push(definition);
  };

  const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let stage = null;
  let labelEl = null;
  let prevBtn = null;
  let nextBtn = null;
  let infoWrap = null;
  let infoBtn = null;
  let infoPanel = null;
  let infoTimer = 0;
  let activeIndex = -1;
  let unmountActive = null;
  let swapToken = 0;

  const INFO_MS = 4000;
  const hideInfoSoon = () => {
    window.clearTimeout(infoTimer);
    infoTimer = window.setTimeout(() => setInfoOpen(false), INFO_MS);
  };

  const setInfoOpen = (open) => {
    if (!infoBtn || !infoPanel) return;
    window.clearTimeout(infoTimer);
    if (open) hideInfoSoon();
    infoBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    infoPanel.hidden = !open;
  };

  const findIndexById = (id) => heroes.findIndex((h) => h.id === id);

  const hashId = () => window.location.hash.replace(/^#/, '').trim().toLowerCase();

  const updateMeta = (hero) => {
    document.documentElement.dataset.activeHero = hero.id;
    document.title = hero.title || `${hero.name} — idea-bits`;
    if (labelEl) labelEl.textContent = hero.name;
    if (infoPanel) infoPanel.textContent = hero.info || '';
    if (infoBtn) infoBtn.hidden = !hero.info;
    setInfoOpen(false);
    if (window.location.hash !== `#${hero.id}`) {
      history.replaceState(null, '', `#${hero.id}`);
    }
  };

  const mountIndex = (nextIdx, immediate = false) => {
    if (!heroes.length || !stage) return;
    const normalized = ((nextIdx % heroes.length) + heroes.length) % heroes.length;
    if (normalized === activeIndex && unmountActive) return;

    const token = ++swapToken;
    const nextHero = heroes[normalized];

    const performSwap = () => {
      if (token !== swapToken) return;
      if (unmountActive) {
        unmountActive();
        unmountActive = null;
      }
      stage.innerHTML = '';
      activeIndex = normalized;
      updateMeta(nextHero);
      const cleanup = nextHero.mount(stage);
      unmountActive = typeof cleanup === 'function' ? cleanup : null;
      requestAnimationFrame(() => {
        if (token !== swapToken) return;
        stage.classList.remove('is-leaving');
      });
    };

    if (immediate || CALM || activeIndex === -1) {
      performSwap();
    } else {
      stage.classList.add('is-leaving');
      window.setTimeout(performSwap, 220);
    }
  };

  const init = () => {
    stage = document.getElementById('hero-stage');
    labelEl = document.querySelector('.hero-switcher__label');
    prevBtn = document.querySelector('[data-hero-nav="prev"]');
    nextBtn = document.querySelector('[data-hero-nav="next"]');
    infoWrap = document.querySelector('.hero-info');
    infoBtn = document.querySelector('.hero-info__btn');
    infoPanel = document.getElementById('hero-info-panel');

    if (!heroes.length) return;

    if (prevBtn) prevBtn.addEventListener('click', () => mountIndex(activeIndex - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => mountIndex(activeIndex + 1));

    if (infoBtn && infoPanel) {
      infoBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const isOpen = infoBtn.getAttribute('aria-expanded') === 'true';
        setInfoOpen(!isOpen);
      });
      infoPanel.addEventListener('pointerenter', () => window.clearTimeout(infoTimer));
      infoPanel.addEventListener('pointerleave', () => { if (!infoPanel.hidden) hideInfoSoon(); });
      document.addEventListener('click', (ev) => {
        if (infoWrap && !infoWrap.contains(ev.target)) setInfoOpen(false);
      });
    }

    window.addEventListener('keydown', (ev) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (ev.key === 'Escape') {
        setInfoOpen(false);
        return;
      }
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.key === 'ArrowLeft') mountIndex(activeIndex - 1);
      else if (ev.key === 'ArrowRight') mountIndex(activeIndex + 1);
    });

    window.addEventListener('hashchange', () => {
      const idx = findIndexById(hashId());
      if (idx !== -1 && idx !== activeIndex) mountIndex(idx);
    });

    const initialIdx = findIndexById(hashId());
    mountIndex(initialIdx !== -1 ? initialIdx : 0, true);
    requestAnimationFrame(() => {
      document.documentElement.classList.add('is-ready');
    });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
