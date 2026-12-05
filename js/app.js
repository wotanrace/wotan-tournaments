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
    gsiInitialized: false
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
        if (vaultState.sessionToken && !data.user) {
          saveStoredSession('', null);
        } else if (data.user) {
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

    const invCount = Array.isArray(user.inventory) ? user.inventory.length : 0;
    const invHref = window.location.protocol.startsWith('http') ? '/inventory/' : (root + 'inventory/');
    slot.innerHTML = `
      <a class="nav-user-pill" href="${invHref}" title="Open Pilot Inventory (${invCount} items)">
        ${renderEloBadge(user.eloRank || 'ROOKIE')}
        <span class="nav-user-nick">${escapeHtml(getDisplayNick(user))}</span>
      </a>
      <button type="button" id="navLogoutBtn" class="nav-logout-mini" title="Sign out">EXIT</button>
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

  function launchOAuthPopup(authUrl, pollId, providerLabel) {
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
      if (settled || !ev || !ev.data || ev.data.type !== 'wotan_auth_result') return;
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
        const res = await fetch(apiUrl + '?action=pollAuth&pollId=' + encodeURIComponent(pollId));
        const data = await res.json();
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

    const pollId = 'g_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
    const state = 'google|' + window.location.origin + '|' + pollId;
    const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&response_type=code'
      + '&scope=' + encodeURIComponent('openid email profile')
      + '&prompt=select_account'
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, pollId, 'Google');
  }

  function startGitHubSignInFlow() {
    ensureAuthModals();
    const status = document.getElementById('authModalStatus');
    const apiUrl = getApiUrl();
    const clientId = vaultState.githubClientId || (cfg.AUTH && cfg.AUTH.GITHUB_CLIENT_ID);
    if (!apiUrl || !clientId) {
      status.className = 'modal-status-msg';
      status.textContent = 'GitHub OAuth Client ID or APPS_SCRIPT_URL missing.';
      return;
    }

    const pollId = 'gh_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
    const state = window.location.origin + '|' + pollId;
    const authUrl = 'https://github.com/login/oauth/authorize'
      + '?client_id=' + encodeURIComponent(clientId)
      + '&redirect_uri=' + encodeURIComponent(getOAuthRedirectUri())
      + '&scope=' + encodeURIComponent('read:user user:email')
      + '&state=' + encodeURIComponent(state);

    launchOAuthPopup(authUrl, pollId, 'GitHub');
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

  function renderNav(activeKey, root) {
    const isHttp = window.location.protocol.startsWith('http');
    const linkBase = isHttp ? '/' : root;
    const homeHref = getHomeHref(root);
    const items = [
      { key: 'home', label: 'PORTAL', href: homeHref },
      { key: 'bayview', label: 'BAYVIEW GOAT CUP', href: linkBase + 'register/race/bayview/' },
      { key: 'mw', label: 'ROCKPORT GOAT CUP', href: linkBase + 'register/race/rockport/' },
      { key: 'league2027', label: 'KHANDESTINE LEAGUE', href: linkBase + 'register/race/khandestine/' },
      { key: 'dvds', label: 'DVDs', href: linkBase + 'dvds/' },
      { key: 'magazines', label: 'MAGS', href: linkBase + 'magazines/' },
      { key: 'bvtv', label: 'BVTV LIVE', href: linkBase + 'bvtv/', live: true },
      { key: 'socials', label: 'LINKS', href: linkBase + 'socials/' },
      { key: 'inventory', label: 'INVENTORY', href: linkBase + 'inventory/' }
    ];
    return `
      <nav class="top-nav" aria-label="Primary Navigation">
        <a class="nav-brand" href="${homeHref}">
          <span style="display:inline-flex;align-items:center;gap:8px;"><span class="nav-dot"></span><span>wotanrace.org</span></span>
        </a>
        <div class="nav-links">
          ${items.map(i => `
            <a class="nav-pill ${i.live ? 'live-pill' : ''} ${activeKey === i.key ? 'active' : ''}" href="${i.href}">
              ${i.live ? '<span class="live-indicator"></span>' : ''}${i.label}
            </a>
          `).join('')}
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
          <p class="portal-card-sub">${escapeHtml(ev.cardSubtitle || ev.subtitle || '')}</p>
          <div class="portal-card-rewards" aria-label="${escapeHtml(ev.cardRewardsHeader || 'REWARDS')}">
            <div class="portal-card-rewards-kicker">
              <span>${escapeHtml(ev.cardRewardsHeader || 'CHAMPIONSHIP REWARDS')}</span>
            </div>
            <div class="portal-card-prize-main">${escapeHtml(ev.cardPrimaryPrize || ev.prizeHeadline)}</div>
            <div class="portal-card-reward-tags">
              ${(ev.cardRewardTags || []).map((tag, idx) => `<span class="portal-reward-chip${idx === 0 ? ' accent' : ''}">${escapeHtml(tag)}</span>`).join('')}
            </div>
          </div>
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
          <a class="hub-tile" href="${root}inventory/">
            <span class="hub-tile-kicker">VAULT // LOJA FANTASMA</span>
            <span class="hub-tile-title">INVENTORY &gt;&gt;&gt;</span>
            <span class="hub-tile-sub">Driver Elo Vault, Garage Inventory &amp; 3 Mystery Shop drops.</span>
          </a>
        </section>
        ${renderFooter(root)}
      </div>
    `;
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
          <td>
            <div class="roster-nick-wrap">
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

      rosterMobile.innerHTML = entries.map(item => `
        <div class="roster-mobile-card">
          <div class="roster-mobile-head">
            <span class="roster-nick-wrap"><span>${escapeHtml(item.nickname)}</span>${renderItemTags(item.itemTags)}</span>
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

  function renderInventoryPage(appEl) {
    const root = getRootPrefix();
    appEl.innerHTML = `
      <div class="page-shell">
        ${renderNav('inventory', root)}
        <header class="hero-card">
          <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
          <div class="hero-inner">
            <div class="hero-logo-wrap">
              <img src="${root}assets/logo_league2027.jpg" alt="Wotan Vault">
            </div>
            <div class="hero-copy">
              <div class="hero-badge"><span class="dot"></span><span>PILOT VAULT // LOJA FANTASMA</span></div>
              <h1 class="hero-title">INVENTORY &amp; <span class="accent">GHOST SHOP</span></h1>
              <div class="hero-kicker">WOTAN RACE • CLANDESTINE STREET SERIES 2027</div>
              <p class="hero-sub">Inspect your Pilot Vault inventory, track your live Elo standing, and claim unlisted Mystery Drops.</p>
            </div>
          </div>
        </header>

        <div class="checkered-strip" aria-hidden="true"></div>

        <main class="inventory-layout">
          <section class="hud-card" aria-label="Pilot Vault Profile">
            <div class="hud-card-header"><span class="hud-header-accent">01 //</span> PILOT VAULT &amp; EQUIPPED INVENTORY</div>
            <div id="vaultProfileBody" class="hud-card-body"></div>
          </section>

          <section class="hud-card" aria-label="Loja Fantasma Ghost Shop">
            <div class="hud-card-header"><span class="hud-header-accent">02 //</span> LOJA FANTASMA — 3 MYSTERY ITEMS</div>
            <div class="hud-card-body">
              <div id="ghostShopGrid" class="mystery-shop-grid"></div>
              <div id="shopFeedback" class="comment-feedback" aria-live="polite"></div>
            </div>
          </section>
        </main>

        ${renderFooter(root)}
      </div>
    `;

    const vaultBody = document.getElementById('vaultProfileBody');
    const shopGrid = document.getElementById('ghostShopGrid');
    const shopFeedback = document.getElementById('shopFeedback');

    function renderVaultView() {
      const user = vaultState.user;
      const catalog = vaultState.shopItems || [];
      const ownedMap = {};
      if (user && Array.isArray(user.inventory)) {
        user.inventory.forEach(it => { ownedMap[it.itemId] = it; });
      }

      if (!user) {
        vaultBody.innerHTML = `
          <div class="vault-profile-grid">
            <div class="vault-identity-box">
              <div class="vault-nick-heading">GUEST ACCESS // UNVERIFIED DRIVER</div>
              <p class="auth-modal-desc">Register or log in with any email (stored in our Sheet DB), Google Drive, or GitHub to access your Pilot Inventory, custom callsign, Elo progression, and Loja Fantasma drops.</p>
              <div class="auth-provider-stack">
                <button type="button" id="invEmailBtn" class="auth-provider-btn google-drive-btn">REGISTER / SIGN IN WITH ANY EMAIL</button>
                <button type="button" id="invGoogleBtn" class="auth-provider-btn">LOGIN WITH GOOGLE DRIVE</button>
                <button type="button" id="invGithubBtn" class="auth-provider-btn">LOGIN WITH GITHUB</button>
              </div>
            </div>
            <div class="vault-identity-box">
              <div class="reg-google-title">ELO RANK PROGRESSION SYSTEM</div>
              <p class="auth-modal-desc">Every received reaction adds Pilot Elo points across all boards and tournaments:</p>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
                ${renderEloBadge('ROOKIE', 0)}
                ${renderEloBadge('STREET', 1)}
                ${renderEloBadge('OUTLAW', 3)}
                ${renderEloBadge('BLACKLIST', 6)}
                ${renderEloBadge('#GOAT', 10)}
              </div>
            </div>
          </div>
        `;
        const emBtn = document.getElementById('invEmailBtn');
        const gBtn = document.getElementById('invGoogleBtn');
        const ghBtn = document.getElementById('invGithubBtn');
        if (emBtn) emBtn.addEventListener('click', () => openAuthModal(null, 'Register or sign in with any email directly into the Pilot Vault Sheet database.'));
        if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with Google Drive to inspect your Pilot Vault.'); startGoogleSignInFlow(); });
        if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with GitHub to inspect your Pilot Vault.'); startGitHubSignInFlow(); });
      } else {
        const pts = Number(user.eloPoints || 0);
        const elo = getEloMeta(pts);
        const pct = elo.rank === '#GOAT' ? 100 : Math.min(100, Math.round((pts / Math.max(1, elo.next)) * 100));
        const invList = Array.isArray(user.inventory) ? user.inventory : [];
        const ownedHtml = invList.length
          ? `<div class="owned-items-grid">${invList.map(it => `
              <div class="owned-item-pill">
                <span class="mystery-slot-tag">${escapeHtml(it.tag || it.itemId)} // ${escapeHtml(it.status || 'EQUIPPED')}</span>
                <strong style="font-family:var(--font-display);font-size:0.86rem;color:#fff;">${escapeHtml(it.name)}</strong>
                <span class="comment-time">${escapeHtml(formatRelativeTime(it.acquiredAt))}</span>
              </div>
            `).join('')}</div>`
          : '<div class="roster-empty">Your Pilot Inventory is empty. Claim a Mystery Drop in Loja Fantasma below.</div>';

        vaultBody.innerHTML = `
          <div class="vault-profile-grid">
            <div class="vault-identity-box">
              <div class="vault-nick-heading">
                <span>${escapeHtml(getDisplayNick(user))}</span>
                ${renderEloBadge(user.eloRank || elo.rank, pts)}
                <span class="comment-provider-tag">${escapeHtml(user.provider || 'VAULT')}</span>
              </div>
              <div class="comment-time">Verified Account: ${escapeHtml(user.email)}</div>
              <div class="elo-progress-wrap"><div class="elo-progress-fill" style="width:${pct}%"></div></div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="comment-hint">Elo Progress: ${pts} pt (${elo.rank === '#GOAT' ? 'MAX TIER #GOAT' : ('Next threshold: ' + elo.next + ' pt')})</span>
                <button type="button" id="editNickBtn" class="nav-pill">EDIT NICKNAME</button>
              </div>
            </div>
            <div class="vault-identity-box">
              <div class="reg-google-title">OWNED GARAGE INVENTORY (${invList.length}/${catalog.length || 3})</div>
              ${ownedHtml}
            </div>
          </div>
        `;
        const editNickBtn = document.getElementById('editNickBtn');
        if (editNickBtn) editNickBtn.addEventListener('click', () => openNicknameModal());
      }

      shopGrid.innerHTML = catalog.map(item => {
        const owned = ownedMap[item.id];
        const isOwned = Boolean(owned);
        const btnLabel = isOwned
          ? (owned.status === 'EQUIPPED' ? 'EQUIPPED // CLICK TO STORE' : 'IN VAULT // CLICK TO EQUIP')
          : 'CLAIM MYSTERY DROP >>>';
        return `
          <article class="mystery-card ${isOwned ? 'owned' : ''}">
            <div class="mystery-sigil">
              <span class="mystery-qmark">${isOwned ? '✦' : '?'}</span>
              <span class="mystery-slot-tag">${escapeHtml(item.slot || 'MYSTERY DROP')}</span>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <span class="item-mini-tag">${escapeHtml(item.tag || 'UNKNOWN')}</span>
              <span class="comment-provider-tag">${escapeHtml(item.rarity || 'SECRET')}</span>
            </div>
            <h3 class="mystery-name">${escapeHtml(isOwned ? item.name : (item.code || '??? // CLASSIFIED'))}</h3>
            <p class="mystery-desc">${escapeHtml(item.desc || '')}</p>
            <button type="button" class="mystery-action-btn ${isOwned ? 'owned-btn' : ''}" data-item-id="${escapeHtml(item.id)}">${btnLabel}</button>
          </article>
        `;
      }).join('');

      shopGrid.querySelectorAll('.mystery-action-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const itemId = btn.dataset.itemId;
          const doClaim = async () => {
            btn.disabled = true;
            shopFeedback.className = 'comment-feedback ok';
            shopFeedback.textContent = 'Syncing Loja Fantasma drop with Pilot Vault...';
            try {
              const res = await apiPostAction({
                action: 'claimItem',
                itemId: itemId,
                sessionToken: vaultState.sessionToken
              });
              if (res && res.authRequired) {
                openAuthModal(doClaim, 'Sign in with Google Drive or GitHub to claim items from Loja Fantasma.');
                return;
              }
              if (res && res.nicknameRequired) {
                openNicknameModal(doClaim);
                return;
              }
              if (!res || !res.ok) {
                shopFeedback.className = 'comment-feedback';
                shopFeedback.textContent = (res && res.error) || 'Could not update Loja Fantasma item.';
                return;
              }
              if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
              shopFeedback.className = 'comment-feedback ok';
              shopFeedback.textContent = 'Inventory updated in Google Drive Vault.';
              renderVaultView();
            } catch (err) {
              shopFeedback.className = 'comment-feedback';
              shopFeedback.textContent = 'Network error syncing Mystery Drop.';
            } finally {
              btn.disabled = false;
            }
          };
          if (!requireAuthenticatedUser(doClaim, 'Sign in with Google Drive or GitHub to unlock and equip Loja Fantasma items.')) return;
          doClaim();
        });
      });
    }

    onAuthChange(renderVaultView);
    renderHeaderAuthSlot();
    renderVaultView();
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
    else if (pageType === 'dvds') renderDvdsPage(appEl);
    else if (pageType === 'magazines') renderMagazinesPage(appEl);
    else if (pageType === 'bvtv') renderBvtvPage(appEl);
    else if (pageType === 'socials') renderSocialsPage(appEl);
    else if (pageType === 'inventory') renderInventoryPage(appEl);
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
