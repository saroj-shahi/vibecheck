(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const liveRegion = document.getElementById('vc-live-status');

  function pulseEase(el, cls = 'is-entering', delayMs = 0) {
    if (!el || prefersReducedMotion) return;
    el.classList.remove(cls);
    el.style.animationDelay = delayMs > 0 ? `${delayMs}ms` : '';
    void el.offsetWidth;
    el.classList.add(cls);
  }

  /* 1. Dark / Light Liquid Glass theme toggle */
  const themeToggle = document.querySelector('[data-theme-toggle]');
  themeToggle?.addEventListener('click', () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    const next = isLight ? 'dark' : 'light';
    if (next === 'light') {
      document.documentElement.dataset.theme = 'light';
    } else {
      delete document.documentElement.dataset.theme;
    }
    try {
      window.localStorage.setItem('vc-theme', next);
    } catch {
      // ignore storage restrictions
    }
    if (liveRegion) liveRegion.textContent = `Switched to ${next} appearance.`;
  });

  /* 2. Copy-to-clipboard with contextual blur + scale check swap */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  document.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.getAttribute('data-copy');
    if (!text) return;

    try {
      await copyText(text);
      const labelEl = btn.querySelector('[data-copy-label]');
      const original = labelEl ? labelEl.textContent : '';
      btn.classList.add('is-copied');
      if (labelEl) labelEl.textContent = 'Copied';
      if (liveRegion) liveRegion.textContent = 'Copied to clipboard.';
      window.clearTimeout(btn._copyTimer);
      btn._copyTimer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
        if (labelEl && original) labelEl.textContent = original;
      }, 1800);
    } catch {
      if (liveRegion) liveRegion.textContent = 'Copy failed.';
    }
  });

  /* 3. Mobile navigation drawer */
  const navToggle = document.querySelector('[data-nav-toggle]');
  const mobileDrawer = document.querySelector('[data-mobile-drawer]');
  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mobileDrawer.addEventListener('click', (event) => {
      if (event.target.closest('a')) {
        mobileDrawer.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* 4. Sliding Liquid Glass segmented pill indicator */
  function positionSegIndicator(group) {
    const indicator = group.querySelector('.seg-indicator');
    const active = group.querySelector('.seg-btn[aria-selected="true"]');
    if (!indicator || !active) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft - 4}px)`;
  }

  const segGroups = Array.from(document.querySelectorAll('[data-seg-group]'));
  const syncAllIndicators = () => segGroups.forEach(positionSegIndicator);
  window.requestAnimationFrame(syncAllIndicators);
  window.addEventListener('resize', syncAllIndicators);

  /* 5. Pointer-tracking Liquid Glass specular sheen & proximity glow */
  if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.liquid-glass--interactive').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });

    document.querySelectorAll('[data-proximity-grid]').forEach((grid) => {
      const cards = Array.from(grid.querySelectorAll('.liquid-glass--interactive'));
      grid.addEventListener('pointermove', (e) => {
        for (const card of cards) {
          if (card.hidden) continue;
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
          card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
        }
      });
    });
  }

  /* 6. Quiet scroll choreography (IntersectionObserver) */
  const scrollReveals = Array.from(document.querySelectorAll('.reveal-on-scroll'));
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    scrollReveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    scrollReveals.forEach((el) => observer.observe(el));
  }

  /* 7. Hero Interactive macOS Menu Bar + Spring Popover */
  const stage = document.querySelector('[data-menubar-stage]');
  const popoverToggle = document.querySelector('[data-popover-toggle]');
  const heroPopover = document.querySelector('[data-hero-popover]');
  const barRingArc = document.querySelector('[data-bar-ring-arc]');
  const barCulprit = document.querySelector('[data-bar-culprit]');
  const popRingArc = document.querySelector('[data-popover-ring-arc]');
  const popTitle = document.querySelector('[data-popover-title]');
  const popVerdict = document.querySelector('[data-popover-verdict]');
  const stageHeadline = document.querySelector('[data-stage-headline]');
  const stageCopy = document.querySelector('[data-stage-copy]');

  const MOOD_PRESETS = {
    vibing: {
      title: 'Vibing',
      color: '#3DE0B5',
      barOffset: '6',
      popOffset: '12',
      culprit: '',
      headline: 'Monochrome when calm. Honest when busy.',
      copy: 'Switch your Mac’s mood below or click the ring in the menu bar above to morph the Liquid Glass deck open and closed.',
      verdict: 'Your Mac is vibing. WindowServer is loudest at 32% CPU.',
    },
    mid: {
      title: 'Mid',
      color: '#FFC542',
      barOffset: '17',
      popOffset: '34',
      culprit: 'CPU 72%',
      headline: 'Color and culprit badge appear only when warranted.',
      copy: 'Two-sample hysteresis prevents flicker. A compact badge names the busy subsystem so you never have to squint.',
      verdict: 'Kinda mid: CPU has been busy at 72% (Xcode).',
    },
    cooked: {
      title: 'Cooked',
      color: '#FF5A5F',
      barOffset: '29',
      popOffset: '58',
      culprit: '94 °C',
      headline: 'Thermal throttling or swap? One glance tells you.',
      copy: 'Critical states turn the ring red and put the loudest culprit—plus one-click quit or dev-server stop—at the top.',
      verdict: 'Your Mac is cooked: running hot at 94 °C.',
    },
  };

  function applyHeroMood(key) {
    const preset = MOOD_PRESETS[key];
    if (!preset) return;
    stage?.setAttribute('data-mood', key);

    document.querySelectorAll('[data-mood-select]').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.getAttribute('data-mood-select') === key ? 'true' : 'false');
    });
    const group = document.querySelector('[data-mood-select]')?.closest('[data-seg-group]');
    if (group) positionSegIndicator(group);

    if (barRingArc) {
      barRingArc.setAttribute('stroke', preset.color);
      barRingArc.style.strokeDashoffset = preset.barOffset;
    }
    if (popRingArc) {
      popRingArc.setAttribute('stroke', preset.color);
      popRingArc.style.strokeDashoffset = preset.popOffset;
    }
    if (barCulprit) {
      if (preset.culprit) {
        barCulprit.textContent = preset.culprit;
        barCulprit.style.color = preset.color;
        barCulprit.style.background = 'rgba(0, 0, 0, 0.25)';
        barCulprit.classList.add('is-visible');
      } else {
        barCulprit.textContent = '';
        barCulprit.classList.remove('is-visible');
      }
    }
    if (popTitle) popTitle.textContent = preset.title;
    if (popVerdict) {
      popVerdict.textContent = preset.verdict;
      pulseEase(popVerdict, 'vc-text-ease');
    }
    if (stageHeadline) {
      stageHeadline.textContent = preset.headline;
      pulseEase(stageHeadline, 'vc-text-ease');
    }
    if (stageCopy) {
      stageCopy.textContent = preset.copy;
      pulseEase(stageCopy, 'vc-text-ease');
    }
  }

  document.querySelectorAll('[data-mood-select]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyHeroMood(btn.getAttribute('data-mood-select'));
      if (heroPopover?.classList.contains('is-closed')) {
        heroPopover.classList.remove('is-closed');
        popoverToggle?.setAttribute('aria-expanded', 'true');
      }
    });
  });

  popoverToggle?.addEventListener('click', () => {
    if (!heroPopover) return;
    const isClosed = heroPopover.classList.toggle('is-closed');
    popoverToggle.setAttribute('aria-expanded', isClosed ? 'false' : 'true');
  });

  /* Popover Keep Awake, Quick Controls, Brightness, and Tile Drill-Down */
  const awakeBtn = document.querySelector('[data-awake-toggle]');
  const awakePill = document.querySelector('[data-awake-pill]');
  awakeBtn?.addEventListener('click', () => {
    const next = awakeBtn.getAttribute('aria-pressed') !== 'true';
    awakeBtn.setAttribute('aria-pressed', next ? 'true' : 'false');
    awakeBtn.classList.toggle('is-on', next);
    if (awakePill) awakePill.hidden = !next;
  });
  if (awakeBtn?.getAttribute('aria-pressed') === 'true') {
    awakeBtn.classList.add('is-on');
  }

  document.querySelectorAll('[data-quick-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    });
  });

  const brightSlider = document.querySelector('[data-brightness-slider]');
  const brightVal = document.querySelector('[data-brightness-val]');
  brightSlider?.addEventListener('input', () => {
    if (brightVal) brightVal.textContent = `${brightSlider.value}%`;
  });

  const popHome = document.querySelector('[data-popover-home]');
  const popDetail = document.querySelector('[data-popover-detail]');
  const popBack = document.querySelector('[data-popover-back]');
  const detailTitle = document.querySelector('[data-detail-title]');
  const detailVal = document.querySelector('[data-detail-val]');
  const detailBar = document.querySelector('[data-detail-bar]');
  const detailText = document.querySelector('[data-detail-text]');

  document.querySelectorAll('[data-deck-tile]').forEach((tile) => {
    tile.addEventListener('click', () => {
      if (!popHome || !popDetail) return;
      if (detailTitle) detailTitle.textContent = tile.getAttribute('data-tile-title') ?? '';
      if (detailVal) detailVal.textContent = tile.getAttribute('data-tile-val') ?? '';
      if (detailBar) detailBar.style.width = tile.getAttribute('data-tile-bar') ?? '50%';
      if (detailText) detailText.textContent = tile.getAttribute('data-tile-detail') ?? '';
      popHome.hidden = true;
      popDetail.hidden = false;
      pulseEase(popDetail, 'is-entering');
    });
  });

  popBack?.addEventListener('click', () => {
    if (!popHome || !popDetail) return;
    popDetail.hidden = true;
    popHome.hidden = false;
    pulseEase(popHome, 'is-entering');
  });

  /* 8. Bento Micro-Demos */
  // Card 1: ⌘K Command Palette
  const cmdRows = Array.from(document.querySelectorAll('[data-cmd-row]'));
  const cmdToast = document.querySelector('[data-cmd-toast]');
  cmdRows.forEach((row) => {
    row.addEventListener('click', () => {
      cmdRows.forEach((r) => r.classList.remove('is-active'));
      row.classList.add('is-active');
      if (cmdToast) {
        cmdToast.textContent = row.getAttribute('data-cmd-result') ?? '';
        pulseEase(cmdToast, 'vc-text-ease');
      }
    });
  });

  // Card 2: AI Agents switcher
  const AGENT_DATA = {
    claude: {
      tokens: '151M tokens',
      path: '~/.claude',
      bar: '65%',
      forecast: '5-hour window: 65% left · Runs out ~7:03 PM at current pace',
    },
    codex: {
      tokens: '48.2M tokens',
      path: '~/.codex',
      bar: '82%',
      forecast: 'Daily quota: 82% left · On pace to last until reset',
    },
    copilot: {
      tokens: '19.4M tokens',
      path: '~/.copilot',
      bar: '91%',
      forecast: 'Monthly allowance: 91% left · 14 active CLI sessions today',
    },
    opencode: {
      tokens: '12.8M tokens',
      path: '~/.local/share/opencode',
      bar: '44%',
      forecast: 'Local session log parsed · Zero cloud calls or tokens sent',
    },
    antigravity: {
      tokens: '63.5M tokens',
      path: '~/.gemini/antigravity',
      bar: '76%',
      forecast: 'Model quota: 76% left · Agent Watch auto keep-awake ready',
    },
  };

  const agentTokens = document.querySelector('[data-agent-tokens]');
  const agentPath = document.querySelector('[data-agent-path]');
  const agentBar = document.querySelector('[data-agent-bar]');
  const agentForecast = document.querySelector('[data-agent-forecast]');

  document.querySelectorAll('[data-agent-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-agent-tab');
      const info = AGENT_DATA[key];
      if (!info) return;
      document.querySelectorAll('[data-agent-tab]').forEach((b) => {
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      const group = btn.closest('[data-seg-group]');
      if (group) positionSegIndicator(group);
      if (agentTokens) {
        agentTokens.textContent = info.tokens;
        pulseEase(agentTokens, 'vc-text-ease');
      }
      if (agentPath) agentPath.textContent = info.path;
      if (agentBar) agentBar.style.width = info.bar;
      if (agentForecast) {
        agentForecast.textContent = info.forecast;
        pulseEase(agentForecast, 'vc-text-ease');
      }
    });
  });

  // Card 3: Keep Awake duration dial & switch
  const bentoAwakeSwitch = document.querySelector('[data-bento-awake-switch]');
  const awakeStatus = document.querySelector('[data-awake-status]');
  const dialButtons = Array.from(document.querySelectorAll('[data-dial-dur]'));
  let selectedDur = '1h';

  function updateAwakeSummary() {
    const active = bentoAwakeSwitch?.getAttribute('aria-checked') === 'true';
    if (awakeStatus) {
      awakeStatus.textContent = active ? `Assertion active · ${selectedDur}` : 'Sleep timer normal';
    }
  }

  bentoAwakeSwitch?.addEventListener('click', () => {
    const next = bentoAwakeSwitch.getAttribute('aria-checked') !== 'true';
    bentoAwakeSwitch.setAttribute('aria-checked', next ? 'true' : 'false');
    updateAwakeSummary();
  });

  dialButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedDur = btn.getAttribute('data-dial-dur') ?? '1h';
      dialButtons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (bentoAwakeSwitch) bentoAwakeSwitch.setAttribute('aria-checked', 'true');
      updateAwakeSummary();
    });
  });

  // Card 4: Alerts slider & Call Guard switch
  const thresholdSlider = document.querySelector('[data-threshold-slider]');
  const thresholdVal = document.querySelector('[data-threshold-val]');
  thresholdSlider?.addEventListener('input', () => {
    if (thresholdVal) thresholdVal.textContent = `${thresholdSlider.value}%`;
  });

  const callGuardSwitch = document.querySelector('[data-callguard-switch]');
  const callGuardLabel = document.querySelector('[data-callguard-label]');
  callGuardSwitch?.addEventListener('click', () => {
    const next = callGuardSwitch.getAttribute('aria-checked') !== 'true';
    callGuardSwitch.setAttribute('aria-checked', next ? 'true' : 'false');
    if (callGuardLabel) {
      callGuardLabel.textContent = next ? 'Call Guard active during calls' : 'Call Guard paused';
    }
  });

  // Card 5: Built-in extras switcher
  document.querySelectorAll('[data-extra-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-extra-tab');
      document.querySelectorAll('[data-extra-tab]').forEach((b) => {
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      const group = btn.closest('[data-seg-group]');
      if (group) positionSegIndicator(group);
      document.querySelectorAll('[data-extra-panel]').forEach((p) => {
        const active = p.getAttribute('data-extra-panel') === id;
        p.hidden = !active;
        if (active) pulseEase(p, 'is-entering');
      });
    });
  });

  /* 9. Hero Mood Dial pointer tilt & Real App Screenshot Gallery */
  const heroDial = document.querySelector('[data-hero-dial]');
  if (heroDial && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
    const dialWrap = heroDial.parentElement;
    dialWrap?.addEventListener('pointermove', (e) => {
      const rect = heroDial.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      heroDial.style.transform = `rotateX(${(-y * 14).toFixed(2)}deg) rotateY(${(x * 14).toFixed(2)}deg) scale(1.04)`;
    });
    dialWrap?.addEventListener('pointerleave', () => {
      heroDial.style.transform = '';
    });
  }

  const galleryScript = document.getElementById('vc-gallery-data');
  let galleryShots = null;
  if (galleryScript?.textContent) {
    try {
      galleryShots = JSON.parse(galleryScript.textContent);
    } catch {
      galleryShots = null;
    }
  }

  const shotLightbox = document.getElementById('vc-shot-lightbox');
  const lbTitle = shotLightbox?.querySelector('[data-lightbox-title]');
  const lbImg = shotLightbox?.querySelector('[data-lightbox-img]');
  const lbCaption = shotLightbox?.querySelector('[data-lightbox-caption]');

  function openShotLightbox(shot) {
    if (!shotLightbox || !shot) return;
    if (lbTitle) lbTitle.textContent = shot.tag ? `${shot.title} · ${shot.tag}` : shot.title;
    if (lbImg) {
      lbImg.src = shot.image;
      lbImg.alt = shot.alt || shot.title || '';
    }
    if (lbCaption) lbCaption.textContent = shot.alt || '';
    shotLightbox.showModal();
  }

  shotLightbox?.querySelector('[data-close-lightbox]')?.addEventListener('click', () => shotLightbox.close());
  shotLightbox?.addEventListener('click', (e) => {
    if (e.target === shotLightbox) shotLightbox.close();
  });

  if (Array.isArray(galleryShots) && galleryShots.length >= 3) {
    const leftShot = document.querySelector('[data-shot-card="left"]');
    const centerShot = document.querySelector('[data-shot-card="center"]');
    const rightShot = document.querySelector('[data-shot-card="right"]');
    const shotTabs = Array.from(document.querySelectorAll('[data-shot-tab]'));
    let currentShotIdx = Math.max(0, galleryShots.findIndex((s) => s.id === 'deck'));

    function updateShotCard(card, shot) {
      if (!card || !shot) return;
      const frame = card.querySelector('.shot-card__frame');
      const img = card.querySelector('img');
      const title = card.querySelector('[data-shot-title]');
      const tag = card.querySelector('[data-shot-tag]');
      if (frame) frame.setAttribute('data-aspect', shot.aspect || 'portrait');
      if (img) {
        const nextSrc = new URL(shot.image, window.location.href).href;
        if (img.src !== nextSrc && !prefersReducedMotion) {
          img.classList.add('is-swapping');
          const clearSwap = () => img.classList.remove('is-swapping');
          img.addEventListener('load', clearSwap, { once: true });
          window.setTimeout(clearSwap, 160);
        }
        img.src = shot.image;
        img.alt = shot.alt;
      }
      if (title) title.textContent = shot.title;
      if (tag) tag.textContent = shot.tag;
    }

    function renderShotStage(index) {
      const n = galleryShots.length;
      currentShotIdx = ((index % n) + n) % n;
      updateShotCard(leftShot, galleryShots[(currentShotIdx - 1 + n) % n]);
      updateShotCard(centerShot, galleryShots[currentShotIdx]);
      updateShotCard(rightShot, galleryShots[(currentShotIdx + 1) % n]);

      const activeId = galleryShots[currentShotIdx].id;
      let activeTab = null;
      shotTabs.forEach((tab) => {
        const match = tab.getAttribute('data-shot-tab') === activeId;
        tab.setAttribute('aria-selected', match ? 'true' : 'false');
        if (match) activeTab = tab;
      });
      const group = shotTabs[0]?.closest('[data-seg-group]');
      const indicator = group?.querySelector('.seg-indicator');
      if (group && indicator) {
        if (activeTab) {
          indicator.style.opacity = '1';
          positionSegIndicator(group);
        } else {
          indicator.style.opacity = '0';
        }
      }
    }

    shotTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.getAttribute('data-shot-tab');
        const idx = galleryShots.findIndex((s) => s.id === id);
        if (idx !== -1) renderShotStage(idx);
      });
    });

    leftShot?.addEventListener('click', () => renderShotStage(currentShotIdx - 1));
    rightShot?.addEventListener('click', () => renderShotStage(currentShotIdx + 1));
    centerShot?.addEventListener('click', () => openShotLightbox(galleryShots[currentShotIdx]));

    document.querySelectorAll('[data-eco-shot]').forEach((tile) => {
      tile.addEventListener('click', () => {
        const shotId = tile.getAttribute('data-eco-shot');
        const shot = galleryShots.find((s) => s.id === shotId);
        if (shot) openShotLightbox(shot);
      });
    });
  }

  /* 9b. Raycast-style Ecosystem Matrix category filter */
  const ecoFilterTabs = Array.from(document.querySelectorAll('[data-eco-filter]'));
  const ecoTiles = Array.from(document.querySelectorAll('[data-eco-cat]'));
  ecoFilterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cat = tab.getAttribute('data-eco-filter');
      ecoFilterTabs.forEach((t) => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
      const group = tab.closest('[data-seg-group]');
      if (group) positionSegIndicator(group);
      let visibleIdx = 0;
      ecoTiles.forEach((tile) => {
        const show = cat === 'all' || tile.getAttribute('data-eco-cat') === cat;
        tile.hidden = !show;
        if (show) {
          pulseEase(tile, 'is-entering', Math.min(visibleIdx * 24, 160));
          visibleIdx += 1;
        }
      });
    });
  });

  /* 9c. Site-Wide Raycast ⌘K Command Palette */
  const cmdkDialog = document.getElementById('vc-site-cmdk');
  const cmdkInput = cmdkDialog?.querySelector('[data-cmdk-input]');
  const cmdkItems = Array.from(cmdkDialog?.querySelectorAll('[data-cmdk-action]') ?? []);

  function visibleCmdkItems() {
    return cmdkItems.filter((item) => !item.hidden);
  }

  function setCmdkSelection(targetItem) {
    cmdkItems.forEach((item) => {
      const active = item === targetItem;
      item.classList.toggle('is-selected', active);
      item.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  function openCmdk() {
    if (!cmdkDialog) return;
    if (cmdkInput) cmdkInput.value = '';
    cmdkItems.forEach((item) => {
      item.hidden = false;
    });
    setCmdkSelection(cmdkItems[0]);
    if (!cmdkDialog.open) cmdkDialog.showModal();
    cmdkInput?.focus();
  }

  function runCmdkAction(action) {
    if (!action) return;
    cmdkDialog?.close();
    if (action === 'copy-brew') {
      copyText('brew install --cask saroj-shahi/tap/vibecheck').then(() => {
        if (liveRegion) liveRegion.textContent = 'Copied Homebrew install command.';
      }).catch(() => {});
    } else if (action.startsWith('scroll:')) {
      const target = document.querySelector(action.slice(7));
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      } else {
        window.location.href = `/${action.slice(7)}`;
      }
    } else if (action.startsWith('goto:')) {
      window.location.href = action.slice(5);
    } else if (action === 'open-demo') {
      document.querySelector('[data-open-demo]')?.click();
    } else if (action === 'toggle-theme') {
      themeToggle?.click();
    } else if (action.startsWith('mood:')) {
      const mood = action.slice(5);
      applyHeroMood(mood);
      stage?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
    } else if (action.startsWith('external:')) {
      window.open(action.slice(9), '_blank', 'noopener,noreferrer');
    }
  }

  document.querySelectorAll('[data-open-cmdk]').forEach((btn) => {
    btn.addEventListener('click', openCmdk);
  });

  cmdkInput?.addEventListener('input', () => {
    const q = cmdkInput.value.trim().toLowerCase();
    cmdkItems.forEach((item) => {
      const haystack = item.getAttribute('data-cmdk-text') ?? '';
      item.hidden = Boolean(q) && !haystack.includes(q);
    });
    const first = visibleCmdkItems()[0] ?? null;
    setCmdkSelection(first);
  });

  cmdkItems.forEach((item) => {
    item.addEventListener('pointerenter', () => setCmdkSelection(item));
    item.addEventListener('click', () => runCmdkAction(item.getAttribute('data-cmdk-action')));
  });

  cmdkDialog?.addEventListener('click', (e) => {
    if (e.target === cmdkDialog) cmdkDialog.close();
  });

  cmdkDialog?.addEventListener('keydown', (e) => {
    const visible = visibleCmdkItems();
    if (!visible.length) return;
    const idx = Math.max(0, visible.findIndex((i) => i.classList.contains('is-selected')));
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = visible[(idx + 1) % visible.length];
      setCmdkSelection(next);
      next.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = visible[(idx - 1 + visible.length) % visible.length];
      setCmdkSelection(prev);
      prev.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCmdkAction(visible[idx]?.getAttribute('data-cmdk-action'));
    }
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && key === 'k') {
      const activeTag = document.activeElement?.tagName;
      const inCmdk = Boolean(document.activeElement?.closest('#vc-site-cmdk'));
      if (!inCmdk && (activeTag === 'INPUT' || activeTag === 'TEXTAREA')) return;
      e.preventDefault();
      if (cmdkDialog?.open) {
        cmdkDialog.close();
      } else {
        openCmdk();
      }
      document.querySelectorAll('[data-keycap="cmd"], [data-keycap="k"]').forEach((k) => {
        k.classList.add('is-pressed');
        window.setTimeout(() => k.classList.remove('is-pressed'), 160);
      });
    } else if (e.key === 'Escape') {
      document.querySelectorAll('[data-keycap="esc"]').forEach((k) => {
        k.classList.add('is-pressed');
        window.setTimeout(() => k.classList.remove('is-pressed'), 160);
      });
      if (popDetail && !popDetail.hidden && !cmdkDialog?.open) {
        popDetail.hidden = true;
        if (popHome) {
          popHome.hidden = false;
          pulseEase(popHome, 'is-entering');
        }
      }
    }
  });

  /* 10. Install tabs */
  document.querySelectorAll('[data-install-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const id = tab.getAttribute('data-install-tab');
      document.querySelectorAll('[data-install-tab]').forEach((t) => {
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      const group = tab.closest('[data-seg-group]');
      if (group) positionSegIndicator(group);
      document.querySelectorAll('[data-install-panel]').forEach((p) => {
        const active = p.getAttribute('data-install-panel') === id;
        p.hidden = !active;
        if (active) pulseEase(p, 'is-entering');
      });
    });
  });

  /* 10. Demo Video Dialog */
  const demoDialog = document.getElementById('vc-demo-dialog');
  const demoVideo = demoDialog?.querySelector('video');
  document.querySelectorAll('[data-open-demo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!demoDialog) return;
      demoDialog.showModal();
      demoVideo?.play().catch(() => {});
    });
  });
  document.querySelectorAll('[data-close-demo]').forEach((btn) => {
    btn.addEventListener('click', () => demoDialog?.close());
  });
  demoDialog?.addEventListener('click', (e) => {
    if (e.target === demoDialog) demoDialog.close();
  });
  demoDialog?.addEventListener('close', () => {
    if (demoVideo) {
      demoVideo.pause();
      demoVideo.currentTime = 0;
    }
  });

  /* 11. Step-by-Step Guide Page (filter, search, lightbox, scroll-spy) */
  const guideRoot = document.querySelector('[data-guide-root]');
  if (guideRoot) {
    const guideSearch = guideRoot.querySelector('[data-guide-search]');
    const guideClear = guideRoot.querySelector('[data-guide-clear]');
    const guideCount = guideRoot.querySelector('[data-guide-count]');
    const guideEmpty = guideRoot.querySelector('[data-guide-empty]');
    const guideReset = guideRoot.querySelector('[data-guide-reset]');
    const guideFilterTabs = Array.from(guideRoot.querySelectorAll('[data-guide-filter]'));
    const guideChapters = Array.from(guideRoot.querySelectorAll('[data-guide-chapter]'));
    const shortcutsCard = guideRoot.querySelector('[data-guide-shortcuts]');
    const tocLinks = Array.from(guideRoot.querySelectorAll('[data-toc-link]'));
    let activeCategory = 'all';

    function applyGuideFilters(animate = true) {
      const q = (guideSearch?.value ?? '').trim().toLowerCase();
      if (guideClear) guideClear.hidden = q.length === 0;

      let shownCount = 0;
      const visibleIds = new Set();

      guideChapters.forEach((chapter) => {
        const cat = chapter.getAttribute('data-guide-cat') || '';
        const text = chapter.getAttribute('data-guide-searchtext') || '';
        const matchesCat = activeCategory === 'all' || cat === activeCategory;
        const matchesQuery = !q || text.includes(q);
        const show = matchesCat && matchesQuery;
        chapter.hidden = !show;
        if (show) {
          visibleIds.add(chapter.id);
          if (animate) pulseEase(chapter, 'is-entering', Math.min(shownCount * 24, 140));
          shownCount += 1;
        }
      });

      if (shortcutsCard) {
        const scText = (shortcutsCard.textContent || '').toLowerCase();
        const showShortcuts = (!q || scText.includes(q)) && (activeCategory === 'all' || activeCategory === 'core');
        shortcutsCard.hidden = !showShortcuts;
        if (showShortcuts) visibleIds.add('shortcuts');
      }

      tocLinks.forEach((link) => {
        const targetId = link.getAttribute('data-toc-link') || '';
        link.hidden = !visibleIds.has(targetId);
      });

      if (guideCount) {
        guideCount.textContent = `Showing ${shownCount} of ${guideChapters.length} chapters`;
      }
      if (guideEmpty) {
        guideEmpty.hidden = shownCount > 0 || Boolean(shortcutsCard && !shortcutsCard.hidden);
      }
    }

    guideFilterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeCategory = tab.getAttribute('data-guide-filter') || 'all';
        guideFilterTabs.forEach((t) => t.setAttribute('aria-selected', t === tab ? 'true' : 'false'));
        const group = tab.closest('[data-seg-group]');
        if (group) positionSegIndicator(group);
        applyGuideFilters(true);
      });
    });

    guideSearch?.addEventListener('input', () => applyGuideFilters(false));

    guideClear?.addEventListener('click', () => {
      if (guideSearch) {
        guideSearch.value = '';
        guideSearch.focus();
      }
      applyGuideFilters(true);
    });

    guideReset?.addEventListener('click', () => {
      if (guideSearch) guideSearch.value = '';
      activeCategory = 'all';
      guideFilterTabs.forEach((t) => {
        t.setAttribute('aria-selected', t.getAttribute('data-guide-filter') === 'all' ? 'true' : 'false');
      });
      const group = guideFilterTabs[0]?.closest('[data-seg-group]');
      if (group) positionSegIndicator(group);
      applyGuideFilters(true);
    });

    guideRoot.querySelectorAll('[data-guide-shot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openShotLightbox({
          image: btn.getAttribute('data-shot-src') || '',
          title: btn.getAttribute('data-shot-title') || '',
          tag: btn.getAttribute('data-shot-tag') || '',
          alt: btn.getAttribute('data-shot-alt') || '',
        });
      });
    });

    const spyTargets = [...guideChapters, ...(shortcutsCard ? [shortcutsCard] : [])];
    if ('IntersectionObserver' in window && spyTargets.length > 0) {
      const spyObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length === 0) return;
          const activeId = visible[0].target.id;
          tocLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-toc-link') === activeId);
          });
        },
        { rootMargin: '-18% 0px -68% 0px', threshold: 0.01 }
      );
      spyTargets.forEach((el) => spyObserver.observe(el));
    }
  }

  /* 12. Progressive GitHub stars & latest tag refresh (textContent only, cached 30m) */
  const repoAttr = document.body.getAttribute('data-repo');
  if (repoAttr) {
    const cacheKey = 'vc_gh_repo_v1';
    const now = Date.now();
    let cached = null;
    try {
      const raw = window.sessionStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && now - parsed.ts < 30 * 60 * 1000) cached = parsed;
      }
    } catch {
      // ignore storage errors
    }

    function applyRepoFreshness(stars, tag) {
      if (typeof stars === 'number' && stars > 0) {
        document.querySelectorAll('[data-gh-stars]').forEach((el) => {
          el.textContent = stars.toLocaleString('en-US');
        });
      }
      if (typeof tag === 'string' && tag.startsWith('v')) {
        document.querySelectorAll('[data-gh-latest-tag]').forEach((el) => {
          el.textContent = tag;
        });
      }
    }

    if (cached) {
      applyRepoFreshness(cached.stars, cached.tag);
    } else {
      Promise.allSettled([
        fetch(`https://api.github.com/repos/${repoAttr}`, {
          headers: { Accept: 'application/vnd.github+json' },
        }).then((r) => (r.ok ? r.json() : null)),
        fetch(`https://api.github.com/repos/${repoAttr}/releases/latest`, {
          headers: { Accept: 'application/vnd.github+json' },
        }).then((r) => (r.ok ? r.json() : null)),
      ])
        .then(([repoRes, relRes]) => {
          const stars = repoRes.status === 'fulfilled' ? repoRes.value?.stargazers_count : undefined;
          const tag = relRes.status === 'fulfilled' ? relRes.value?.tag_name : undefined;
          applyRepoFreshness(stars, tag);
          try {
            window.sessionStorage.setItem(cacheKey, JSON.stringify({ ts: now, stars, tag }));
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    }
  }
})();
