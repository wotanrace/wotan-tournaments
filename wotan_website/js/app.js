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

  const SESSION_KEY = 'wotan_vault_session_v1';
  const ELO_THRESHOLDS = [
    { rank: 'ROOKIE', min: 0, next: 1 },
    { rank: 'STREET', min: 1, next: 3 },
    { rank: 'OUTLAW', min: 3, next: 6 },
    { rank: 'BLACKLIST', min: 6, next: 10 },
    { rank: '#GOAT', min: 10, next: 10 }
  ];

  const vaultState = {
    sessionToken: '',
    user: null,
    shopItems: Array.isArray(cfg.MYSTERY_SHOP) ? cfg.MYSTERY_SHOP : [],
    googleClientId: (cfg.AUTH && cfg.AUTH.GOOGLE_CLIENT_ID) || '',
    githubClientId: (cfg.AUTH && cfg.AUTH.GITHUB_CLIENT_ID) || 'Ov23liyjXPrvlHiBX4vf',
    loaded: false,
    authListeners: [],
    pendingAction: null,
    gsiInitialized: false,
    hasGeminiKey: false
  };

  function loadStoredSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sessionToken) {
        vaultState.sessionToken = String(parsed.sessionToken);
        vaultState.user = parsed.user || null;
      }
    } catch (e) {}
  }

  function saveStoredSession(token, user) {
    vaultState.sessionToken = token || '';
    vaultState.user = user || null;
    try {
      if (!token) {
        localStorage.removeItem(SESSION_KEY);
      } else {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ sessionToken: token, user: user || null }));
      }
    } catch (e) {}
    notifyAuthChange();
  }

  function clearSession() {
    saveStoredSession('', null);
  }

  function onAuthChange(fn) {
    if (typeof fn === 'function') vaultState.authListeners.push(fn);
  }

  function notifyAuthChange() {
    renderHeaderAuthSlot();
    vaultState.authListeners.forEach(fn => {
      try { fn(vaultState.user); } catch (e) {}
    });
  }

  function getEloMeta(points) {
    const pts = Number(points || 0);
    for (let i = ELO_THRESHOLDS.length - 1; i >= 0; i--) {
      if (pts >= ELO_THRESHOLDS[i].min) return ELO_THRESHOLDS[i];
    }
    return ELO_THRESHOLDS[0];
  }

  function getEloClass(rank) {
    const map = {
      '#GOAT': 'elo-goat',
      BLACKLIST: 'elo-blacklist',
      OUTLAW: 'elo-outlaw',
      STREET: 'elo-street'
    };
    return map[String(rank || '').toUpperCase()] || '';
  }

  function renderEloBadge(rank, points) {
    const r = String(rank || 'ROOKIE').toUpperCase();
    const ptsText = (points !== undefined && points !== null) ? (' • ' + Number(points) + ' PT') : '';
    return `<span class="elo-badge ${getEloClass(r)}">${escapeHtml(r + ptsText)}</span>`;
  }

  function renderItemTags(tags) {
    if (!Array.isArray(tags) || !tags.length) return '';
    return tags.map(t => `<span class="item-mini-tag">${escapeHtml(t)}</span>`).join('');
  }

  async function apiPostAction(payload) {
    const apiUrl = getApiUrl();
    if (!apiUrl) {
      return { ok: false, error: 'APPS_SCRIPT_URL not configured in js/events.js.' };
    }
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return res.json();
  }

  async function syncVaultFromServer() {
    const apiUrl = getApiUrl();
    if (!apiUrl) return null;
    try {
      const qs = '?action=vault' + (vaultState.sessionToken ? ('&session=' + encodeURIComponent(vaultState.sessionToken)) : '');
      const res = await fetch(apiUrl + qs);
      const data = await res.json();
      if (data && data.ok) {
        if (Array.isArray(data.shopItems) && data.shopItems.length) {
          vaultState.shopItems = data.shopItems;
        }
        if (data.googleClientId) vaultState.googleClientId = data.googleClientId;
        if (data.githubClientId) vaultState.githubClientId = data.githubClientId;
        if (data.hasGeminiKey !== undefined) vaultState.hasGeminiKey = Boolean(data.hasGeminiKey);
        if (data.parallaxRig && window.WotanParallaxStudio) {
          window.WotanParallaxStudio.setRigConfig(data.parallaxRig);
        }
        if (vaultState.sessionToken && !data.user) {
          saveStoredSession('', null);
        } else if (data.user) {
          if (data.user.avatarConfig && window.WotanParallaxStudio) {
            window.WotanParallaxStudio.setUserAvatarConfig(data.user.avatarConfig);
          }
          saveStoredSession(vaultState.sessionToken, data.user);
        }
        vaultState.loaded = true;
        if (vaultState.user && vaultState.user.needsNickname) {
          openNicknameModal();
        }
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function getDisplayNick(user) {
    if (!user) return '';
    if (user.nickname && user.nickname.indexOf('@') === -1) return user.nickname;
    return 'SET NICKNAME';
  }

  const OWNER_ADMIN_EMAIL = 'OWNER ACCOUNT';
  function isOwnerAdmin(user) {
    return Boolean(user && user.isAdmin);
  }

  function renderHeaderAuthSlot() {
    const slot = document.getElementById('navAuthSlot');
    if (!slot) return;
    const root = getRootPrefix();
    const user = vaultState.user;
    if (!user) {
      slot.innerHTML = `<button type="button" id="navLoginBtn" class="nav-login-btn">LOGIN</button>`;
      const loginBtn = document.getElementById('navLoginBtn');
      if (loginBtn) {
        loginBtn.addEventListener('click', () => openAuthModal(null, 'Sign in with Google Drive or GitHub to unlock your Pilot Vault, comments, likes, and Ghost Shop.'));
      }
      return;
    }

    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const profileHref = linkBase + 'profile/';
    const nick = getDisplayNick(user);
    const hasPhoto = Boolean(user.avatarUrl);
    const isProfilePage = document.body.dataset.page === 'profile';
    slot.innerHTML = `
      <a class="nav-profile-dot ${isProfilePage ? 'active' : ''}" href="${profileHref}" aria-label="Open Pilot Profile (${escapeHtml(nick)})" title="${escapeHtml(nick)} — Perfil">
        ${hasPhoto ? `<img class="nav-profile-dot-img" src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(nick)}" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}
        <svg class="nav-profile-dot-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="8.5" r="4"></circle>
          <path d="M4.5 20a7.5 7.5 0 0 1 15 0"></path>
        </svg>
      </a>
      <button type="button" id="navLogoutBtn" class="nav-login-btn nav-logout-btn" title="Sign out">LOGOUT</button>
    `;
    const outBtn = document.getElementById('navLogoutBtn');
    if (outBtn) {
      outBtn.addEventListener('click', () => {
        clearSession();
      });
    }
  }

  function ensureAuthModals() {
    if (document.getElementById('wotanAuthModal')) return;
    const html = `
      <div id="wotanAuthModal" class="wotan-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="authModalTitle">
        <div class="wotan-modal">
          <div class="wotan-modal-head">
            <span id="authModalTitle">// PILOT VAULT AUTHENTICATION</span>
            <button type="button" id="authModalClose" class="wotan-modal-close" aria-label="Close">✕</button>
          </div>
          <div class="wotan-modal-body">
            <p id="authModalDesc" class="auth-modal-desc">Choose your login provider or register directly with any email (saved in Google Drive Vault) to track Elo, comment, like, and unlock Loja Fantasma drops.</p>
            <div class="auth-provider-stack">
              <button type="button" id="authGoogleDriveBtn" class="auth-provider-btn google-drive-btn">
                <span>GOOGLE DRIVE // GOOGLE ACCOUNT</span>
              </button>
              <button type="button" id="authGithubBtn" class="auth-provider-btn">
                <span>GITHUB ACCOUNT // OAUTH</span>
              </button>
            </div>
            <div class="auth-divider"><span>OR // EMAIL ACCOUNT (SHEET DB)</span></div>
            <div class="auth-mode-tabs">
              <button type="button" id="authTabRegister" class="auth-mode-tab active">REGISTER ACCOUNT</button>
              <button type="button" id="authTabLogin" class="auth-mode-tab">SIGN IN</button>
            </div>
            <form id="authEmailForm" class="auth-email-form" novalidate>
              <input id="authEmailInput" class="pill-input" type="email" maxlength="100" placeholder="Your email (any provider)..." required>
              <input id="authEmailNickInput" class="pill-input" type="text" maxlength="30" placeholder="Unique driver nickname (no @)..." required>
              <input id="authPassInput" class="pill-input" type="password" minlength="6" maxlength="64" placeholder="Password (min 6 chars)..." required>
              <button type="submit" id="authEmailSubmitBtn" class="submit-btn">REGISTER ACCOUNT &gt;&gt;&gt;</button>
            </form>
            <div id="authModalStatus" class="modal-status-msg info"></div>
          </div>
        </div>
      </div>

      <div id="wotanNickModal" class="wotan-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="nickModalTitle">
        <div class="wotan-modal">
          <div class="wotan-modal-head">
            <span id="nickModalTitle">// DEFINE UNIQUE PILOT NICKNAME</span>
            <button type="button" id="nickModalClose" class="wotan-modal-close" aria-label="Close">✕</button>
          </div>
          <form id="nickModalForm" class="wotan-modal-body" novalidate>
            <p class="auth-modal-desc">First login setup: choose a unique driver callsign strictly different from your email address (no @ symbols).</p>
            <input id="nickModalInput" class="pill-input" type="text" maxlength="30" placeholder="Enter your street callsign..." required>
            <div id="nickModalStatus" class="modal-status-msg"></div>
            <button type="submit" id="nickSaveBtn" class="submit-btn">SAVE PILOT NICKNAME &gt;&gt;&gt;</button>
          </form>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    const authModal = document.getElementById('wotanAuthModal');
    const authClose = document.getElementById('authModalClose');
    const googleBtn = document.getElementById('authGoogleDriveBtn');
    const githubBtn = document.getElementById('authGithubBtn');
    const nickModal = document.getElementById('wotanNickModal');
    const nickClose = document.getElementById('nickModalClose');
    const nickForm = document.getElementById('nickModalForm');

    authClose.addEventListener('click', () => {
      authModal.classList.remove('open');
      vaultState.pendingAction = null;
    });
    authModal.addEventListener('click', e => {
      if (e.target === authModal) {
        authModal.classList.remove('open');
        vaultState.pendingAction = null;
      }
    });

    nickClose.addEventListener('click', () => {
      if (vaultState.user && vaultState.user.needsNickname) {
        document.getElementById('nickModalStatus').textContent = 'You must choose a pilot nickname before posting or claiming items. Click EXIT in the header to sign out.';
        return;
      }
      nickModal.classList.remove('open');
    });

    googleBtn.addEventListener('click', startGoogleSignInFlow);
    githubBtn.addEventListener('click', startGitHubSignInFlow);

    let authEmailMode = 'register';
    const tabReg = document.getElementById('authTabRegister');
    const tabLogin = document.getElementById('authTabLogin');
    const emailForm = document.getElementById('authEmailForm');
    const emailInput = document.getElementById('authEmailInput');
    const emailNickInput = document.getElementById('authEmailNickInput');
    const passInput = document.getElementById('authPassInput');
    const emailSubmitBtn = document.getElementById('authEmailSubmitBtn');
    const modalStatus = document.getElementById('authModalStatus');

    function setAuthEmailMode(mode) {
      authEmailMode = mode;
      const isReg = mode === 'register';
      tabReg.classList.toggle('active', isReg);
      tabLogin.classList.toggle('active', !isReg);
      emailNickInput.style.display = isReg ? '' : 'none';
      emailSubmitBtn.textContent = isReg ? 'REGISTER ACCOUNT >>>' : 'SIGN IN WITH EMAIL >>>';
      modalStatus.textContent = '';
    }
    tabReg.addEventListener('click', () => setAuthEmailMode('register'));
    tabLogin.addEventListener('click', () => setAuthEmailMode('login'));

    emailForm.addEventListener('submit', async e => {
      e.preventDefault();
      const email = String(emailInput.value || '').trim().toLowerCase();
      const nick = String(emailNickInput.value || '').trim();
      const password = String(passInput.value || '');
      modalStatus.className = 'modal-status-msg';

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        modalStatus.textContent = 'Enter a valid email address.';
        return;
      }
      if (password.length < 6) {
        modalStatus.textContent = 'Password must have at least 6 characters.';
        return;
      }
      if (authEmailMode === 'register') {
        if (nick.length < 2) {
          modalStatus.textContent = 'Nickname must have at least 2 characters.';
          return;
        }
        if (nick.indexOf('@') !== -1 || nick.toLowerCase() === email) {
          modalStatus.textContent = 'Nickname must be different from your email (no @ allowed).';
          return;
        }
      }

      emailSubmitBtn.disabled = true;
      emailSubmitBtn.textContent = authEmailMode === 'register' ? 'REGISTERING...' : 'SIGNING IN...';
      modalStatus.className = 'modal-status-msg info';
      modalStatus.textContent = 'Connecting to Pilot Vault Sheet Database...';

      try {
        const res = await apiPostAction({
          action: authEmailMode === 'register' ? 'emailRegister' : 'emailLogin',
          email: email,
          nickname: nick,
          password: password
        });
        completeAuthResult(res);
      } catch (err) {
        modalStatus.className = 'modal-status-msg';
        modalStatus.textContent = 'Network error communicating with Pilot Vault.';
      } finally {
        emailSubmitBtn.disabled = false;
        emailSubmitBtn.textContent = authEmailMode === 'register' ? 'REGISTER ACCOUNT >>>' : 'SIGN IN WITH EMAIL >>>';
      }
    });

    nickForm.addEventListener('submit', async e => {
      e.preventDefault();
      const input = document.getElementById('nickModalInput');
      const status = document.getElementById('nickModalStatus');
      const btn = document.getElementById('nickSaveBtn');
      const nick = String(input.value || '').trim();
      const email = (vaultState.user && vaultState.user.email) ? vaultState.user.email.toLowerCase() : '';

      if (nick.length < 2) {
        status.textContent = 'Nickname must contain at least 2 characters.';
        return;
      }
      if (nick.indexOf('@') !== -1 || (email && nick.toLowerCase() === email)) {
        status.textContent = 'Nickname must be different from your email (no @ allowed).';
        return;
      }

      btn.disabled = true;
      btn.textContent = 'SAVING...';
      status.textContent = '';
      try {
        const res = await apiPostAction({
          action: 'setNickname',
          sessionToken: vaultState.sessionToken,
          nickname: nick
        });
        if (!res || !res.ok || !res.user) {
          status.textContent = (res && res.error) || 'Failed to save nickname.';
          return;
        }
        saveStoredSession(vaultState.sessionToken, res.user);
        nickModal.classList.remove('open');
        input.value = '';
        await runPendingAuthAction();
      } catch (err) {
        status.textContent = 'Network error saving nickname.';
      } finally {
        btn.disabled = false;
        btn.textContent = 'SAVE PILOT NICKNAME >>>';
      }
    });
  }

  async function runPendingAuthAction() {
    const fn = vaultState.pendingAction;
    vaultState.pendingAction = null;
    if (typeof fn === 'function' && vaultState.user && !vaultState.user.needsNickname) {
      await fn();
    }
  }

  function completeAuthResult(payload) {
    const status = document.getElementById('authModalStatus');
    const authModal = document.getElementById('wotanAuthModal');
    if (!payload || !payload.ok || !payload.sessionToken || !payload.user) {
      if (status) {
        status.className = 'modal-status-msg';
        status.textContent = (payload && payload.error) || 'Authentication failed.';
      }
      return;
    }
    saveStoredSession(payload.sessionToken, payload.user);
    if (authModal) authModal.classList.remove('open');
    if (payload.user.needsNickname) {
      openNicknameModal();
    } else {
      runPendingAuthAction();
    }
  }

  function getOAuthRedirectUri() {
    if (window.location.protocol.startsWith('http')) {
      return window.location.origin + '/auth/callback/';
    }
    return getApiUrl();
  }

  const OAUTH_PENDING_KEY = 'wotan_oauth_pending_state_v1';

  function savePendingOAuthState(state) {
    const payload = JSON.stringify({ state: state, ts: Date.now() });
    try { localStorage.setItem(OAUTH_PENDING_KEY, payload); } catch (e) {}
    try { sessionStorage.setItem(OAUTH_PENDING_KEY, payload); } catch (e) {}
  }

  async function generateOAuthPollTokens() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const secret = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    const challenge = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    return { secret, challenge };
  }

  function launchOAuthPopup(authUrl, pollSecret, providerLabel) {
    ensureAuthModals();
    const apiUrl = getApiUrl();
    const status = document.getElementById('authModalStatus');
    const popupName = providerLabel === 'Google' ? 'wotanGoogleOAuth' : 'wotanGithubOAuth';

    try {
      sessionStorage.setItem('wotan_auth_return', window.location.href);
    } catch (e) {}

    status.className = 'modal-status-msg info';
    status.textContent = 'Opening ' + providerLabel + ' authorization window... Complete sign-in to return automatically.';

    const popup = window.open(authUrl, popupName, 'width=520,height=680');
    if (!popup || popup.closed) {
      status.innerHTML = 'Popup blocked by browser. <a class="auth-provider-btn" style="margin-top:8px;" href="' + escapeHtml(authUrl) + '">CONTINUE TO ' + escapeHtml(providerLabel.toUpperCase()) + ' &gt;&gt;&gt;</a>';
      return;
    }

    let settled = false;
    const msgHandler = ev => {
      if (settled || !ev || ev.origin !== window.location.origin || !ev.data || ev.data.type !== 'wotan_auth_result') return;
      settled = true;
      clearInterval(pollTimer);
      window.removeEventListener('message', msgHandler);
      completeAuthResult(ev.data.payload);
    };
    window.addEventListener('message', msgHandler);

    let attempts = 0;
    const pollTimer = setInterval(async () => {
      if (settled) {
        clearInterval(pollTimer);
        return;
      }
      attempts++;
      try {
        const data = await apiPostAction({ action: 'pollAuth', pollSecret: pollSecret });
        if (data && !data.pending) {
          settled = true;
          clearInterval(pollTimer);
          window.removeEventListener('message', msgHandler);
          if (popup && !popup.closed) {
            try { popup.close(); } catch (e) {}
          }
          completeAuthResult(data);
        } else if (attempts > 75 || (popup && popup.closed && attempts > 5)) {
          clearInterval(pollTimer);
          window.removeEventListener('message', msgHandler);
          if (!settled) {
            status.className = 'modal-status-msg';
            status.textContent = providerLabel + ' login window closed before completion.';
          }
        }
      } catch (e) {}
    }, 1600);
  }

  async function startGoogleSignInFlow() {
    ensureAuthModals();
    const status = document.getElementById('authModalStatus');
    const apiUrl = getApiUrl();

    if (!vaultState.googleClientId) {
      await syncVaultFromServer();
    }

    const clientId = vaultState.googleClientId || (cfg.AUTH && cfg.AUTH.GOOGLE_CLIENT_ID);
    if (!apiUrl || !clientId) {
      status.className = 'modal-status-msg';
      status.textContent = 'Google OAuth Client ID or APPS_SCRIPT_URL missing.';
      return;
    }

    const { secret, challenge } = await generateOAuthPollTokens();
    const state = 'google|' + window.location.origin + '|' + challenge;
    savePendingOAuthState(state);
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&response_type=code'
      + '&scope=' + encodeURIComponent('openid email profile')
      + '&prompt=select_account'
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, secret, 'Google');
  }

  async function startGitHubSignInFlow() {
    ensureAuthModals();
    const status = document.getElementById('authModalStatus');
    const apiUrl = getApiUrl();
    const clientId = vaultState.githubClientId || (cfg.AUTH && cfg.AUTH.GITHUB_CLIENT_ID);
    if (!apiUrl || !clientId) {
      status.className = 'modal-status-msg';
      status.textContent = 'GitHub OAuth Client ID or APPS_SCRIPT_URL missing.';
      return;
    }

    const { secret, challenge } = await generateOAuthPollTokens();
    const state = window.location.origin + '|' + challenge;
    savePendingOAuthState(state);
    const authUrl = 'https://github.com/login/oauth/authorize'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&scope=' + encodeURIComponent('read:user user:email')
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, secret, 'GitHub');
  }

  function openAuthModal(pendingFn, customDesc) {
    ensureAuthModals();
    vaultState.pendingAction = typeof pendingFn === 'function' ? pendingFn : null;
    const modal = document.getElementById('wotanAuthModal');
    const desc = document.getElementById('authModalDesc');
    const status = document.getElementById('authModalStatus');
    if (desc && customDesc) desc.textContent = customDesc;
    if (status) {
      status.className = 'modal-status-msg info';
      status.textContent = '';
    }
    modal.classList.add('open');
  }

  function openNicknameModal(pendingFn) {
    ensureAuthModals();
    if (typeof pendingFn === 'function') {
      vaultState.pendingAction = pendingFn;
    }
    const modal = document.getElementById('wotanNickModal');
    const input = document.getElementById('nickModalInput');
    const status = document.getElementById('nickModalStatus');
    if (status) status.textContent = '';
    if (input) {
      input.value = (vaultState.user && vaultState.user.nickname && vaultState.user.nickname.indexOf('@') === -1)
        ? vaultState.user.nickname
        : '';
      setTimeout(() => input.focus(), 60);
    }
    modal.classList.add('open');
  }

  function requireAuthenticatedUser(actionFn, promptMessage) {
    if (!vaultState.user || !vaultState.sessionToken) {
      openAuthModal(actionFn, promptMessage || 'Sign in with Google Drive or GitHub to continue.');
      return false;
    }
    if (vaultState.user.needsNickname) {
      openNicknameModal(actionFn);
      return false;
    }
    return true;
  }

  function formatRelativeTime(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getHomeHref(root) {
    return window.location.protocol.startsWith('http') ? '/' : (root + 'index.html');
  }

  let navDropdownBound = false;
  function ensureNavDropdownListeners() {
    if (navDropdownBound) return;
    navDropdownBound = true;
    document.addEventListener('click', ev => {
      const trigger = ev.target.closest('#navGoatCupBtn');
      if (trigger) {
        ev.preventDefault();
        ev.stopPropagation();
        const wrap = trigger.closest('.nav-cup-dropdown');
        if (!wrap) return;
        const nextOpen = !wrap.classList.contains('open');
        wrap.classList.toggle('open', nextOpen);
        trigger.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        return;
      }
      if (!ev.target.closest('.nav-cup-dropdown')) {
        document.querySelectorAll('.nav-cup-dropdown.open').forEach(el => {
          el.classList.remove('open');
          const btn = el.querySelector('#navGoatCupBtn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
    document.addEventListener('keydown', ev => {
      if (ev.key === 'Escape') {
        document.querySelectorAll('.nav-cup-dropdown.open').forEach(el => {
          el.classList.remove('open');
          const btn = el.querySelector('#navGoatCupBtn');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }

  function renderNav(activeKey, root) {
    ensureNavDropdownListeners();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const homeHref = getHomeHref(root);
    const effectiveKey = activeKey === 'standings' ? 'league2027' : activeKey;
    const isCupActive = ['bayview', 'mw', 'infamous-bayview', 'infamous-rockport'].includes(effectiveKey);
    const activeCupSubKey = (effectiveKey === 'bayview' || effectiveKey === 'infamous-bayview')
      ? 'bayview'
      : (effectiveKey === 'mw' || effectiveKey === 'infamous-rockport')
        ? 'mw'
        : '';
    const renderItemHtml = i => `
      <a class="nav-pill ${i.live ? 'live-pill' : ''} ${effectiveKey === i.key ? 'active' : ''}" href="${i.href}">
        ${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}
      </a>
    `;
    const goatCupDropdownHtml = `
      <div class="nav-cup-dropdown">
        <button type="button" id="navGoatCupBtn" class="nav-pill nav-cup-btn ${isCupActive ? 'active' : ''}" aria-haspopup="true" aria-expanded="false">
          <span>GOAT CUP</span>
          <span class="nav-cup-caret" aria-hidden="true">▾</span>
        </button>
        <div class="nav-cup-menu" role="menu" aria-label="GOAT CUP">
          <a class="nav-cup-option ${activeCupSubKey === 'mw' ? 'active' : ''}" href="${linkBase}register/race/rockport/" role="menuitem">
            <span class="nav-cup-opt-title">ROCKPORT</span>
          </a>
          <a class="nav-cup-option ${activeCupSubKey === 'bayview' ? 'active' : ''}" href="${linkBase}register/race/bayview/" role="menuitem">
            <span class="nav-cup-opt-title">BAYVIEW</span>
          </a>
        </div>
      </div>
    `;
    const itemsAfterCup = [
      { key: 'league2027', label: 'KHANDESTINE LEAGUE', href: linkBase + 'register/race/khandestine/' },
      { key: 'dvds', label: 'DVD', href: linkBase + 'dvds/' },
      { key: 'magazines', label: 'MAG', href: linkBase + 'magazines/' },
      { key: 'bvtv', label: 'LIVE', href: linkBase + 'bvtv/', live: true },
      { key: 'socials', label: 'LINKS', href: linkBase + 'socials/' }
    ];
    return `
      <nav class="top-nav" aria-label="Primary Navigation">
        <a class="nav-brand" href="${homeHref}">
          <span style="display:inline-flex;align-items:center;gap:8px;"><span class="nav-dot"></span><span>wotanrace.org</span></span>
        </a>
        <div class="nav-links">
          ${renderItemHtml({ key: 'home', label: 'PORTAL', href: homeHref })}
          ${goatCupDropdownHtml}
          ${itemsAfterCup.map(renderItemHtml).join('')}
        </div>
        <div id="navAuthSlot" class="nav-auth-slot"></div>
      </nav>
    `;
  }

  function renderCommunitySection(title) {
    return `
      <section class="hud-card community-section" aria-label="Community Likes and Comments">
        <div class="hud-card-header"><span class="hud-header-accent">//</span> ${escapeHtml(title || 'COMMUNITY REACTIONS & COMMENTS')}</div>
        <div class="hud-card-body">
          <div class="community-top-bar">
            <div class="community-actions-left">
              <button type="button" id="commLikeBtn" class="like-toggle-btn">
                <span>♥ LIKE</span>
                <span id="commLikeCount">0</span>
              </button>
              <span id="commCountPill" class="community-count-pill">0 COMMENTS</span>
            </div>
            <div id="commPilotStatus" class="community-pilot-status"></div>
          </div>

          <div class="comment-composer">
            <textarea id="commTextarea" class="comment-textarea" maxlength="500" placeholder="Drop your street commentary, rivalry callout, or car spec notes..."></textarea>
            <div class="comment-composer-foot">
              <span class="comment-hint">Sign in with Google Drive or GitHub • Likes increase your Pilot Elo.</span>
              <button type="button" id="commSendBtn" class="comment-send-btn">SEND</button>
            </div>
            <div id="commFeedback" class="comment-feedback" aria-live="polite"></div>
          </div>

          <div id="commList" class="comment-list">
            <div class="roster-empty">Loading community feed...</div>
          </div>
        </div>
      </section>
    `;
  }

  function mountCommunityWidget(targetId, onDataUpdate) {
    const likeBtn = document.getElementById('commLikeBtn');
    const likeCountEl = document.getElementById('commLikeCount');
    const countPill = document.getElementById('commCountPill');
    const pilotStatusEl = document.getElementById('commPilotStatus');
    const textarea = document.getElementById('commTextarea');
    const sendBtn = document.getElementById('commSendBtn');
    const feedbackEl = document.getElementById('commFeedback');
    const listEl = document.getElementById('commList');
    if (!likeBtn || !sendBtn || !listEl) return;

    function isAlive() {
      return document.body.contains(likeBtn);
    }

    function updatePilotHeader() {
      if (!pilotStatusEl || !isAlive()) return;
      if (!vaultState.user) {
        pilotStatusEl.innerHTML = '<span>Guest view • Click SEND or LIKE to authenticate</span>';
      } else {
        pilotStatusEl.innerHTML = `${renderEloBadge(vaultState.user.eloRank, vaultState.user.eloPoints)} <strong>${escapeHtml(getDisplayNick(vaultState.user))}</strong>`;
      }
    }

    function renderCommunityData(data) {
      if (!data || !data.ok || !isAlive()) return;
      likeCountEl.textContent = String(data.pageLikes || 0);
      likeBtn.classList.toggle('liked', Boolean(data.userLiked));
      const cCount = Number(data.commentsCount || (data.comments ? data.comments.length : 0));
      countPill.textContent = cCount + (cCount === 1 ? ' COMMENT' : ' COMMENTS');
      if (typeof onDataUpdate === 'function') {
        try { onDataUpdate({ likes: Number(data.pageLikes || 0), comments: cCount }); } catch (e) {}
      }

      const comments = Array.isArray(data.comments) ? data.comments : [];
      if (!comments.length) {
        listEl.innerHTML = '<div class="roster-empty">No comments yet. Be the first street racer on this board.</div>';
        return;
      }

      listEl.innerHTML = comments.map(c => {
        const avatarHtml = c.avatarUrl
          ? `<img class="comment-avatar" src="${escapeHtml(c.avatarUrl)}" alt="${escapeHtml(c.nickname)}">`
          : `<span class="comment-avatar">${escapeHtml((c.nickname || 'W').slice(0, 1).toUpperCase())}</span>`;
        return `
          <article class="comment-card">
            <div class="comment-card-head">
              <div class="comment-author-meta">
                ${avatarHtml}
                <span class="comment-author-name">${escapeHtml(c.nickname)}</span>
                ${renderEloBadge(c.eloRank || 'ROOKIE', c.eloPoints)}
                <span class="comment-provider-tag">${escapeHtml(c.provider || 'VAULT')}</span>
                ${renderItemTags(c.itemTags)}
              </div>
              <span class="comment-time">${escapeHtml(formatRelativeTime(c.createdAt))}</span>
            </div>
            <div class="comment-body">${escapeHtml(c.text)}</div>
            <div class="comment-card-foot">
              <button type="button" class="comment-like-btn ${c.userLiked ? 'liked' : ''}" data-comment-id="${escapeHtml(c.id)}">
                ♥ <span>${Number(c.likesCount || 0)}</span>
              </button>
            </div>
          </article>
        `;
      }).join('');

      listEl.querySelectorAll('.comment-like-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.commentId;
          const performLike = async () => {
            try {
              const res = await apiPostAction({
                action: 'toggleCommentLike',
                targetId: targetId,
                commentId: cid,
                sessionToken: vaultState.sessionToken
              });
              if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
              renderCommunityData(res);
            } catch (e) {}
          };
          if (!requireAuthenticatedUser(performLike, 'Sign in with Google Drive or GitHub to like this comment.')) return;
          performLike();
        });
      });
    }

    async function loadCommunity() {
      if (!isAlive()) return;
      updatePilotHeader();
      const apiUrl = getApiUrl();
      if (!apiUrl) {
        listEl.innerHTML = '<div class="roster-empty">APPS_SCRIPT_URL not configured in js/events.js.</div>';
        return;
      }
      try {
        const qs = '?action=community&target=' + encodeURIComponent(targetId)
          + (vaultState.sessionToken ? ('&session=' + encodeURIComponent(vaultState.sessionToken)) : '');
        const res = await fetch(apiUrl + qs);
        const data = await res.json();
        renderCommunityData(data);
      } catch (e) {
        if (isAlive()) listEl.innerHTML = '<div class="roster-empty">Unable to load community feed right now.</div>';
      }
    }

    likeBtn.addEventListener('click', () => {
      const performPageLike = async () => {
        feedbackEl.textContent = '';
        try {
          const res = await apiPostAction({
            action: 'toggleLike',
            targetId: targetId,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(performPageLike, 'Sign in with Google Drive or GitHub to react.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(performPageLike);
            return;
          }
          if (res && res.user) saveStoredSession(vaultState.sessionToken, res.user);
          renderCommunityData(res);
        } catch (err) {
          feedbackEl.textContent = 'Error updating reaction.';
        }
      };
      if (!requireAuthenticatedUser(performPageLike, 'Sign in with Google Drive or GitHub to like this page.')) return;
      performPageLike();
    });

    sendBtn.addEventListener('click', () => {
      const text = String(textarea.value || '').trim();
      const performSend = async () => {
        const msgText = String(textarea.value || '').trim();
        if (!msgText) {
          feedbackEl.className = 'comment-feedback';
          feedbackEl.textContent = 'Write a comment before clicking SEND.';
          return;
        }
        sendBtn.disabled = true;
        sendBtn.textContent = 'SENDING...';
        feedbackEl.className = 'comment-feedback ok';
        feedbackEl.textContent = 'Saving comment to Google Drive...';
        try {
          const res = await apiPostAction({
            action: 'postComment',
            targetId: targetId,
            text: msgText,
            sessionToken: vaultState.sessionToken
          });
          if (res && res.authRequired) {
            openAuthModal(performSend, 'Sign in with Google Drive or GitHub to post a comment.');
            return;
          }
          if (res && res.nicknameRequired) {
            openNicknameModal(performSend);
            return;
          }
          if (!res || !res.ok) {
            feedbackEl.className = 'comment-feedback';
            feedbackEl.textContent = (res && res.error) || 'Could not post comment.';
            return;
          }
          textarea.value = '';
          feedbackEl.className = 'comment-feedback ok';
          feedbackEl.textContent = 'Comment posted.';
          if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
          renderCommunityData(res);
        } catch (err) {
          feedbackEl.className = 'comment-feedback';
          feedbackEl.textContent = 'Network error posting comment.';
        } finally {
          sendBtn.disabled = false;
          sendBtn.textContent = 'SEND';
        }
      };

      if (!text) {
        if (!vaultState.user || !vaultState.sessionToken) {
          openAuthModal(null, 'Sign in with Google Drive or GitHub to comment.');
          return;
        }
        feedbackEl.className = 'comment-feedback';
        feedbackEl.textContent = 'Write a comment before clicking SEND.';
        return;
      }
      if (!requireAuthenticatedUser(performSend, 'Sign in with Google Drive or GitHub to send your comment.')) return;
      performSend();
    });

    onAuthChange(() => {
      if (!isAlive()) return;
      updatePilotHeader();
      loadCommunity();
    });

    loadCommunity();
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

  function renderPrizeHeadline(ev) {
    if (ev.prizeCashText) {
      return `<span class="cash-glow">${escapeHtml(ev.prizeCashText)}</span>${escapeHtml(ev.prizeRestText || '')}`;
    }
    return escapeHtml(ev.prizeHeadline || '');
  }

  let portalJustifyResizeBound = false;
  let portalJustifyObserver = null;
  function justifyPortalCardLine(el, targetWidth) {
    if (!el || targetWidth <= 0) return;
    el.style.letterSpacing = '0px';
    el.style.wordSpacing = '0px';
    el.style.fontSize = '';

    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const chars = text.length;
    if (chars < 2) return;
    const spaces = (text.match(/ /g) || []).length;

    const baseFont = parseFloat(window.getComputedStyle(el).fontSize) || 15;
    const range = document.createRange();
    range.selectNodeContents(el);
    let naturalWidth = range.getBoundingClientRect().width;

    if (naturalWidth > targetWidth && naturalWidth > 0) {
      const scaledFont = Math.max(10.5, baseFont * (targetWidth / naturalWidth));
      el.style.fontSize = scaledFont.toFixed(2) + 'px';
      naturalWidth = range.getBoundingClientRect().width;
    }

    const delta = targetWidth - naturalWidth;
    if (delta <= 0.5) return;

    const maxWordExtra = spaces > 0 ? Math.min(delta * 0.25, spaces * 8) : 0;
    const wordExtraEach = spaces > 0 ? maxWordExtra / spaces : 0;
    let letterExtraEach = Math.max(0, (delta - wordExtraEach * spaces) / Math.max(chars - 1, 1));

    el.style.wordSpacing = wordExtraEach.toFixed(3) + 'px';
    el.style.letterSpacing = letterExtraEach.toFixed(3) + 'px';

    const visualWidth = range.getBoundingClientRect().width - letterExtraEach;
    const residual = targetWidth - visualWidth;
    if (Math.abs(residual) > 0.5) {
      letterExtraEach = Math.max(0, letterExtraEach + (residual / Math.max(chars - 1, 1)));
      el.style.letterSpacing = letterExtraEach.toFixed(3) + 'px';
    }
  }

  function justifyPortalCardLines() {
    const bodies = document.querySelectorAll('.portal-grid .portal-card-body');
    if (!bodies.length) return;
    bodies.forEach(body => {
      const btn = body.querySelector('.portal-card-btn');
      const targetWidth = btn ? btn.getBoundingClientRect().width : body.clientWidth;
      justifyPortalCardLine(body.querySelector('.portal-card-title'), targetWidth);
      justifyPortalCardLine(body.querySelector('.portal-card-prize'), targetWidth);
    });
  }

  function schedulePortalCardJustify() {
    justifyPortalCardLines();
    requestAnimationFrame(justifyPortalCardLines);
    setTimeout(justifyPortalCardLines, 150);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => requestAnimationFrame(justifyPortalCardLines)).catch(() => {});
    }
    if (!portalJustifyResizeBound) {
      portalJustifyResizeBound = true;
      window.addEventListener('resize', () => requestAnimationFrame(justifyPortalCardLines));
      window.addEventListener('load', () => requestAnimationFrame(justifyPortalCardLines));
    }
    const grid = document.querySelector('.portal-grid');
    if (grid && typeof ResizeObserver !== 'undefined') {
      if (portalJustifyObserver) portalJustifyObserver.disconnect();
      portalJustifyObserver = new ResizeObserver(() => requestAnimationFrame(justifyPortalCardLines));
      portalJustifyObserver.observe(grid);
    }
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
          <p class="portal-card-prize">${renderPrizeHeadline(ev)}</p>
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
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>
            </span>
            <span class="hub-tile-title">DVD COVERS</span>
            <span class="hub-tile-sub">Championship edition DVD archive</span>
          </a>
          <a class="hub-tile" href="${root}magazines/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v16H4.5A2.5 2.5 0 0 0 2 21V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v16h6.5a2.5 2.5 0 0 1 2.5 2V5.5z"/></svg>
            </span>
            <span class="hub-tile-title">MAGAZINES</span>
            <span class="hub-tile-sub">Interactive 3D street magazines</span>
          </a>
          <a class="hub-tile" href="${root}bvtv/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="13" rx="2"/><polygon points="10 9.5 15.5 12.5 10 15.5 10 9.5" fill="currentColor" stroke="none"/></svg>
            </span>
            <span class="hub-tile-title">BVTV LIVE</span>
            <span class="hub-tile-sub">Watch live race broadcasts</span>
          </a>
          <a class="hub-tile" href="${root}socials/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/></svg>
            </span>
            <span class="hub-tile-title">SOCIALS</span>
            <span class="hub-tile-sub">Official channels and Discord</span>
          </a>
          <a class="hub-tile" href="${root}inventory/">
            <span class="hub-tile-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z"/><path d="M3.2 8.2L12 13l8.8-4.8"/><path d="M12 22V13"/></svg>
            </span>
            <span class="hub-tile-title">INVENTORY</span>
            <span class="hub-tile-sub">Driver vault and drops</span>
          </a>
        </section>
        ${renderFooter(root)}
      </div>
    `;
    schedulePortalCardJustify();
    renderHeaderAuthSlot();
  }

  function openMediaEditionModal(item, opts, root, onStatsUpdate) {
    const existing = document.getElementById('wotanEditionModal');
    if (existing) existing.remove();
    const editionLabel = opts.kindLabel + ' ' + item.edition;
    const html = `
      <div id="wotanEditionModal" class="wotan-modal-backdrop open" role="dialog" aria-modal="true" aria-labelledby="editionModalTitle">
        <div class="wotan-modal wotan-edition-modal">
          <div class="wotan-modal-head">
            <span id="editionModalTitle">// ${escapeHtml(editionLabel)} — ${escapeHtml(item.status || 'COMING SOON')}</span>
            <button type="button" id="editionModalClose" class="wotan-modal-close" aria-label="Close">✕</button>
          </div>
          <div class="edition-modal-scroll">
            <div class="edition-modal-grid">
              <div class="edition-modal-cover">
                <img src="${root}${item.cover}" alt="${escapeHtml(item.alt || editionLabel)}">
              </div>
              <div class="edition-modal-side">
                ${renderCommunitySection(editionLabel + ' // LIKES & COMMENTS')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', html);

    const backdrop = document.getElementById('wotanEditionModal');
    const closeBtn = document.getElementById('editionModalClose');
    function closeEdition() {
      backdrop.remove();
      try {
        const u = new URL(window.location.href);
        if (u.searchParams.has('edition')) {
          u.searchParams.delete('edition');
          window.history.replaceState(null, '', u.pathname + u.search + u.hash);
        }
      } catch (e) {}
    }
    closeBtn.addEventListener('click', closeEdition);
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) closeEdition();
    });

    try {
      const u = new URL(window.location.href);
      u.searchParams.set('edition', item.id);
      window.history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}

    mountCommunityWidget(item.id, stats => {
      if (typeof onStatsUpdate === 'function') onStatsUpdate(item.id, stats);
    });
  }

  function renderMediaShowcasePage(appEl, opts) {
    const root = getRootPrefix();
    const cards = (opts.items || []).map(item => `
      <article class="media-card media-card-coming" tabindex="0" role="button" data-edition-id="${escapeHtml(item.id)}" aria-label="Open ${escapeHtml(opts.kindLabel + ' ' + item.edition)}">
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
        <div class="media-edition-footer">
          <span class="media-edition-stats" data-stats-for="${escapeHtml(item.id)}">♥ 0 • 0 COMMENTS</span>
          <span class="media-edition-open">OPEN EDITION &gt;&gt;&gt;</span>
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
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    function applyCardStats(editionId, stats) {
      const el = document.querySelector('[data-stats-for="' + editionId + '"]');
      if (!el || !stats) return;
      const likes = Number(stats.likes || 0);
      const comms = Number(stats.comments || 0);
      el.textContent = '♥ ' + likes + ' • ' + comms + (comms === 1 ? ' COMMENT' : ' COMMENTS');
    }

    const itemsById = {};
    (opts.items || []).forEach(it => { itemsById[it.id] = it; });

    document.querySelectorAll('.media-card[data-edition-id]').forEach(cardEl => {
      const openFn = () => {
        const item = itemsById[cardEl.dataset.editionId];
        if (item) openMediaEditionModal(item, opts, root, applyCardStats);
      };
      cardEl.addEventListener('click', openFn);
      cardEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFn();
        }
      });
    });

    const apiUrl = getApiUrl();
    const targetList = (opts.items || []).map(i => i.id).filter(Boolean);
    if (apiUrl && targetList.length) {
      fetch(apiUrl + '?action=communityStats&targets=' + encodeURIComponent(targetList.join(',')))
        .then(r => r.json())
        .then(data => {
          if (data && data.ok && data.stats) {
            Object.keys(data.stats).forEach(k => applyCardStats(k, data.stats[k]));
          }
        })
        .catch(() => {});
    }

    try {
      const initialId = new URLSearchParams(window.location.search).get('edition');
      if (initialId && itemsById[initialId]) {
        openMediaEditionModal(itemsById[initialId], opts, root, applyCardStats);
      }
    } catch (e) {}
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
    const root = getRootPrefix();
    const cssId = 'wotanMagazinesStudioCss';
    if (!document.getElementById(cssId)) {
      const lnk = document.createElement('link');
      lnk.id = cssId;
      lnk.rel = 'stylesheet';
      lnk.href = root + 'css/magazines_studio.css?v=20261206p';
      document.head.appendChild(lnk);
    }
    const invoke = () => {
      if (window.WotanMagazinesStudio && typeof window.WotanMagazinesStudio.mountReaderPage === 'function') {
        window.WotanMagazinesStudio.mountReaderPage(appEl, getVaultPageCtx());
        return true;
      }
      return false;
    };
    if (invoke()) return;
    const s = document.createElement('script');
    s.src = root + 'js/magazines_studio.js?v=20261206p';
    s.onload = invoke;
    s.onerror = () => {
      appEl.innerHTML = `<div class="page-shell">${renderNav('magazines', root)}<div class="status-banner show error">Failed to load Magazines Studio module.</div>${renderFooter(root)}</div>`;
    };
    document.head.appendChild(s);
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
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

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
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const cupSubpageMap = {
      bayview: {
        kicker: 'SUBPAGE // STREET CODEX',
        title: 'THE INFAMOUS BOOK OF BAYVIEW',
        sub: 'Highway pacts, street legends & GOAT CUP BV hall of infamy.',
        cta: 'OPEN BAYVIEW BOOK >>>',
        href: linkBase + 'infamous-bayview/',
        cash: false
      },
      mw: {
        kicker: 'SUBPAGE // STREET CODEX',
        title: 'THE INFAMOUS BOOK OF ROCKPORT',
        sub: 'Tollbooth runs, street bounties & GOAT CUP RP chronicles.',
        cta: 'OPEN ROCKPORT BOOK >>>',
        href: linkBase + 'infamous-rockport/',
        cash: false
      },
      league2027: {
        kicker: 'SUBPAGE // OFFICIAL POINTS TABLE',
        title: 'KHANDESTINE LEAGUE STANDINGS',
        sub: 'Points classification, Khan race rounds & registered roster telemetry.',
        cta: 'OPEN LEAGUE STANDINGS >>>',
        href: linkBase + 'standings/',
        cash: true
      }
    };
    const cupSub = cupSubpageMap[eventKey] || null;
    const cupSubHtml = cupSub ? `
      <a class="cup-subpage-bar ${cupSub.cash ? 'is-cash' : ''}" href="${cupSub.href}">
        <div class="cup-subpage-copy">
          <span class="codex-tile-kicker">${cupSub.kicker}</span>
          <strong class="cup-subpage-title">${cupSub.title}</strong>
          <span class="cup-subpage-sub">${cupSub.sub}</span>
        </div>
        <span class="cup-subpage-cta">${cupSub.cta}</span>
      </a>
    ` : '';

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
        ${cupSubHtml}

        <main class="cockpit-grid">
          <section class="hud-card" aria-label="Circuit and Track Intel">
            <div class="hud-card-header"><span class="hud-header-accent">01 //</span> ${escapeHtml(ev.trackSectionTitle || 'CIRCUIT & TRACK INTEL')}</div>
            <div class="hud-card-body">
              <div class="rewards-img-wrap" id="trackImgTrigger" role="button" tabindex="0" aria-label="Click to zoom ${escapeHtml(ev.name)} circuit map">
                <img src="${root}${ev.trackArt || ev.headerArt}" alt="${escapeHtml(ev.trackSectionTitle || (ev.name + ' Track Map'))}">
                <div class="rewards-zoom-hint" aria-hidden="true">
                  <span class="rewards-zoom-pill">CLICK TO ZOOM</span>
                </div>
              </div>
              <div class="rewards-chips">
                ${(ev.trackSpecs || []).map(t => `
                  <div class="reward-chip">
                    <div class="reward-chip-title ${t.accent || 'white'}">${escapeHtml(t.title)}</div>
                    <div class="reward-chip-sub">${escapeHtml(t.sub)}</div>
                  </div>
                `).join('')}
              </div>
              ${ev.trackNote ? `
                <div class="rewards-note" title="${escapeHtml(ev.trackNote)}">
                  <span class="rewards-note-q" aria-label="Track details">i</span>
                  <span class="rewards-note-text">${escapeHtml(ev.trackNote)}</span>
                </div>
              ` : ''}
            </div>
          </section>

          <section class="hud-card" aria-label="Driver Registration Form">
            <div class="hud-card-header"><span class="hud-header-accent">02 //</span> DRIVER &amp; MACHINE SPEC</div>
            <form id="entryForm" class="hud-card-body" novalidate>
              <div id="regGoogleBar" class="reg-google-bar"></div>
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
            <div class="hud-card-header"><span class="hud-header-accent">03 //</span> ${escapeHtml(ev.sectionRightTitle)}</div>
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
            <div class="roster-header-title"><span class="hud-header-accent">04 //</span> LIVE REGISTERED DRIVERS — ${escapeHtml(ev.name)}</div>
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

        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    const regGoogleBar = document.getElementById('regGoogleBar');
    function updateRegGoogleBar() {
      if (!regGoogleBar) return;
      const u = vaultState.user;
      if (!u) {
        regGoogleBar.innerHTML = `
          <div class="reg-google-copy">
            <span class="reg-google-title">OPTIONAL PILOT ACCOUNT LINK</span>
            <span class="reg-google-sub">Submit freely as a guest, or link your registration with Google to display your Vault drops.</span>
          </div>
          <button type="button" id="btnRegGoogle" class="reg-google-btn">EFETUAR REGISTRO COM O GOOGLE</button>
        `;
        const gBtn = document.getElementById('btnRegGoogle');
        if (gBtn) {
          gBtn.addEventListener('click', () => {
            openAuthModal(() => {
              const nickEl = document.getElementById('fNickname');
              if (nickEl && !nickEl.value.trim() && vaultState.user && !vaultState.user.needsNickname) {
                nickEl.value = vaultState.user.nickname;
              }
            }, 'Sign in to optionally link this tournament entry to your Pilot Vault & Inventory.');
            startGoogleSignInFlow();
          });
        }
        return;
      }

      const nickInput = document.getElementById('fNickname');
      if (nickInput && !nickInput.value.trim() && !u.needsNickname) {
        nickInput.value = u.nickname;
      }
      regGoogleBar.innerHTML = `
        <div class="reg-google-copy">
          <span class="reg-google-title">VAULT SESSION: ${escapeHtml(getDisplayNick(u))} (${escapeHtml((u.provider || 'VAULT').toUpperCase())})</span>
          <label class="reg-link-toggle">
            <input type="checkbox" id="fLinkAccount" checked>
            <span>Link this tournament registration to my Vault account (optional)</span>
          </label>
        </div>
        ${u.provider !== 'google' ? '<button type="button" id="btnRegGoogle" class="reg-google-btn">EFETUAR REGISTRO COM O GOOGLE</button>' : '<span class="elo-badge elo-street">GOOGLE LINK READY</span>'}
      `;
      const switchBtn = document.getElementById('btnRegGoogle');
      if (switchBtn) {
        switchBtn.addEventListener('click', () => {
          openAuthModal(null, 'Connect your Google account for registration.');
          startGoogleSignInFlow();
        });
      }
    }
    updateRegGoogleBar();
    onAuthChange(updateRegGoogleBar);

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

    const trackTrigger = document.getElementById('trackImgTrigger');
    if (trackTrigger && ev.trackArt) {
      const triggerTrackZoom = () => openImageLightbox(root + ev.trackArt, ev.name + ' // ' + (ev.trackSectionTitle || 'CIRCUIT INTEL'), ev.name + ' Circuit Map');
      trackTrigger.addEventListener('click', triggerTrackZoom);
      trackTrigger.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerTrackZoom();
        }
      });
    }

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
      if (payload && payload.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(payload.parallaxRig);
      }
      const entries = (payload && payload.entries) ? payload.entries : [];
      statDrivers.textContent = String((payload && payload.totalDrivers != null) ? payload.totalDrivers : entries.length);
      statNationalities.textContent = String((payload && payload.uniqueNationalities != null) ? payload.uniqueNationalities : 0);

      if (!entries.length) {
        rosterBody.innerHTML = '<tr><td colspan="7" class="roster-empty">No drivers registered yet. Be the first on the grid.</td></tr>';
        rosterMobile.innerHTML = '<div class="roster-empty">No drivers registered yet. Be the first on the grid.</div>';
        return;
      }

      const px = window.WotanParallaxStudio;
      const pilotsMap = {};
      const badgeFor = (item, idx) => {
        const k = `ev_${eventKey}_${idx}`;
        pilotsMap[k] = item;
        return px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(item, k) : '';
      };

      rosterBody.innerHTML = entries.map((item, idx) => `
        <tr>
          <td>
            <div class="roster-nick-wrap">
              ${badgeFor(item, idx)}
              <strong>${escapeHtml(item.nickname)}</strong>
              ${renderItemTags(item.itemTags)}
            </div>
          </td>
          <td>${escapeHtml(item.discord)}</td>
          <td class="flag-cell">${renderFlagDot(item.nationality)}</td>
          <td>${escapeHtml(item.nationality)}</td>
          <td>${escapeHtml(item.primaryCar)}</td>
          <td>${escapeHtml(item.backupCar)}</td>
          <td>${escapeHtml(item.bestUtc)}</td>
        </tr>
      `).join('');

      rosterMobile.innerHTML = entries.map((item, idx) => `
        <div class="roster-mobile-card">
          <div class="roster-mobile-head">
            <span class="roster-nick-wrap">${badgeFor(item, idx)}<span>${escapeHtml(item.nickname)}</span>${renderItemTags(item.itemTags)}</span>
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

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(rosterBody, pilotsMap);
        px.hydratePilotAvatars(rosterMobile, pilotsMap);
      }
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
        const linkCheckbox = document.getElementById('fLinkAccount');
        const linkAccount = Boolean(vaultState.sessionToken && linkCheckbox && linkCheckbox.checked);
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
            bestUtc: state.bestUtc,
            sessionToken: linkAccount ? vaultState.sessionToken : '',
            linkAccount: linkAccount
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

  async function fetchLeagueData() {
    const apiUrl = getApiUrl();
    const empty = {
      ok: false,
      legacyBackend: false,
      rounds: [],
      results: [],
      standings: [],
      summary: { totalRounds: 0, completedRounds: 0, liveRounds: 0, peakParticipants: 0, rankedDrivers: 0 }
    };
    if (!apiUrl) return empty;
    try {
      const res = await fetch(apiUrl + '?action=leagueData');
      const data = await res.json();
      if (!data || !data.ok || !Array.isArray(data.rounds) || !Array.isArray(data.standings)) {
        return { ...empty, legacyBackend: Boolean(data && data.ok && data.event !== undefined) };
      }
      return data;
    } catch (e) {
      return empty;
    }
  }

  async function fetchInfamousBook(bookKey) {
    const apiUrl = getApiUrl();
    const empty = { ok: false, legacyBackend: false, book: bookKey, entries: [] };
    if (!apiUrl) return empty;
    try {
      const res = await fetch(apiUrl + '?action=infamousBook&book=' + encodeURIComponent(bookKey || 'all'));
      const data = await res.json();
      if (!data || !data.ok || data.book === undefined || !Array.isArray(data.entries)) {
        return { ...empty, legacyBackend: Boolean(data && data.ok && data.event !== undefined) };
      }
      return data;
    } catch (e) {
      return empty;
    }
  }

  async function fetchEventRosterList(eventKey) {
    const apiUrl = getApiUrl();
    if (!apiUrl) return { ok: false, entries: [] };
    try {
      const res = await fetch(apiUrl + '?event=' + encodeURIComponent(eventKey));
      return await res.json();
    } catch (e) {
      return { ok: false, entries: [] };
    }
  }

  function renderInfamousBookPage(appEl, bookKey) {
    const book = (cfg.INFAMOUS_BOOKS && cfg.INFAMOUS_BOOKS[bookKey]) || (cfg.INFAMOUS_BOOKS && cfg.INFAMOUS_BOOKS.bayview);
    if (!book) {
      render404Page(appEl);
      return;
    }
    const root = getRootPrefix();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav(book.navKey, root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${book.headerArt}')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}${book.logo}" alt="${escapeHtml(book.title)} Logo">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>${escapeHtml(book.badge)}</span></div>
              <h1 class="hero-title">${escapeHtml(book.title)}</h1>
              <div class="hero-kicker">${escapeHtml(book.kicker)}</div>
              <p class="hero-sub">${escapeHtml(book.description)}</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>

        <section class="stats-strip" aria-label="Book Metrics">
          <div class="stat-pill">
            <span class="stat-label">CHAPTERS</span>
            <span class="stat-val" id="bookStatChapters">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">LIVE LOGBOOK ENTRIES</span>
            <span class="stat-val" id="bookStatLive">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">CUP STAKES</span>
            <span class="stat-val">${escapeHtml(book.prizeSummary)}</span>
          </div>
        </section>

        <section class="hud-card" aria-label="Book Search and Actions">
          <div class="hud-card-header"><span class="hud-header-accent">CODEX //</span> ${escapeHtml(book.title)}</div>
          <div class="hud-card-body">
            <div class="book-toolbar">
              <input id="bookSearchInput" class="pill-input book-search-input" type="search" placeholder="Search chapter title, driver nick, chassis, or record...">
              <div class="standings-btn-group">
                <a class="submit-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="${linkBase}${book.eventRoute}">REGISTER FOR ${escapeHtml(book.eventName)} &gt;&gt;&gt;</a>
                <span id="bookAdminBtnWrap"></span>
              </div>
            </div>
            <div id="bookChaptersGrid" class="book-chapters-grid">
              <div class="roster-empty">Loading ${escapeHtml(book.title)} entries...</div>
            </div>
          </div>
        </section>

        ${renderCommunitySection('INFAMOUS BOOK WALL — ' + book.title)}
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    const gridEl = document.getElementById('bookChaptersGrid');
    const searchEl = document.getElementById('bookSearchInput');
    const statChaptersEl = document.getElementById('bookStatChapters');
    const statLiveEl = document.getElementById('bookStatLive');
    const adminBtnWrap = document.getElementById('bookAdminBtnWrap');

    function updateAdminShortcut() {
      if (!adminBtnWrap || !document.body.contains(adminBtnWrap)) return;
      if (isOwnerAdmin(vaultState.user)) {
        adminBtnWrap.innerHTML = `<a class="admin-action-btn" href="${linkBase}admin/">EDIT IN ADMIN &gt;&gt;&gt;</a>`;
      } else {
        adminBtnWrap.innerHTML = '';
      }
    }
    updateAdminShortcut();
    onAuthChange(updateAdminShortcut);

    let combinedChapters = [];
    function renderChapters() {
      if (!document.body.contains(gridEl)) return;
      const q = String(searchEl ? searchEl.value : '').trim().toLowerCase();
      const filtered = !q ? combinedChapters : combinedChapters.filter(ch => {
        const blob = [ch.title, ch.driverNick, ch.vehicle, ch.recordStat, ch.story, ch.season].join(' ').toLowerCase();
        return blob.indexOf(q) !== -1;
      });
      if (!filtered.length) {
        gridEl.innerHTML = '<div class="roster-empty">No matching chapters found in this book.</div>';
        return;
      }
      gridEl.innerHTML = filtered.map(ch => `
        <article class="book-chapter-card ${ch.isLive ? 'is-live-entry' : ''}">
          <div class="book-chapter-top">
            <span class="book-chapter-num">${ch.isLive ? 'LIVE LOGBOOK' : 'CODEX'} // CH. ${Number(ch.chapterNum || 1)}</span>
            <span class="book-chapter-season">${escapeHtml(ch.season || 'SEASON 2027')}</span>
          </div>
          <h2 class="book-chapter-title">${escapeHtml(ch.title)}</h2>
          <div class="book-meta-pills">
            ${ch.driverNick ? `<span class="book-meta-pill">${escapeHtml(ch.driverNick)}</span>` : ''}
            ${ch.vehicle ? `<span class="book-meta-pill">${escapeHtml(ch.vehicle)}</span>` : ''}
            ${ch.recordStat ? `<span class="book-meta-pill record">${escapeHtml(ch.recordStat)}</span>` : ''}
          </div>
          <p class="book-chapter-story">${escapeHtml(ch.story)}</p>
        </article>
      `).join('');
    }

    if (searchEl) searchEl.addEventListener('input', renderChapters);

    (async () => {
      const liveData = await fetchInfamousBook(book.key);
      const liveEntries = (liveData && Array.isArray(liveData.entries))
        ? liveData.entries.map(e => ({ ...e, isLive: true }))
        : [];
      const liveTitles = new Set(liveEntries.map(e => String(e.title || '').trim().toLowerCase()));
      const fallback = (book.defaultChapters || [])
        .filter(d => !liveTitles.has(String(d.title || '').trim().toLowerCase()))
        .map(d => ({ ...d, isLive: false }));

      combinedChapters = [...liveEntries, ...fallback].sort((a, b) => {
        if (Boolean(a.isLive) !== Boolean(b.isLive)) return a.isLive ? -1 : 1;
        return Number(a.chapterNum || 999) - Number(b.chapterNum || 999);
      });

      if (statChaptersEl && document.body.contains(statChaptersEl)) statChaptersEl.textContent = String(combinedChapters.length);
      if (statLiveEl && document.body.contains(statLiveEl)) statLiveEl.textContent = String(liveEntries.length);
      renderChapters();
    })();

    mountCommunityWidget(book.communityTarget);
  }

  function renderStandingsPage(appEl) {
    const ev = cfg.EVENTS && cfg.EVENTS.league2027;
    const root = getRootPrefix();
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;

    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('standings', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}${(ev && ev.headerArt) || 'assets/header_league2027.jpg'}')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}${(ev && ev.logo) || 'assets/logo_league2027.jpg'}" alt="Khandestine League Logo">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>KHANDESTINE LEAGUE // OFFICIAL POINTS TABLE</span></div>
              <h1 class="hero-title">LEAGUE <span class="accent">STANDINGS</span></h1>
              <div class="hero-kicker">POINTS FORMAT • NO CLAN WITHOUT A KHAN — CLAN-DESTINED FOR ONE CROWN</div>
              <p class="hero-sub">Season prize: <span class="cash-glow">$100 USD CASH</span> + DVD + MAG. Track every Khan race round, participant count, and driver point total.</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>

        <section class="stats-strip" aria-label="League Telemetry">
          <div class="stat-pill">
            <span class="stat-label">TOTAL ROUNDS</span>
            <span class="stat-val" id="stTotalRounds">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">RANKED DRIVERS</span>
            <span class="stat-val" id="stRankedDrivers">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">PEAK PARTICIPANTS / RACE</span>
            <span class="stat-val" id="stPeakParticipants">--</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">REGISTERED ROSTER</span>
            <span class="stat-val" id="stRegisteredRoster">--</span>
          </div>
        </section>

        <div class="standings-actions-bar">
          <input id="standingsSearchInput" class="pill-input book-search-input" type="search" placeholder="Filter standings by driver nickname, clan, or car...">
          <div class="standings-btn-group">
            <a class="submit-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="${linkBase}register/race/khandestine/">OPEN REGISTRATION &gt;&gt;&gt;</a>
            <span id="standingsAdminBar"></span>
          </div>
        </div>

        <div id="standingsBackendHint"></div>

        <section class="hud-card" aria-label="Overall League Points Table">
          <div class="hud-card-header"><span class="hud-header-accent">01 //</span> OVERALL SEASON POINTS CLASSIFICATION</div>
          <div class="hud-card-body">
            <div class="roster-table-wrap">
              <table class="roster-table standings-table">
                <thead>
                  <tr>
                    <th>POS</th>
                    <th>DRIVER</th>
                    <th>CLAN / CREW</th>
                    <th>CAR</th>
                    <th>RACES</th>
                    <th>W / POD</th>
                    <th>ROUND BREAKDOWN</th>
                    <th>BONUS</th>
                    <th>TOTAL PTS</th>
                  </tr>
                </thead>
                <tbody id="standingsTableBody">
                  <tr><td colspan="9" class="roster-empty">Loading league points table...</td></tr>
                </tbody>
              </table>
            </div>
            <div id="standingsMobileList" class="roster-cards-mobile"></div>
          </div>
        </section>

        <section class="hud-card" style="margin-top:22px;" aria-label="Race Rounds and Khan Locations">
          <div class="hud-card-header"><span class="hud-header-accent">02 //</span> RACE ROUNDS &amp; KHAN LOCATIONS</div>
          <div class="hud-card-body">
            <div id="standingsRoundsGrid" class="rounds-grid">
              <div class="roster-empty">Loading scheduled and completed race rounds...</div>
            </div>
          </div>
        </section>

        ${renderCommunitySection('LEAGUE STANDINGS CALLOUTS & RIVALRIES')}
        ${renderFooter(root)}
      </div>
    `;
    renderHeaderAuthSlot();

    const adminBarEl = document.getElementById('standingsAdminBar');
    const searchEl = document.getElementById('standingsSearchInput');
    const tbodyEl = document.getElementById('standingsTableBody');
    const mobileEl = document.getElementById('standingsMobileList');
    const roundsEl = document.getElementById('standingsRoundsGrid');
    const hintEl = document.getElementById('standingsBackendHint');

    function updateStandingsAdminBar() {
      if (!adminBarEl || !document.body.contains(adminBarEl)) return;
      if (isOwnerAdmin(vaultState.user)) {
        adminBarEl.innerHTML = `<a class="admin-action-btn" href="${linkBase}admin/">LANÇAR PONTOS &amp; GERENCIAR CORRIDAS (ADMIN) &gt;&gt;&gt;</a>`;
      } else {
        adminBarEl.innerHTML = `<a class="nav-pill" href="${linkBase}admin/" title="Restricted to verified owner OAuth session">RACE ADMIN LOGIN</a>`;
      }
    }
    updateStandingsAdminBar();
    onAuthChange(updateStandingsAdminBar);

    let leagueState = { rounds: [], results: [], standings: [], summary: {}, rosterByNick: {} };

    function enrichLeaguePilot(rowObj) {
      const nickKey = String((rowObj && rowObj.driverNick) || '').trim().toLowerCase();
      const reg = (leagueState.rosterByNick && leagueState.rosterByNick[nickKey]) || null;
      return Object.assign({}, reg || {}, rowObj || {}, {
        nickname: (rowObj && rowObj.driverNick) || (reg && reg.nickname) || '',
        avatarUrl: (rowObj && rowObj.avatarUrl) || (reg && reg.avatarUrl) || '',
        avatarConfig: (rowObj && rowObj.avatarConfig) || (reg && reg.avatarConfig) || null,
        hasCustomAvatar: Boolean((rowObj && rowObj.hasCustomAvatar) || (reg && reg.hasCustomAvatar)),
        primaryCar: (rowObj && rowObj.primaryCar) || (reg && reg.primaryCar) || '',
        backupCar: (rowObj && rowObj.backupCar) || (reg && reg.backupCar) || '',
        nationality: (rowObj && rowObj.nationality) || (reg && reg.nationality) || '',
        eloRank: (rowObj && rowObj.eloRank) || (reg && reg.eloRank) || '',
        itemTags: (rowObj && rowObj.itemTags && rowObj.itemTags.length) ? rowObj.itemTags : ((reg && reg.itemTags) || [])
      });
    }

    function renderStandingsRows() {
      if (!document.body.contains(tbodyEl)) return;
      const q = String(searchEl ? searchEl.value : '').trim().toLowerCase();
      const rows = (leagueState.standings || []).filter(s => {
        if (!q) return true;
        return [s.driverNick, s.teamOrClan, s.primaryCar].join(' ').toLowerCase().indexOf(q) !== -1;
      });

      if (!rows.length) {
        const msg = (leagueState.standings || []).length
          ? 'No drivers match your search filter.'
          : 'No race scores posted yet for Season 2027. Once Admin posts Round 1 results, rankings appear here automatically.';
        tbodyEl.innerHTML = `<tr><td colspan="9" class="roster-empty">${msg}</td></tr>`;
        mobileEl.innerHTML = `<div class="roster-empty">${msg}</div>`;
        return;
      }

      const px = window.WotanParallaxStudio;
      const pilotsMap = {};
      const badgeFor = (row, idx) => {
        const k = `st_overall_${idx}`;
        const p = enrichLeaguePilot(row);
        pilotsMap[k] = p;
        return px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(p, k) : '';
      };

      tbodyEl.innerHTML = rows.map((s, idx) => {
        const rCls = s.rank <= 3 ? ('rank-' + s.rank) : '';
        const roundsSorted = (leagueState.rounds || []).map(r => {
          const b = s.roundBreakdown && s.roundBreakdown[r.roundId];
          if (!b) return '';
          return `<span class="round-mini-chip" title="${escapeHtml(r.khanLocation + ' (Pos ' + b.position + ')')}">R${Number(r.roundNum)}: ${Number(b.totalPoints)}</span>`;
        }).filter(Boolean).join('');
        const bonusLabel = s.bonusPoints > 0 ? ('+' + s.bonusPoints) : String(s.bonusPoints || 0);
        return `
          <tr>
            <td><span class="standings-rank-badge ${rCls}">#${Number(s.rank)}</span></td>
            <td><div class="roster-nick-wrap">${badgeFor(s, idx)}<strong>${escapeHtml(s.driverNick)}</strong></div></td>
            <td>${escapeHtml(s.teamOrClan || 'SOLO')}</td>
            <td>${escapeHtml(s.primaryCar || '-')}</td>
            <td>${Number(s.roundsRaced || 0)}</td>
            <td>${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</td>
            <td><div class="round-chip-list">${roundsSorted || '-'}</div></td>
            <td>${escapeHtml(bonusLabel)}</td>
            <td><span class="standings-total-pts">${Number(s.totalPoints || 0)}</span></td>
          </tr>
        `;
      }).join('');

      mobileEl.innerHTML = rows.map((s, idx) => {
        const rCls = s.rank <= 3 ? ('rank-' + s.rank) : '';
        return `
          <div class="roster-mobile-card">
            <div class="roster-mobile-head">
              <span class="roster-nick-wrap">${badgeFor(s, idx)}<span class="standings-rank-badge ${rCls}">#${Number(s.rank)}</span> <strong>${escapeHtml(s.driverNick)}</strong></span>
              <span class="standings-total-pts">${Number(s.totalPoints || 0)} PTS</span>
            </div>
            <div class="roster-mobile-grid">
              <span><strong>Clan</strong>${escapeHtml(s.teamOrClan || 'SOLO')}</span>
              <span><strong>Record</strong>${Number(s.roundsRaced || 0)} R • ${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</span>
              <span><strong>Machine</strong>${escapeHtml(s.primaryCar || '-')}</span>
              <span><strong>Bonus</strong>${escapeHtml(s.bonusPoints > 0 ? ('+' + s.bonusPoints) : String(s.bonusPoints || 0))}</span>
            </div>
          </div>
        `;
      }).join('');

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(tbodyEl, pilotsMap);
        px.hydratePilotAvatars(mobileEl, pilotsMap);
      }
    }

    function renderRoundsCards() {
      if (!document.body.contains(roundsEl)) return;
      const rounds = leagueState.rounds || [];
      const results = leagueState.results || [];
      if (!rounds.length) {
        roundsEl.innerHTML = '<div class="roster-empty">No Khandestine League race rounds configured yet.</div>';
        return;
      }

      const px = window.WotanParallaxStudio;
      const roundPilotsMap = {};

      roundsEl.innerHTML = rounds.map(r => {
        const roundResults = results
          .filter(res => res.roundId === r.roundId)
          .sort((a, b) => (a.position || 999) - (b.position || 999));
        const resTable = roundResults.length
          ? `
            <div class="roster-table-wrap" style="margin-top:6px;">
              <table class="roster-table">
                <thead><tr><th>POS</th><th>DRIVER</th><th>CAR</th><th>PTS</th><th>BONUS</th><th>TOTAL</th><th>STATUS</th></tr></thead>
                <tbody>
                  ${roundResults.map((rr, idx) => {
                    const rk = `st_rnd_${r.roundId}_${idx}`;
                    const p = enrichLeaguePilot(rr);
                    roundPilotsMap[rk] = p;
                    const badgeHtml = px && px.buildPilotAvatarBadgeHtml ? px.buildPilotAvatarBadgeHtml(p, rk) : '';
                    return `
                    <tr>
                      <td>#${Number(rr.position || 0)}</td>
                      <td><div class="roster-nick-wrap">${badgeHtml}<strong>${escapeHtml(rr.driverNick)}</strong>${rr.teamOrClan ? ' <small>(' + escapeHtml(rr.teamOrClan) + ')</small>' : ''}</div></td>
                      <td>${escapeHtml(rr.primaryCar || '-')}</td>
                      <td>${Number(rr.points || 0)}</td>
                      <td>${Number(rr.bonusPoints || 0)}</td>
                      <td><strong>${Number(rr.totalPoints || 0)}</strong></td>
                      <td>${escapeHtml(rr.status || 'FINISHED')}</td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `
          : '<div class="roster-empty" style="padding:10px;">Results pending publication.</div>';

        return `
          <article class="round-card">
            <div class="round-card-head">
              <div>
                <div class="codex-tile-kicker">ROUND ${Number(r.roundNum)} // ${escapeHtml(r.season || 'SEASON 2027')}</div>
                <h3 class="book-chapter-title" style="margin-top:4px;">${escapeHtml(r.title)}</h3>
              </div>
              <span class="round-status-pill ${escapeHtml(r.status || 'SCHEDULED')}">${escapeHtml(r.status || 'SCHEDULED')}</span>
            </div>
            <div class="round-meta-grid">
              <div class="round-meta-box">
                <span class="round-meta-label">LOCATION (KHAN)</span>
                <strong>${escapeHtml(r.khanLocation || '-')}</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">TOTAL PARTICIPANTS</span>
                <strong>${Number(r.totalParticipants || 0)} Drivers</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">DATE / UTC</span>
                <strong>${escapeHtml(r.raceDate || 'TBA')}</strong>
              </div>
              <div class="round-meta-box">
                <span class="round-meta-label">FORMAT</span>
                <strong>${escapeHtml(r.format || 'POINTS // KHAN')}</strong>
              </div>
            </div>
            ${r.notes ? `<p class="book-chapter-story" style="font-size:0.82rem;">${escapeHtml(r.notes)}</p>` : ''}
            ${resTable}
          </article>
        `;
      }).join('');

      if (px && px.hydratePilotAvatars) {
        px.hydratePilotAvatars(roundsEl, roundPilotsMap);
      }
    }

    if (searchEl) searchEl.addEventListener('input', renderStandingsRows);

    (async () => {
      const [lData, rData] = await Promise.all([
        fetchLeagueData(),
        fetchEventRosterList('league2027')
      ]);
      const rosterByNick = {};
      ((rData && rData.entries) || []).forEach(ent => {
        const nk = String(ent.nickname || '').trim().toLowerCase();
        if (nk) rosterByNick[nk] = ent;
      });
      if (lData && lData.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(lData.parallaxRig);
      } else if (rData && rData.parallaxRig && window.WotanParallaxStudio) {
        window.WotanParallaxStudio.setRigConfig(rData.parallaxRig);
      }
      leagueState = Object.assign({}, lData, { rosterByNick });

      const sRounds = document.getElementById('stTotalRounds');
      const sDrivers = document.getElementById('stRankedDrivers');
      const sPeak = document.getElementById('stPeakParticipants');
      const sReg = document.getElementById('stRegisteredRoster');
      if (sRounds && document.body.contains(sRounds)) sRounds.textContent = String((lData.rounds || []).length);
      if (sDrivers && document.body.contains(sDrivers)) sDrivers.textContent = String((lData.standings || []).length);
      if (sPeak && document.body.contains(sPeak)) sPeak.textContent = String((lData.summary && lData.summary.peakParticipants) || 0);
      if (sReg && document.body.contains(sReg)) sReg.textContent = String((rData && rData.totalDrivers) || (rData && rData.entries && rData.entries.length) || 0);

      if (hintEl && document.body.contains(hintEl) && lData.legacyBackend) {
        hintEl.innerHTML = `<div class="status-banner show info" style="margin-bottom:14px;">Apps Script Web App v3 update required on Google Apps Script to activate live League Standings sheets (owner can verify in /admin/).</div>`;
      }

      renderStandingsRows();
      renderRoundsCards();
    })();

    mountCommunityWidget('khandestine-standings');
  }

  function getVaultPageCtx() {
    return {
      cfg: cfg,
      vaultState: vaultState,
      OWNER_ADMIN_EMAIL: OWNER_ADMIN_EMAIL,
      getRootPrefix: getRootPrefix,
      getApiUrl: getApiUrl,
      escapeHtml: escapeHtml,
      renderNav: renderNav,
      renderFooter: renderFooter,
      renderHeaderAuthSlot: renderHeaderAuthSlot,
      onAuthChange: onAuthChange,
      clearSession: clearSession,
      openAuthModal: openAuthModal,
      openNicknameModal: openNicknameModal,
      startGoogleSignInFlow: startGoogleSignInFlow,
      startGitHubSignInFlow: startGitHubSignInFlow,
      apiPostAction: apiPostAction,
      fetchLeagueData: fetchLeagueData,
      fetchInfamousBook: fetchInfamousBook,
      fetchEventRosterList: fetchEventRosterList,
      isOwnerAdmin: isOwnerAdmin,
      getDisplayNick: getDisplayNick,
      saveStoredSession: saveStoredSession,
      requireAuthenticatedUser: requireAuthenticatedUser,
      getEloMeta: getEloMeta,
      renderEloBadge: renderEloBadge,
      renderItemTags: renderItemTags,
      formatRelativeTime: formatRelativeTime
    };
  }

  function mountVaultPage(fnName, appEl) {
    const invoke = () => {
      if (window.WotanVaultPages && typeof window.WotanVaultPages[fnName] === 'function') {
        window.WotanVaultPages[fnName](appEl, getVaultPageCtx());
        return true;
      }
      return false;
    };
    if (invoke()) return;
    const root = getRootPrefix();
    const s = document.createElement('script');
    s.src = root + 'js/app_vault.js?v=20261206p';
    s.onload = invoke;
    s.onerror = () => {
      appEl.innerHTML = `<div class="page-shell">${renderNav('', root)}<div class="status-banner show error">Failed to load Pilot Vault module.</div>${renderFooter(root)}</div>`;
    };
    document.head.appendChild(s);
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
                <a class="portal-card-btn" href="${getHomeHref(root)}">BACK TO PORTAL &gt;&gt;&gt;</a>
                <a class="social-btn-secondary" href="${root}register/race/bayview/">BAYVIEW REGISTER</a>
                <a class="social-btn-secondary" href="${root}register/race/rockport/">ROCKPORT REGISTER</a>
                <a class="social-btn-secondary" href="${root}register/race/khandestine/">KHANDESTINE LEAGUE</a>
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
    if (window.location.protocol.startsWith('http') && /\/index\.html$/i.test(window.location.pathname)) {
      window.history.replaceState(null, '', window.location.pathname.replace(/index\.html$/i, '') + window.location.search + window.location.hash);
    }
    window.addEventListener('storage', ev => {
      if (ev.key === SESSION_KEY) {
        loadStoredSession();
        notifyAuthChange();
        if (vaultState.user) {
          const authModal = document.getElementById('wotanAuthModal');
          if (authModal) authModal.classList.remove('open');
          if (vaultState.user.needsNickname) openNicknameModal();
          else runPendingAuthAction();
        }
      }
    });
    loadStoredSession();
    const appEl = document.getElementById('app');
    if (!appEl) return;
    const pageType = document.body.dataset.page || 'event';
    if (pageType === 'home') renderHome(appEl);
    else if (pageType === 'infamous-bayview') renderInfamousBookPage(appEl, 'bayview');
    else if (pageType === 'infamous-rockport') renderInfamousBookPage(appEl, 'rockport');
    else if (pageType === 'standings') renderStandingsPage(appEl);
    else if (pageType === 'admin') mountVaultPage('renderAdminPage', appEl);
    else if (pageType === 'dvds') renderDvdsPage(appEl);
    else if (pageType === 'magazines') renderMagazinesPage(appEl);
    else if (pageType === 'bvtv') renderBvtvPage(appEl);
    else if (pageType === 'socials') renderSocialsPage(appEl);
    else if (pageType === 'profile') mountVaultPage('renderProfilePage', appEl);
    else if (pageType === 'inventory') mountVaultPage('renderInventoryPage', appEl);
    else if (pageType === '404') render404Page(appEl);
    else {
      const params = new URLSearchParams(window.location.search);
      const key = document.body.dataset.event || params.get('event') || 'bayview';
      renderEventPage(appEl, key);
    }
    renderHeaderAuthSlot();
    syncVaultFromServer();
  });
})();
