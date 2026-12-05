(function () {
  const cfg = window.WOTAN_CONFIG;
  if (!cfg) return;

  const ICONS = {
    nickname: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 13a8 8 0 0 1 16 0"/><path d="M5 13l2 4h10l2-4"/></svg>',
    discord: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/></svg>',
    nationality: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>',
    primaryCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 14l2-5h10l4 4v3H3v-2z"/><circle cx="7.5" cy="16.5" r="1.5" fill="currentColor"/><circle cx="16.5" cy="16.5" r="1.5" fill="currentColor"/></svg>',
    backupCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13l7-6 7 6"/><path d="M5 19l7-6 7 6"/></svg>',
    bestUtc: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7s-.2-1.7-1-2.4c-.9-1-1.9-1-2.4-1C16.2 3.3 12 3.3 12 3.3h0s-4.2 0-7.6.3c-.5.1-1.5.1-2.4 1C1.2 5.3 1 7 1 7S.8 9 .8 11v1.9c0 2 .2 4 .2 4s.2 1.7 1 2.4c.9 1 2.1.9 2.6 1 1.9.2 7.4.3 7.4.3s4.2 0 7.6-.3c.5-.1 1.5-.1 2.4-1 .8-.7 1-2.4 1-2.4s.2-2 .2-4V11c0-2-.2-4-.2-4zM9.7 15.2V8.8l6.3 3.2-6.3 3.2z"/></svg>',
    twitch: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.3 2L3 5.4V19h4.6v3h2.8l3-3h4l4.6-4.6V2H4.3zm15.8 11.4l-2.8 2.8h-4.6l-2.6 2.6v-2.6H6.2V4h13.9v9.4z"/><path d="M15.4 6.8h2v5.4h-2zm-5.4 0h2v5.4h-2z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8A4.8 4.8 0 0 1 15 2h-3.4v13.2a2.9 2.9 0 1 1-2-2.7V9a6.4 6.4 0 1 0 5.4 6.3V8.6a8.2 8.2 0 0 0 4.8 1.5V6.7a4.9 4.9 0 0 1-3.2-.9z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    discordSocial: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="4"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/></svg>'
  };

  function getRootPrefix() {
    if (document.body.dataset.depth === 'root') return '/';
    const depth = Number(document.body.dataset.depth || '0');
    return depth > 0 ? '../'.repeat(depth) : '';
  }

  function getApiUrl() {
    const params = new URLSearchParams(window.location.search);
    return (params.get('api') || cfg.APPS_SCRIPT_URL || '').trim();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderNav(activeKey, root) {
    const items = [
      { key: 'home', label: 'PORTAL', href: root + 'index.html' },
      { key: 'bayview', label: 'BAYVIEW CUP', href: root + 'register/race/bayview/' },
      { key: 'mw', label: 'MW CUP', href: root + 'register/race/rockport/' },
      { key: 'league2027', label: 'KHAN DESTINE LEAGUE', href: root + 'register/race/khandestine/' },
      { key: 'dvds', label: 'DVDs', href: root + 'dvds/' },
      { key: 'magazines', label: 'MAGS', href: root + 'magazines/' },
      { key: 'bvtv', label: 'BVTV LIVE', href: root + 'bvtv/', live: true },
      { key: 'socials', label: 'LINKS', href: root + 'socials/' }
    ];
    return `
      <nav class="top-nav" aria-label="Primary Navigation">
        <a class="nav-brand" href="${root}index.html">
          <span style="display:inline-flex;align-items:center;gap:8px;"><span class="nav-dot"></span><span>wotanrace.org</span></span>
        </a>
        <div class="nav-links">
          ${items.map(i => `
            <a class="nav-pill ${i.live ? 'live-pill' : ''} ${activeKey === i.key ? 'active' : ''}" href="${i.href}">
              ${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}
            </a>
          `).join('')}
        </div>
      </nav>
    `;
  }

  function renderGiscusSection(title) {
    if (!cfg.GISCUS || !cfg.GISCUS.repoId) return '';
    return `
      <section class="hud-card giscus-section" aria-label="Community Likes and Comments">
        <div class="hud-card-header"><span class="hud-header-accent">//</span> ${escapeHtml(title || 'COMMUNITY REACTIONS & COMMENTS')}</div>
        <div class="hud-card-body">
          <div class="giscus-subline">GitHub Login enabled via Giscus • Reactions (likes) &amp; comments saved directly to repository Discussions.</div>
          <div id="giscusMount" class="giscus"></div>
        </div>
      </section>
    `;
  }

  function mountGiscus(customTerm) {
    const mountEl = document.getElementById('giscusMount');
    if (!mountEl || !cfg.GISCUS || !cfg.GISCUS.repoId) return;
    const g = cfg.GISCUS;
    mountEl.innerHTML = '';
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', g.repo);
    script.setAttribute('data-repo-id', g.repoId);
    script.setAttribute('data-category', g.category);
    script.setAttribute('data-category-id', g.categoryId);
    script.setAttribute('data-mapping', customTerm ? 'specific' : (g.mapping || 'pathname'));
    if (customTerm) script.setAttribute('data-term', customTerm);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', g.reactionsEnabled || '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'bottom');
    script.setAttribute('data-theme', g.theme || 'dark');
    script.setAttribute('data-lang', g.lang || 'en');
    mountEl.appendChild(script);
  }

  function renderFooter(root) {
    const socialLinks = (cfg.SOCIALS || []).map(s => {
      const iconKey = s.key === 'discord' ? 'discordSocial' : s.key;
      const href = s.url ? s.url : (root + 'socials/');
      const target = s.url ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="footer-social-link" href="${escapeHtml(href)}"${target}>${ICONS[iconKey] || ''}<span>${escapeHtml(s.name)}</span></a>`;
    }).join('');
    return `
      <footer class="site-footer">
        <div class="footer-brand"><span>WOTAN RACE</span> // CLANDESTINE STREET SERIES 2027</div>
        <div class="footer-socials">${socialLinks}</div>
      </footer>
    `;
  }

  function renderHome(appEl) {
    const root = getRootPrefix();
    const cards = Object.values(cfg.EVENTS).map(ev => `
      <a class="portal-card" href="${root}${ev.route || (ev.slug + '/')}">
        <div class="portal-card-art" style="background-image:url('${root}${ev.headerArt}')">
          <span class="portal-format-tag">${escapeHtml(ev.formatLabel)}</span>
          <div class="portal-card-logo">
            <img src="${root}${ev.logo}" alt="${escapeHtml(ev.name)} Logo">
          </div>
        </div>
        <div class="portal-card-body">
          <h2 class="portal-card-title">${escapeHtml(ev.name)}</h2>
          <p class="portal-card-prize">${escapeHtml(ev.prizeHeadline)}</p>
          <p style="font-size:0.84rem;color:var(--silver);line-height:1.45;">${escapeHtml(ev.subtitle)}</p>
          <span class="portal-card-btn">OPEN REGISTRATION &gt;&gt;&gt;</span>
        </div>
      </a>
    `).join('');

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('home', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="Wotan Race Logo">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>OFFICIAL HUB // @wotan_race</span></div>
              <h1 class="hero-title">WOTAN <span class="accent">RACE</span></h1>
              <div class="hero-kicker">CLANDESTINE STREET SERIES 2027</div>
              <p class="hero-sub">Select a championship below to register, browse DVD &amp; Magazine covers, or watch BVTV live.</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="portal-grid">${cards}</section>
        <section class="portal-hub-strip" aria-label="Series Sections">
          <a class="hub-tile" href="${root}dvds/">
            <span class="hub-tile-kicker">ARCHIVE // HALL OF FAME</span>
            <span class="hub-tile-title">DVD COVERS &gt;&gt;&gt;</span>
            <span class="hub-tile-sub">Championship edition DVD releases &amp; #GOAT winners.</span>
          </a>
          <a class="hub-tile" href="${root}magazines/">
            <span class="hub-tile-kicker">PRINT // STREET ZINE</span>
            <span class="hub-tile-title">MAGAZINES &gt;&gt;&gt;</span>
            <span class="hub-tile-sub">Featured tuner covers &amp; Infamous Book of the Streets.</span>
          </a>
          <a class="hub-tile" href="${root}bvtv/">
            <span class="hub-tile-kicker">BROADCAST // TWITCH EMBED</span>
            <span class="hub-tile-title">BVTV LIVE &gt;&gt;&gt;</span>
            <span class="hub-tile-sub">Watch @wotan_race live heats &amp; chat directly inside the site.</span>
          </a>
          <a class="hub-tile" href="${root}socials/">
            <span class="hub-tile-kicker">OFFICIAL CHANNELS // @wotan_race</span>
            <span class="hub-tile-title">SOCIALS &gt;&gt;&gt;</span>
            <span class="hub-tile-sub">YouTube, Twitch, TikTok, Instagram &amp; Discord HQ.</span>
          </a>
        </section>
        ${renderGiscusSection('COMMUNITY REACTIONS & COMMENTS // WOTAN PORTAL')}
        ${renderFooter(root)}
      </div>
    `;
    mountGiscus('wotan-portal');
  }

  function renderMediaShowcasePage(appEl, opts) {
    const root = getRootPrefix();
    const cards = (opts.items || []).map(item => `
      <article class="media-card media-card-coming" tabindex="0">
        <div class="media-cover-wrap">
          <img src="${root}${item.cover}" alt="${escapeHtml(item.alt || (opts.kindLabel + ' ' + item.edition))}">
          <div class="media-coming-overlay" aria-hidden="true">
            <span class="media-coming-stamp">${escapeHtml(item.status || 'COMING SOON')}</span>
            <span class="media-coming-code">${escapeHtml(opts.kindLabel)} // ${escapeHtml(item.edition)}</span>
          </div>
        </div>
        <div class="media-editorial-bar">
          <div class="media-editorial-left">
            <span class="media-editorial-kicker">${escapeHtml(opts.kindLabel)}</span>
            <span class="media-editorial-num">${escapeHtml(item.edition)}</span>
          </div>
          <span class="media-coming-pill">${escapeHtml(item.status || 'COMING SOON')}</span>
        </div>
      </article>
    `).join('');

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav(opts.navKey, root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${opts.headerArt}')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}${opts.logo}" alt="${escapeHtml(opts.logoAlt)}">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(opts.badge)}</span></div>
              <h1 class="hero-title">${opts.titleHtml}</h1>
              <div class="hero-kicker">WOTAN RACE • CLANDESTINE STREET SERIES 2027</div>
              <p class="hero-sub">${escapeHtml(opts.subtitle)}</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="media-grid">${cards}</section>
        ${renderGiscusSection('COMMUNITY REACTIONS & COMMENTS // ' + opts.kindLabel + ' ARCHIVE')}
        ${renderFooter(root)}
      </div>
    `;
    mountGiscus('media-' + opts.navKey);
  }

  function renderDvdsPage(appEl) {
    renderMediaShowcasePage(appEl, {
      navKey: 'dvds',
      kindLabel: 'VOLUME',
      items: cfg.DVDS,
      headerArt: 'assets/header_bayview.jpg',
      logo: 'assets/logo_bayview.jpg',
      logoAlt: 'Wotan Race DVDs',
      badge: 'CHAMPIONSHIP COLLECTION // @wotan_race',
      titleHtml: 'DVD <span class="accent">COVERS</span>',
      subtitle: 'Official championship DVD cover editions awarded to elimination cup winners.'
    });
  }

  function renderMagazinesPage(appEl) {
    renderMediaShowcasePage(appEl, {
      navKey: 'magazines',
      kindLabel: 'ISSUE',
      items: cfg.MAGAZINES,
      headerArt: 'assets/header_mw.jpg',
      logo: 'assets/logo_mw.jpg',
      logoAlt: 'Wotan Race Magazines',
      badge: 'PRINT ARCHIVE // INFAMOUS BOOK OF THE STREETS',
      titleHtml: 'STREET <span class="accent">MAGAZINES</span>',
      subtitle: 'Underground import tuner magazine covers & champion spotlight spreads.'
    });
  }

  function renderBvtvPage(appEl) {
    const root = getRootPrefix();
    const ch = encodeURIComponent(cfg.TWITCH_CHANNEL || 'wotan_race');
    const host = window.location.hostname || '';
    const parentHosts = Array.from(new Set([host, 'www.wotanrace.org', 'wotanrace.github.io', '127.0.0.1', 'localhost'].filter(Boolean)));
    const parentQuery = parentHosts.map(p => 'parent=' + encodeURIComponent(p)).join('&');
    const playerSrc = `https://player.twitch.tv/?channel=${ch}&${parentQuery}&muted=false`;
    const chatSrc = `https://www.twitch.tv/embed/${ch}/chat?darkpopout&${parentQuery}`;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('bvtv', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_bayview.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="BVTV Live">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>BAYVIEW TELEVISION // TWITCH @wotan_race</span></div>
              <div class="hero-bvtv-stack">
                <h1 class="hero-title">BVTV <span class="accent">// LIVE</span></h1>
                <div class="hero-kicker hero-kicker-justified" aria-label="CLANDESTINE TV SIGNAL">
                  <span>CLANDESTINE</span><span>TV</span><span>SIGNAL</span>
                </div>
              </div>
              <p class="hero-sub">Watch live highway heats, bracket eliminations, and street duels straight inside BVTV.</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="hud-card">
          <div class="hud-card-header">BVTV BROADCAST FEED <span class="hud-header-accent">//</span> TWITCH.TV/WOTAN_RACE</div>
          <div class="hud-card-body">
            <div class="bvtv-toolbar">
              <span style="font-size:0.86rem;color:var(--silver);font-weight:600;">Live Channel: <strong style="color:var(--red-glow);">@${escapeHtml(cfg.TWITCH_CHANNEL)}</strong></span>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="toggleChatBtn" type="button" class="social-btn-secondary" style="cursor:pointer;">TOGGLE CHAT</button>
                <a class="submit-btn" style="padding:9px 16px;font-size:0.74rem;" href="https://www.twitch.tv/${escapeHtml(cfg.TWITCH_CHANNEL)}" target="_blank" rel="noopener noreferrer">OPEN TWITCH &gt;&gt;&gt;</a>
              </div>
            </div>
            <div id="bvtvGrid" class="bvtv-grid">
              <div class="bvtv-player-frame">
                <iframe
                  src="${playerSrc}"
                  allowfullscreen
                  scrolling="no"
                  title="BVTV Twitch Player">
                </iframe>
              </div>
              <div id="bvtvChatWrap" class="bvtv-chat-frame">
                <iframe
                  src="${chatSrc}"
                  scrolling="no"
                  title="BVTV Twitch Chat">
                </iframe>
              </div>
            </div>
          </div>
        </section>
        ${renderGiscusSection('COMMUNITY REACTIONS & COMMENTS // BVTV LIVE')}
        ${renderFooter(root)}
      </div>
    `;
    mountGiscus('bvtv-live');

    const toggleBtn = document.getElementById('toggleChatBtn');
    const grid = document.getElementById('bvtvGrid');
    const chatWrap = document.getElementById('bvtvChatWrap');
    toggleBtn.addEventListener('click', () => {
      const hidden = chatWrap.style.display === 'none';
      chatWrap.style.display = hidden ? '' : 'none';
      grid.classList.toggle('chat-hidden', !hidden);
    });
  }

  function renderSocialsPage(appEl) {
    const root = getRootPrefix();
    const cards = (cfg.SOCIALS || []).map(s => {
      const iconKey = s.key === 'discord' ? 'discordSocial' : s.key;
      const bodyHtml = `
          <div class="social-card-head">
            <div class="social-icon-box">${ICONS[iconKey] || ''}</div>
            <div>
              <h2 class="social-platform">${escapeHtml(s.name)}</h2>
              <div class="social-handle">${escapeHtml(s.handle)}</div>
            </div>
          </div>
          <p class="social-desc">${escapeHtml(s.desc)}</p>
          <div class="social-actions">
            ${s.url
              ? `<span class="portal-card-btn">${escapeHtml(s.cta)}</span>`
              : `<span class="portal-card-btn" style="background:var(--bg-panel);border-color:var(--border-subtle);color:var(--silver);">HANDLE: ${escapeHtml(s.handle)}</span>`}
          </div>
      `;
      if (s.url) {
        return `<a class="social-card social-card-link ${s.key === 'discord' ? 'discord-wide' : ''}" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${bodyHtml}</a>`;
      }
      return `<article class="social-card ${s.key === 'discord' ? 'discord-wide' : ''}">${bodyHtml}</article>`;
    }).join('');

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('socials', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="Wotan Race Socials">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>OFFICIAL LINKS // @wotan_race</span></div>
              <h1 class="hero-title">WOTAN RACE <span class="accent">// SOCIALS</span></h1>
              <div class="hero-kicker">CLANDESTINE STREET SERIES 2027</div>
              <p class="hero-sub">Follow all official channels across YouTube, Twitch, TikTok, Instagram, and Discord.</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="socials-grid">${cards}</section>
        ${renderFooter(root)}
      </div>
    `;
  }

  const COUNTRY_CODE_MAP = (() => {
    const map = Object.create(null);
    (cfg.COUNTRIES || []).forEach(c => {
      if (c && c.name && c.code) {
        map[c.name.toLowerCase()] = c.code;
      }
    });
    const aliases = {
      'usa': 'us',
      'u.s.a.': 'us',
      'u.s.': 'us',
      'united states of america': 'us',
      'uk': 'gb',
      'u.k.': 'gb',
      'great britain': 'gb',
      'england': 'gb-eng',
      'scotland': 'gb-sct',
      'wales': 'gb-wls',
      'brasil': 'br',
      'türkiye': 'tr',
      'turkiye': 'tr',
      'czech republic': 'cz',
      'holland': 'nl',
      'korea': 'kr',
      'republic of korea': 'kr',
      'russian federation': 'ru'
    };
    Object.keys(aliases).forEach(k => { map[k] = aliases[k]; });
    return map;
  })();

  function resolveCountryCode(name) {
    const key = String(name || '').trim().toLowerCase();
    return COUNTRY_CODE_MAP[key] || '';
  }

  function renderFlagDot(countryName) {
    const label = String(countryName || '').trim() || 'Unknown';
    const code = resolveCountryCode(label);
    if (!code) {
      return `<span class="flag-dot-wrap" title="${escapeHtml(label)}"><span class="flag-dot-fallback">--</span></span>`;
    }
    const shortCode = code.slice(0, 2).toUpperCase();
    return `<span class="flag-dot-wrap" title="${escapeHtml(label)}"><img class="flag-dot-img" src="https://flagcdn.com/w40/${escapeHtml(code)}.png" alt="${escapeHtml(label)} flag" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='inline-flex';"><span class="flag-dot-fallback" style="display:none;">${escapeHtml(shortCode)}</span></span>`;
  }

  function setupCustomDropdown(container, options, onSelect) {
    const trigger = container.querySelector('.dropdown-trigger');
    const triggerText = container.querySelector('.dropdown-trigger-text');
    const searchInput = container.querySelector('.dropdown-search');
    const listEl = container.querySelector('.dropdown-list');
    let selectedVal = '';

    const normalized = options.map(opt => (
      typeof opt === 'string'
        ? { value: opt, label: opt, flagHtml: '' }
        : { value: opt.value, label: opt.label, flagHtml: opt.flagHtml || '' }
    ));

    function renderOptions(filterText) {
      const q = String(filterText || '').trim().toLowerCase();
      const filtered = q ? normalized.filter(o => o.label.toLowerCase().includes(q)) : normalized;
      if (!filtered.length) {
        listEl.innerHTML = '<div class="dropdown-empty">No matching option</div>';
        return;
      }
      listEl.innerHTML = filtered.map(opt => {
        const inner = opt.flagHtml
          ? `<span class="dropdown-option-country">${opt.flagHtml}<span>${escapeHtml(opt.label)}</span></span>`
          : escapeHtml(opt.label);
        return `<button type="button" class="dropdown-option ${opt.value === selectedVal ? 'selected' : ''}" data-value="${escapeHtml(opt.value)}">${inner}</button>`;
      }).join('');
    }

    function openMenu() {
      document.querySelectorAll('.custom-dropdown.open').forEach(el => {
        if (el !== container) el.classList.remove('open');
      });
      container.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      if (searchInput) {
        searchInput.value = '';
        renderOptions('');
        setTimeout(() => searchInput.focus(), 10);
      } else {
        renderOptions('');
      }
    }

    function closeMenu() {
      container.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    }

    trigger.addEventListener('click', () => {
      if (container.classList.contains('open')) closeMenu();
      else openMenu();
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => renderOptions(searchInput.value));
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          closeMenu();
          trigger.focus();
        }
      });
    }

    listEl.addEventListener('click', e => {
      const btn = e.target.closest('.dropdown-option');
      if (!btn) return;
      selectedVal = btn.dataset.value || '';
      const matched = normalized.find(o => o.value === selectedVal);
      if (matched && matched.flagHtml) {
        triggerText.innerHTML = `<span class="dropdown-trigger-country">${matched.flagHtml}<span>${escapeHtml(matched.label)}</span></span>`;
      } else {
        triggerText.textContent = matched ? matched.label : selectedVal;
      }
      triggerText.classList.remove('placeholder');
      onSelect(selectedVal);
      closeMenu();
    });

    renderOptions('');
    return {
      getValue: () => selectedVal,
      reset: placeholder => {
        selectedVal = '';
        triggerText.textContent = placeholder;
        triggerText.classList.add('placeholder');
      }
    };
  }

  function openImageLightbox(src, title, alt) {
    const existing = document.getElementById('wotanLightbox');
    if (existing) existing.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'wotanLightbox';
    backdrop.className = 'lightbox-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', title || 'Image Zoom Preview');
    backdrop.innerHTML = `
      <div class="lightbox-dialog">
        <div class="lightbox-top">
          <span class="lightbox-title">${escapeHtml(title || '')}</span>
          <button type="button" class="lightbox-close" aria-label="Close preview">CLOSE ✕</button>
        </div>
        <img class="lightbox-img" src="${escapeHtml(src)}" alt="${escapeHtml(alt || title || 'Preview')}">
      </div>
    `;

    function close() {
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
    }

    function onKey(e) {
      if (e.key === 'Escape') close();
    }

    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.closest('.lightbox-close')) close();
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(backdrop);
    const closeBtn = backdrop.querySelector('.lightbox-close');
    if (closeBtn) closeBtn.focus();
  }

  function renderEventPage(appEl, eventKey) {
    const ev = cfg.EVENTS[eventKey];
    if (!ev) return renderHome(appEl);
    const root = getRootPrefix();

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav(eventKey, root)}

        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${ev.headerArt}')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}${ev.logo}" alt="${escapeHtml(ev.name)}">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(ev.seasonBadge)}</span></div>
              <h1 class="hero-title">${escapeHtml(ev.name)} <span class="accent">// ENTRY</span></h1>
              <p class="hero-sub">${escapeHtml(ev.subtitle)}</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>

        <main class="cockpit-grid">
          <section class="hud-card" aria-label="Driver Registration Form">
            <div class="hud-card-header"><span class="hud-header-accent">01 //</span> DRIVER &amp; MACHINE SPEC</div>
            <form id="entryForm" class="hud-card-body" novalidate>
              <div class="form-row">
                <div class="field-label-pill">${ICONS.nickname}<span class="field-num">1</span><span class="field-name">NICKNAME</span></div>
                <input id="fNickname" class="pill-input" type="text" maxlength="60" placeholder="Enter in-game nickname..." required>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.discord}<span class="field-num">2</span><span class="field-name">DISCORD USER</span></div>
                <input id="fDiscord" class="pill-input" type="text" maxlength="60" placeholder="e.g. driver#0000 or @username" required>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.nationality}<span class="field-num">3</span><span class="field-name">NATIONALITY</span></div>
                <div id="ddNationality" class="custom-dropdown">
                  <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                    <span class="dropdown-trigger-text placeholder">Select nationality...</span>
                    <span class="dropdown-arrow"></span>
                  </button>
                  <div class="dropdown-menu" role="listbox">
                    <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search country..."></div>
                    <div class="dropdown-list"></div>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.primaryCar}<span class="field-num">4</span><span class="field-name">PRIMARY CAR</span></div>
                <div id="ddPrimaryCar" class="custom-dropdown">
                  <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                    <span class="dropdown-trigger-text placeholder">Select primary car...</span>
                    <span class="dropdown-arrow"></span>
                  </button>
                  <div class="dropdown-menu" role="listbox">
                    <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search car..."></div>
                    <div class="dropdown-list"></div>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.backupCar}<span class="field-num">5</span><span class="field-name">BACKUP CAR</span></div>
                <div id="ddBackupCar" class="custom-dropdown">
                  <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                    <span class="dropdown-trigger-text placeholder">Select backup car...</span>
                    <span class="dropdown-arrow"></span>
                  </button>
                  <div class="dropdown-menu" role="listbox">
                    <div class="dropdown-search-wrap"><input type="text" class="dropdown-search" placeholder="Search backup car..."></div>
                    <div class="dropdown-list"></div>
                  </div>
                </div>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.bestUtc}<span class="field-num">6</span><span class="field-name">BEST UTC TIME</span></div>
                <div id="ddBestUtc" class="custom-dropdown">
                  <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
                    <span class="dropdown-trigger-text placeholder">Select UTC window...</span>
                    <span class="dropdown-arrow"></span>
                  </button>
                  <div class="dropdown-menu" role="listbox">
                    <div class="dropdown-list"></div>
                  </div>
                </div>
              </div>
            </form>
          </section>

          <aside class="hud-card" aria-label="Championship Rewards">
            <div class="hud-card-header"><span class="hud-header-accent">02 //</span> ${escapeHtml(ev.sectionRightTitle)}</div>
            <div class="hud-card-body">
              <div class="rewards-img-wrap" id="rewardsImgTrigger" role="button" tabindex="0" aria-label="Click to zoom ${escapeHtml(ev.name)} rewards">
                <img src="${root}${ev.rewardsArt}" alt="${escapeHtml(ev.name)} Rewards">
                <div class="rewards-zoom-hint" aria-hidden="true">
                  <span class="rewards-zoom-pill">CLICK TO ZOOM</span>
                </div>
              </div>
              <div class="rewards-chips">
                ${ev.rewardsList.map(r => `
                  <div class="reward-chip">
                    <div class="reward-chip-title ${r.accent}">${escapeHtml(r.title)}</div>
                    <div class="reward-chip-sub">${escapeHtml(r.sub)}</div>
                  </div>
                `).join('')}
              </div>
              ${ev.rewardsNote ? `
                <div class="rewards-note" title="${escapeHtml(ev.rewardsNote)}">
                  <span class="rewards-note-q" aria-label="Prize details">?</span>
                  <span class="rewards-note-text">* ${escapeHtml(ev.rewardsNote)} *</span>
                </div>
              ` : ''}
            </div>
          </aside>
        </main>

        <div id="statusBanner" class="status-banner" role="status" aria-live="polite"></div>

        <div class="briefing-bar">
          <div class="briefing-left">
            <span class="briefing-badge">${escapeHtml(ev.briefingBadge)}</span>
            <span class="briefing-text">${escapeHtml(ev.briefingText)}</span>
          </div>
          <button id="submitBtn" class="submit-btn" type="submit" form="entryForm">SUBMIT ENTRY &gt;&gt;&gt;</button>
        </div>

        <section class="hud-card roster-section" aria-label="Live Registered Entries">
          <div class="hud-card-header roster-card-header">
            <div class="roster-header-title"><span class="hud-header-accent">03 //</span> LIVE REGISTERED DRIVERS — ${escapeHtml(ev.name)}</div>
            <div class="roster-header-stats">
              <div class="roster-header-stat">
                <span class="stat-label">REGISTERED DRIVERS</span>
                <span id="statDrivers" class="stat-value">0</span>
              </div>
              <div class="roster-header-stat">
                <span class="stat-label">UNIQUE NATIONALITIES</span>
                <span id="statNationalities" class="stat-value">0</span>
              </div>
            </div>
          </div>
          <div class="hud-card-body">
            <div class="roster-table-wrap">
              <table class="roster-table">
                <thead>
                  <tr>
                    <th>NICKNAME</th>
                    <th>DISCORD USER</th>
                    <th class="flag-col">FLAG</th>
                    <th>NATIONALITY</th>
                    <th>PRIMARY CAR</th>
                    <th>BACKUP CAR</th>
                    <th>BEST UTC TIME</th>
                  </tr>
                </thead>
                <tbody id="rosterBody">
                  <tr><td colspan="7" class="roster-empty">Loading live entries...</td></tr>
                </tbody>
              </table>
            </div>
            <div id="rosterMobile" class="roster-cards-mobile"></div>
          </div>
        </section>

        ${renderGiscusSection('04 // COMMUNITY REACTIONS & COMMENTS — ' + ev.name)}
        ${renderFooter(root)}
      </div>
    `;
    mountGiscus('race-' + ev.key);

    const state = { nationality: '', primaryCar: '', backupCar: '', bestUtc: '' };
    const countryOptions = (cfg.COUNTRIES || []).map(c => ({
      value: c.name,
      label: c.name,
      flagHtml: renderFlagDot(c.name)
    }));
    const ddNationality = setupCustomDropdown(document.getElementById('ddNationality'), countryOptions, v => { state.nationality = v; });
    const ddPrimary = setupCustomDropdown(document.getElementById('ddPrimaryCar'), cfg.CARS, v => { state.primaryCar = v; });
    const ddBackup = setupCustomDropdown(document.getElementById('ddBackupCar'), cfg.CARS, v => { state.backupCar = v; });
    const ddUtc = setupCustomDropdown(document.getElementById('ddBestUtc'), cfg.UTC_TIMES, v => { state.bestUtc = v; });

    document.addEventListener('click', e => {
      if (!e.target.closest('.custom-dropdown')) {
        document.querySelectorAll('.custom-dropdown.open').forEach(el => el.classList.remove('open'));
      }
    });

    const rewardsTrigger = document.getElementById('rewardsImgTrigger');
    if (rewardsTrigger) {
      const triggerZoom = () => openImageLightbox(root + ev.rewardsArt, ev.name + ' // REWARDS', ev.name + ' Rewards');
      rewardsTrigger.addEventListener('click', triggerZoom);
      rewardsTrigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerZoom();
        }
      });
    }

    const statusBanner = document.getElementById('statusBanner');
    const statDrivers = document.getElementById('statDrivers');
    const statNationalities = document.getElementById('statNationalities');
    const rosterBody = document.getElementById('rosterBody');
    const rosterMobile = document.getElementById('rosterMobile');
    const submitBtn = document.getElementById('submitBtn');

    function setStatus(type, msg) {
      statusBanner.className = 'status-banner show ' + type;
      statusBanner.textContent = msg;
      statusBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function renderRoster(payload) {
      const entries = (payload && payload.entries) ? payload.entries : [];
      statDrivers.textContent = String((payload && payload.totalDrivers != null) ? payload.totalDrivers : entries.length);
      statNationalities.textContent = String((payload && payload.uniqueNationalities != null) ? payload.uniqueNationalities : 0);

      if (!entries.length) {
        rosterBody.innerHTML = '<tr><td colspan="7" class="roster-empty">No drivers registered yet. Be the first on the grid.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">No drivers registered yet. Be the first on the grid.</div>';
        return;
      }

      rosterBody.innerHTML = entries.map(item => `
        <tr>
          <td><strong>${escapeHtml(item.nickname)}</strong></td>
          <td>${escapeHtml(item.discord)}</td>
          <td class="flag-cell">${renderFlagDot(item.nationality)}</td>
          <td>${escapeHtml(item.nationality)}</td>
          <td>${escapeHtml(item.primaryCar)}</td>
          <td>${escapeHtml(item.backupCar)}</td>
          <td>${escapeHtml(item.bestUtc)}</td>
        </tr>
      `).join('');

      rosterMobile.innerHTML = entries.map(item => `
        <div class="roster-mobile-card">
          <div class="roster-mobile-head">
            <span>${escapeHtml(item.nickname)}</span>
            <span class="roster-mobile-nat">${renderFlagDot(item.nationality)}<span>${escapeHtml(item.nationality)}</span></span>
          </div>
          <div class="roster-mobile-grid">
            <span><strong>Discord</strong>${escapeHtml(item.discord)}</span>
            <span><strong>UTC Window</strong>${escapeHtml(item.bestUtc)}</span>
            <span><strong>Primary Car</strong>${escapeHtml(item.primaryCar)}</span>
            <span><strong>Backup Car</strong>${escapeHtml(item.backupCar)}</span>
          </div>
        </div>
      `).join('');
    }

    async function loadLiveRoster() {
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        statDrivers.textContent = '0';
        statNationalities.textContent = '0';
        rosterBody.innerHTML = '<tr><td colspan="7" class="roster-empty">Configure APPS_SCRIPT_URL in js/events.js to connect live Google Drive entries.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Configure APPS_SCRIPT_URL in js/events.js to connect live Google Drive entries.</div>';
        return;
      }
      try {
        const res = await fetch(apiUrl + '?event=' + encodeURIComponent(eventKey));
        const data = await res.json();
        if (data && data.ok) renderRoster(data);
        else setStatus('error', (data && data.error) || 'Failed to load live roster.');
      } catch (err) {
        rosterBody.innerHTML = '<tr><td colspan="7" class="roster-empty">Unable to reach Google Drive endpoint right now.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Unable to reach Google Drive endpoint right now.</div>';
      }
    }

    document.getElementById('entryForm').addEventListener('submit', async e => {
      e.preventDefault();
      const nickname = document.getElementById('fNickname').value.trim();
      const discord = document.getElementById('fDiscord').value.trim();
      const nationality = state.nationality;

      if (!nickname || !discord || !nationality || !state.primaryCar || !state.backupCar || !state.bestUtc) {
        setStatus('error', 'Please complete all 6 required fields before submitting.');
        return;
      }

      const apiUrl = getApiUrl();
      if (!apiUrl) {
        setStatus('error', 'Google Drive endpoint not configured yet (APPS_SCRIPT_URL is empty in js/events.js).');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'SUBMITTING...';
      setStatus('info', 'Saving entry to Google Drive...');

      try {
        const res = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            event: eventKey,
            nickname: nickname,
            discord: discord,
            nationality: nationality,
            primaryCar: state.primaryCar,
            backupCar: state.backupCar,
            bestUtc: state.bestUtc
          })
        });
        const data = await res.json();
        if (!data || !data.ok) {
          setStatus('error', (data && data.error) || 'Submission rejected by Google Sheets.');
          return;
        }
        renderRoster(data);
        document.getElementById('entryForm').reset();
        state.nationality = '';
        state.primaryCar = '';
        state.backupCar = '';
        state.bestUtc = '';
        ddNationality.reset('Select nationality...');
        ddPrimary.reset('Select primary car...');
        ddBackup.reset('Select backup car...');
        ddUtc.reset('Select UTC window...');
        setStatus('success', 'Entry confirmed and saved to Google Drive (' + ev.name + ' — Row ' + data.insertedRow + ').');
      } catch (err) {
        setStatus('error', 'Network error while saving to Google Drive. Check the Apps Script Web App deployment.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'SUBMIT ENTRY >>>';
      }
    });

    loadLiveRoster();
  }

  function render404Page(appEl) {
    const root = getRootPrefix();
    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('', root)}
        <section class="hud-card error-404-card" aria-label="Error 404">
          <div class="hud-card-header"><span class="hud-header-accent">404 //</span> CHIMERA GLITCH — ROUTE NOT FOUND</div>
          <div class="hud-card-body error-404-grid">
            <div class="error-404-art-wrap">
              <img src="${root}assets/art_404.jpg" alt="404 Glitched Car Motorcycle Bicycle Metamorphosis">
              <div class="error-404-scanbadge">ERR_404 // SPEC MISMATCH</div>
            </div>
            <div class="error-404-copy">
              <div class="error-404-code">404 <span class="accent">// GLITCH</span></div>
              <h1 class="error-404-heading">CAR FRONT. MOTO CORE. BICYCLE REAR.</h1>
              <p class="error-404-desc">Looks like our underground garage compiled a Silvia S15 nose onto a sportbike engine and a fixie pedal rear wheel. Whatever URL you requested rolled off the highway.</p>
              <div class="error-404-meta">DETECTED CHASSIS: SILVIA + SUPERBIKE + PEDAL // CODE 404</div>
              <div class="error-404-actions">
                <a class="portal-card-btn" href="${root}index.html">BACK TO PORTAL &gt;&gt;&gt;</a>
                <a class="social-btn-secondary" href="${root}register/race/bayview/">BAYVIEW REGISTER</a>
                <a class="social-btn-secondary" href="${root}register/race/rockport/">ROCKPORT REGISTER</a>
                <a class="social-btn-secondary" href="${root}register/race/khandestine/">KHAN DESTINE LEAGUE</a>
                <a class="social-btn-secondary" href="${root}live/">BVTV / LIVE</a>
              </div>
            </div>
          </div>
        </section>
        ${renderFooter(root)}
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const appEl = document.getElementById('app');
    if (!appEl) return;
    const pageType = document.body.dataset.page || 'event';
    if (pageType === 'home') renderHome(appEl);
    else if (pageType === 'dvds') renderDvdsPage(appEl);
    else if (pageType === 'magazines') renderMagazinesPage(appEl);
    else if (pageType === 'bvtv') renderBvtvPage(appEl);
    else if (pageType === 'socials') renderSocialsPage(appEl);
    else if (pageType === '404') render404Page(appEl);
    else {
      const params = new URLSearchParams(window.location.search);
      const key = document.body.dataset.event || params.get('event') || 'bayview';
      renderEventPage(appEl, key);
    }
  });
})();
