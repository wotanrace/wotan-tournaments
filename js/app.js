(function () {
  const cfg = window.WOTAN_CONFIG;
  if (!cfg) return;

  const ICONS = {
    nickname: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 13a8 8 0 0 1 16 0"/><path d="M5 13l2 4h10l2-4"/></svg>',
    discord: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="6" width="18" height="12" rx="3"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/><circle cx="15" cy="12" r="1.5" fill="currentColor"/></svg>',
    nationality: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>',
    primaryCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 14l2-5h10l4 4v3H3v-2z"/><circle cx="7.5" cy="16.5" r="1.5" fill="currentColor"/><circle cx="16.5" cy="16.5" r="1.5" fill="currentColor"/></svg>',
    backupCar: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13l7-6 7 6"/><path d="M5 19l7-6 7 6"/></svg>',
    bestUtc: '<svg class="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/></svg>'
  };

  function getRootPrefix() {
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
      { key: 'bayview', label: 'BAYVIEW CUP', href: root + 'bayview/' },
      { key: 'mw', label: 'MW CUP', href: root + 'mw/' },
      { key: 'league2027', label: 'LEAGUE 2027', href: root + 'league2027/' }
    ];
    return `
      <nav class="top-nav" aria-label="Tournament Navigation">
        <a class="nav-brand" href="${root}index.html">
          <span class="nav-dot"></span>
          <span>WOTAN CLANDESTINE SERIES</span>
        </a>
        <div class="nav-links">
          ${items.map(i => `<a class="nav-pill ${activeKey === i.key ? 'active' : ''}" href="${i.href}">${i.label}</a>`).join('')}
        </div>
      </nav>
    `;
  }

  function renderHome(appEl) {
    const root = getRootPrefix();
    const cards = Object.values(cfg.EVENTS).map(ev => `
      <article class="portal-card">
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
          <a class="portal-card-btn" href="${root}${ev.slug}/">OPEN REGISTRATION &gt;&gt;&gt;</a>
        </div>
      </article>
    `).join('');

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('home', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="Wotan Clandestine Series">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>OFFICIAL TOURNAMENT PORTAL // 2026–2027</span></div>
              <h1 class="hero-title">UNDERGROUND STREET <span class="accent">// SERIES</span></h1>
              <p class="hero-sub">Select your championship below to register your driver profile and vehicle spec.</p>
            </div>
          </div>
        </header>
        <div class="checkered-strip" aria-hidden="true"></div>
        <section class="portal-grid">${cards}</section>
      </div>
    `;
  }

  function setupCustomDropdown(container, options, searchable, onSelect) {
    const trigger = container.querySelector('.dropdown-trigger');
    const triggerText = container.querySelector('.dropdown-trigger-text');
    const menu = container.querySelector('.dropdown-menu');
    const searchInput = container.querySelector('.dropdown-search');
    const listEl = container.querySelector('.dropdown-list');
    let selectedVal = '';

    function renderOptions(filterText) {
      const q = String(filterText || '').trim().toLowerCase();
      const filtered = q ? options.filter(o => o.toLowerCase().includes(q)) : options;
      if (!filtered.length) {
        listEl.innerHTML = '<div class="dropdown-empty">No matching option</div>';
        return;
      }
      listEl.innerHTML = filtered.map(opt => `
        <button type="button" class="dropdown-option ${opt === selectedVal ? 'selected' : ''}" data-value="${escapeHtml(opt)}">
          ${escapeHtml(opt)}
        </button>
      `).join('');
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
      triggerText.textContent = selectedVal;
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
            <div class="hud-card-header">01 // DRIVER &amp; MACHINE SPEC</div>
            <form id="entryForm" class="hud-card-body" novalidate>
              <div class="form-row">
                <div class="field-label-pill">${ICONS.nickname}<span class="field-num">01</span><span class="field-name">NICKNAME</span></div>
                <input id="fNickname" class="pill-input" type="text" maxlength="60" placeholder="Enter in-game nickname..." required>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.discord}<span class="field-num">02</span><span class="field-name">DISCORD USER</span></div>
                <input id="fDiscord" class="pill-input" type="text" maxlength="60" placeholder="e.g. driver#0000 or @username" required>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.nationality}<span class="field-num">03</span><span class="field-name">NATIONALITY</span></div>
                <input id="fNationality" class="pill-input" type="text" maxlength="60" placeholder="e.g. Brazil, USA, Germany" required>
              </div>

              <div class="form-row">
                <div class="field-label-pill">${ICONS.primaryCar}<span class="field-num">04</span><span class="field-name">PRIMARY CAR</span></div>
                <div id="ddPrimaryCar" class="custom-dropdown" data-placeholder="Select primary car...">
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
                <div class="field-label-pill">${ICONS.backupCar}<span class="field-num">05</span><span class="field-name">BACKUP CAR</span></div>
                <div id="ddBackupCar" class="custom-dropdown" data-placeholder="Select backup car...">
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
                <div class="field-label-pill">${ICONS.bestUtc}<span class="field-num">06</span><span class="field-name">BEST UTC TIME</span></div>
                <div id="ddBestUtc" class="custom-dropdown" data-placeholder="Select UTC window...">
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

          <aside class="hud-card" aria-label="Rewards and Live Telemetry">
            <div class="hud-card-header">${escapeHtml(ev.sectionRightTitle)}</div>
            <div class="hud-card-body">
              <div class="rewards-img-wrap">
                <img src="${root}${ev.rewardsArt}" alt="${escapeHtml(ev.name)} Rewards">
              </div>
              <div class="rewards-chips">
                ${ev.rewardsList.map(r => `
                  <div class="reward-chip">
                    <div class="reward-chip-title ${r.accent}">${escapeHtml(r.title)}</div>
                    <div class="reward-chip-sub">${escapeHtml(r.sub)}</div>
                  </div>
                `).join('')}
              </div>
              <div class="stats-stack">
                <div class="stat-row">
                  <span class="stat-label">REGISTERED DRIVERS</span>
                  <span id="statDrivers" class="stat-value">0</span>
                </div>
                <div class="stat-row">
                  <span class="stat-label">UNIQUE NATIONALITIES</span>
                  <span id="statNationalities" class="stat-value">0</span>
                </div>
              </div>
            </div>
          </aside>
        </main>

        <div class="briefing-bar">
          <div class="briefing-left">
            <span class="briefing-badge">${escapeHtml(ev.briefingBadge)}</span>
            <span class="briefing-text">${escapeHtml(ev.briefingText)}</span>
          </div>
          <button id="submitBtn" class="submit-btn" type="submit" form="entryForm">SUBMIT ENTRY &gt;&gt;&gt;</button>
        </div>

        <div id="statusBanner" class="status-banner" role="status" aria-live="polite"></div>

        <section class="hud-card roster-section" aria-label="Live Registered Entries">
          <div class="hud-card-header">03 // LIVE REGISTERED DRIVERS — ${escapeHtml(ev.name)}</div>
          <div class="hud-card-body">
            <div class="roster-table-wrap">
              <table class="roster-table">
                <thead>
                  <tr>
                    <th>NICKNAME</th>
                    <th>DISCORD USER</th>
                    <th>NATIONALITY</th>
                    <th>PRIMARY CAR</th>
                    <th>BACKUP CAR</th>
                    <th>BEST UTC TIME</th>
                  </tr>
                </thead>
                <tbody id="rosterBody">
                  <tr><td colspan="6" class="roster-empty">Loading live entries...</td></tr>
                </tbody>
              </table>
            </div>
            <div id="rosterMobile" class="roster-cards-mobile"></div>
          </div>
        </section>
      </div>
    `;

    // Wire custom dark dropdowns
    const state = { primaryCar: '', backupCar: '', bestUtc: '' };
    const ddPrimary = setupCustomDropdown(document.getElementById('ddPrimaryCar'), cfg.CARS, true, v => { state.primaryCar = v; });
    const ddBackup = setupCustomDropdown(document.getElementById('ddBackupCar'), cfg.CARS, true, v => { state.backupCar = v; });
    const ddUtc = setupCustomDropdown(document.getElementById('ddBestUtc'), cfg.UTC_TIMES, false, v => { state.bestUtc = v; });

    document.addEventListener('click', e => {
      if (!e.target.closest('.custom-dropdown')) {
        document.querySelectorAll('.custom-dropdown.open').forEach(el => el.classList.remove('open'));
      }
    });

    const statusBanner = document.getElementById('statusBanner');
    const statDrivers = document.getElementById('statDrivers');
    const statNationalities = document.getElementById('statNationalities');
    const rosterBody = document.getElementById('rosterBody');
    const rosterMobile = document.getElementById('rosterMobile');
    const submitBtn = document.getElementById('submitBtn');

    function setStatus(type, msg) {
      statusBanner.className = 'status-banner show ' + type;
      statusBanner.textContent = msg;
    }

    function renderRoster(payload) {
      const entries = (payload && payload.entries) ? payload.entries : [];
      statDrivers.textContent = String((payload && payload.totalDrivers != null) ? payload.totalDrivers : entries.length);
      statNationalities.textContent = String((payload && payload.uniqueNationalities != null) ? payload.uniqueNationalities : 0);

      if (!entries.length) {
        rosterBody.innerHTML = '<tr><td colspan="6" class="roster-empty">No drivers registered yet. Be the first on the grid.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">No drivers registered yet. Be the first on the grid.</div>';
        return;
      }

      rosterBody.innerHTML = entries.map(item => `
        <tr>
          <td><strong>${escapeHtml(item.nickname)}</strong></td>
          <td>${escapeHtml(item.discord)}</td>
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
            <span style="color:var(--red-glow);font-size:0.74rem;">${escapeHtml(item.nationality)}</span>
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
        rosterBody.innerHTML = '<tr><td colspan="6" class="roster-empty">Configure APPS_SCRIPT_URL in js/events.js to connect live Google Drive entries.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Configure APPS_SCRIPT_URL in js/events.js to connect live Google Drive entries.</div>';
        return;
      }
      try {
        const res = await fetch(apiUrl + '?event=' + encodeURIComponent(eventKey));
        const data = await res.json();
        if (data && data.ok) {
          renderRoster(data);
        } else {
          setStatus('error', (data && data.error) || 'Failed to load live roster.');
        }
      } catch (err) {
        rosterBody.innerHTML = '<tr><td colspan="6" class="roster-empty">Unable to reach Google Drive endpoint right now.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">Unable to reach Google Drive endpoint right now.</div>';
      }
    }

    document.getElementById('entryForm').addEventListener('submit', async e => {
      e.preventDefault();
      const nickname = document.getElementById('fNickname').value.trim();
      const discord = document.getElementById('fDiscord').value.trim();
      const nationality = document.getElementById('fNationality').value.trim();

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
        state.primaryCar = '';
        state.backupCar = '';
        state.bestUtc = '';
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

  document.addEventListener('DOMContentLoaded', () => {
    const appEl = document.getElementById('app');
    if (!appEl) return;
    const pageType = document.body.dataset.page || 'event';
    if (pageType === 'home') {
      renderHome(appEl);
    } else {
      const params = new URLSearchParams(window.location.search);
      const key = document.body.dataset.event || params.get('event') || 'bayview';
      renderEventPage(appEl, key);
    }
  });
})();
