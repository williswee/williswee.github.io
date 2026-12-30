(function () {
  // 1. Mobile menu closes cleanly on link click, outside click, scroll, or Escape
  const mobileMenu = document.querySelector('.mobile-menu');
  if (mobileMenu) {
    let openScrollY = 0;
    mobileMenu.addEventListener('toggle', () => {
      if (mobileMenu.open) openScrollY = window.scrollY;
    });
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => { mobileMenu.open = false; });
    });
    document.addEventListener('click', (e) => {
      if (mobileMenu.open && !mobileMenu.contains(e.target)) {
        mobileMenu.open = false;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenu.open) mobileMenu.open = false;
    });
    window.addEventListener('scroll', () => {
      if (mobileMenu.open && Math.abs(window.scrollY - openScrollY) > 12) {
        mobileMenu.open = false;
      }
    }, { passive: true });
  }

  // Reveal natural color while a video inside .media-frame or essay figure is playing
  document.querySelectorAll('.media-frame video, .article-prose figure video').forEach(video => {
    const frame = video.closest('.media-frame, figure');
    if (!frame) return;
    video.addEventListener('play', () => frame.classList.add('is-playing'));
    video.addEventListener('pause', () => frame.classList.remove('is-playing'));
    video.addEventListener('ended', () => frame.classList.remove('is-playing'));
  });

  // Click-to-play poster facade for essay video demos (zero frozen Chrome spinner at rest)
  document.querySelectorAll('.article-prose figure video[poster]').forEach(video => {
    const poster = video.getAttribute('poster');
    if (!poster) return;
    const facade = document.createElement('div');
    facade.className = 'video-facade';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'video-facade-btn';
    btn.setAttribute('aria-label', video.getAttribute('aria-label') ? `Play video: ${video.getAttribute('aria-label')}` : 'Play video demo');

    const img = document.createElement('img');
    img.src = poster;
    img.alt = video.getAttribute('aria-label') || 'Video preview';
    if (video.getAttribute('width')) img.width = Number(video.getAttribute('width'));
    if (video.getAttribute('height')) img.height = Number(video.getAttribute('height'));
    img.decoding = 'async';

    const badge = document.createElement('span');
    badge.className = 'video-play-badge';
    badge.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><polygon points="2,1 11,6 2,11"/></svg><span>Play demo</span>';

    btn.appendChild(img);
    btn.appendChild(badge);
    facade.appendChild(btn);

    video.parentNode.insertBefore(facade, video);
    video.hidden = true;

    btn.addEventListener('click', () => {
      facade.remove();
      video.hidden = false;
      video.setAttribute('controls', '');
      video.play().catch(() => {});
      video.focus();
    });
  });

  // 2. "lah" Singlish tooltip: hover/focus on desktop, tap toggle on mobile/touch
  const lahWrap = document.getElementById('lah-wrap');
  const lahTrigger = document.getElementById('lah-trigger');
  const lahTooltip = document.getElementById('lah-tooltip');
  if (lahWrap && lahTrigger) {
    const canHoverDesktop = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function syncLahArrow() {
      if (!lahTooltip) return;
      const tipRect = lahTooltip.getBoundingClientRect();
      const trigRect = lahTrigger.getBoundingClientRect();
      if (tipRect.width > 0) {
        const centerX = trigRect.left + trigRect.width / 2 - tipRect.left;
        const clamped = Math.max(16, Math.min(tipRect.width - 16, centerX));
        lahTooltip.style.setProperty('--lah-arrow-x', `${clamped.toFixed(1)}px`);
      }
    }

    function setLahOpen(open) {
      lahWrap.classList.toggle('is-open', open);
      lahTrigger.setAttribute('aria-expanded', String(open));
      if (open) syncLahArrow();
    }

    lahTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setLahOpen(!lahWrap.classList.contains('is-open'));
    });

    document.addEventListener('click', (e) => {
      if (!lahWrap.contains(e.target) && lahWrap.classList.contains('is-open')) {
        setLahOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lahWrap.classList.contains('is-open')) {
        setLahOpen(false);
        lahTrigger.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (lahWrap.classList.contains('is-open')) syncLahArrow();
    });

    if (canHoverDesktop()) {
      lahWrap.addEventListener('mouseenter', () => {
        syncLahArrow();
        lahTrigger.setAttribute('aria-expanded', 'true');
      });
      lahWrap.addEventListener('mouseleave', () => {
        if (!lahWrap.classList.contains('is-open')) {
          lahTrigger.setAttribute('aria-expanded', 'false');
        }
      });
    }

    lahTrigger.addEventListener('focus', () => {
      syncLahArrow();
      lahTrigger.setAttribute('aria-expanded', 'true');
    });
    lahTrigger.addEventListener('blur', () => {
      if (!lahWrap.classList.contains('is-open')) {
        lahTrigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 4. Chapter rail / TOC scroll spy
  const railLinks = Array.from(document.querySelectorAll('.rail-link[data-section], .sticky-toc a[href^="#"]'));
  if (railLinks.length && 'IntersectionObserver' in window) {
    const targets = railLinks
      .map(link => {
        const id = link.dataset.section || (link.getAttribute('href') || '').slice(1);
        return { link, el: document.getElementById(id) };
      })
      .filter(item => item.el);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          targets.forEach(({ link, el }) => {
            link.classList.toggle('is-active', el === entry.target);
          });
        }
      });
    }, { rootMargin: '-28% 0px -60% 0px' });

    targets.forEach(({ el }) => observer.observe(el));
  }

  // 5. Minimalist animated tennis rally on Home court SVG
  const courtSvg = document.getElementById('tennis-court-svg');
  if (courtSvg) {
    const ball = courtSvg.querySelector('#rally-ball');
    const shadow = courtSvg.querySelector('#rally-shadow');
    const ripple = courtSvg.querySelector('#rally-ripple');
    const trail = courtSvg.querySelector('#rally-trail');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (ball && shadow && ripple && trail && !reducedMotion) {
      // Legal singles court interior coordinates inside viewBox 0 0 360 190
      // Left singles court: x 36..164, y 48..142
      // Right singles court: x 196..324, y 48..142
      // Net at x = 180
      function pickPoint(side, prevY) {
        const x = side === 'left'
          ? 36 + Math.random() * 116
          : 208 + Math.random() * 116;
        // Favor varied cross-court / down-the-line rallies
        let y = 50 + Math.random() * 90;
        if (Math.abs(y - prevY) < 18) {
          y = prevY > 95 ? 52 + Math.random() * 34 : 104 + Math.random() * 34;
        }
        return { x, y };
      }

      let fromSide = 'left';
      let fromPt = { x: 64, y: 122 };
      let toPt = { x: 288, y: 66 };
      let duration = 920;
      let beatUntil = 0;
      let startTime = null;
      let rippleStart = null;
      let ripplePt = { x: toPt.x, y: toPt.y };
      let running = true;
      let rafId = null;

      // Fast struck-ball launch with realistic aerodynamic deceleration
      function easeStruckBall(t) {
        return 1 - Math.pow(1 - t, 1.55);
      }

      function step(ts) {
        if (!running) return;
        if (startTime === null) startTime = ts;

        // Impact bounce ring animation continues smoothly through the beat and next flight
        if (rippleStart !== null) {
          const rElapsed = ts - rippleStart;
          const rProg = Math.min(1, rElapsed / 460);
          ripple.setAttribute('cx', ripplePt.x.toFixed(2));
          ripple.setAttribute('cy', ripplePt.y.toFixed(2));
          ripple.setAttribute('r', (3 + rProg * 14).toFixed(2));
          ripple.setAttribute('opacity', ((1 - rProg) * 0.58).toFixed(2));
          if (rProg >= 1) rippleStart = null;
        }

        // Brief ~85ms bounce/return beat before launching the return shot
        if (beatUntil > ts) {
          trail.setAttribute('opacity', '0');
          rafId = window.requestAnimationFrame(step);
          return;
        } else if (beatUntil > 0) {
          beatUntil = 0;
          fromSide = fromSide === 'left' ? 'right' : 'left';
          fromPt = toPt;
          toPt = pickPoint(fromSide === 'left' ? 'right' : 'left', fromPt.y);
          const dist = Math.hypot(toPt.x - fromPt.x, toPt.y - fromPt.y);
          duration = Math.max(780, Math.min(1150, dist * 3.7 + Math.random() * 140));
          startTime = ts;
        }

        const elapsed = ts - startTime;
        const rawT = Math.min(1, elapsed / duration);
        const t = easeStruckBall(rawT);

        const curX = fromPt.x + (toPt.x - fromPt.x) * t;
        const curY = fromPt.y + (toPt.y - fromPt.y) * t;

        // Arc peaking slightly past launch near the net (x=180), dropping cleanly to bounce
        const height = Math.sin(Math.PI * Math.pow(rawT, 0.88));
        const radius = 3.0 + height * 1.45;
        const liftY = height * 9.5;

        ball.setAttribute('cx', curX.toFixed(2));
        ball.setAttribute('cy', (curY - liftY).toFixed(2));
        ball.setAttribute('r', radius.toFixed(2));

        shadow.setAttribute('cx', curX.toFixed(2));
        shadow.setAttribute('cy', (curY + 2).toFixed(2));
        shadow.setAttribute('r', (2.6 - height * 0.85).toFixed(2));
        shadow.setAttribute('opacity', (0.36 - height * 0.2).toFixed(2));

        // Short directional speed trail behind ball
        const backT = Math.max(0, rawT - 0.11);
        const bt = easeStruckBall(backT);
        const bx = fromPt.x + (toPt.x - fromPt.x) * bt;
        const by = fromPt.y + (toPt.y - fromPt.y) * bt - Math.sin(Math.PI * Math.pow(backT, 0.88)) * 9.5;
        trail.setAttribute('x1', bx.toFixed(2));
        trail.setAttribute('y1', by.toFixed(2));
        trail.setAttribute('x2', curX.toFixed(2));
        trail.setAttribute('y2', (curY - liftY).toFixed(2));
        trail.setAttribute('opacity', (0.24 + (1 - rawT) * 0.25).toFixed(2));

        if (rawT >= 1) {
          ripplePt = { x: toPt.x, y: toPt.y };
          rippleStart = ts;
          beatUntil = ts + 85;
        }

        rafId = window.requestAnimationFrame(step);
      }

      if ('IntersectionObserver' in window) {
        const courtObs = new IntersectionObserver((entries) => {
          const visible = entries[0]?.isIntersecting ?? true;
          if (visible && !running) {
            running = true;
            startTime = null;
            rafId = window.requestAnimationFrame(step);
          } else if (!visible && running) {
            running = false;
            if (rafId) window.cancelAnimationFrame(rafId);
          }
        }, { threshold: 0.1 });
        courtObs.observe(courtSvg);
      }

      rafId = window.requestAnimationFrame(step);
    }
  }

  // 6. Quiet 1px reading-progress hairline on article pages (GPU scaleX only)
  const progressFill = document.getElementById('reading-progress-fill');
  if (progressFill) {
    let progressQueued = false;
    function updateReadingProgress() {
      progressQueued = false;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    function queueReadingProgress() {
      if (progressQueued) return;
      progressQueued = true;
      window.requestAnimationFrame(updateReadingProgress);
    }
    window.addEventListener('scroll', queueReadingProgress, { passive: true });
    window.addEventListener('resize', queueReadingProgress);
    updateReadingProgress();
  }

  // 7. Unified Random Pick Spotlight + Floating Dock (Writing, Books, Gratitude, Play)
  window.initChaptersSpotlight = function initChaptersSpotlight(config) {
    const container = document.querySelector(config.containerSelector);
    const triggerBtn = document.querySelector(config.triggerSelector);
    if (!container || !triggerBtn) return;

    const statusEl = config.statusSelector ? document.querySelector(config.statusSelector) : null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const header = document.querySelector('.top-bar');

    container.classList.add('spotlight-container');

    // Create shared floating monochrome dock
    const dock = document.createElement('div');
    dock.className = 'pick-dock';
    dock.setAttribute('role', 'toolbar');
    dock.setAttribute('aria-label', 'Quick browse actions');
    dock.hidden = true;

    const againLabel = config.againLabel || 'Random again';
    const diceSvg = '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14"/><circle cx="7" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="13" cy="13" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none"/></svg>';
    const upSvg = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 4h10M10 16V7M6 11l4-4 4 4"/></svg>';
    const closeSvg = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>';

    dock.innerHTML = `
      <button class="pick-dock-btn pick-dock-btn--primary" type="button" data-dock-random>
        ${diceSvg}<span>${againLabel}</span>
      </button>
      <a class="pick-dock-btn" data-dock-open hidden href="#">Open →</a>
      <button class="pick-dock-btn pick-dock-btn--quiet" type="button" data-dock-top aria-label="Back to top">
        ${upSvg}<span>Top</span>
      </button>
      <button class="pick-dock-btn pick-dock-btn--quiet" type="button" data-dock-clear aria-label="Exit focus mode" hidden>
        ${closeSvg}
      </button>
    `;
    document.body.appendChild(dock);

    const dockRandomBtn = dock.querySelector('[data-dock-random]');
    const dockOpenLink = dock.querySelector('[data-dock-open]');
    const dockTopBtn = dock.querySelector('[data-dock-top]');
    const dockClearBtn = dock.querySelector('[data-dock-clear]');

    let activeItem = null;
    let lastPicked = null;
    let dockFrameQueued = false;
    let settlingUntil = 0;
    let settleTimer = null;
    let showFrameId = null;
    let setHashBySpotlight = false;

    function allItems() {
      return Array.from(container.querySelectorAll(config.itemSelector));
    }

    function visibleItems() {
      return allItems().filter(el => !el.hidden);
    }

    allItems().forEach(el => {
      el.classList.add('spotlight-item');
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    });

    function headerBottom() {
      return header ? Math.max(0, header.getBoundingClientRect().bottom) : 64;
    }

    function safeBounds() {
      const top = headerBottom() + 20;
      const dockBottom = dock.hidden ? 16 : (parseFloat(window.getComputedStyle(dock).bottom) || 16);
      const dockH = (dock.hidden ? 56 : dock.offsetHeight) + dockBottom + 12;
      const bottom = Math.max(top + 120, window.innerHeight - dockH);
      return { top, bottom };
    }

    let hideTimer = null;
    function setDockVisible(show) {
      if (hideTimer) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      if (showFrameId) {
        window.cancelAnimationFrame(showFrameId);
        showFrameId = null;
      }
      if (show) {
        if (dock.hidden) {
          dock.hidden = false;
          showFrameId = window.requestAnimationFrame(() => {
            showFrameId = null;
            if (activeItem && !dock.hidden) dock.classList.add('is-visible');
          });
        } else {
          dock.classList.add('is-visible');
        }
      } else {
        dock.classList.remove('is-visible');
        if (!dock.hidden) {
          hideTimer = window.setTimeout(() => {
            if (!dock.classList.contains('is-visible')) dock.hidden = true;
          }, reducedMotion.matches ? 0 : 220);
        }
      }
    }

    function syncTriggerAvailability() {
      const count = visibleItems().length;
      triggerBtn.disabled = count < 2;
      dockRandomBtn.disabled = count < 2;
    }

    function updateDockAndFocus() {
      dockFrameQueued = false;

      if (!activeItem) {
        setDockVisible(false);
        dockClearBtn.hidden = true;
        container.classList.remove('is-focus-active', 'has-spotlight');
        return;
      }

      if (performance.now() < settlingUntil) {
        setDockVisible(true);
        dockClearBtn.hidden = false;
        container.classList.add('is-focus-active', 'has-spotlight');
        return;
      }

      const bounds = safeBounds();
      const rect = activeItem.getBoundingClientRect();
      const farOutside = rect.bottom < -window.innerHeight * 0.65 || rect.top > window.innerHeight * 1.65;
      if (farOutside) {
        clearSpotlight(true);
        return;
      }

      const inView = rect.bottom > bounds.top && rect.top < bounds.bottom;
      setDockVisible(true);
      dockClearBtn.hidden = false;
      container.classList.add('has-spotlight');
      container.classList.toggle('is-focus-active', inView);
    }

    function queueDockUpdate() {
      if (!activeItem || dockFrameQueued) return;
      dockFrameQueued = true;
      window.requestAnimationFrame(updateDockAndFocus);
    }

    function clearSpotlight(restoreStatus, restoreFocus = false) {
      if (settleTimer) {
        window.clearTimeout(settleTimer);
        settleTimer = null;
      }
      settlingUntil = 0;
      const previousItem = activeItem;
      const focusWasInDock = dock.contains(document.activeElement);
      if (activeItem) {
        activeItem.classList.remove('is-spotlight');
        activeItem = null;
      }
      container.classList.remove('is-focus-active', 'has-spotlight');
      dockOpenLink.hidden = true;
      dockClearBtn.hidden = true;
      if (restoreFocus && focusWasInDock) {
        const prevRect = previousItem?.getBoundingClientRect();
        const prevInView = Boolean(prevRect && prevRect.bottom > headerBottom() && prevRect.top < window.innerHeight);
        const focusTarget = prevInView ? previousItem : triggerBtn;
        focusTarget?.focus({ preventScroll: true });
      }
      setDockVisible(false);
      if (setHashBySpotlight) {
        setHashBySpotlight = false;
        try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
      }
      if (restoreStatus && statusEl && config.getCountLabel) {
        statusEl.textContent = config.getCountLabel(visibleItems().length);
      }
    }

    function alignInSafeViewport(el) {
      const bounds = safeBounds();
      const rect = el.getBoundingClientRect();
      const available = bounds.bottom - bounds.top;
      const desiredTop = rect.height <= available
        ? bounds.top + (available - rect.height) / 2
        : bounds.top;
      const targetY = Math.max(0, window.scrollY + rect.top - desiredTop);
      const distance = Math.abs(targetY - window.scrollY);
      // Instant jump for long distances (e.g. 120 gratitude notes) so the picked note snaps immediately into calm focus
      const useInstant = reducedMotion.matches || distance > window.innerHeight * 1.4;
      const settleMs = useInstant ? 150 : 900;
      settlingUntil = performance.now() + settleMs;
      if (settleTimer) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        settleTimer = null;
        queueDockUpdate();
      }, settleMs + 30);
      window.scrollTo({
        top: targetY,
        behavior: useInstant ? 'instant' : 'smooth'
      });
    }

    function spin(btn) {
      if (!btn || reducedMotion.matches) return;
      btn.classList.remove('is-rolling');
      void btn.offsetWidth;
      btn.classList.add('is-rolling');
      window.setTimeout(() => btn.classList.remove('is-rolling'), 340);
    }

    function spotlightItem(el, sourceBtn) {
      if (!el) return;
      if (activeItem && activeItem !== el) activeItem.classList.remove('is-spotlight');
      activeItem = el;
      lastPicked = el;
      el.classList.add('is-spotlight');
      container.classList.add('is-focus-active', 'has-spotlight');
      spin(sourceBtn);

      if (config.getOpenLink || config.getOpenHref) {
        const linkEl = config.getOpenLink ? config.getOpenLink(el) : null;
        const href = linkEl ? linkEl.getAttribute('href') : (config.getOpenHref ? config.getOpenHref(el) : '');
        if (href) {
          const isExternal = linkEl
            ? (linkEl.getAttribute('target') === '_blank' || /^https?:\/\//.test(href))
            : /^https?:\/\//.test(href);
          dockOpenLink.href = href;
          if (isExternal) {
            dockOpenLink.setAttribute('target', '_blank');
            dockOpenLink.setAttribute('rel', (linkEl && linkEl.getAttribute('rel')) || 'noopener noreferrer');
          } else {
            dockOpenLink.removeAttribute('target');
            dockOpenLink.removeAttribute('rel');
          }
          const baseLabel = (config.openLabel || 'Open').replace(/\s*[→↗]\s*$/, '');
          dockOpenLink.textContent = `${baseLabel} ${isExternal ? '↗' : '→'}`;
          dockOpenLink.hidden = false;
        } else {
          dockOpenLink.hidden = true;
        }
      }

      if (el.id) {
        try {
          window.history.replaceState(null, '', `#${encodeURIComponent(el.id)}`);
          setHashBySpotlight = true;
        } catch (_) {}
      }

      if (statusEl && config.getPickLabel) {
        statusEl.textContent = config.getPickLabel(el);
      }

      setDockVisible(true);
      dockClearBtn.hidden = false;

      window.requestAnimationFrame(() => {
        alignInSafeViewport(el);
        if (sourceBtn !== dockRandomBtn) {
          el.focus({ preventScroll: true });
        }
        updateDockAndFocus();
      });
    }

    function pickRandom(e) {
      const pool = visibleItems();
      if (pool.length < 2) return;
      const choices = pool.filter(el => el !== lastPicked);
      const pick = choices[Math.floor(Math.random() * choices.length)];
      spotlightItem(pick, e?.currentTarget);
    }

    triggerBtn.addEventListener('click', pickRandom);
    dockRandomBtn.addEventListener('click', pickRandom);

    dockTopBtn.addEventListener('click', () => {
      const useInstant = reducedMotion.matches || window.scrollY > window.innerHeight * 1.4;
      clearSpotlight(true, false);
      window.scrollTo({ top: 0, behavior: useInstant ? 'instant' : 'smooth' });
      window.requestAnimationFrame(() => triggerBtn.focus({ preventScroll: true }));
    });

    dockClearBtn.addEventListener('click', () => {
      clearSpotlight(true, true);
    });

    // Clear smooth-scroll settle guard as soon as the user manually scrolls or touches
    function cancelSettleOnUserInput() {
      if (activeItem && settlingUntil > 0) {
        settlingUntil = 0;
        queueDockUpdate();
      }
    }
    window.addEventListener('wheel', cancelSettleOnUserInput, { passive: true });
    window.addEventListener('touchstart', cancelSettleOnUserInput, { passive: true });

    // Dismiss spotlight if mobile menu opens so dock never overlaps the drawer
    if (mobileMenu) {
      mobileMenu.addEventListener('toggle', () => {
        if (mobileMenu.open && activeItem) clearSpotlight(true, false);
      });
    }

    // Clicking anywhere outside the spotlighted item & dock exits focus mode cleanly;
    // tapping a dimmed link while in focus mode dismisses spotlight instead of hijacking navigation
    document.addEventListener('click', (e) => {
      if (!activeItem) return;
      if (activeItem.contains(e.target) || dock.contains(e.target) || triggerBtn.contains(e.target)) return;
      if (container.classList.contains('is-focus-active') && container.contains(e.target) && e.target.closest('a[href]')) {
        e.preventDefault();
      }
      clearSpotlight(true, false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeItem) {
        clearSpotlight(true, true);
      }
    });

    window.addEventListener('scroll', queueDockUpdate, { passive: true });
    window.addEventListener('resize', queueDockUpdate);
    syncTriggerAvailability();
    updateDockAndFocus();

    if (config.autoTriggerParam) {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get(config.autoTriggerParam) === '1') {
          params.delete(config.autoTriggerParam);
          const cleanSearch = params.toString();
          const cleanUrl = window.location.pathname + (cleanSearch ? '?' + cleanSearch : '') + window.location.hash;
          window.history.replaceState(null, '', cleanUrl);
          pickRandom();
        }
      } catch (_) {}
    }

    return {
      clear: (restoreStatus = true) => clearSpotlight(restoreStatus),
      refresh: syncTriggerAvailability,
      spotlight: spotlightItem
    };
  };

  // 8. Random essay navigation on individual essay pages (Coaching Formspree AJAX is handled by coaching-contact.js)
  const randomArticleBtn = document.getElementById('random-article-btn');
  if (randomArticleBtn) {
    randomArticleBtn.addEventListener('click', () => {
      const current = randomArticleBtn.dataset.currentEssay || '';
      const pool = (window.WILLIS_ESSAYS || []).filter(slug => slug !== current);
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      window.location.href = pick;
    });
  }

  // 9. Gratitude Pocket Notebook (5-weekday tally strip, roving tabindex, spotlight sync, permalink copy)
  const gratitudeNotebookList = document.getElementById('gratitude-list');
  if (gratitudeNotebookList && gratitudeNotebookList.dataset.notebook === 'true') {
    const preview = document.getElementById('tally-preview');
    const copyStatus = document.getElementById('copy-status');
    const defaultPreviewHtml = preview ? preview.innerHTML : '';
    const tallyCells = Array.from(document.querySelectorAll('.tally-cell'));
    const cellByNoteId = new Map(tallyCells.map(c => ['note-' + c.dataset.noteNumber, c]));

    function syncCurrentCell(noteId) {
      tallyCells.forEach(c => c.classList.toggle('is-current', Boolean(noteId && ('note-' + c.dataset.noteNumber) === noteId)));
      if (!preview) return;
      const activeCell = noteId ? cellByNoteId.get(noteId) : null;
      if (activeCell) preview.textContent = activeCell.dataset.label;
      else preview.innerHTML = defaultPreviewHtml;
    }

    const spotlight = window.initChaptersSpotlight({
      containerSelector: '#gratitude-list',
      itemSelector: 'article.gratitude-entry',
      triggerSelector: '#random-gratitude-btn',
      statusSelector: '#gratitude-status',
      againLabel: 'Random again',
      getCountLabel: (n) => n === 1 ? '1 note' : n + ' notes',
      getPickLabel: (el) => 'Gratitude note #' + (el.dataset.noteNumber || el.id.replace('note-', '')) + ' selected'
    });

    new MutationObserver(() => {
      const active = gratitudeNotebookList.querySelector('article.gratitude-entry.is-spotlight');
      syncCurrentCell(active ? active.id : null);
    }).observe(gratitudeNotebookList, { subtree: true, attributes: true, attributeFilter: ['class'] });

    tallyCells.forEach((cell, idx) => {
      cell.addEventListener('mouseenter', () => { if (preview) preview.textContent = cell.dataset.label; });
      cell.addEventListener('mouseleave', () => {
        if (!preview) return;
        const active = gratitudeNotebookList.querySelector('article.gratitude-entry.is-spotlight');
        if (active && cellByNoteId.has(active.id)) preview.textContent = cellByNoteId.get(active.id).dataset.label;
        else preview.innerHTML = defaultPreviewHtml;
      });
      cell.addEventListener('focus', () => { if (preview) preview.textContent = cell.dataset.label; });
      cell.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight') next = Math.min(tallyCells.length - 1, idx + 5);
        else if (e.key === 'ArrowLeft') next = Math.max(0, idx - 5);
        else if (e.key === 'ArrowDown') next = Math.min(tallyCells.length - 1, idx + 1);
        else if (e.key === 'ArrowUp') next = Math.max(0, idx - 1);
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tallyCells.length - 1;
        if (next !== null && next !== idx) {
          e.preventDefault();
          tallyCells[idx].tabIndex = -1;
          tallyCells[next].tabIndex = 0;
          tallyCells[next].focus();
        }
      });
      cell.addEventListener('click', (e) => {
        e.stopPropagation();
        const target = document.getElementById('note-' + cell.dataset.noteNumber);
        if (!target) return;
        tallyCells.forEach(c => { c.tabIndex = -1; });
        cell.tabIndex = 0;
        spotlight?.spotlight(target, cell);
      });
    });

    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (_) { return false; }
    }

    document.querySelectorAll('.note-permalink-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const num = btn.dataset.noteNumber;
        const id = 'note-' + num;
        const url = location.origin + location.pathname + '#' + id;
        const ok = await copyText(url);
        if (!ok) return;
        const pill = btn.closest('.gratitude-title-wrap')?.querySelector('.copied-pill');
        if (pill) {
          clearTimeout(pill._t1);
          clearTimeout(pill._t2);
          pill.textContent = 'Copied';
          pill.classList.add('is-shown');
          if (copyStatus) copyStatus.textContent = 'Link copied for Gratitude note #' + num;
          pill._t1 = setTimeout(() => {
            pill.classList.remove('is-shown');
            pill._t2 = setTimeout(() => { pill.textContent = ''; }, 200);
          }, 1500);
        }
      });
    });
  }

  // 10. Hero Daily Joy Specimen (12 distinct <=120-char verbatim notes, Fisher-Yates deck, 0px CLS)
  const joyBtn = document.getElementById('joy-shuffle-btn');
  const joyLink = document.getElementById('joy-note-link');
  const joyDate = document.getElementById('joy-note-date');
  const joyText = document.getElementById('joy-note-text');
  const joyStatus = document.getElementById('joy-live-status');
  if (joyBtn && joyLink && joyDate && joyText) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const JOYS = [
      { num: 126, iso: '2026-12-28', date: '28 Dec 2026', text: 'Had a lot of fun with the kids and the neighbor’s kids. Impromptu cycling along ECP and gaming session. Great fun!' },
      { num: 124, iso: '2026-12-24', date: '24 Dec 2026', text: 'Delivered an artwork for a customer and had a chance for the girls to tour his office. Super grateful.' },
      { num: 122, iso: '2026-12-22', date: '22 Dec 2026', text: 'I really, really married the right person. I’m so effing lucky. Thank you for letting me meet her!!' },
      { num: 121, iso: '2026-12-21', date: '21 Dec 2026', text: 'Watched Harry Potter, and it seems like the kids are getting interested too.' },
      { num: 116, iso: '2026-12-14', date: '14 Dec 2026', text: 'Brought the 3 girls to cycle and scoot to the playground beside the beach. Fun and therapeutic.' },
      { num: 115, iso: '2026-12-11', date: '11 Dec 2026', text: 'Being able to care for others is a gift. Thankful I’m able to do it for loved ones.' },
      { num: 112, iso: '2026-12-08', date: '8 Dec 2026', text: 'Much needed run and gym session in the morning. Can’t wait to play tennis when time permits.' },
      { num: 110, iso: '2026-12-04', date: '4 Dec 2026', text: 'Go-karting was fun. The staff were kind enough to give the kids a few extra laps.' },
      { num: 109, iso: '2026-12-03', date: '3 Dec 2026', text: 'Had nasi lemak for dinner. Kids want it again. Adults seem OK to comply.' },
      { num: 108, iso: '2026-12-02', date: '2 Dec 2026', text: 'My girls were very kind to a boy after seeing his mom cry. It showed real empathy on their part. I’m so proud of them.' },
      { num: 106, iso: '2026-11-30', date: '30 Nov 2026', text: 'Went ice skating with the kids. Two of them were first-timers, and all of them showed grit.' },
      { num: 104, iso: '2026-11-26', date: '26 Nov 2026', text: 'We did some baking today. All three girls baked something, and they looked adorable in their mini chef outfits.' }
    ];

    function buildDeck(excludeIdx) {
      const idxs = JOYS.map((_, i) => i).filter(i => i !== excludeIdx);
      for (let i = idxs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
      }
      return idxs;
    }

    joyBtn.hidden = false;
    let currentIdx = 0;
    let deck = buildDeck(0);
    let swapTimer = null;
    let spinTimer = null;

    joyBtn.addEventListener('click', () => {
      if (!deck.length) deck = buildDeck(currentIdx);
      const nextIdx = deck.pop();
      currentIdx = nextIdx;
      const item = JOYS[currentIdx];
      clearTimeout(swapTimer);
      clearTimeout(spinTimer);

      const commit = () => {
        joyLink.textContent = 'Daily gratitude · #' + item.num;
        joyLink.href = '/gratitude.html#note-' + item.num;
        joyDate.textContent = item.date;
        joyDate.setAttribute('datetime', item.iso);
        joyText.textContent = item.text;
        joyText.classList.remove('is-fading');
        if (joyStatus) joyStatus.textContent = 'Daily gratitude #' + item.num + ', ' + item.date + ': ' + item.text;
      };

      if (reducedMotion.matches) {
        commit();
        return;
      }
      joyBtn.classList.add('is-spinning');
      spinTimer = setTimeout(() => joyBtn.classList.remove('is-spinning'), 260);
      joyText.classList.add('is-fading');
      swapTimer = setTimeout(commit, 130);
    });
  }

  // 11. Interactive Tech in Asia Hairline Timeline (shared by Home & Work; click + keyboard only)
  document.querySelectorAll('[data-tia-timeline]').forEach(root => {
    const tabs = Array.from(root.querySelectorAll('.timeline-node[role="tab"]'));
    const panel = root.querySelector('.timeline-panel');
    const caption = root.querySelector('.timeline-caption');
    if (!tabs.length || !panel || !caption) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const MILESTONES = [
      'Started as Penn Olson at 23, pivoted to cover Asia’s tech scene, and raised seed funding from East Ventures.',
      'Joined Y Combinator Winter 2015—batchmates included GitLab, Razorpay, and GrubMarket.',
      'Acquired by SPH Media in Jan 2024; stepped down as CEO in Mar 2026 after 16 years.'
    ];

    let activeMs = 0;
    let msTimer = null;

    function selectMilestone(idx, shouldFocus) {
      if (idx === activeMs) {
        if (shouldFocus) tabs[idx].focus();
        return;
      }
      activeMs = idx;
      tabs.forEach((tab, i) => {
        const on = i === idx;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[idx].id);
      if (shouldFocus) tabs[idx].focus();

      clearTimeout(msTimer);
      if (reducedMotion.matches) {
        caption.textContent = MILESTONES[idx];
        return;
      }
      caption.classList.add('is-fading');
      msTimer = setTimeout(() => {
        caption.textContent = MILESTONES[idx];
        caption.classList.remove('is-fading');
      }, 120);
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectMilestone(idx, false));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); selectMilestone((idx + 1) % tabs.length, true); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); selectMilestone((idx - 1 + tabs.length) % tabs.length, true); }
        else if (e.key === 'Home') { e.preventDefault(); selectMilestone(0, true); }
        else if (e.key === 'End') { e.preventDefault(); selectMilestone(tabs.length - 1, true); }
      });
    });
  });

  // 12. Quiet Singapore Footer Clock (Intl Asia/Singapore, hourCycle h23, static fallback "Singapore")
  const sgClockEls = document.querySelectorAll('[data-sg-clock]');
  if (sgClockEls.length) {
    function updateSgClock() {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Singapore',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23'
        }).format(new Date());
        sgClockEls.forEach(el => { el.textContent = 'Singapore, ' + formatted + ' SGT'; });
      } catch (_) {}
    }
    updateSgClock();
    window.setInterval(updateSgClock, 30000);
  }
})();
