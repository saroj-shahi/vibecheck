import { GUIDE_CATEGORIES, GUIDE_CHAPTERS, KEYBOARD_SHORTCUTS } from './guide-data.mjs';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeJsonForScript(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function formatReleaseDate(isoDate) {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function renderInlineMarkdown(raw) {
  const escaped = escapeHtml(raw);
  return escaped
    .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, (_, label, url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/\[([^\]]+)\]\((#[a-zA-Z0-9-]+)\)/g, (_, label, hash) => {
      return `<a href="${hash === '#privacy' ? '#install' : hash}">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

export function renderReleaseBodyHtml(markdown) {
  const text = String(markdown ?? '').trim();
  if (!text) {
    return '<p>Release notes are published on GitHub Releases.</p>';
  }

  const lines = text.split(/\r?\n/);
  const out = [];
  let inList = false;
  let inCode = false;
  let codeLines = [];

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        inCode = false;
        codeLines = [];
      }
      continue;
    }

    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const headingMatch = /^(#{2,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      closeList();
      const level = Math.min(4, Math.max(2, headingMatch[1].length));
      out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2])}</h${level}>`);
      continue;
    }

    const bulletMatch = /^[-*]\s+(.+)$/.exec(trimmed);
    if (bulletMatch) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${renderInlineMarkdown(bulletMatch[1])}</li>`);
      continue;
    }

    closeList();
    out.push(`<p>${renderInlineMarkdown(trimmed)}</p>`);
  }

  closeList();
  if (inCode && codeLines.length) {
    out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
  }

  return out.join('\n');
}

function summarizeReleaseExcerpt(markdown) {
  const clean = String(markdown ?? '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'Performance improvements, bug fixes, and native macOS polish.';
  return clean.length > 135 ? `${clean.slice(0, 132).trimEnd()}…` : clean;
}

function renderMoodMarkSvg(gradId = 'vc-nav-ring') {
  return `<svg class="brand-mark" viewBox="196 196 632 632" aria-hidden="true">
  <defs>
    <linearGradient id="${gradId}" x1="0.1" y1="0.15" x2="0.9" y2="0.9">
      <stop offset="0" stop-color="#3DE0B5"/>
      <stop offset="0.5" stop-color="#36B6F2"/>
      <stop offset="1" stop-color="#8B6CFF"/>
    </linearGradient>
    <mask id="${gradId}-mask" maskUnits="userSpaceOnUse" x="196" y="196" width="632" height="632">
      <rect x="196" y="196" width="632" height="632" fill="#FFFFFF"/>
      <path d="M545 479 L660 364" fill="none" stroke="#000000" stroke-width="36" stroke-linecap="round"/>
    </mask>
  </defs>
  <circle cx="512" cy="512" r="268" fill="none" stroke="url(#${gradId})" stroke-width="72" stroke-linecap="round" stroke-dasharray="1450.0 233.9" transform="rotate(-20 512 512)"/>
  <circle class="brand-mark-solid" cx="512" cy="512" r="152" fill="#F5F7FF" mask="url(#${gradId}-mask)"/>
  <path class="brand-mark-solid" d="M652 320 L688 356 L754 286" fill="none" stroke="#F5F7FF" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

function renderCopyButton(text, idleLabel = 'Copy') {
  return `<button class="copy-btn" type="button" data-copy="${escapeHtml(text)}" aria-label="${escapeHtml(idleLabel)} command">
  <span class="copy-btn__icons" aria-hidden="true">
    <svg class="copy-btn__icon copy-btn__icon--copy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
    <svg class="copy-btn__icon copy-btn__icon--check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  </span>
  <span data-copy-label>${escapeHtml(idleLabel)}</span>
</button>`;
}

function renderChevronSvg() {
  return `<svg class="drawer-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
}

const SITE_URL = 'https://vibecheck-mac.vercel.app';

function renderHead({ title, description, canonicalPath, repo }) {
  const canonicalUrl = canonicalPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonicalPath}`;
  const socialImageUrl = `${SITE_URL}/assets/social-card.png`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="theme-color" content="#07080A">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <link rel="icon" href="/assets/mark-on-dark.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/assets/icon-128.png">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(socialImageUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(socialImageUrl)}">
  <meta name="vc-repo" content="${escapeHtml(repo)}">
  <meta name="vc-path" content="${escapeHtml(canonicalPath)}">
  <script>(function(){try{var p=new URLSearchParams(location.search).get('theme');var t=(p==='light'||p==='dark')?p:localStorage.getItem('vc-theme');if(t==='light'){document.documentElement.dataset.theme='light';}else if(p==='dark'){delete document.documentElement.dataset.theme;}}catch(e){}})();</script>
  <link rel="stylesheet" href="/styles.css">
</head>`;
}

function renderAmbientBackdrop() {
  return `<div class="page-ambient" aria-hidden="true">
    <div class="page-orb page-orb--1"></div>
    <div class="page-orb page-orb--2"></div>
    <div class="page-orb page-orb--3"></div>
  </div>`;
}

function renderNavbar({ meta, starsCount, activeRoute }) {
  const isChangelog = activeRoute === '/changelog';
  const isGuide = activeRoute === '/guide';
  const homePrefix = activeRoute === '/' ? '' : '/';
  const docsUrl = `https://github.com/${escapeHtml(meta.repo)}#readme`;
  const starsText = typeof starsCount === 'number' && starsCount > 0
    ? starsCount.toLocaleString('en-US')
    : 'Star';

  return `<header class="site-header">
  <nav class="nav-shell liquid-glass" aria-label="Primary navigation">
    <a class="brand-link" href="/">
      ${renderMoodMarkSvg('vc-nav-mark')}
      <span>Vibe<span class="vc-gradient-text">Check</span></span>
    </a>

    <div class="nav-links">
      <a class="nav-link" href="${homePrefix}#features">Features</a>
      <a class="nav-link" href="/guide"${isGuide ? ' aria-current="page"' : ''}>Guide</a>
      <a class="nav-link" href="/changelog"${isChangelog ? ' aria-current="page"' : ''}>Changelog</a>
      <a class="nav-link" href="${docsUrl}" target="_blank" rel="noopener noreferrer">Docs</a>
    </div>

    <div class="nav-actions">
      <button class="nav-cmdk-btn" type="button" data-open-cmdk aria-label="Open quick command palette" title="Open command palette (⌘K)">
        <kbd class="keycap">⌘</kbd><kbd class="keycap">K</kbd>
      </button>
      <a class="icon-glass-btn nav-stars" href="https://github.com/${escapeHtml(meta.repo)}" target="_blank" rel="noopener noreferrer" aria-label="Star VibeCheck on GitHub">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z"/></svg>
        <span class="tabular" data-gh-stars>${escapeHtml(starsText)}</span>
      </a>
      <button class="icon-glass-btn" type="button" data-theme-toggle aria-label="Switch light or dark theme" title="Toggle Obsidian / Alabaster theme">
        <svg class="theme-icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        <svg class="theme-icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
      </button>
      <a class="nav-cta" href="${homePrefix}#install">Download for macOS</a>
      <button class="icon-glass-btn nav-menu-btn" type="button" data-nav-toggle aria-expanded="false" aria-controls="vc-mobile-nav" aria-label="Toggle navigation menu">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
      </button>
    </div>
  </nav>
  <div id="vc-mobile-nav" class="mobile-drawer liquid-glass" data-mobile-drawer>
    <a href="${homePrefix}#features">Features</a>
    <a href="/guide">Guide</a>
    <a href="/changelog">Changelog</a>
    <a href="${docsUrl}" target="_blank" rel="noopener noreferrer">Docs ↗</a>
    <a href="${homePrefix}#install">Download for macOS</a>
  </div>
</header>`;
}

function renderFooter({ meta }) {
  const repoUrl = `https://github.com/${escapeHtml(meta.repo)}`;
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-row">
      <a class="brand-link" href="/">
        ${renderMoodMarkSvg('vc-footer-mark')}
        <span>Vibe<span class="vc-gradient-text">Check</span></span>
      </a>
      <div class="footer-links">
        <a href="${repoUrl}" target="_blank" rel="noopener noreferrer">GitHub</a>
        <a href="/guide">Guide</a>
        <a href="/changelog">Changelog</a>
        <a href="${repoUrl}#readme" target="_blank" rel="noopener noreferrer">Docs</a>
        <a href="${repoUrl}/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Privacy</a>
        <a href="https://buymeacoffee.com/sarojshahi" target="_blank" rel="noopener noreferrer">Buy me a coffee</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>brew install --cask saroj-shahi/tap/vibecheck · GPL-3.0 · macOS ${escapeHtml(meta.minMacOS)}+</span>
      <span>© 2026 Saroj Shahi</span>
    </div>
  </div>
</footer>`;
}

function renderCommandPaletteDialog({ meta }) {
  const repoUrl = `https://github.com/${escapeHtml(meta.repo)}`;
  const items = [
    { action: 'copy-brew', title: 'Copy Homebrew install command', group: 'Install', keys: 'brew' },
    { action: 'scroll:#screenshots', title: 'Jump to Real App Screenshots', group: 'Navigate', keys: 'UI' },
    { action: 'scroll:#ecosystem', title: 'Jump to Modules & Ecosystem Matrix', group: 'Navigate', keys: '11+' },
    { action: 'scroll:#features', title: 'Jump to Interactive Bento Features', group: 'Navigate', keys: 'Demo' },
    { action: 'goto:/guide', title: 'Open Step-by-Step Feature Guide', group: 'Page', keys: '/guide' },
    { action: 'goto:/changelog', title: 'Open Auto-Updating Changelog', group: 'Page', keys: '/changelog' },
    { action: 'open-demo', title: 'Watch 14-second walkthrough video', group: 'Media', keys: 'MP4' },
    { action: 'toggle-theme', title: 'Toggle Obsidian / Alabaster appearance', group: 'Theme', keys: '☀/☾' },
    { action: 'mood:cooked', title: 'Preview Cooked mood in hero menu bar', group: 'Hero', keys: '94 °C' },
    { action: 'mood:vibing', title: 'Reset hero menu bar to Vibing', group: 'Hero', keys: 'OK' },
    { action: `external:${repoUrl}`, title: 'Open GitHub Repository', group: 'External', keys: '↗' },
  ];

  return `<dialog id="vc-site-cmdk" class="cmdk-dialog" aria-label="Site command palette">
  <div class="cmdk-search-bar">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-subtle); flex-shrink: 0;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
    <input class="cmdk-input" type="search" placeholder="Type a command or jump to…" data-cmdk-input aria-label="Search site commands">
    <kbd class="keycap">Esc</kbd>
  </div>
  <div class="cmdk-list" role="listbox" data-cmdk-list>
    ${items
      .map(
        (item, idx) => `<button class="cmdk-item${idx === 0 ? ' is-selected' : ''}" type="button" role="option" aria-selected="${idx === 0 ? 'true' : 'false'}" data-cmdk-action="${escapeHtml(item.action)}" data-cmdk-text="${escapeHtml(`${item.title} ${item.group}`.toLowerCase())}">
      <span>${escapeHtml(item.title)}</span>
      <span style="display: inline-flex; align-items: center; gap: 8px;">
        <span class="cmdk-item__group">${escapeHtml(item.group)}</span>
        <kbd class="cmdk-item__group" style="padding: 2px 6px; border-radius: 6px; border: 1px solid var(--hairline);">${escapeHtml(item.keys)}</kbd>
      </span>
    </button>`
      )
      .join('\n    ')}
  </div>
  <div class="cmdk-footer">
    <span>↑↓ navigate · ↩ run</span>
    <span>VibeCheck Quick Jump</span>
  </div>
</dialog>`;
}

function renderShotLightbox() {
  return `<dialog id="vc-shot-lightbox" class="shot-lightbox" aria-labelledby="vc-lightbox-title">
    <div class="demo-dialog__top">
      <span id="vc-lightbox-title" style="font-family: var(--font-display); font-weight: 600;" data-lightbox-title>The Deck</span>
      <button class="icon-glass-btn" type="button" data-close-lightbox aria-label="Close full-size screenshot">✕</button>
    </div>
    <div class="shot-lightbox__body">
      <img class="shot-lightbox__img" data-lightbox-img src="/assets/deck.png" alt="VibeCheck full-size screenshot">
      <p class="shot-lightbox__caption" data-lightbox-caption></p>
    </div>
  </dialog>`;
}

export function renderHomePage({ meta, starsCount, releases, featureGroups, modules, faqs }) {
  const brewCommand = 'brew install --cask saroj-shahi/tap/vibecheck';
  const brewTapCommand = `brew tap saroj-shahi/tap\nbrew trust --cask saroj-shahi/tap/vibecheck\nbrew install --cask saroj-shahi/tap/vibecheck`;
  const curlCommand = 'curl -fsSL https://raw.githubusercontent.com/saroj-shahi/vibecheck/main/scripts/install.sh | bash';
  const updateUninstallCommand = `# Update via Homebrew\nbrew upgrade --cask saroj-shahi/tap/vibecheck\n\n# Uninstall via Homebrew\nbrew uninstall --cask saroj-shahi/tap/vibecheck`;

  const latestRelease = (releases && releases.length > 0)
    ? releases[0]
    : {
        tagName: `v${meta.version}`,
        name: `VibeCheck ${meta.version}`,
        publishedAt: '',
        body: 'Latest native macOS release built with SwiftPM. See GitHub Releases for full details.',
        htmlUrl: `https://github.com/${meta.repo}/releases/latest`,
        zipUrl: `https://github.com/${meta.repo}/releases/latest`,
      };

  const galleryShots = [
    { id: 'cpu', label: 'CPU', title: 'CPU & Vibe Replay', tag: '24H / 7D / 30D', image: '/assets/cpu.png', aspect: 'portrait', alt: 'Real VibeCheck CPU panel with P/E core bars and Vibe Replay timeline' },
    { id: 'deck', label: 'Deck', title: 'The Deck', tag: 'Non-activating cockpit', image: '/assets/deck.png', aspect: 'portrait', alt: 'Real VibeCheck Deck popover showing verdict, quick controls, summary card, and live tiles' },
    { id: 'agents', label: 'AI Agents', title: 'AI Agents', tag: '100% local logs', image: '/assets/agents.png', aspect: 'portrait', alt: 'Real VibeCheck AI Agents panel tracking Claude Code sessions, limits, and token pace' },
    { id: 'memory', label: 'Memory', title: 'Memory & Pressure', tag: 'Swap & growth', image: '/assets/memory.png', aspect: 'portrait', alt: 'Real VibeCheck Memory panel with pressure bar and hourly app growth' },
    { id: 'battery', label: 'Battery', title: 'Battery & Energy', tag: '90-day health', image: '/assets/battery.png', aspect: 'portrait', alt: 'Real VibeCheck Battery panel with health, wattage, and energy leaderboard' },
    { id: 'sensors', label: 'Sensors', title: 'Sensors & Fan', tag: 'SoC, SSD & RPM', image: '/assets/sensors.png', aspect: 'portrait', alt: 'Real VibeCheck Sensors panel with thermal readouts and wattage' },
    { id: 'calendar', label: 'Nepali BS', title: 'AD & Nepali BS Calendar', tag: 'BS 2000–2099', image: '/assets/nepali-calendar.png', aspect: 'portrait', alt: 'Real VibeCheck unified AD and Nepali Bikram Sambat calendar' },
    { id: 'palette', label: '⌘K Palette', title: '⌘K Command Palette', tag: 'Type-to-act', image: '/assets/palette.png', aspect: 'portrait', alt: 'Real VibeCheck Command Palette for modules, settings, and quick actions' },
    { id: 'settings', label: 'Settings', title: 'Menu Bar & Notch Settings', tag: 'Live preview stage', image: '/assets/settings-menubar.png', aspect: 'landscape', alt: 'Real VibeCheck Settings window with live Menu Bar and notch preview' },
    { id: 'alerts', label: 'Alerts', title: 'Plain-English Alerts', tag: 'Threshold gauges', image: '/assets/settings-alerts.png', aspect: 'landscape', alt: 'Real VibeCheck Settings Alerts rules written as plain sentences' },
    { id: 'keepawake', label: 'Keep Awake', title: 'IOKit Keep Awake', tag: '8 auto triggers', image: '/assets/settings-keepawake.png', aspect: 'landscape', alt: 'Real VibeCheck Settings Keep Awake timers and automatic triggers' },
  ];

  const ecosystemTiles = [
    { id: 'cpu', cat: 'system', badge: 'CPU', color: '#36B6F2', title: 'CPU & Vibe Replay', desc: 'P/E core splits, folded helper apps & 30-day timeline.', meta: 'Module · Shot', shot: 'cpu' },
    { id: 'gpu', cat: 'system', badge: 'GPU', color: '#3DE0B5', title: 'Apple Silicon GPU', desc: 'Renderer/tiler split, VRAM usage & live GPU wattage.', meta: 'Module', shot: '' },
    { id: 'memory', cat: 'system', badge: 'MEM', color: '#36B6F2', title: 'Memory & Pressure', desc: 'Interactive pressure bar, swap & hourly growth.', meta: 'Module · Shot', shot: 'memory' },
    { id: 'network', cat: 'system', badge: 'NET', color: '#3DE0B5', title: 'Network & Ports', desc: 'Per-app traffic, listening ports & dev-server stopper.', meta: 'Module', shot: '' },
    { id: 'sensors', cat: 'system', badge: '°C', color: '#FFC542', title: 'Sensors & Wattage', desc: 'SoC, SSD & battery temps, fan RPM & adapter watts.', meta: 'Module · Shot', shot: 'sensors' },
    { id: 'battery', cat: 'system', badge: 'BAT', color: '#3DE0B5', title: 'Battery & Energy', desc: '90-day health history, sleep drain & Energy Leaderboard.', meta: 'Module · Shot', shot: 'battery' },
    { id: 'disk', cat: 'system', badge: 'SSD', color: '#AEB4D6', title: 'Disk & USB Devices', desc: 'Live read/write I/O, volume free space & USB tree.', meta: 'Module · Shot', shot: 'deck' },
    { id: 'agents', cat: 'agents', badge: 'AI', color: '#8B6CFF', title: '5 Local AI CLIs', desc: 'Claude Code, Codex, Copilot CLI, OpenCode & Antigravity.', meta: 'Module · Shot', shot: 'agents' },
    { id: 'hooks', cat: 'agents', badge: '{ }', color: '#8B6CFF', title: 'Zero-Polling Vibe Hooks', desc: 'Drop JSON in ~/.config/vibecheck/hooks/ to pulse the ring.', meta: 'Local API', shot: '' },
    { id: 'calendar', cat: 'productivity', badge: 'BS', color: '#36B6F2', title: 'AD & Nepali BS Calendar', desc: 'BS 2000–2099, Nepal holidays, converter & Apple Calendar.', meta: 'Module · Shot', shot: 'calendar' },
    { id: 'todo', cat: 'productivity', badge: '✓', color: '#FFC542', title: 'Reminders To-do & Weather', desc: 'Multi-line composer, 4s undo & Open-Meteo forecasts.', meta: 'Module · Shot', shot: 'deck' },
    { id: 'palette', cat: 'productivity', badge: '⌘K', color: '#8B6CFF', title: '⌘K Command Palette', desc: 'Jump to any Setting, clean keyboard or quit top culprits.', meta: 'Deck · Shot', shot: 'palette' },
    { id: 'keepawake', cat: 'productivity', badge: '☕', color: '#3DE0B5', title: 'IOKit Keep Awake', desc: 'Hold dial timers, focus sessions & 8 automatic triggers.', meta: 'Control · Shot', shot: 'keepawake' },
    { id: 'alerts', cat: 'productivity', badge: '!', color: '#FF5A5F', title: 'Plain-English Alerts', desc: 'Sentence rules with gauges, smart alerts & Call Guard.', meta: 'Alerts · Shot', shot: 'alerts' },
    { id: 'raycast', cat: 'integrations', badge: 'RC', color: '#FF5A5F', title: 'Raycast Extension', desc: 'Mac Vibe, Menu Bar & Culprits commands in integrations/raycast.', meta: 'Integration', shot: '' },
    { id: 'cli', cat: 'integrations', badge: '>_', color: '#3DE0B5', title: 'CLI, Widgets & Siri', desc: 'vibecheck status --json, WidgetKit & 10 App Intents.', meta: 'CLI · Shot', shot: 'settings' },
  ];

  const deckTiles = [
    { id: 'sensors', name: 'Sensors', val: '35°', sub: 'No throttling', bar: '32%', color: '#FFC542', spark: '0,10 12,8 24,9 36,6 48,7 60,5', detail: 'SoC 35°C · SSD 31°C · Fan 0 RPM · Adapter 67W' },
    { id: 'memory', name: 'Memory', val: '74%', sub: 'Chrome 5.6 GB', bar: '74%', color: '#36B6F2', spark: '0,11 12,10 24,8 36,7 48,6 60,5', detail: 'Pressure nominal · 26.4 / 36 GB used · 0 MB swap' },
    { id: 'cpu', name: 'CPU', val: '20%', sub: 'WindowServer 32%', bar: '28%', color: '#36B6F2', spark: '0,9 12,11 24,7 36,10 48,6 60,8', detail: '10 cores (4P + 6E) · Load 2.53 · Vibe Replay clean' },
    { id: 'agents', name: 'Agents', val: '148M', sub: '65% limit left', bar: '65%', color: '#8B6CFF', spark: '0,12 12,12 24,6 36,11 48,4 60,7', detail: 'Claude Code active · 5-hour window on pace until reset' },
    { id: 'battery', name: 'Battery', val: '100%', sub: 'On power · 98% health', bar: '100%', color: '#3DE0B5', spark: '0,4 12,4 24,4 36,4 48,4 60,4', detail: '142 cycles · 90-day health stable · 0.1 Wh leader Chrome' },
    { id: 'calendar', name: 'Nepali BS', val: '३ कार्तिक', sub: '2083 · Oct 20', bar: '55%', color: '#36B6F2', spark: '', detail: 'Offline-first BS 2000–2099 · Nepal holidays & BS ⇄ AD converter' },
  ];

  return `${renderHead({
    title: 'VibeCheck — Mac health in one ring',
    description: 'Open-source macOS menu bar utility. One calm ring tells you whether your Mac is vibing or cooked—with plain-English verdicts and local AI agent limits.',
    canonicalPath: '/',
    repo: meta.repo,
  })}
<body data-repo="${escapeHtml(meta.repo)}">
  ${renderAmbientBackdrop()}
  <a class="skip-link" href="#main">Skip to content</a>
  <div id="vc-live-status" class="sr-only" aria-live="polite"></div>

  ${renderNavbar({ meta, starsCount, activeRoute: '/' })}

  <main id="main">
    <!-- 2. Hero Section: Interactive macOS Menu Bar & Spring-Loaded Liquid Glass Popover -->
    <section class="hero">
      <div class="container">
        <div class="hero-dial-wrap reveal-hero" style="--stagger: 0">
          <div class="hero-pedestal">
            <div class="hero-dial" data-hero-dial>
              <img src="/assets/icon-512.png" alt="VibeCheck brushed titanium Mood Dial app icon" width="84" height="84">
            </div>
          </div>
        </div>

        <div class="eyebrow-pill liquid-glass reveal-hero" style="--stagger: 1">
          <span class="eyebrow-dot" aria-hidden="true"></span>
          <span>Open Source · macOS ${escapeHtml(meta.minMacOS)}+ · Native Swift · <span data-gh-latest-tag>v${escapeHtml(meta.version)}</span></span>
        </div>

        <h1 class="hero-headline reveal-hero" style="--stagger: 1">
          Mac health in <span class="vc-gradient-text">one ring.</span>
        </h1>

        <p class="hero-copy reveal-hero" style="--stagger: 2">
          Is your Mac vibing or cooked? One glance tells you—with plain-English verdicts, runaway culprit attribution, and local AI coding agent limits.
        </p>

        <div class="hero-actions reveal-hero" style="--stagger: 3">
          <a class="primary-cta" href="#install">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download for macOS
          </a>
          <div class="brew-pill liquid-glass">
            <code class="brew-pill__cmd"><span class="brew-pill__prompt">$</span>${escapeHtml(brewCommand)}</code>
            ${renderCopyButton(brewCommand, 'Copy')}
          </div>
        </div>

        <div class="hero-subnote reveal-hero" style="--stagger: 4; margin-bottom: 14px;">
          <span>Apple Silicon &amp; Universal</span>
          <span aria-hidden="true">·</span>
          <span>Free &amp; GPL-3.0</span>
          <span aria-hidden="true">·</span>
          <button class="hero-demo-link" type="button" data-open-demo>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
            Watch 14s walkthrough
          </button>
        </div>

        <div class="hero-kbd-hints reveal-hero" style="--stagger: 4">
          <button class="hero-kbd-item" type="button" data-open-cmdk style="color: inherit;">
            <kbd class="keycap" data-keycap="cmd">⌘</kbd><kbd class="keycap" data-keycap="k">K</kbd>
            <span>Quick Jump</span>
          </button>
          <span aria-hidden="true">·</span>
          <span class="hero-kbd-item"><kbd class="keycap">⌥</kbd><span>Click ring to keep awake</span></span>
          <span aria-hidden="true">·</span>
          <span class="hero-kbd-item"><kbd class="keycap" data-keycap="esc">Esc</kbd><span>Fold back</span></span>
        </div>

        <!-- Hyper-realistic Interactive macOS Menu Bar + Liquid Glass Popover -->
        <div class="menubar-stage reveal-hero" style="--stagger: 5" data-menubar-stage data-mood="vibing">
          <div class="stage-orb stage-orb--a" aria-hidden="true"></div>
          <div class="stage-orb stage-orb--b" aria-hidden="true"></div>

          <div class="macos-bar" role="region" aria-label="Interactive macOS menu bar simulation">
            <div class="macos-bar__left">
              <span aria-hidden="true"></span>
              <span class="macos-bar__app">VibeCheck</span>
              <span class="macos-bar__menu">File</span>
              <span class="macos-bar__menu">View</span>
              <span class="macos-bar__menu">Window</span>
            </div>

            <div class="macos-bar__right">
              <span class="macos-bar__metric tabular">35°</span>
              <span class="macos-bar__metric tabular">19%</span>
              <span class="macos-bar__metric">Claude 65%</span>

              <button class="macos-bar__ring-trigger" type="button" data-popover-toggle aria-expanded="true" aria-controls="vc-hero-popover" title="Click to toggle VibeCheck Liquid Glass popover">
                <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true">
                  <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.5"/>
                  <circle data-bar-ring-arc cx="10" cy="10" r="7" fill="none" stroke="#3DE0B5" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="44" stroke-dashoffset="6" transform="rotate(-45 10 10)"/>
                </svg>
                <span class="macos-bar__badge" data-bar-culprit></span>
              </button>

              <span class="macos-bar__metric tabular">100%</span>
              <span class="macos-bar__metric">Thu 9:41 AM</span>
            </div>
          </div>

          <div class="stage-workspace">
            <div class="stage-controls">
              <div>
                <p class="stage-hint">Live menu bar simulation</p>
                <h2 class="stage-caption" data-stage-headline>Monochrome when calm. Honest when busy.</h2>
                <p class="stage-subcopy" data-stage-copy>
                  Switch your Mac’s mood below or click the ring in the menu bar above to morph the Liquid Glass deck open and closed.
                </p>

                <div class="seg-group" role="tablist" aria-label="Mac mood state preview" data-seg-group>
                  <span class="seg-indicator" aria-hidden="true"></span>
                  <button class="seg-btn" type="button" role="tab" aria-selected="true" data-mood-select="vibing">
                    <span class="seg-dot" style="background: #3DE0B5"></span>Vibing
                  </button>
                  <button class="seg-btn" type="button" role="tab" aria-selected="false" data-mood-select="mid">
                    <span class="seg-dot" style="background: #FFC542"></span>Mid
                  </button>
                  <button class="seg-btn" type="button" role="tab" aria-selected="false" data-mood-select="cooked">
                    <span class="seg-dot" style="background: #FF5A5F"></span>Cooked
                  </button>
                </div>

                <div class="stage-ring-note">
                  <span>Click any tile inside the deck to unfold its detail card, or toggle Keep Awake and Brightness live.</span>
                </div>
              </div>
            </div>

            <div class="vc-popover-wrap">
              <div id="vc-hero-popover" class="vc-popover liquid-glass" data-hero-popover>
                <div class="vc-popover__home" data-popover-home>
                  <div class="vc-popover__head">
                    <div class="vc-popover__status">
                      <svg class="vc-popover__ring" viewBox="0 0 36 36" aria-hidden="true">
                        <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-opacity="0.14" stroke-width="4"/>
                        <circle class="vc-popover__ring-arc" data-popover-ring-arc cx="18" cy="18" r="14" fill="none" stroke="#3DE0B5" stroke-width="4" stroke-linecap="round" stroke-dasharray="88" stroke-dashoffset="12" transform="rotate(-45 18 18)"/>
                      </svg>
                      <div>
                        <p class="vc-popover__title" data-popover-title>Vibing</p>
                        <p class="vc-popover__verdict" data-popover-verdict>Your Mac is vibing. WindowServer is loudest at 32% CPU.</p>
                      </div>
                    </div>
                    <button class="vc-awake-cup" type="button" data-awake-toggle aria-pressed="true" title="Toggle Keep Awake">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/></svg>
                    </button>
                  </div>

                  <div class="vc-awake-pill" data-awake-pill>
                    <span>Awake while an AI agent is working</span>
                  </div>

                  <div class="vc-quick-row">
                    <button class="vc-quick-btn" type="button" data-quick-toggle aria-pressed="false">Mic</button>
                    <button class="vc-quick-btn" type="button" data-quick-toggle aria-pressed="true">Bluetooth</button>
                  </div>

                  <div class="vc-slider-row">
                    <span>Brightness</span>
                    <input class="glass-range" type="range" min="15" max="100" value="84" data-brightness-slider aria-label="Built-in display brightness">
                    <span class="tabular" data-brightness-val>84%</span>
                  </div>

                  <div class="vc-tiles-grid">
                    ${deckTiles
                      .map(
                        (tile) => `<button class="vc-tile" type="button" data-deck-tile="${escapeHtml(tile.id)}" data-tile-title="${escapeHtml(tile.name)}" data-tile-val="${escapeHtml(tile.val)}" data-tile-detail="${escapeHtml(tile.detail)}" data-tile-bar="${escapeHtml(tile.bar)}">
                      <div class="vc-tile__head">
                        <span class="vc-tile__name">${escapeHtml(tile.name)}</span>
                        <span class="vc-tile__chevron" aria-hidden="true">›</span>
                      </div>
                      <span class="vc-tile__val tabular">${escapeHtml(tile.val)}</span>
                      ${tile.spark ? `<svg class="vc-tile__spark" viewBox="0 0 60 14" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${escapeHtml(tile.color)}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" points="${escapeHtml(tile.spark)}"/></svg>` : ''}
                      <span class="vc-tile__sub">${escapeHtml(tile.sub)}</span>
                    </button>`
                      )
                      .join('\n                    ')}
                  </div>
                </div>

                <div class="vc-popover__detail" data-popover-detail hidden>
                  <button class="vc-detail-back" type="button" data-popover-back>← Back to Deck</button>
                  <div class="vc-detail-card">
                    <h4 data-detail-title>CPU</h4>
                    <div class="agent-tokens tabular" style="margin-bottom: 8px;" data-detail-val>20%</div>
                    <div class="vc-detail-bar"><span data-detail-bar style="width: 28%"></span></div>
                    <p data-detail-text>10 cores (4P + 6E) · Load 2.53 · Vibe Replay clean</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="ray-divider" aria-hidden="true"></div>

    <!-- Real macOS App Screenshot Gallery -->
    <section class="section reveal-on-scroll" id="screenshots">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">Real macOS App</span>
          <h2 class="section-title">Actual native SwiftUI &amp; AppKit panels.</h2>
          <p class="section-desc">
            Every view captured directly from VibeCheck on macOS. Select any panel below, or click the centered panel to inspect it full-size.
          </p>
        </div>

        <div class="menubar-shot-strip liquid-glass">
          <span class="menubar-shot-strip__label">Actual menu bar capture</span>
          <img class="menubar-shot-strip__img" src="/assets/menubar.png" alt="Actual VibeCheck macOS menu bar items: battery, weather, CPU and GPU graphs, temperature, agent limits, network" width="1280" height="100" loading="lazy">
        </div>

        <div class="shot-stage">
          <div class="shot-pill-bar-wrap">
            <div class="seg-group" role="tablist" aria-label="Inspect real app screenshots" data-seg-group>
              <span class="seg-indicator" aria-hidden="true"></span>
              ${galleryShots
                .slice(0, 9)
                .map(
                  (shot) => `<button class="seg-btn" type="button" role="tab" aria-selected="${shot.id === 'deck' ? 'true' : 'false'}" data-shot-tab="${escapeHtml(shot.id)}">${escapeHtml(shot.label)}</button>`
                )
                .join('\n              ')}
            </div>
          </div>

          <div class="shot-grid">
            <button class="shot-card shot-card--left liquid-glass" type="button" data-shot-card="left" aria-label="Focus left screenshot">
              <div class="shot-card__frame" data-aspect="${escapeHtml(galleryShots[0].aspect)}">
                <img class="shot-card__img" src="${escapeHtml(galleryShots[0].image)}" alt="${escapeHtml(galleryShots[0].alt)}" loading="lazy">
              </div>
              <div class="shot-card__meta">
                <span class="shot-card__title" data-shot-title>${escapeHtml(galleryShots[0].title)}</span>
                <span data-shot-tag>${escapeHtml(galleryShots[0].tag)}</span>
              </div>
            </button>

            <button class="shot-card shot-card--center liquid-glass" type="button" data-shot-card="center" aria-label="Inspect full-size screenshot">
              <div class="shot-card__frame" data-aspect="${escapeHtml(galleryShots[1].aspect)}">
                <img class="shot-card__img" src="${escapeHtml(galleryShots[1].image)}" alt="${escapeHtml(galleryShots[1].alt)}" loading="lazy">
              </div>
              <div class="shot-card__meta">
                <span class="shot-card__title" data-shot-title>${escapeHtml(galleryShots[1].title)}</span>
                <span data-shot-tag>${escapeHtml(galleryShots[1].tag)}</span>
              </div>
            </button>

            <button class="shot-card shot-card--right liquid-glass" type="button" data-shot-card="right" aria-label="Focus right screenshot">
              <div class="shot-card__frame" data-aspect="${escapeHtml(galleryShots[2].aspect)}">
                <img class="shot-card__img" src="${escapeHtml(galleryShots[2].image)}" alt="${escapeHtml(galleryShots[2].alt)}" loading="lazy">
              </div>
              <div class="shot-card__meta">
                <span class="shot-card__title" data-shot-title>${escapeHtml(galleryShots[2].title)}</span>
                <span data-shot-tag>${escapeHtml(galleryShots[2].tag)}</span>
              </div>
            </button>
          </div>

          <p class="shot-caption-hint">Click the center panel to open full 2× resolution · Side panels or pills above to switch</p>
        </div>
      </div>
    </section>

    <div class="ray-divider" aria-hidden="true"></div>

    <!-- Raycast-Style Modules & Ecosystem Matrix -->
    <section class="section reveal-on-scroll" id="ecosystem">
      <div class="container">
        <div class="eco-header">
          <div class="section-header" style="margin-bottom: 0;">
            <span class="section-eyebrow">Modules &amp; Ecosystem</span>
            <h2 class="section-title">Everything your Mac does, indexed.</h2>
            <p class="section-desc">11 native monitors, 5 local AI coding CLIs, Raycast integration, and zero-polling Vibe Hooks.</p>
          </div>

          <div class="seg-group" role="tablist" aria-label="Filter modules and ecosystem" data-seg-group>
            <span class="seg-indicator" aria-hidden="true"></span>
            <button class="seg-btn" type="button" role="tab" aria-selected="true" data-eco-filter="all">All</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-eco-filter="system">System</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-eco-filter="agents">AI Agents</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-eco-filter="productivity">Productivity</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-eco-filter="integrations">Integrations</button>
          </div>
        </div>

        <div class="ecosystem-grid proximity-grid" data-proximity-grid>
          ${ecosystemTiles
            .map(
              (tile) => `<button class="eco-tile liquid-glass liquid-glass--interactive" type="button" data-eco-cat="${escapeHtml(tile.cat)}"${tile.shot ? ` data-eco-shot="${escapeHtml(tile.shot)}"` : ''}>
            <div class="eco-tile__top">
              <span class="eco-tile__badge" style="color: ${escapeHtml(tile.color)}">${escapeHtml(tile.badge)}</span>
              <span class="eco-tile__arrow" aria-hidden="true">${tile.shot ? '→' : '·'}</span>
            </div>
            <div>
              <h3 class="eco-tile__title">${escapeHtml(tile.title)}</h3>
              <p class="eco-tile__desc">${escapeHtml(tile.desc)}</p>
            </div>
            <span class="eco-tile__meta">${escapeHtml(tile.meta)}</span>
          </button>`
            )
            .join('\n          ')}
        </div>
      </div>
    </section>

    <div class="ray-divider" aria-hidden="true"></div>

    <!-- 3. Bento Feature Grid (5 Interactive Micro-Demo Cards) -->
    <section class="section reveal-on-scroll" id="features">
      <div class="container">
        <div class="section-header">
          <span class="section-eyebrow">Built to feel native</span>
          <h2 class="section-title">Tactile control, without stealing focus.</h2>
          <p class="section-desc">
            Every surface answers in plain English first and puts real system controls one click deeper. Try any card below.
          </p>
          <p style="margin: 12px 0 0;">
            <a href="/guide" style="font-size: 14px; font-weight: 600; color: var(--accent);">Read the full step-by-step feature &amp; options guide →</a>
          </p>
        </div>

        <div class="bento-grid proximity-grid" data-proximity-grid>
          <!-- Card 1: ⌘K Command Palette -->
          <article class="bento-card bento-card--7 liquid-glass liquid-glass--interactive">
            <div>
              <span class="bento-kicker">⌘K Command Palette</span>
              <h3>Type to act across modules, Settings, and runaway apps.</h3>
              <p>Jump straight to any Setting (<code>notch</code>, <code>chime</code>), search clipboard history, or run system actions without leaving your window.</p>
            </div>
            <div class="micro-demo">
              <div class="cmd-list" role="listbox" aria-label="Interactive command palette preview">
                <button class="cmd-row is-active" type="button" data-cmd-row data-cmd-result="Keep Awake enabled for 1 hour (IOKit assertion active).">
                  <span>Keep Mac awake for 1 hour</span>
                  <kbd class="cmd-kbd">⌃⌥⌘A</kbd>
                </button>
                <button class="cmd-row" type="button" data-cmd-row data-cmd-result="Stopped idle localhost dev server on port 3000.">
                  <span>Stop forgotten dev servers</span>
                  <kbd class="cmd-kbd">↩</kbd>
                </button>
                <button class="cmd-row" type="button" data-cmd-row data-cmd-result="Exported 1200×630 Vibe Card PNG (apps hidden).">
                  <span>Share 1200×630 Vibe Card</span>
                  <kbd class="cmd-kbd">⌘S</kbd>
                </button>
                <button class="cmd-row" type="button" data-cmd-row data-cmd-result="Opened AI Agents panel · 65% Claude window remaining.">
                  <span>Open AI Agents &amp; token limits</span>
                  <kbd class="cmd-kbd">⌘0</kbd>
                </button>
              </div>
              <div class="cmd-toast" data-cmd-toast>Click a command to preview action feedback.</div>
            </div>
          </article>

          <!-- Card 2: Local AI Agents -->
          <article class="bento-card bento-card--5 liquid-glass liquid-glass--interactive">
            <div>
              <span class="bento-kicker">100% Local AI Logs</span>
              <h3>Live pace &amp; run-out forecasts.</h3>
              <p>Reads local logs for 5 AI coding CLIs plus zero-polling Vibe Hooks—nothing ever leaves your Mac.</p>
            </div>
            <div class="micro-demo">
              <div class="seg-group" role="tablist" aria-label="Select AI coding agent" data-seg-group>
                <span class="seg-indicator" aria-hidden="true"></span>
                <button class="seg-btn" type="button" role="tab" aria-selected="true" data-agent-tab="claude">Claude</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-agent-tab="codex">Codex</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-agent-tab="copilot">Copilot</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-agent-tab="opencode">OpenCode</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-agent-tab="antigravity">Antigravity</button>
              </div>

              <div class="agent-stat-row">
                <span class="agent-tokens tabular" data-agent-tokens>151M tokens</span>
                <span class="agent-path" data-agent-path>~/.claude</span>
              </div>
              <div class="pace-track"><div class="pace-fill" data-agent-bar style="width: 65%"></div></div>
              <div class="pace-note" data-agent-forecast>5-hour window: 65% left · Runs out ~7:03 PM at current pace</div>
            </div>
          </article>

          <!-- Card 3: Native IOKit Keep Awake -->
          <article class="bento-card bento-card--4 liquid-glass liquid-glass--interactive">
            <div>
              <span class="bento-kicker">IOKit Keep Awake</span>
              <h3>Hold the cup. Pick a timer.</h3>
              <p>Prevents idle sleep like <code>caffeinate</code> with 8 automatic triggers and Control Center toggle.</p>
            </div>
            <div class="micro-demo">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                <span style="font-size: 13.5px; font-weight: 600;" data-awake-status>Assertion active · 1h</span>
                <button class="mac-switch" type="button" role="switch" aria-checked="true" data-bento-awake-switch aria-label="Toggle Keep Awake assertion"></button>
              </div>
              <div class="dial-pills" role="group" aria-label="Keep Awake duration">
                <button class="dial-pill" type="button" aria-pressed="false" data-dial-dur="15m">15m</button>
                <button class="dial-pill" type="button" aria-pressed="true" data-dial-dur="1h">1h</button>
                <button class="dial-pill" type="button" aria-pressed="false" data-dial-dur="4h">4h</button>
                <button class="dial-pill" type="button" aria-pressed="false" data-dial-dur="∞">∞</button>
              </div>
            </div>
          </article>

          <!-- Card 4: Plain-English Alerts & Call Guard -->
          <article class="bento-card bento-card--4 liquid-glass liquid-glass--interactive">
            <div>
              <span class="bento-kicker">Plain-English Alerts</span>
              <h3>Rules written as sentences.</h3>
              <p>Drag thresholds inline and let Call Guard mute non-critical alerts whenever your camera or mic is active.</p>
            </div>
            <div class="micro-demo">
              <p class="alert-sentence">
                Alert when <strong>CPU</strong> is above <span class="alert-capsule tabular" data-threshold-val>85%</span> for <strong>1 min</strong>.
              </p>
              <input class="glass-range" type="range" min="50" max="99" value="85" data-threshold-slider aria-label="CPU alert threshold percentage">
              <div class="callguard-row">
                <span data-callguard-label>Call Guard active during calls</span>
                <button class="mac-switch" type="button" role="switch" aria-checked="true" data-callguard-switch aria-label="Toggle Call Guard"></button>
              </div>
            </div>
          </article>

          <!-- Card 5: 11 Modules, Nepali BS & CLI -->
          <article class="bento-card bento-card--4 liquid-glass liquid-glass--interactive">
            <div>
              <span class="bento-kicker">Everything Built In</span>
              <h3>11 monitors, Nepali BS &amp; CLI.</h3>
              <p>Unified AD/BS calendar (2000–2099), Raycast extension, WidgetKit widgets, and zero-overhead JSON CLI.</p>
            </div>
            <div class="micro-demo">
              <div class="seg-group" role="tablist" aria-label="Built-in extras" data-seg-group>
                <span class="seg-indicator" aria-hidden="true"></span>
                <button class="seg-btn" type="button" role="tab" aria-selected="true" data-extra-tab="modules">11 Modules</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-extra-tab="bs">Nepali BS</button>
                <button class="seg-btn" type="button" role="tab" aria-selected="false" data-extra-tab="cli">CLI</button>
              </div>

              <div class="bs-panel" data-extra-panel="modules" style="margin-top: 12px; font-size: 13px; color: var(--text-muted);">
                CPU · GPU · Memory · Network · Disk · Sensors · Battery · Agents · Weather · Date &amp; Time · To-do
              </div>
              <div class="bs-panel" data-extra-panel="bs" hidden style="margin-top: 12px; font-size: 13px; color: var(--text-muted);">
                <strong style="color: var(--text);">३ कार्तिक २०८३</strong> ⇄ Tue, 20 Oct 2026 · Nepal holidays &amp; offline Panchanga sync
              </div>
              <div class="bs-panel" data-extra-panel="cli" hidden style="margin-top: 12px; font-family: var(--font-mono); font-size: 12px; color: var(--text);">
                $ vibecheck status --json<br>
                <span style="color: var(--accent);">{"mood":"vibing","cpu":20}</span>
              </div>
            </div>
          </article>
        </div>

        <!-- Quiet Auto-Synced README Index -->
        <details class="readme-drawer liquid-glass">
          <summary>
            <span>Browse all ${escapeHtml(String(modules.length))} modules &amp; full feature index (synced from README.md)</span>
            ${renderChevronSvg()}
          </summary>
          <div class="readme-drawer__body">
            ${featureGroups
              .map(
                (group) => `<div class="readme-group">
              <h4>${escapeHtml(group.title)}</h4>
              <ul>
                ${group.items
                  .map(
                    (item) => `<li><strong>${escapeHtml(item.lead)}</strong>${item.detail ? ` ${escapeHtml(item.detail)}` : ''}</li>`
                  )
                  .join('\n                ')}
              </ul>
            </div>`
              )
              .join('\n            ')}
          </div>
        </details>
      </div>
    </section>

    <!-- 4. Performance & Open-Source Trust Strip + Live Release Strip -->
    <section class="section reveal-on-scroll" style="padding-top: 16px;">
      <div class="container">
        <div class="trust-strip">
          <div class="trust-cell liquid-glass">
            <span class="trust-val">Native Swift</span>
            <span class="trust-label">SwiftUI + AppKit, zero Electron</span>
          </div>
          <div class="trust-cell liquid-glass">
            <span class="trust-val">100% Local</span>
            <span class="trust-label">No account, no cloud, zero telemetry</span>
          </div>
          <div class="trust-cell liquid-glass">
            <span class="trust-val">GPL-3.0</span>
            <span class="trust-label">Free &amp; open source forever</span>
          </div>
          <div class="trust-cell liquid-glass">
            <span class="trust-val tabular">macOS ${escapeHtml(meta.minMacOS)}+</span>
            <span class="trust-label">Apple Silicon &amp; Universal</span>
          </div>
        </div>

        <div class="release-strip liquid-glass">
          <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px;">
            <span class="release-tag">${escapeHtml(latestRelease.tagName)}</span>
            <span style="font-weight: 600;">${escapeHtml(latestRelease.name || latestRelease.tagName)}</span>
            <span style="color: var(--text-muted); font-size: 14px;">${escapeHtml(summarizeReleaseExcerpt(latestRelease.body))}</span>
          </div>
          <a href="/changelog" style="font-size: 13.5px; font-weight: 600; color: var(--accent);">Read full changelog →</a>
        </div>
      </div>
    </section>

    <!-- 5. Install & FAQ -->
    <section class="section reveal-on-scroll" id="install" style="padding-top: 12px;">
      <div class="container">
        <div class="install-box liquid-glass">
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 18px;">
            <div>
              <h2 style="margin: 0 0 4px; font-family: var(--font-display); font-size: 26px; letter-spacing: -0.02em;">Install VibeCheck</h2>
              <p style="margin: 0; font-size: 14.5px; color: var(--text-muted);">Terminal downloads aren’t quarantined by macOS, so VibeCheck opens immediately without extra Gatekeeper prompts.</p>
            </div>
            <a class="primary-cta" href="https://github.com/${escapeHtml(meta.repo)}/releases/latest" target="_blank" rel="noopener noreferrer">
              Download v${escapeHtml(meta.version)} (.zip)
            </a>
          </div>

          <div class="seg-group" role="tablist" aria-label="Install methods" data-seg-group>
            <span class="seg-indicator" aria-hidden="true"></span>
            <button class="seg-btn" type="button" role="tab" aria-selected="true" data-install-tab="brew">Homebrew</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-install-tab="curl">curl Script</button>
            <button class="seg-btn" type="button" role="tab" aria-selected="false" data-install-tab="update">Update &amp; Uninstall</button>
          </div>

          <div class="install-panel" data-install-panel="brew">
            <div class="code-block">
              <div class="code-block__head">
                <span>Homebrew Cask (Recommended)</span>
                ${renderCopyButton(brewTapCommand, 'Copy commands')}
              </div>
              <pre><code>${escapeHtml(brewTapCommand)}</code></pre>
            </div>
          </div>

          <div class="install-panel" data-install-panel="curl" hidden>
            <div class="code-block">
              <div class="code-block__head">
                <span>SHA-256 verified installer</span>
                ${renderCopyButton(curlCommand, 'Copy command')}
              </div>
              <pre><code>${escapeHtml(curlCommand)}</code></pre>
            </div>
          </div>

          <div class="install-panel" data-install-panel="update" hidden>
            <div class="code-block">
              <div class="code-block__head">
                <span>Upgrade or uninstall</span>
                ${renderCopyButton(updateUninstallCommand, 'Copy commands')}
              </div>
              <pre><code>${escapeHtml(updateUninstallCommand)}</code></pre>
            </div>
          </div>
        </div>

        <div class="faq-list">
          ${faqs
            .map(
              (faq) => `<details class="faq-item liquid-glass">
            <summary>
              <span>${escapeHtml(faq.question)}</span>
              ${renderChevronSvg()}
            </summary>
            <div class="faq-answer">${renderReleaseBodyHtml(faq.answer)}</div>
          </details>`
            )
            .join('\n          ')}
        </div>
      </div>
    </section>
  </main>

  ${renderFooter({ meta })}

  <dialog id="vc-demo-dialog" class="demo-dialog" aria-labelledby="vc-demo-title">
    <div class="demo-dialog__top">
      <span id="vc-demo-title" style="font-family: var(--font-display); font-weight: 600;">VibeCheck — 14-second walkthrough</span>
      <button class="icon-glass-btn" type="button" data-close-demo aria-label="Close demo video">✕</button>
    </div>
    <video controls playsinline preload="metadata" poster="/assets/social-card.png">
      <source src="/assets/demo.mp4" type="video/mp4">
    </video>
  </dialog>

  ${renderShotLightbox()}

  ${renderCommandPaletteDialog({ meta })}

  <script id="vc-gallery-data" type="application/json">${safeJsonForScript(galleryShots)}</script>
  <script src="/app.js" defer></script>
</body>
</html>`;
}

export function renderChangelogPage({ meta, starsCount, releases }) {
  const list = releases && releases.length > 0 ? releases : [
    {
      tagName: `v${meta.version}`,
      name: `VibeCheck ${meta.version}`,
      publishedAt: '',
      body: 'Current release metadata synced from `Resources/Info.plist`. Visit GitHub Releases for full asset downloads and release notes.',
      htmlUrl: `https://github.com/${meta.repo}/releases`,
      zipUrl: `https://github.com/${meta.repo}/releases/latest`,
    },
  ];

  return `${renderHead({
    title: 'Changelog — VibeCheck',
    description: 'Release history and new features shipped in VibeCheck for macOS, auto-synced from GitHub Releases.',
    canonicalPath: '/changelog',
    repo: meta.repo,
  })}
<body data-repo="${escapeHtml(meta.repo)}">
  ${renderAmbientBackdrop()}
  <a class="skip-link" href="#main">Skip to content</a>
  <div id="vc-live-status" class="sr-only" aria-live="polite"></div>

  ${renderNavbar({ meta, starsCount, activeRoute: '/changelog' })}

  <main id="main">
    <section class="changelog-hero">
      <div class="container">
        <span class="section-eyebrow">Auto-synced from GitHub Releases</span>
        <h1 class="section-title" style="font-size: clamp(34px, 4.8vw, 52px);">Changelog</h1>
        <p class="section-desc" style="max-width: 600px; margin-bottom: 22px;">
          Every feature, performance improvement, and fix shipped in VibeCheck. Current app build: <strong class="tabular">v${escapeHtml(meta.version)}</strong>.
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <a class="primary-cta" href="https://github.com/${escapeHtml(meta.repo)}/releases/latest" target="_blank" rel="noopener noreferrer">
            Download Latest (v${escapeHtml(meta.version)})
          </a>
          <a class="icon-glass-btn" style="min-height: 48px; padding: 0 18px; font-size: 14px;" href="https://github.com/${escapeHtml(meta.repo)}/releases" target="_blank" rel="noopener noreferrer">
            GitHub Releases ↗
          </a>
        </div>
      </div>
    </section>

    <section class="container">
      <div class="changelog-timeline">
        ${list
          .map(
            (rel, idx) => `<article class="changelog-entry" id="${escapeHtml(rel.tagName)}">
          <div class="changelog-aside">
            <div><span class="release-tag">${escapeHtml(rel.tagName)}${idx === 0 ? ' · Latest' : ''}</span></div>
            <span class="changelog-date">${escapeHtml(formatReleaseDate(rel.publishedAt) || 'Published on GitHub')}</span>
          </div>

          <div class="changelog-card liquid-glass">
            <h2 style="margin: 0 0 14px; font-family: var(--font-display); font-size: 24px; letter-spacing: -0.02em;">
              ${escapeHtml(rel.name || rel.tagName)}
            </h2>
            <div class="changelog-body">
              ${renderReleaseBodyHtml(rel.body)}
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--hairline);">
              ${rel.zipUrl ? `<a class="icon-glass-btn" style="padding: 0 14px;" href="${escapeHtml(rel.zipUrl)}" target="_blank" rel="noopener noreferrer">Download VibeCheck.zip</a>` : ''}
              <a class="icon-glass-btn" style="padding: 0 14px;" href="${escapeHtml(rel.htmlUrl || `https://github.com/${meta.repo}/releases`)}" target="_blank" rel="noopener noreferrer">View on GitHub ↗</a>
            </div>
          </div>
        </article>`
          )
          .join('\n        ')}
      </div>
    </section>
  </main>

  ${renderFooter({ meta })}
  ${renderCommandPaletteDialog({ meta })}
  <script src="/app.js" defer></script>
</body>
</html>`;
}

export function renderGuidePage({ meta, starsCount, modules }) {
  const categoryLabels = Object.fromEntries(GUIDE_CATEGORIES.map((c) => [c.id, c.label]));
  const totalChapters = GUIDE_CHAPTERS.length;
  const groupedToc = GUIDE_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => ({
    ...cat,
    chapters: GUIDE_CHAPTERS.filter((ch) => ch.cat === cat.id),
  }));

  return `${renderHead({
    title: 'Feature & Options Guide — VibeCheck',
    description: 'Complete step-by-step guide to every VibeCheck feature, monitor, AI agent tracker, Nepali BS calendar, Keep Awake trigger, alert rule, CLI command, and Setting.',
    canonicalPath: '/guide',
    repo: meta.repo,
  })}
<body data-repo="${escapeHtml(meta.repo)}">
  ${renderAmbientBackdrop()}
  <a class="skip-link" href="#main">Skip to content</a>
  <div id="vc-live-status" class="sr-only" aria-live="polite"></div>

  ${renderNavbar({ meta, starsCount, activeRoute: '/guide' })}

  <main id="main" data-guide-root>
    <section class="guide-hero">
      <div class="container">
        <div class="eyebrow-pill liquid-glass reveal-hero" style="--stagger: 0">
          <span class="eyebrow-dot" aria-hidden="true"></span>
          <span>Complete Handbook · v${escapeHtml(meta.version)} · ${escapeHtml(String((modules && modules.length) || 11))} Modules · macOS ${escapeHtml(meta.minMacOS)}+</span>
        </div>

        <h1 class="section-title reveal-hero" style="--stagger: 1; font-size: clamp(32px, 5vw, 54px); max-width: 780px;">
          Step-by-step guide to every <span class="vc-gradient-text">feature &amp; option.</span>
        </h1>
        <p class="section-desc reveal-hero" style="--stagger: 2; max-width: 640px;">
          Follow clear walkthroughs for the Vibe Ring, Deck cockpit, 11 monitors, AI Agents &amp; Vibe Hooks, Nepali BS Calendar, Keep Awake, plain-English alerts, and CLI tools.
        </p>

        <div class="guide-toolbar reveal-hero" style="--stagger: 3">
          <div class="guide-search-row">
            <div class="guide-search-wrap liquid-glass">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--text-subtle); flex-shrink: 0;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input class="guide-search-input" type="search" placeholder="Search any feature, Setting, shortcut, or CLI flag…" data-guide-search aria-label="Search feature guide">
              <button class="guide-search-clear" type="button" data-guide-clear hidden aria-label="Clear search">Clear</button>
            </div>
            <span class="guide-count tabular" data-guide-count>Showing ${escapeHtml(String(totalChapters))} of ${escapeHtml(String(totalChapters))} chapters</span>
          </div>

          <div class="seg-group" role="tablist" aria-label="Filter guide chapters" data-seg-group>
            <span class="seg-indicator" aria-hidden="true"></span>
            ${GUIDE_CATEGORIES.map(
              (cat, idx) => `<button class="seg-btn" type="button" role="tab" aria-selected="${idx === 0 ? 'true' : 'false'}" data-guide-filter="${escapeHtml(cat.id)}">${escapeHtml(cat.label)}</button>`
            ).join('\n            ')}
          </div>
        </div>
      </div>
    </section>

    <div class="container">
      <details class="faq-item liquid-glass guide-toc-mobile">
        <summary>
          <span>Jump to any chapter (${escapeHtml(String(totalChapters))} chapters + Shortcuts)</span>
          ${renderChevronSvg()}
        </summary>
        <div class="faq-answer guide-toc-mobile__links">
          ${GUIDE_CHAPTERS.map(
            (ch) => `<a class="guide-toc__link" href="#${escapeHtml(ch.id)}" data-toc-link="${escapeHtml(ch.id)}" data-toc-cat="${escapeHtml(ch.cat)}">${escapeHtml(ch.title)}</a>`
          ).join('\n          ')}
          <a class="guide-toc__link" href="#shortcuts" data-toc-link="shortcuts" data-toc-cat="all">Keyboard Shortcuts</a>
        </div>
      </details>

      <div class="guide-layout">
        <aside class="guide-toc liquid-glass" aria-label="Guide chapters">
          ${groupedToc
            .map(
              (group) => `<div class="guide-toc__group">
            <span class="guide-toc__label">${escapeHtml(group.label)}</span>
            ${group.chapters
              .map(
                (ch) => `<a class="guide-toc__link" href="#${escapeHtml(ch.id)}" data-toc-link="${escapeHtml(ch.id)}" data-toc-cat="${escapeHtml(ch.cat)}">${escapeHtml(ch.title)}</a>`
              )
              .join('\n            ')}
          </div>`
            )
            .join('\n          ')}
          <div class="guide-toc__group">
            <span class="guide-toc__label">Reference</span>
            <a class="guide-toc__link" href="#shortcuts" data-toc-link="shortcuts" data-toc-cat="all">Keyboard Shortcuts</a>
          </div>
        </aside>

        <div class="guide-content">
          <div class="guide-empty liquid-glass" data-guide-empty hidden>
            <h3>No matching chapters found</h3>
            <p>Try a broader keyword such as <code>notch</code>, <code>claude</code>, <code>nepali</code>, <code>battery</code>, or reset your active filters.</p>
            <button class="primary-cta" type="button" data-guide-reset>Reset search &amp; filters</button>
          </div>

          ${GUIDE_CHAPTERS.map((ch) => {
            const searchHaystack = `${ch.title} ${ch.summary} ${ch.settingsPath} ${ch.keywords} ${ch.steps.map((s) => `${s.title} ${s.detail}`).join(' ')} ${ch.options.map((o) => `${o.name} ${o.path} ${o.detail}`).join(' ')}`.toLowerCase();
            return `<article class="guide-chapter liquid-glass" id="${escapeHtml(ch.id)}" data-guide-chapter data-guide-cat="${escapeHtml(ch.cat)}" data-guide-searchtext="${escapeHtml(searchHaystack)}">
            <header class="guide-chapter__head">
              <div>
                <div class="guide-chapter__kicker-row">
                  <span class="eco-tile__badge" style="color: ${escapeHtml(ch.color)}">${escapeHtml(ch.badge)}</span>
                  <span class="section-eyebrow" style="margin: 0;">${escapeHtml(ch.kicker)}</span>
                </div>
                <h2 class="guide-chapter__title">${escapeHtml(ch.title)}</h2>
                <p class="guide-chapter__summary">${escapeHtml(ch.summary)}</p>
              </div>
              <div class="guide-meta-pills">
                <span class="guide-path-pill">${escapeHtml(categoryLabels[ch.cat] || ch.cat)}</span>
                <span class="guide-path-pill">${escapeHtml(ch.settingsPath)}</span>
                ${ch.shortcut ? `<kbd class="keycap">${escapeHtml(ch.shortcut)}</kbd>` : ''}
              </div>
            </header>

            ${
              ch.shots && ch.shots.length > 0
                ? `<div class="guide-shot-row${ch.shots.length === 1 ? ' guide-shot-row--single' : ''}">
              ${ch.shots
                .map(
                  (shot) => `<button class="guide-shot-btn" type="button" data-guide-shot data-shot-src="${escapeHtml(shot.src)}" data-shot-title="${escapeHtml(shot.title)}" data-shot-tag="${escapeHtml(shot.tag)}" data-shot-alt="${escapeHtml(shot.alt)}" aria-label="Inspect full-size screenshot: ${escapeHtml(shot.title)}">
                <div class="guide-shot-btn__stage">
                  <img src="${escapeHtml(shot.src)}" alt="${escapeHtml(shot.alt)}" loading="lazy">
                </div>
                <div class="guide-shot-btn__meta">
                  <span class="shot-card__title">${escapeHtml(shot.title)}</span>
                  <span>${escapeHtml(shot.tag)} · Click to zoom</span>
                </div>
              </button>`
                )
                .join('\n              ')}
            </div>`
                : ''
            }

            <div class="guide-block">
              <h3 class="guide-subhead">Step-by-step walkthrough</h3>
              <ol class="guide-steps">
                ${ch.steps
                  .map(
                    (step, idx) => `<li class="guide-step">
                  <span class="guide-step__num tabular" aria-hidden="true">${escapeHtml(String(idx + 1).padStart(2, '0'))}</span>
                  <div class="guide-step__body">
                    <h4 class="guide-step__title">${escapeHtml(step.title)}</h4>
                    <p class="guide-step__detail">${renderInlineMarkdown(step.detail)}</p>
                    ${
                      step.code
                        ? `<div class="code-block">
                      <div class="code-block__head">
                        <span>${escapeHtml(step.codeLabel || 'Command')}</span>
                        ${renderCopyButton(step.code, 'Copy')}
                      </div>
                      <pre><code>${escapeHtml(step.code)}</code></pre>
                    </div>`
                        : ''
                    }
                  </div>
                </li>`
                  )
                  .join('\n                ')}
              </ol>
            </div>

            <div class="guide-block">
              <h3 class="guide-subhead">Options &amp; Settings</h3>
              <div class="guide-options">
                ${ch.options
                  .map(
                    (opt) => `<div class="guide-option-card">
                  <div class="guide-option-card__top">
                    <strong class="guide-option-card__name">${escapeHtml(opt.name)}</strong>
                    <span class="guide-option-card__path">${escapeHtml(opt.path)}</span>
                  </div>
                  <p class="guide-option-card__detail">${renderInlineMarkdown(opt.detail)}</p>
                </div>`
                  )
                  .join('\n                ')}
              </div>
            </div>

            ${
              ch.tip
                ? `<div class="guide-tip">
              <strong>Tip:</strong> <span>${renderInlineMarkdown(ch.tip)}</span>
            </div>`
                : ''
            }
          </article>`;
          }).join('\n\n          ')}

          <article class="guide-chapter liquid-glass" id="shortcuts" data-guide-shortcuts>
            <header class="guide-chapter__head">
              <div>
                <div class="guide-chapter__kicker-row">
                  <span class="eco-tile__badge" style="color: #8B6CFF">⌘</span>
                  <span class="section-eyebrow" style="margin: 0;">Reference</span>
                </div>
                <h2 class="guide-chapter__title">Keyboard Shortcuts Reference</h2>
                <p class="guide-chapter__summary">Global, Deck, and Settings keyboard shortcuts built into VibeCheck.</p>
              </div>
              <div class="guide-meta-pills">
                <span class="guide-path-pill">Settings › Shortcuts</span>
              </div>
            </header>

            <div class="guide-shortcuts-wrap">
              <table class="guide-shortcuts-table">
                <thead>
                  <tr>
                    <th scope="col">Shortcut</th>
                    <th scope="col">Context</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${KEYBOARD_SHORTCUTS.map(
                    (sc) => `<tr>
                    <td><kbd class="keycap">${escapeHtml(sc.keys)}</kbd></td>
                    <td><span class="guide-path-pill">${escapeHtml(sc.where)}</span></td>
                    <td>${escapeHtml(sc.does)}</td>
                  </tr>`
                  ).join('\n                  ')}
                </tbody>
              </table>
            </div>

            <div class="guide-tip">
              <strong>Secure Event Input:</strong> <span>Whenever another macOS app holds Secure Event Input (such as a password prompt), macOS pauses global hotkeys and the Deck shows a status pill explaining why.</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  </main>

  ${renderFooter({ meta })}
  ${renderShotLightbox()}
  ${renderCommandPaletteDialog({ meta })}
  <script src="/app.js" defer></script>
</body>
</html>`;
}
