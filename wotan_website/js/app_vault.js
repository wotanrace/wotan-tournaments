(function () {
  function makeVaultPages(ctx) {
    const {
      cfg, vaultState, OWNER_ADMIN_EMAIL,
      getRootPrefix, escapeHtml, renderNav, renderFooter, renderHeaderAuthSlot,
      onAuthChange, clearSession, openAuthModal, openNicknameModal,
      startGoogleSignInFlow, startGitHubSignInFlow, apiPostAction,
      fetchLeagueData, fetchInfamousBook, fetchEventRosterList,
      isOwnerAdmin, getDisplayNick, saveStoredSession, requireAuthenticatedUser,
      getEloMeta, renderEloBadge, formatRelativeTime,
      getHomeHref, renderCommunitySection, mountCommunityWidget
    } = ctx || {};

    function canEditOwnAvatar(u) {
      return Boolean(u && vaultState.sessionToken && !u.needsNickname);
    }

    function mountReadonlyLoginGate(containerEl, msgText) {
      if (!containerEl) return;
      containerEl.innerHTML = `
        <div class="vault-readonly-gate">
          <div class="vault-readonly-copy">
            <span class="vault-readonly-badge">VIEW ONLY // SOMENTE LEITURA</span>
            <p class="vault-readonly-text">${escapeHtml(msgText || 'Somente o corredor autenticado pode customizar ou salvar seu Avatar e Garagem. Externamente a exibição é apenas visualização.')}</p>
          </div>
          <div class="vault-readonly-actions">
            <button type="button" class="auth-provider-btn google-drive-btn" data-gate-auth="email">EMAIL / SENHA</button>
            <button type="button" class="auth-provider-btn" data-gate-auth="google">GOOGLE</button>
            <button type="button" class="auth-provider-btn" data-gate-auth="github">GITHUB</button>
          </div>
        </div>
      `;
      const em = containerEl.querySelector('[data-gate-auth="email"]');
      const g = containerEl.querySelector('[data-gate-auth="google"]');
      const gh = containerEl.querySelector('[data-gate-auth="github"]');
      if (em) em.addEventListener('click', () => openAuthModal(null, 'Entre ou cadastre-se para liberar a edição do seu Avatar.'));
      if (g) g.addEventListener('click', () => { openAuthModal(null, 'Entre com Google para editar seu Avatar.'); startGoogleSignInFlow(); });
      if (gh) gh.addEventListener('click', () => { openAuthModal(null, 'Entre com GitHub para editar seu Avatar.'); startGitHubSignInFlow(); });
    }

    function renderAdminPage(appEl) {
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('admin', root)}
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Race Admin">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>OWNER RACE CONTROL // ${escapeHtml(OWNER_ADMIN_EMAIL)}</span></div>
                <h1 class="hero-title">RACE &amp; BOOK <span class="accent">ADMIN</span></h1>
                <div class="hero-kicker">SISTEMA COMPLETO DE GESTÃO DE CORRIDA • RODADAS • KHAN • PONTUAÇÃO • INFAMOUS BOOKS</div>
                <p class="hero-sub">Restricted to owner account <strong>${escapeHtml(OWNER_ADMIN_EMAIL)}</strong>. Create League rounds, define Khan locations and participant totals, enter race scores, and edit Bayview/Rockport books.</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>
          <main id="adminWorkspaceRoot"></main>
          ${renderFooter(root)}
        </div>
      `;
      renderHeaderAuthSlot();

      const wsRoot = document.getElementById('adminWorkspaceRoot');
      const adminState = {
        activeTab: window.location.hash.indexOf('#books') === 0
          ? 'books'
          : (window.location.hash.indexOf('#parallax') === 0
            ? 'parallax'
            : (window.location.hash.indexOf('#magazines') === 0 ? 'magazines' : 'rounds')),
        league: { rounds: [], results: [], standings: [], summary: {}, legacyBackend: false },
        books: { entries: [], legacyBackend: false },
        roster: [],
        selectedRoundId: '',
        scoreRows: [],
        selectedBookKey: window.location.hash === '#books-rockport' ? 'rockport' : 'bayview',
        loaded: false,
        loading: false
      };

      function bindGateActions() {
        const gBtn = document.getElementById('admGoogleBtn');
        const ghBtn = document.getElementById('admGithubBtn');
        const outBtn = document.getElementById('admLogoutBtn');
        if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with verified owner Google account.'); startGoogleSignInFlow(); });
        if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in via verified owner GitHub account.'); startGitHubSignInFlow(); });
        if (outBtn) outBtn.addEventListener('click', () => clearSession());
      }

      function syncScoreRowsForSelectedRound() {
        const rId = adminState.selectedRoundId;
        if (!rId) {
          adminState.scoreRows = [];
          return;
        }
        const existing = (adminState.league.results || [])
          .filter(r => r.roundId === rId)
          .sort((a, b) => (a.position || 999) - (b.position || 999));
        adminState.scoreRows = existing.map(r => ({
          position: Number(r.position || 1),
          driverNick: r.driverNick || '',
          teamOrClan: r.teamOrClan || '',
          primaryCar: r.primaryCar || '',
          points: Number(r.points || 0),
          bonusPoints: Number(r.bonusPoints || 0),
          status: r.status || 'FINISHED',
          notes: r.notes || ''
        }));
      }

      async function refreshAdminData() {
        if (adminState.loading) return;
        adminState.loading = true;
        const [lData, bData, rData] = await Promise.all([
          fetchLeagueData(),
          fetchInfamousBook('all'),
          fetchEventRosterList('league2027')
        ]);
        adminState.league = lData;
        adminState.books = bData;
        adminState.roster = (rData && Array.isArray(rData.entries)) ? rData.entries : [];
        if (!adminState.selectedRoundId && lData.rounds && lData.rounds.length) {
          adminState.selectedRoundId = lData.rounds[lData.rounds.length - 1].roundId;
        } else if (adminState.selectedRoundId && !(lData.rounds || []).some(r => r.roundId === adminState.selectedRoundId)) {
          adminState.selectedRoundId = (lData.rounds && lData.rounds[0]) ? lData.rounds[0].roundId : '';
        }
        syncScoreRowsForSelectedRound();
        adminState.loaded = true;
        adminState.loading = false;
        renderAdminView();
      }

      function renderAdminView() {
        if (!wsRoot || !document.body.contains(wsRoot)) return;
        const user = vaultState.user;

        if (!user) {
          wsRoot.innerHTML = `
            <section class="hud-card" style="margin-top:20px;">
              <div class="hud-card-header"><span class="hud-header-accent">AUTH GATE //</span> OWNER LOGIN REQUIRED</div>
              <div class="hud-card-body">
                <div class="vault-identity-box">
                  <div class="vault-nick-heading">AUTHENTICATE AS SITE OWNER (OAUTH)</div>
                  <p class="auth-modal-desc">Only the verified site owner authenticated via <strong>Google or GitHub OAuth</strong> can create race rounds, assign Khan locations &amp; participant totals, post League scores, and edit the Infamous Books.</p>
                  <div class="auth-provider-stack">
                    <button type="button" id="admGoogleBtn" class="auth-provider-btn google-drive-btn">SIGN IN WITH GOOGLE (OWNER)</button>
                    <button type="button" id="admGithubBtn" class="auth-provider-btn">SIGN IN WITH GITHUB (OWNER)</button>
                  </div>
                </div>
              </div>
            </section>
          `;
          bindGateActions();
          return;
        }

        if (!isOwnerAdmin(user)) {
          wsRoot.innerHTML = `
            <section class="hud-card" style="margin-top:20px;">
              <div class="hud-card-header"><span class="hud-header-accent">RESTRICTED //</span> ACCESS DENIED</div>
              <div class="hud-card-body">
                <div class="status-banner show error">
                  Signed in as <strong>${escapeHtml(user.email)}</strong> (${escapeHtml(getDisplayNick(user))}). Admin Race Control is strictly locked to the verified owner OAuth account.
                </div>
                <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
                  <button type="button" id="admLogoutBtn" class="submit-btn">SIGN OUT &amp; SWITCH ACCOUNT &gt;&gt;&gt;</button>
                  <a class="nav-pill" href="${linkBase}standings/">BACK TO LEAGUE STANDINGS</a>
                </div>
              </div>
            </section>
          `;
          bindGateActions();
          return;
        }

        if (!adminState.loaded) {
          wsRoot.innerHTML = '<div class="roster-empty" style="margin:24px 0;">Loading Race Control &amp; Google Sheets Vault data...</div>';
          refreshAdminData();
          return;
        }

        const lData = adminState.league;
        const rounds = lData.rounds || [];
        const selectedRound = rounds.find(r => r.roundId === adminState.selectedRoundId) || null;
        const khanPresets = (cfg.LEAGUE_PRESETS && cfg.LEAGUE_PRESETS.KHAN_LOCATIONS) || [];
        const pointSystems = (cfg.LEAGUE_PRESETS && cfg.LEAGUE_PRESETS.POINTS_SYSTEMS) || [];
        const carsDatalist = (cfg.CARS || []).map(c => `<option value="${escapeHtml(c)}">`).join('');

        const backendWarning = (lData.legacyBackend || adminState.books.legacyBackend)
          ? `<div class="status-banner show error" style="margin-top:16px;">
               <strong>Apps Script v3 Update Required:</strong> Your deployed Google Apps Script Web App returned the previous v2 schema. Open your Apps Script project, paste the updated <code>apps-script/Code.gs</code>, and deploy a <strong>New version</strong> so League Rounds, Scores, and Infamous Books save to Google Sheets.
             </div>`
          : '';

        wsRoot.innerHTML = `
          <datalist id="adminCarsList">${carsDatalist}</datalist>
          <section class="stats-strip" style="margin-top:18px;">
            <div class="stat-pill"><span class="stat-label">ADMIN OWNER</span><span class="stat-val" style="color:#39ff14;font-size:0.95rem;">${escapeHtml(user.email)}</span></div>
            <div class="stat-pill"><span class="stat-label">LEAGUE ROUNDS</span><span class="stat-val">${rounds.length}</span></div>
            <div class="stat-pill"><span class="stat-label">RANKED DRIVERS</span><span class="stat-val">${(lData.standings || []).length}</span></div>
            <div class="stat-pill"><span class="stat-label">REGISTERED PILOTS</span><span class="stat-val">${adminState.roster.length}</span></div>
          </section>

          ${backendWarning}

          <div class="admin-tabs" role="tablist">
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'rounds' ? 'active' : ''}" data-adm-tab="rounds">01 // RODADAS &amp; KHAN</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'scores' ? 'active' : ''}" data-adm-tab="scores">02 // LANÇAR PONTUAÇÕES</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'books' ? 'active' : ''}" data-adm-tab="books">03 // INFAMOUS BOOKS CMS</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'parallax' ? 'active' : ''}" data-adm-tab="parallax">04 // PARALLAX RIG (WEB / MOBILE)</button>
            <button type="button" class="admin-tab-btn ${adminState.activeTab === 'magazines' ? 'active' : ''}" data-adm-tab="magazines">05 // MAGAZINES STUDIO CMS</button>
            <a class="admin-action-btn" style="margin-left:auto;" href="${linkBase}standings/">VER TABELA PÚBLICA &gt;&gt;&gt;</a>
          </div>

          <div id="adminStatusBanner" class="status-banner"></div>

          ${adminState.activeTab === 'rounds' ? renderAdminRoundsTab(rounds, khanPresets) : ''}
          ${adminState.activeTab === 'scores' ? renderAdminScoresTab(rounds, selectedRound, pointSystems) : ''}
          ${adminState.activeTab === 'books' ? renderAdminBooksTab() : ''}
          ${adminState.activeTab === 'parallax' ? '<section class="hud-card"><div class="hud-card-body"><div id="adminParallaxStudioRoot"></div></div></section>' : ''}
          ${adminState.activeTab === 'magazines' ? '<section class="hud-card"><div class="hud-card-body"><div id="adminMagazinesStudioRoot"></div></div></section>' : ''}
        `;

        wireAdminTabEvents(rounds, selectedRound, pointSystems);
      }

      function setAdminStatus(type, msg) {
        const el = document.getElementById('adminStatusBanner');
        if (!el) return;
        el.className = 'status-banner show ' + type;
        el.textContent = msg;
      }

      function renderAdminRoundsTab(rounds, khanPresets) {
        const nextNum = rounds.length ? (Math.max(...rounds.map(r => Number(r.roundNum || 0))) + 1) : 1;
        const leagueSeason = Number((adminState.league && adminState.league.leagueSeason) || 1);
        return `
          <section class="hud-card" style="margin-bottom:16px;">
            <div class="hud-card-header"><span class="hud-header-accent">SEASONS //</span> KHANDESTINE MANUAL SEASON CONTROL</div>
            <div class="hud-card-body" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
              <div style="font-size:0.86rem;color:#c9cedb;">
                <strong>GOAT CUP (Bayview &amp; Rockport):</strong> Monthly auto-season (Season 1 = Dec 2026).<br>
                <strong>Khandestine League:</strong> Manual annual season control (currently <strong>Season ${leagueSeason}</strong>).
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <label class="admin-label" for="admLeagueSeasonInput" style="margin:0;">KHAN SEASON #</label>
                <input class="admin-input" id="admLeagueSeasonInput" type="number" min="1" max="999" value="${leagueSeason}" style="width:90px;">
                <button type="button" id="admSaveSeasonBtn" class="submit-btn" style="padding:8px 14px;font-size:0.75rem;">SAVE SEASON</button>
              </div>
            </div>
          </section>
          <div class="admin-grid-2">
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">ROUND //</span> CREATE OR EDIT RACE ROUND</div>
              <div class="hud-card-body">
                <form id="admRoundForm" class="admin-form-stack">
                  <input type="hidden" id="admRoundId" value="">
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRoundNum">RODADA (#)</label>
                      <input class="admin-input" id="admRoundNum" type="number" min="1" max="99" value="${nextNum}" required>
                    </div>
                    <div>
                      <label class="admin-label" for="admTotalParticipants">TOTAL DE PARTICIPANTES</label>
                      <input class="admin-input" id="admTotalParticipants" type="number" min="0" max="999" value="${adminState.roster.length || 0}" required>
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admRoundTitle">TÍTULO DA CORRIDA</label>
                    <input class="admin-input" id="admRoundTitle" type="text" maxlength="120" placeholder="Ex: ROUND 1 // BAYVIEW MIDNIGHT GP">
                  </div>
                  <div>
                    <label class="admin-label" for="admKhanLocation">LOCALIZAÇÃO DA CORRIDA (KHAN) *</label>
                    <input class="admin-input" id="admKhanLocation" type="text" maxlength="100" placeholder="Select preset below or type custom Khan..." required>
                    <div class="admin-chip-strip">
                      ${khanPresets.map(loc => `<button type="button" class="admin-chip-btn" data-pick-khan="${escapeHtml(loc)}">${escapeHtml(loc)}</button>`).join('')}
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRaceDate">DATA / HORÁRIO (UTC)</label>
                      <input class="admin-input" id="admRaceDate" type="text" maxlength="40" placeholder="2027-01-15 21:00 UTC">
                    </div>
                    <div>
                      <label class="admin-label" for="admRoundStatus">STATUS</label>
                      <select class="admin-select" id="admRoundStatus">
                        <option value="SCHEDULED">SCHEDULED</option>
                        <option value="LIVE">LIVE</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admRoundSeason">TEMPORADA</label>
                      <input class="admin-input" id="admRoundSeason" type="text" maxlength="40" value="SEASON 2027">
                    </div>
                    <div>
                      <label class="admin-label" for="admRoundFormat">FORMATO</label>
                      <input class="admin-input" id="admRoundFormat" type="text" maxlength="60" value="POINTS // KHAN">
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admRoundNotes">REGRAS / OBSERVAÇÕES</label>
                    <textarea class="admin-textarea" id="admRoundNotes" placeholder="Circuit constraints, bonus lap rules, heat count..."></textarea>
                  </div>
                  <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="submit" id="admSaveRoundBtn" class="submit-btn" style="flex:1;">SALVAR RODADA &gt;&gt;&gt;</button>
                    <button type="button" id="admResetRoundBtn" class="admin-btn-sm">LIMPAR FORM</button>
                  </div>
                </form>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">CALENDAR //</span> CONFIGURED LEAGUE ROUNDS (${rounds.length})</div>
              <div class="hud-card-body">
                ${!rounds.length ? '<div class="roster-empty">No rounds created yet. Use the form on the left to add Round 1 and set the Khan location.</div>' : `
                  <div class="admin-score-table-wrap">
                    <table class="admin-score-table">
                      <thead>
                        <tr><th>#</th><th>TITLE / LOCATION (KHAN)</th><th>PARTICIPANTS</th><th>STATUS</th><th>ACTIONS</th></tr>
                      </thead>
                      <tbody>
                        ${rounds.map(r => `
                          <tr>
                            <td><strong>R${Number(r.roundNum)}</strong></td>
                            <td>
                              <strong>${escapeHtml(r.title)}</strong><br>
                              <small style="color:#9ba3b4;">Khan: ${escapeHtml(r.khanLocation)} • ${escapeHtml(r.raceDate || 'TBA')}</small>
                            </td>
                            <td>${Number(r.totalParticipants || 0)}</td>
                            <td><span class="round-status-pill ${escapeHtml(r.status)}">${escapeHtml(r.status)}</span></td>
                            <td>
                              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="admin-btn-sm green" data-score-round="${escapeHtml(r.roundId)}">LANÇAR PONTOS</button>
                                <button type="button" class="admin-btn-sm" data-edit-round="${escapeHtml(r.roundId)}">EDITAR</button>
                                <button type="button" class="admin-btn-sm danger" data-del-round="${escapeHtml(r.roundId)}">EXCLUIR</button>
                              </div>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                `}
              </div>
            </section>
          </div>
        `;
      }

      function renderAdminScoresTab(rounds, selectedRound, pointSystems) {
        if (!rounds.length) {
          return `<section class="hud-card"><div class="hud-card-body"><div class="roster-empty">Create at least one Race Round in Tab 01 first before entering scores.</div></div></section>`;
        }
        const gridRows = adminState.scoreRows || [];
        return `
          <section class="hud-card">
            <div class="hud-card-header"><span class="hud-header-accent">SCOREBOARD //</span> LANÇAR PONTUAÇÕES POR RODADA</div>
            <div class="hud-card-body">
              <div class="admin-field-row" style="align-items:end;margin-bottom:14px;">
                <div>
                  <label class="admin-label" for="admSelectRound">SELECIONE A RODADA</label>
                  <select class="admin-select" id="admSelectRound">
                    ${rounds.map(r => `<option value="${escapeHtml(r.roundId)}" ${r.roundId === adminState.selectedRoundId ? 'selected' : ''}>R${Number(r.roundNum)} — ${escapeHtml(r.title)} (${escapeHtml(r.khanLocation)})</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="admin-label" for="admScoreParticipants">TOTAL DE PARTICIPANTES NA RODADA</label>
                  <input class="admin-input" id="admScoreParticipants" type="number" min="0" max="999" value="${selectedRound ? Number(selectedRound.totalParticipants || 0) : gridRows.length}">
                </div>
              </div>

              ${selectedRound ? `
                <div class="round-meta-grid" style="margin-bottom:14px;grid-template-columns:repeat(3,minmax(0,1fr));">
                  <div class="round-meta-box"><span class="round-meta-label">KHAN LOCATION</span><strong>${escapeHtml(selectedRound.khanLocation)}</strong></div>
                  <div class="round-meta-box"><span class="round-meta-label">DATE / UTC</span><strong>${escapeHtml(selectedRound.raceDate || 'TBA')}</strong></div>
                  <div class="round-meta-box"><span class="round-meta-label">ROUND STATUS</span><strong>${escapeHtml(selectedRound.status)}</strong></div>
                </div>
              ` : ''}

              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
                <button type="button" id="admAddScoreRow" class="admin-btn-sm primary">+ ADICIONAR PILOTO</button>
                <button type="button" id="admImportRoster" class="admin-btn-sm green">IMPORTAR TODOS INSCRITOS (${adminState.roster.length})</button>
                <button type="button" id="admSortGridPos" class="admin-btn-sm">ORDENAR POR POSIÇÃO</button>
                <button type="button" id="admSyncGridParticipants" class="admin-btn-sm">DEFINIR PARTICIPANTES = ${gridRows.length}</button>
                <select id="admPointsPresetSel" class="admin-select" style="width:auto;padding:6px 10px;font-size:0.75rem;">
                  ${pointSystems.map(ps => `<option value="${escapeHtml(ps.id)}">${escapeHtml(ps.label)}</option>`).join('')}
                </select>
                <button type="button" id="admApplyPointsPreset" class="admin-btn-sm">AUTO-PREENCHER PONTOS POR POSIÇÃO</button>
              </div>

              ${adminState.roster.length ? `
                <div style="margin-bottom:14px;">
                  <span class="admin-label">PILOTOS INSCRITOS NA KHANDESTINE LEAGUE (CLIQUE PARA ADICIONAR AO GRID):</span>
                  <div class="admin-chip-strip">
                    ${adminState.roster.map((drv, idx) => `<button type="button" class="admin-chip-btn" data-add-roster="${idx}">+ ${escapeHtml(drv.nickname)} (${escapeHtml(drv.primaryCar || '-')})</button>`).join('')}
                  </div>
                </div>
              ` : ''}

              <div class="admin-score-table-wrap">
                <table class="admin-score-table">
                  <thead>
                    <tr>
                      <th style="width:62px;">POS</th>
                      <th>PILOTO</th>
                      <th>CLÃ / TAG</th>
                      <th>CARRO</th>
                      <th style="width:82px;">PONTOS</th>
                      <th style="width:82px;">BÔNUS</th>
                      <th style="width:74px;">TOTAL</th>
                      <th style="width:112px;">STATUS</th>
                      <th>NOTAS</th>
                      <th style="width:52px;">REM</th>
                    </tr>
                  </thead>
                  <tbody id="admScoreTableBody">
                    ${!gridRows.length ? '<tr><td colspan="10" class="roster-empty">Grid vazio. Clique em "+ ADICIONAR PILOTO" ou importe os pilotos inscritos acima.</td></tr>' : gridRows.map((row, idx) => `
                      <tr data-row-idx="${idx}">
                        <td><input class="admin-mini-input" data-field="position" type="number" min="1" max="999" value="${Number(row.position || (idx + 1))}"></td>
                        <td><input class="admin-mini-input" data-field="driverNick" type="text" maxlength="60" value="${escapeHtml(row.driverNick)}"></td>
                        <td><input class="admin-mini-input" data-field="teamOrClan" type="text" maxlength="60" value="${escapeHtml(row.teamOrClan)}"></td>
                        <td><input class="admin-mini-input" data-field="primaryCar" list="adminCarsList" type="text" maxlength="60" value="${escapeHtml(row.primaryCar)}"></td>
                        <td><input class="admin-mini-input" data-field="points" type="number" step="0.5" value="${Number(row.points || 0)}"></td>
                        <td><input class="admin-mini-input" data-field="bonusPoints" type="number" step="0.5" value="${Number(row.bonusPoints || 0)}"></td>
                        <td><strong class="adm-row-total" style="color:#39ff14;">${Number(row.points || 0) + Number(row.bonusPoints || 0)}</strong></td>
                        <td>
                          <select class="admin-mini-input" data-field="status">
                            <option value="FINISHED" ${row.status === 'FINISHED' ? 'selected' : ''}>FINISHED</option>
                            <option value="DNF" ${row.status === 'DNF' ? 'selected' : ''}>DNF</option>
                            <option value="DQ" ${row.status === 'DQ' ? 'selected' : ''}>DQ</option>
                            <option value="DNS" ${row.status === 'DNS' ? 'selected' : ''}>DNS</option>
                          </select>
                        </td>
                        <td><input class="admin-mini-input" data-field="notes" type="text" maxlength="200" value="${escapeHtml(row.notes)}" placeholder="Fastest lap..."></td>
                        <td><button type="button" class="admin-btn-sm danger" data-remove-row="${idx}">✕</button></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:10px;">
                <button type="button" id="admSaveScoresBtn" class="submit-btn">SALVAR PONTUAÇÕES NA PLANILHA &amp; ATUALIZAR TABELA &gt;&gt;&gt;</button>
              </div>
            </div>
          </section>

          <section class="hud-card" style="margin-top:20px;">
            <div class="hud-card-header"><span class="hud-header-accent">LIVE STANDINGS //</span> CLASSIFICAÇÃO GERAL ATUAL (${(adminState.league.standings || []).length} PILOTOS)</div>
            <div class="hud-card-body">
              <div class="roster-table-wrap">
                <table class="roster-table">
                  <thead><tr><th>#</th><th>PILOTO</th><th>CLÃ</th><th>CORRIDAS</th><th>VITÓRIAS / PÓDIOS</th><th>TOTAL PTS</th></tr></thead>
                  <tbody>
                    ${!(adminState.league.standings || []).length ? '<tr><td colspan="6" class="roster-empty">No standings saved yet.</td></tr>' : (adminState.league.standings || []).map(s => `
                      <tr>
                        <td>#${Number(s.rank)}</td>
                        <td><strong>${escapeHtml(s.driverNick)}</strong></td>
                        <td>${escapeHtml(s.teamOrClan || '-')}</td>
                        <td>${Number(s.roundsRaced || 0)}</td>
                        <td>${Number(s.wins || 0)}W / ${Number(s.podiums || 0)}P</td>
                        <td><strong style="color:#39ff14;">${Number(s.totalPoints || 0)}</strong></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        `;
      }

      function renderAdminBooksTab() {
        const bookKey = adminState.selectedBookKey;
        const entries = (adminState.books.entries || []).filter(e => e.bookKey === bookKey);
        const nextCh = entries.length ? (Math.max(...entries.map(e => Number(e.chapterNum || 0))) + 1) : 1;
        return `
          <div class="admin-grid-2">
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">INFAMOUS BOOK //</span> ADD OR EDIT CHAPTER</div>
              <div class="hud-card-body">
                <form id="admBookForm" class="admin-form-stack">
                  <input type="hidden" id="admBookEntryId" value="">
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookSelect">LIVRO</label>
                      <select class="admin-select" id="admBookSelect">
                        <option value="bayview" ${bookKey === 'bayview' ? 'selected' : ''}>THE INFAMOUS BOOK OF BAYVIEW</option>
                        <option value="rockport" ${bookKey === 'rockport' ? 'selected' : ''}>THE INFAMOUS BOOK OF ROCKPORT</option>
                      </select>
                    </div>
                    <div>
                      <label class="admin-label" for="admBookChapterNum">CAPÍTULO (#)</label>
                      <input class="admin-input" id="admBookChapterNum" type="number" min="1" max="999" value="${nextCh}" required>
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admBookTitle">TÍTULO DO CAPÍTULO *</label>
                    <input class="admin-input" id="admBookTitle" type="text" maxlength="140" required placeholder="Ex: IV. UNDISPUTED BRIDGE KING">
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookDriver">PILOTO / PROTAGONISTA</label>
                      <input class="admin-input" id="admBookDriver" type="text" maxlength="60" placeholder="Driver nickname">
                    </div>
                    <div>
                      <label class="admin-label" for="admBookVehicle">VEÍCULO / CHASSI</label>
                      <input class="admin-input" id="admBookVehicle" list="adminCarsList" type="text" maxlength="80" placeholder="Mitsubishi Lancer Evo VIII">
                    </div>
                  </div>
                  <div class="admin-field-row">
                    <div>
                      <label class="admin-label" for="admBookRecord">RECORDE / BOUNTY</label>
                      <input class="admin-input" id="admBookRecord" type="text" maxlength="100" placeholder="250,000 COIN // 8-0 STREAK">
                    </div>
                    <div>
                      <label class="admin-label" for="admBookSeason">TEMPORADA / TAG</label>
                      <input class="admin-input" id="admBookSeason" type="text" maxlength="40" value="SEASON 2027">
                    </div>
                  </div>
                  <div>
                    <label class="admin-label" for="admBookStory">HISTÓRIA / CRÔNICA *</label>
                    <textarea class="admin-textarea" id="admBookStory" required placeholder="Write the official street chronicle or race lore..."></textarea>
                  </div>
                  <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="submit" id="admSaveBookBtn" class="submit-btn" style="flex:1;">SALVAR NO LIVRO &gt;&gt;&gt;</button>
                    <button type="button" id="admResetBookBtn" class="admin-btn-sm">LIMPAR</button>
                  </div>
                </form>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">LOGBOOK //</span> LIVE SHEET CHAPTERS (${entries.length})</div>
              <div class="hud-card-body">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
                  <a class="nav-pill" href="${linkBase}infamous-${bookKey}/">ABRIR PÁGINA DO LIVRO &gt;&gt;&gt;</a>
                  <button type="button" id="admSeedBookBtn" class="admin-btn-sm green">IMPORTAR CAPÍTULOS INICIAIS DO CODEX</button>
                </div>
                ${!entries.length ? '<div class="roster-empty">No live entries saved in Sheets yet for this book. Default Codex chapters remain visible publicly until you add or import custom entries here.</div>' : `
                  <div style="display:flex;flex-direction:column;gap:10px;">
                    ${entries.map(en => `
                      <article class="book-chapter-card is-live-entry" style="padding:14px;">
                        <div class="book-chapter-top">
                          <span class="book-chapter-num">CH. ${Number(en.chapterNum || 1)}</span>
                          <div style="display:flex;gap:6px;">
                            <button type="button" class="admin-btn-sm" data-edit-book="${escapeHtml(en.entryId)}">EDITAR</button>
                            <button type="button" class="admin-btn-sm danger" data-del-book="${escapeHtml(en.entryId)}">EXCLUIR</button>
                          </div>
                        </div>
                        <h3 class="book-chapter-title" style="font-size:0.94rem;">${escapeHtml(en.title)}</h3>
                        <div class="book-meta-pills">
                          ${en.driverNick ? `<span class="book-meta-pill">${escapeHtml(en.driverNick)}</span>` : ''}
                          ${en.recordStat ? `<span class="book-meta-pill record">${escapeHtml(en.recordStat)}</span>` : ''}
                        </div>
                        <p class="book-chapter-story" style="font-size:0.82rem;">${escapeHtml(en.story)}</p>
                      </article>
                    `).join('')}
                  </div>
                `}
              </div>
            </section>
          </div>
        `;
      }

      function wireAdminTabEvents(rounds, selectedRound, pointSystems) {
        wsRoot.querySelectorAll('[data-adm-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            adminState.activeTab = btn.dataset.admTab;
            renderAdminView();
          });
        });

        if (adminState.activeTab === 'rounds') {
          const saveSeasonBtn = document.getElementById('admSaveSeasonBtn');
          if (saveSeasonBtn) {
            saveSeasonBtn.addEventListener('click', async () => {
              const sVal = Math.max(1, Math.floor(Number((document.getElementById('admLeagueSeasonInput') || {}).value || 1)));
              saveSeasonBtn.disabled = true;
              saveSeasonBtn.textContent = 'SAVING...';
              try {
                const res = await apiPostAction({
                  action: 'saveEventSeason',
                  sessionToken: vaultState.sessionToken,
                  event: 'league2027',
                  season: sVal
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to update Khandestine season.');
                  return;
                }
                adminState.league.leagueSeason = res.leagueSeason || sVal;
                setAdminStatus('success', 'Khandestine League active season updated to Season ' + adminState.league.leagueSeason + '.');
                renderAdminView();
              } catch (err) {
                setAdminStatus('error', 'Network error updating Khandestine season.');
              } finally {
                if (document.body.contains(saveSeasonBtn)) {
                  saveSeasonBtn.disabled = false;
                  saveSeasonBtn.textContent = 'SAVE SEASON';
                }
              }
            });
          }

          wsRoot.querySelectorAll('[data-pick-khan]').forEach(btn => {
            btn.addEventListener('click', () => {
              const kEl = document.getElementById('admKhanLocation');
              if (kEl) kEl.value = btn.dataset.pickKhan;
            });
          });

          const resetBtn = document.getElementById('admResetRoundBtn');
          if (resetBtn) resetBtn.addEventListener('click', () => renderAdminView());

          const rForm = document.getElementById('admRoundForm');
          if (rForm) {
            rForm.addEventListener('submit', async e => {
              e.preventDefault();
              const btn = document.getElementById('admSaveRoundBtn');
              btn.disabled = true;
              btn.textContent = 'SAVING ROUND...';
              try {
                const res = await apiPostAction({
                  action: 'saveLeagueRound',
                  sessionToken: vaultState.sessionToken,
                  roundId: document.getElementById('admRoundId').value.trim(),
                  roundNum: Number(document.getElementById('admRoundNum').value || 1),
                  totalParticipants: Number(document.getElementById('admTotalParticipants').value || 0),
                  title: document.getElementById('admRoundTitle').value.trim(),
                  khanLocation: document.getElementById('admKhanLocation').value.trim(),
                  raceDate: document.getElementById('admRaceDate').value.trim(),
                  status: document.getElementById('admRoundStatus').value,
                  season: document.getElementById('admRoundSeason').value.trim(),
                  format: document.getElementById('admRoundFormat').value.trim(),
                  notes: document.getElementById('admRoundNotes').value.trim()
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save race round.');
                  return;
                }
                adminState.league = res;
                adminState.selectedRoundId = res.savedRoundId || adminState.selectedRoundId;
                syncScoreRowsForSelectedRound();
                renderAdminView();
                setAdminStatus('success', 'Race round saved cleanly to Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving race round.');
              } finally {
                if (document.body.contains(btn)) {
                  btn.disabled = false;
                  btn.textContent = 'SALVAR RODADA >>>';
                }
              }
            });
          }

          wsRoot.querySelectorAll('[data-edit-round]').forEach(btn => {
            btn.addEventListener('click', () => {
              const rnd = rounds.find(r => r.roundId === btn.dataset.editRound);
              if (!rnd) return;
              document.getElementById('admRoundId').value = rnd.roundId;
              document.getElementById('admRoundNum').value = rnd.roundNum;
              document.getElementById('admTotalParticipants').value = rnd.totalParticipants;
              document.getElementById('admRoundTitle').value = rnd.title;
              document.getElementById('admKhanLocation').value = rnd.khanLocation;
              document.getElementById('admRaceDate').value = rnd.raceDate;
              document.getElementById('admRoundStatus').value = rnd.status || 'SCHEDULED';
              document.getElementById('admRoundSeason').value = rnd.season || 'SEASON 2027';
              document.getElementById('admRoundFormat').value = rnd.format || 'POINTS // KHAN';
              document.getElementById('admRoundNotes').value = rnd.notes || '';
              document.getElementById('admSaveRoundBtn').textContent = 'ATUALIZAR RODADA R' + rnd.roundNum + ' >>>';
              window.scrollTo({ top: 320, behavior: 'smooth' });
            });
          });

          wsRoot.querySelectorAll('[data-score-round]').forEach(btn => {
            btn.addEventListener('click', () => {
              adminState.selectedRoundId = btn.dataset.scoreRound;
              syncScoreRowsForSelectedRound();
              adminState.activeTab = 'scores';
              renderAdminView();
            });
          });

          wsRoot.querySelectorAll('[data-del-round]').forEach(btn => {
            btn.addEventListener('click', async () => {
              if (!window.confirm('Excluir esta rodada e todas as pontuações lançadas nela?')) return;
              try {
                const res = await apiPostAction({
                  action: 'deleteLeagueRound',
                  sessionToken: vaultState.sessionToken,
                  roundId: btn.dataset.delRound
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to delete round.');
                  return;
                }
                adminState.league = res;
                if (adminState.selectedRoundId === btn.dataset.delRound) {
                  adminState.selectedRoundId = (res.rounds && res.rounds[0]) ? res.rounds[0].roundId : '';
                  syncScoreRowsForSelectedRound();
                }
                renderAdminView();
                setAdminStatus('success', 'Round deleted from Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error deleting round.');
              }
            });
          });
        }

        if (adminState.activeTab === 'scores' && rounds.length) {
          const selRound = document.getElementById('admSelectRound');
          if (selRound) {
            selRound.addEventListener('change', () => {
              adminState.selectedRoundId = selRound.value;
              syncScoreRowsForSelectedRound();
              renderAdminView();
            });
          }

          const tbody = document.getElementById('admScoreTableBody');
          if (tbody) {
            tbody.addEventListener('input', e => {
              const tr = e.target.closest('tr[data-row-idx]');
              if (!tr) return;
              const idx = Number(tr.dataset.rowIdx);
              const field = e.target.dataset.field;
              if (!field || !adminState.scoreRows[idx]) return;
              const val = e.target.value;
              adminState.scoreRows[idx][field] = (field === 'position' || field === 'points' || field === 'bonusPoints') ? Number(val || 0) : val;
              if (field === 'points' || field === 'bonusPoints') {
                const totalCell = tr.querySelector('.adm-row-total');
                if (totalCell) {
                  totalCell.textContent = String(Number(adminState.scoreRows[idx].points || 0) + Number(adminState.scoreRows[idx].bonusPoints || 0));
                }
              }
            });
            tbody.addEventListener('change', e => {
              const tr = e.target.closest('tr[data-row-idx]');
              if (!tr) return;
              const idx = Number(tr.dataset.rowIdx);
              const field = e.target.dataset.field;
              if (field === 'status' && adminState.scoreRows[idx]) {
                adminState.scoreRows[idx].status = e.target.value;
              }
            });
          }

          wsRoot.querySelectorAll('[data-remove-row]').forEach(btn => {
            btn.addEventListener('click', () => {
              const idx = Number(btn.dataset.removeRow);
              adminState.scoreRows.splice(idx, 1);
              renderAdminView();
            });
          });

          const addRowBtn = document.getElementById('admAddScoreRow');
          if (addRowBtn) {
            addRowBtn.addEventListener('click', () => {
              const nextPos = adminState.scoreRows.length + 1;
              adminState.scoreRows.push({
                position: nextPos,
                driverNick: '',
                teamOrClan: '',
                primaryCar: '',
                points: 0,
                bonusPoints: 0,
                status: 'FINISHED',
                notes: ''
              });
              renderAdminView();
            });
          }

          wsRoot.querySelectorAll('[data-add-roster]').forEach(btn => {
            btn.addEventListener('click', () => {
              const drv = adminState.roster[Number(btn.dataset.addRoster)];
              if (!drv) return;
              if (adminState.scoreRows.some(r => r.driverNick.trim().toLowerCase() === drv.nickname.trim().toLowerCase())) {
                setAdminStatus('info', drv.nickname + ' already on this grid.');
                return;
              }
              adminState.scoreRows.push({
                position: adminState.scoreRows.length + 1,
                driverNick: drv.nickname,
                teamOrClan: 'SOLO',
                primaryCar: drv.primaryCar || '',
                points: 0,
                bonusPoints: 0,
                status: 'FINISHED',
                notes: ''
              });
              renderAdminView();
            });
          });

          const importAllBtn = document.getElementById('admImportRoster');
          if (importAllBtn) {
            importAllBtn.addEventListener('click', () => {
              const existing = new Set(adminState.scoreRows.map(r => r.driverNick.trim().toLowerCase()));
              let added = 0;
              adminState.roster.forEach(drv => {
                if (!existing.has(drv.nickname.trim().toLowerCase())) {
                  adminState.scoreRows.push({
                    position: adminState.scoreRows.length + 1,
                    driverNick: drv.nickname,
                    teamOrClan: 'SOLO',
                    primaryCar: drv.primaryCar || '',
                    points: 0,
                    bonusPoints: 0,
                    status: 'FINISHED',
                    notes: ''
                  });
                  added++;
                }
              });
              renderAdminView();
              setAdminStatus('info', added ? (added + ' drivers imported onto grid.') : 'All registered drivers are already in the grid.');
            });
          }

          const sortBtn = document.getElementById('admSortGridPos');
          if (sortBtn) {
            sortBtn.addEventListener('click', () => {
              adminState.scoreRows.sort((a, b) => (Number(a.position) || 999) - (Number(b.position) || 999));
              renderAdminView();
            });
          }

          const syncCountBtn = document.getElementById('admSyncGridParticipants');
          if (syncCountBtn) {
            syncCountBtn.addEventListener('click', () => {
              const tpEl = document.getElementById('admScoreParticipants');
              if (tpEl) tpEl.value = String(adminState.scoreRows.length);
            });
          }

          const presetBtn = document.getElementById('admApplyPointsPreset');
          if (presetBtn) {
            presetBtn.addEventListener('click', () => {
              const sysId = document.getElementById('admPointsPresetSel').value;
              const sys = pointSystems.find(s => s.id === sysId) || pointSystems[0];
              if (!sys) return;
              adminState.scoreRows.forEach(r => {
                const pos = Number(r.position || 0);
                if (r.status === 'DNF' || r.status === 'DQ' || r.status === 'DNS') {
                  r.points = 0;
                } else if (pos >= 1 && pos <= sys.table.length) {
                  r.points = sys.table[pos - 1];
                } else {
                  r.points = 0;
                }
              });
              renderAdminView();
              setAdminStatus('info', 'Applied "' + sys.label + '" points based on current positions.');
            });
          }

          const saveScoresBtn = document.getElementById('admSaveScoresBtn');
          if (saveScoresBtn) {
            saveScoresBtn.addEventListener('click', async () => {
              const validRows = adminState.scoreRows.filter(r => String(r.driverNick || '').trim().length > 0);
              const totalParticipantsVal = Number(document.getElementById('admScoreParticipants').value || validRows.length);
              saveScoresBtn.disabled = true;
              saveScoresBtn.textContent = 'SAVING GRID & UPDATING STANDINGS...';
              try {
                const res = await apiPostAction({
                  action: 'saveLeagueRoundResults',
                  sessionToken: vaultState.sessionToken,
                  roundId: adminState.selectedRoundId,
                  totalParticipants: totalParticipantsVal,
                  results: validRows
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save round scores.');
                  return;
                }
                adminState.league = res;
                syncScoreRowsForSelectedRound();
                renderAdminView();
                setAdminStatus('success', 'Saved ' + validRows.length + ' driver scores! Standings updated live.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving race scores.');
              } finally {
                if (document.body.contains(saveScoresBtn)) {
                  saveScoresBtn.disabled = false;
                  saveScoresBtn.textContent = 'SALVAR PONTUAÇÕES NA PLANILHA & ATUALIZAR TABELA >>>';
                }
              }
            });
          }
        }

        if (adminState.activeTab === 'books') {
          const bSel = document.getElementById('admBookSelect');
          if (bSel) {
            bSel.addEventListener('change', () => {
              adminState.selectedBookKey = bSel.value;
              renderAdminView();
            });
          }

          const resetBookBtn = document.getElementById('admResetBookBtn');
          if (resetBookBtn) resetBookBtn.addEventListener('click', () => renderAdminView());

          const bookForm = document.getElementById('admBookForm');
          if (bookForm) {
            bookForm.addEventListener('submit', async e => {
              e.preventDefault();
              const btn = document.getElementById('admSaveBookBtn');
              btn.disabled = true;
              btn.textContent = 'SAVING...';
              try {
                const res = await apiPostAction({
                  action: 'saveInfamousEntry',
                  sessionToken: vaultState.sessionToken,
                  returnAll: true,
                  entryId: document.getElementById('admBookEntryId').value.trim(),
                  bookKey: document.getElementById('admBookSelect').value,
                  chapterNum: Number(document.getElementById('admBookChapterNum').value || 1),
                  title: document.getElementById('admBookTitle').value.trim(),
                  driverNick: document.getElementById('admBookDriver').value.trim(),
                  vehicle: document.getElementById('admBookVehicle').value.trim(),
                  recordStat: document.getElementById('admBookRecord').value.trim(),
                  season: document.getElementById('admBookSeason').value.trim(),
                  story: document.getElementById('admBookStory').value.trim()
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to save chapter.');
                  return;
                }
                adminState.books = res;
                renderAdminView();
                setAdminStatus('success', 'Chapter saved to Infamous Books in Google Sheets.');
              } catch (err) {
                setAdminStatus('error', 'Network error saving book chapter.');
              } finally {
                if (document.body.contains(btn)) {
                  btn.disabled = false;
                  btn.textContent = 'SALVAR NO LIVRO >>>';
                }
              }
            });
          }

          const seedBtn = document.getElementById('admSeedBookBtn');
          if (seedBtn) {
            seedBtn.addEventListener('click', async () => {
              const book = cfg.INFAMOUS_BOOKS && cfg.INFAMOUS_BOOKS[adminState.selectedBookKey];
              if (!book || !Array.isArray(book.defaultChapters)) return;
              seedBtn.disabled = true;
              seedBtn.textContent = 'IMPORTING...';
              try {
                let latest = adminState.books;
                for (const ch of book.defaultChapters) {
                  const res = await apiPostAction({
                    action: 'saveInfamousEntry',
                    sessionToken: vaultState.sessionToken,
                    returnAll: true,
                    bookKey: adminState.selectedBookKey,
                    chapterNum: ch.chapterNum,
                    title: ch.title,
                    driverNick: ch.driverNick,
                    vehicle: ch.vehicle,
                    recordStat: ch.recordStat,
                    season: ch.season,
                    story: ch.story
                  });
                  if (res && res.ok) latest = res;
                  else if (res && !res.ok) {
                    setAdminStatus('error', res.error || 'Import failed.');
                    break;
                  }
                }
                adminState.books = latest;
                renderAdminView();
                setAdminStatus('success', 'Starter codex chapters imported to Google Sheets for custom editing.');
              } catch (err) {
                setAdminStatus('error', 'Network error importing chapters.');
              }
            });
          }

          wsRoot.querySelectorAll('[data-edit-book]').forEach(btn => {
            btn.addEventListener('click', () => {
              const en = (adminState.books.entries || []).find(e => e.entryId === btn.dataset.editBook);
              if (!en) return;
              document.getElementById('admBookEntryId').value = en.entryId;
              document.getElementById('admBookSelect').value = en.bookKey;
              document.getElementById('admBookChapterNum').value = en.chapterNum;
              document.getElementById('admBookTitle').value = en.title;
              document.getElementById('admBookDriver').value = en.driverNick;
              document.getElementById('admBookVehicle').value = en.vehicle;
              document.getElementById('admBookRecord').value = en.recordStat;
              document.getElementById('admBookSeason').value = en.season || 'SEASON 2027';
              document.getElementById('admBookStory').value = en.story;
              document.getElementById('admSaveBookBtn').textContent = 'ATUALIZAR CAPÍTULO >>>';
              window.scrollTo({ top: 320, behavior: 'smooth' });
            });
          });

          wsRoot.querySelectorAll('[data-del-book]').forEach(btn => {
            btn.addEventListener('click', async () => {
              if (!window.confirm('Excluir este capítulo do Infamous Book?')) return;
              try {
                const res = await apiPostAction({
                  action: 'deleteInfamousEntry',
                  sessionToken: vaultState.sessionToken,
                  entryId: btn.dataset.delBook,
                  returnAll: true
                });
                if (!res || !res.ok) {
                  setAdminStatus('error', (res && res.error) || 'Failed to delete chapter.');
                  return;
                }
                adminState.books = res;
                renderAdminView();
                setAdminStatus('success', 'Chapter removed from Infamous Books sheet.');
              } catch (err) {
                setAdminStatus('error', 'Network error deleting chapter.');
              }
            });
          });
        }

        if (adminState.activeTab === 'parallax') {
          const pxRoot = document.getElementById('adminParallaxStudioRoot');
          if (pxRoot && window.WotanParallaxStudio) {
            window.WotanParallaxStudio.mountAdminStudio(pxRoot, {
              onSaveRig: async (rigPayload, statusEl) => {
                try {
                  const res = await apiPostAction({
                    action: 'saveParallaxRig',
                    sessionToken: vaultState.sessionToken,
                    parallaxRig: rigPayload
                  });
                  if (!res || !res.ok) {
                    const errMsg = (res && res.error) || 'Erro ao salvar Rig no Google Sheets (atualize Code.gs).';
                    if (statusEl) statusEl.textContent = errMsg;
                    setAdminStatus('error', errMsg);
                    return false;
                  }
                  setAdminStatus('success', 'Parallax Rig Web & Mobile + Noir salvo no Google Sheets!');
                  return true;
                } catch (err) {
                  if (statusEl) statusEl.textContent = 'Erro de rede ao salvar Rig.';
                  setAdminStatus('error', 'Erro de rede ao salvar Rig.');
                  return false;
                }
              }
            });
          }
        }

        if (adminState.activeTab === 'magazines') {
          const magRoot = document.getElementById('adminMagazinesStudioRoot');
          if (magRoot) {
            const cssId = 'wotanMagazinesStudioCss';
            if (!document.getElementById(cssId)) {
              const lnk = document.createElement('link');
              lnk.id = cssId;
              lnk.rel = 'stylesheet';
              lnk.href = root + 'css/magazines_studio.css?v=20261207a';
              document.head.appendChild(lnk);
            }
            const mountMag = () => {
              if (window.WotanMagazinesStudio && typeof window.WotanMagazinesStudio.mountAdminStudio === 'function') {
                window.WotanMagazinesStudio.mountAdminStudio(magRoot, ctx);
                return true;
              }
              return false;
            };
            if (!mountMag()) {
              const s = document.createElement('script');
              s.src = root + 'js/magazines_studio.js?v=20261207a';
              s.onload = mountMag;
              document.head.appendChild(s);
            }
          }
        }
      }

      onAuthChange(() => {
        renderAdminView();
      });
      renderAdminView();
    }

    function renderProfilePage(appEl) {
      const root = getRootPrefix();
      const isHttp = window.location.protocol.startsWith('http');
      const linkBase = isHttp ? '/' : root;

      appEl.innerHTML = `
        <div class="page-shell">
          ${renderNav('profile', root)}
          <header class="hero-card">
            <div class="hero-bg-art" style="background-image:url('${root}assets/header_league2027.jpg')"></div>
            <div class="hero-inner">
              <div class="hero-logo-wrap">
                <img src="${root}assets/logo_league2027.jpg" alt="Wotan Pilot Profile">
              </div>
              <div class="hero-copy">
                <div class="hero-badge"><span class="dot"></span><span>PILOT PROFILE // AVATAR &amp; GARAGE</span></div>
                <h1 class="hero-title">PILOT <span class="accent">PROFILE</span></h1>
                <div class="hero-kicker">EDITAR PERFIL • CUSTOMIZAR AVATAR • BANDEIRA • CARROS NFSU2</div>
                <p class="hero-sub">Configure your driver nickname, Elo profile, 2D Parallax Avatar, country flag shirt, and garage cars.</p>
              </div>
            </div>
          </header>

          <div class="checkered-strip" aria-hidden="true"></div>

          <div class="admin-tabs" role="tablist" style="margin-top:16px;">
            <button type="button" class="admin-tab-btn" data-prof-tab="info">01 // PERFIL</button>
            <button type="button" class="admin-tab-btn" data-prof-tab="avatar">02 // AVATAR &amp; GARAGEM</button>
            <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span id="profAdminLinkWrap"></span>
              <a class="admin-action-btn" href="${linkBase}inventory/">VER LOJA FANTASMA &amp; INVENTÁRIO &gt;&gt;&gt;</a>
            </div>
          </div>

          <main id="profileTabBody" style="margin-top:14px;"></main>
          ${renderFooter(root)}
        </div>
      `;

      const tabBody = document.getElementById('profileTabBody');
      let activeProfTab = window.location.hash === '#avatar' ? 'avatar' : 'info';
      let lastProfEmail = (vaultState.user && vaultState.user.email) || '';
      let lastProfSig = JSON.stringify((vaultState.user && vaultState.user.avatarConfig) || null);
      let lastProfAuth = canEditOwnAvatar(vaultState.user);

      function saveUserAvatarAction(avatarCfg, statusEl) {
        const doSave = async () => {
          try {
            const res = await apiPostAction({
              action: 'saveUserAvatar',
              sessionToken: vaultState.sessionToken,
              avatarConfig: avatarCfg
            });
            if (res && res.authRequired) {
              openAuthModal(doSave, 'Faça login para salvar seu Avatar e Garagem no Pilot Vault.');
              return false;
            }
            if (!res || !res.ok) {
              if (statusEl) statusEl.textContent = (res && res.error) || 'Erro ao salvar avatar no banco.';
              return false;
            }
            if (res.user) {
              if (res.user.avatarConfig && window.WotanParallaxStudio) {
                window.WotanParallaxStudio.setUserAvatarConfig(res.user.avatarConfig);
              }
              saveStoredSession(vaultState.sessionToken, res.user);
            }
            return true;
          } catch (err) {
            if (statusEl) statusEl.textContent = 'Erro de rede ao salvar avatar.';
            return false;
          }
        };
        if (!requireAuthenticatedUser(doSave, 'Faça login ou registre-se para salvar seu Avatar e Garagem no banco de dados.')) {
          return Promise.resolve(false);
        }
        return doSave();
      }

      function renderProfileTabView() {
        if (!tabBody || !document.body.contains(tabBody)) return;
        document.querySelectorAll('[data-prof-tab]').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.profTab === activeProfTab);
        });

        const user = vaultState.user;

        if (activeProfTab === 'avatar') {
          const editable = canEditOwnAvatar(user);
          tabBody.innerHTML = `
            <section class="hud-card" id="avatar">
              <div class="hud-card-header"><span class="hud-header-accent">02 //</span> ${editable ? 'AVATAR &amp; GARAGE PARALLAX STUDIO' : 'AVATAR &amp; GARAGE PREVIEW (VIEW ONLY)'}</div>
              <div class="hud-card-body">
                <div id="profileAvatarGate"></div>
                <div id="profileAvatarStudioRoot"></div>
              </div>
            </section>
          `;
          const gateEl = document.getElementById('profileAvatarGate');
          if (!editable) {
            mountReadonlyLoginGate(
              gateEl,
              user && user.needsNickname
                ? 'Defina seu nickname de piloto antes de editar o seu Avatar.'
                : 'Apenas o corredor autenticado pode editar seu próprio avatar. Faça login abaixo para desbloquear o editor.'
            );
          }
          const rootEl = document.getElementById('profileAvatarStudioRoot');
          if (rootEl && window.WotanParallaxStudio) {
            const uCfg = (user && user.avatarConfig) || window.WotanParallaxStudio.getDefaultAvatarConfig();
            window.WotanParallaxStudio.mountUserStudio(rootEl, {
              mode: editable ? 'customizer' : 'view',
              isEditable: () => canEditOwnAvatar(vaultState.user),
              avatarConfig: uCfg,
              onSaveUser: editable ? saveUserAvatarAction : null
            });
          }
          return;
        }

        if (!user) {
          tabBody.innerHTML = `
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">01 //</span> LOGIN PARA EDITAR PERFIL</div>
              <div class="hud-card-body">
                <div class="vault-identity-box">
                  <div class="vault-nick-heading">GUEST ACCESS // UNVERIFIED DRIVER</div>
                  <p class="auth-modal-desc">Somente corredores autenticados podem editar perfil, nickname, bandeira e customizar seu Avatar. Entre com Email, Google ou GitHub.</p>
                  <div class="auth-provider-stack">
                    <button type="button" id="profEmailBtn" class="auth-provider-btn google-drive-btn">REGISTER / SIGN IN WITH ANY EMAIL</button>
                    <button type="button" id="profGoogleBtn" class="auth-provider-btn">LOGIN WITH GOOGLE DRIVE</button>
                    <button type="button" id="profGithubBtn" class="auth-provider-btn">LOGIN WITH GITHUB</button>
                  </div>
                </div>
              </div>
            </section>
          `;
          const emBtn = document.getElementById('profEmailBtn');
          const gBtn = document.getElementById('profGoogleBtn');
          const ghBtn = document.getElementById('profGithubBtn');
          if (emBtn) emBtn.addEventListener('click', () => openAuthModal(null, 'Sign in or register to edit your Pilot Profile.'));
          if (gBtn) gBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with Google Drive.'); startGoogleSignInFlow(); });
          if (ghBtn) ghBtn.addEventListener('click', () => { openAuthModal(null, 'Sign in with GitHub.'); startGitHubSignInFlow(); });
          return;
        }

        const pts = Number(user.eloPoints || 0);
        const elo = getEloMeta(pts);
        const pct = elo.rank === '#GOAT' ? 100 : Math.min(100, Math.round((pts / Math.max(1, elo.next)) * 100));
        const avCfg = user.avatarConfig || (window.WotanParallaxStudio ? window.WotanParallaxStudio.getDefaultAvatarConfig() : {});
        const invList = Array.isArray(user.inventory) ? user.inventory : [];

        tabBody.innerHTML = `
          <div class="vault-profile-grid">
            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">01 //</span> IDENTIDADE &amp; NICKNAME</div>
              <div class="hud-card-body">
                <div class="vault-nick-heading">
                  <span>${escapeHtml(getDisplayNick(user))}</span>
                  ${renderEloBadge(user.eloRank || elo.rank, pts)}
                  <span class="comment-provider-tag">${escapeHtml(user.provider || 'VAULT')}</span>
                </div>
                <div class="comment-time" style="margin:6px 0;">Conta: ${escapeHtml(user.email)}</div>
                <div class="elo-progress-wrap"><div class="elo-progress-fill" style="width:${pct}%"></div></div>
                <div class="comment-hint" style="margin:8px 0;">Elo: ${pts} pt (${elo.rank === '#GOAT' ? 'MAX TIER #GOAT' : ('Próximo nível: ' + elo.next + ' pt')}) • Itens no Vault: ${invList.length}</div>
                <form id="profNickForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                  <input id="profNickInput" class="pill-input" type="text" maxlength="30" value="${escapeHtml(user.nickname && user.nickname.indexOf('@') === -1 ? user.nickname : '')}" placeholder="Novo nickname (sem @)..." style="flex:1;min-width:180px;" required>
                  <button type="submit" id="profSaveNickBtn" class="submit-btn">ATUALIZAR NICKNAME &gt;&gt;&gt;</button>
                </form>
                <div id="profNickStatus" class="comment-feedback" style="margin-top:8px;"></div>
              </div>
            </section>

            <section class="hud-card">
              <div class="hud-card-header"><span class="hud-header-accent">AVATAR //</span> CONFIGURAÇÃO SALVA</div>
              <div class="hud-card-body">
                <div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;color:var(--silver);">
                  <div><strong>Sexo / Etnia / Cabelo:</strong> ${escapeHtml(avCfg.sex || 'male')} • ${escapeHtml(avCfg.ethnicity || 'caucasian')} • ${escapeHtml(avCfg.hair || 'short')}</div>
                  <div><strong>País na Blusa:</strong> ${escapeHtml(avCfg.countryName || 'Brazil')} (${avCfg.applyFlag !== false ? 'Bandeira Ativa' : 'Blusa Branca'})</div>
                  <div><strong>Carro 1:</strong> ${escapeHtml(avCfg.car1 || 'Nissan Skyline GT-R R34')} (${escapeHtml(avCfg.car1Tint || '#ffffff')})</div>
                  <div><strong>Carro 2:</strong> ${escapeHtml(avCfg.car2 || 'Honda Civic Si')} (${escapeHtml(avCfg.car2Tint || '#ffffff')})</div>
                </div>
                <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
                  <button type="button" id="profEditAvatarBtn" class="submit-btn">EDITAR AVATAR &amp; GARAGEM &gt;&gt;&gt;</button>
                  <a class="nav-pill" href="${linkBase}inventory/">ABRIR INVENTÁRIO</a>
                </div>
              </div>
            </section>
          </div>
        `;

        const nickForm = document.getElementById('profNickForm');
        const nickInput = document.getElementById('profNickInput');
        const nickStatus = document.getElementById('profNickStatus');
        const nickBtn = document.getElementById('profSaveNickBtn');
        if (nickForm) {
          nickForm.addEventListener('submit', async e => {
            e.preventDefault();
            const val = String(nickInput.value || '').trim();
            if (!val || val.indexOf('@') !== -1) {
              nickStatus.className = 'comment-feedback';
              nickStatus.textContent = 'Informe um nickname válido sem @.';
              return;
            }
            nickBtn.disabled = true;
            nickStatus.className = 'comment-feedback ok';
            nickStatus.textContent = 'Salvando nickname...';
            try {
              const res = await apiPostAction({
                action: 'setNickname',
                sessionToken: vaultState.sessionToken,
                nickname: val
              });
              if (!res || !res.ok) {
                nickStatus.className = 'comment-feedback';
                nickStatus.textContent = (res && res.error) || 'Erro ao atualizar nickname.';
                return;
              }
              if (res.user) saveStoredSession(vaultState.sessionToken, res.user);
              nickStatus.className = 'comment-feedback ok';
              nickStatus.textContent = 'Nickname atualizado!';
            } catch (err) {
              nickStatus.className = 'comment-feedback';
              nickStatus.textContent = 'Erro de rede.';
            } finally {
              nickBtn.disabled = false;
            }
          });
        }
        const goAvBtn = document.getElementById('profEditAvatarBtn');
        if (goAvBtn) {
          goAvBtn.addEventListener('click', () => {
            activeProfTab = 'avatar';
            window.location.hash = '#avatar';
            renderProfileTabView();
          });
        }
      }

      document.querySelectorAll('[data-prof-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeProfTab = btn.dataset.profTab;
          window.location.hash = activeProfTab === 'avatar' ? '#avatar' : '';
          renderProfileTabView();
        });
      });

      function updateProfileAdminShortcut() {
        const wrap = document.getElementById('profAdminLinkWrap');
        if (!wrap || !document.body.contains(wrap)) return;
        wrap.innerHTML = isOwnerAdmin(vaultState.user)
          ? `<a class="admin-action-btn" href="${linkBase}admin/">PAINEL ADMIN &gt;&gt;&gt;</a>`
          : '';
      }

      onAuthChange(user => {
        const em = (user && user.email) || '';
        const sig = JSON.stringify((user && user.avatarConfig) || null);
        const canEdit = canEditOwnAvatar(user);
        if (user && user.avatarConfig && window.WotanParallaxStudio) {
          window.WotanParallaxStudio.setUserAvatarConfig(user.avatarConfig);
        }
        updateProfileAdminShortcut();
        if (activeProfTab === 'info' || em !== lastProfEmail || sig !== lastProfSig || canEdit !== lastProfAuth) {
          lastProfEmail = em;
          lastProfSig = sig;
          lastProfAuth = canEdit;
          renderProfileTabView();
        }
      });

      renderHeaderAuthSlot();
      updateProfileAdminShortcut();
      renderProfileTabView();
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
            <section class="hud-card" id="avatar-studio" aria-label="Pilot Avatar and Garage Studio">
              <div class="hud-card-header"><span class="hud-header-accent">00 //</span> PILOT AVATAR &amp; GARAGE PARALLAX STUDIO</div>
              <div class="hud-card-body">
                <div id="invAvatarReadonlyGate"></div>
                <div id="inventoryAvatarStudioRoot"></div>
              </div>
            </section>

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

      const avStudioRoot = document.getElementById('inventoryAvatarStudioRoot');
      const avGateEl = document.getElementById('invAvatarReadonlyGate');
      if (avStudioRoot && window.WotanParallaxStudio) {
        let lastInvEmail = (vaultState.user && vaultState.user.email) || '';
        let lastInvSig = JSON.stringify((vaultState.user && vaultState.user.avatarConfig) || null);
        let lastInvAuth = canEditOwnAvatar(vaultState.user);
        const mountInvStudio = () => {
          const editable = canEditOwnAvatar(vaultState.user);
          if (avGateEl) {
            if (!editable) {
              mountReadonlyLoginGate(
                avGateEl,
                'Exibição externa em modo leitura. Somente o corredor autenticado pode editar e salvar seu Avatar e Garagem.'
              );
            } else {
              avGateEl.innerHTML = '';
            }
          }
          const uCfg = (vaultState.user && vaultState.user.avatarConfig) || window.WotanParallaxStudio.getDefaultAvatarConfig();
          window.WotanParallaxStudio.mountUserStudio(avStudioRoot, {
            mode: editable ? 'customizer' : 'view',
            isEditable: () => canEditOwnAvatar(vaultState.user),
            avatarConfig: uCfg,
            onSaveUser: editable ? async (avatarCfg, statusEl) => {
              const doSave = async () => {
                try {
                  const res = await apiPostAction({
                    action: 'saveUserAvatar',
                    sessionToken: vaultState.sessionToken,
                    avatarConfig: avatarCfg
                  });
                  if (res && res.authRequired) {
                    openAuthModal(doSave, 'Faça login para salvar seu Avatar e Garagem no Pilot Vault.');
                    return false;
                  }
                  if (!res || !res.ok) {
                    if (statusEl) statusEl.textContent = (res && res.error) || 'Erro ao salvar avatar no banco.';
                    return false;
                  }
                  if (res.user) {
                    if (res.user.avatarConfig) window.WotanParallaxStudio.setUserAvatarConfig(res.user.avatarConfig);
                    saveStoredSession(vaultState.sessionToken, res.user);
                  }
                  return true;
                } catch (err) {
                  if (statusEl) statusEl.textContent = 'Erro de rede ao salvar avatar.';
                  return false;
                }
              };
              if (!requireAuthenticatedUser(doSave, 'Faça login ou registre-se para salvar seu Avatar e Garagem no banco de dados.')) {
                return false;
              }
              return doSave();
            } : null
          });
        };
        mountInvStudio();
        onAuthChange(user => {
          const em = (user && user.email) || '';
          const sig = JSON.stringify((user && user.avatarConfig) || null);
          const canEdit = canEditOwnAvatar(user);
          if (user && user.avatarConfig) {
            window.WotanParallaxStudio.setUserAvatarConfig(user.avatarConfig);
          }
          if (em !== lastInvEmail || sig !== lastInvSig || canEdit !== lastInvAuth) {
            lastInvEmail = em;
            lastInvSig = sig;
            lastInvAuth = canEdit;
            mountInvStudio();
          }
        });
      }
    }

    function renderRegAuthSlide(containerEl, opts = {}) {
      if (!containerEl) return;
      const entry = opts.pendingEntry || {};
      let authMode = 'register';
      let busy = false;

      containerEl.innerHTML = `
        <div class="reg-s2-shell">
          <div class="reg-s2-top">
            <div class="reg-s2-summary">
              <span class="reg-s2-badge">STEP 2</span>
              <span class="reg-s2-meta">${escapeHtml(entry.nickname || '')} &bull; ${escapeHtml(entry.primaryCar || '')} / ${escapeHtml(entry.backupCar || '')} &bull; ${escapeHtml(entry.bestUtc || '')}</span>
            </div>
            <button type="button" id="regBackSlide1Btn" class="reg-back-btn">&larr; BACK</button>
          </div>

          <div class="reg-s2-intro">
            <div class="reg-s2-title">FINISH REGISTRATION</div>
            <p class="reg-s2-desc">Choose how to save your account (Email, Gmail, or GitHub):</p>
          </div>

          <div class="reg-s2-email-box">
            <div class="reg-s2-method-head">
              <span class="reg-s2-method-label">1. EMAIL &amp; PASSWORD</span>
              <div class="reg-s2-mode-tabs">
                <button type="button" id="regS2TabRegister" class="reg-s2-tab active">CREATE ACCOUNT</button>
                <button type="button" id="regS2TabLogin" class="reg-s2-tab">SIGN IN</button>
              </div>
            </div>
            <form id="regS2EmailForm" class="reg-s2-email-form" novalidate>
              <input id="regS2NickInput" class="pill-input" type="text" maxlength="40" placeholder="@nickname" value="${escapeHtml(entry.nickname || '')}" required>
              <input id="regS2EmailInput" class="pill-input" type="email" maxlength="100" placeholder="you@example.com" required>
              <input id="regS2PassInput" class="pill-input" type="password" minlength="6" maxlength="80" placeholder="Password (min 6 characters)" required>
              <button type="submit" id="regS2EmailBtn" class="submit-btn reg-submit-inside">CREATE ACCOUNT &amp; FINISH &gt;&gt;&gt;</button>
            </form>
          </div>

          <div class="reg-s2-divider"><span>OR CONTINUE WITH</span></div>

          <div class="reg-s2-oauth-grid">
            <button type="button" id="regS2GoogleBtn" class="auth-provider-btn google-drive-btn">CONTINUE WITH GMAIL / GOOGLE</button>
            <button type="button" id="regS2GithubBtn" class="auth-provider-btn">CONTINUE WITH GITHUB</button>
          </div>

          <div id="regSlide2Status" class="reg-inline-status" role="status" aria-live="polite"></div>

          <div class="reg-s2-guest-row">
            <button type="button" id="regS2GuestBtn" class="reg-s2-guest-btn">CONTINUE WITHOUT AN ACCOUNT</button>
          </div>
        </div>
      `;

      const statusEl = document.getElementById('regSlide2Status');
      const backBtn = document.getElementById('regBackSlide1Btn');
      const tabReg = document.getElementById('regS2TabRegister');
      const tabLogin = document.getElementById('regS2TabLogin');
      const emailForm = document.getElementById('regS2EmailForm');
      const nickInput = document.getElementById('regS2NickInput');
      const emailInput = document.getElementById('regS2EmailInput');
      const passInput = document.getElementById('regS2PassInput');
      const emailBtn = document.getElementById('regS2EmailBtn');
      const googleBtn = document.getElementById('regS2GoogleBtn');
      const githubBtn = document.getElementById('regS2GithubBtn');
      const guestBtn = document.getElementById('regS2GuestBtn');

      function setStatus(type, msg) {
        if (!statusEl) return;
        statusEl.className = 'reg-inline-status' + (msg ? (' show ' + (type || 'info')) : '');
        statusEl.textContent = msg || '';
      }

      function setBusy(state, labelOverride) {
        busy = Boolean(state);
        [backBtn, tabReg, tabLogin, emailBtn, googleBtn, githubBtn, guestBtn].forEach(b => {
          if (b) b.disabled = busy;
        });
        if (emailBtn && !busy) {
          emailBtn.textContent = authMode === 'register'
            ? 'CREATE ACCOUNT & FINISH >>>'
            : 'SIGN IN & FINISH >>>';
        } else if (emailBtn && labelOverride) {
          emailBtn.textContent = labelOverride;
        }
      }

      function setEmailMode(mode) {
        authMode = mode;
        const isReg = mode === 'register';
        tabReg.classList.toggle('active', isReg);
        tabLogin.classList.toggle('active', !isReg);
        nickInput.style.display = isReg ? '' : 'none';
        emailBtn.textContent = isReg
          ? 'CREATE ACCOUNT & FINISH >>>'
          : 'SIGN IN & FINISH >>>';
        setStatus('', '');
      }

      tabReg.addEventListener('click', () => setEmailMode('register'));
      tabLogin.addEventListener('click', () => setEmailMode('login'));
      backBtn.addEventListener('click', () => {
        if (busy) return;
        if (typeof opts.onBack === 'function') opts.onBack();
      });

      emailForm.addEventListener('submit', async ev => {
        ev.preventDefault();
        if (busy) return;
        const email = String(emailInput.value || '').trim().toLowerCase();
        const nick = String(nickInput.value || '').trim();
        const password = String(passInput.value || '');

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setStatus('error', 'Please enter a valid email address.');
          return;
        }
        if (password.length < 6) {
          setStatus('error', 'Password must be at least 6 characters.');
          return;
        }
        if (authMode === 'register') {
          if (nick.length < 2) {
            setStatus('error', 'Nickname must be at least 2 characters.');
            return;
          }
          if (nick.indexOf('@') !== -1 || nick.toLowerCase() === email) {
            setStatus('error', 'Nickname must be different from your email (no @).');
            return;
          }
        }

        setBusy(true, authMode === 'register' ? 'CREATING ACCOUNT...' : 'SIGNING IN...');
        setStatus('info', 'Signing in and saving your registration...');
        try {
          const authRes = await apiPostAction({
            action: authMode === 'register' ? 'emailRegister' : 'emailLogin',
            email: email,
            nickname: nick,
            password: password
          });
          if (!authRes || !authRes.ok || !authRes.sessionToken || !authRes.user) {
            setStatus('error', (authRes && authRes.error) || 'Could not sign in with email.');
            setBusy(false);
            return;
          }
          saveStoredSession(authRes.sessionToken, authRes.user);
          if (typeof opts.onFinalize === 'function') {
            const done = await opts.onFinalize({ linkAccount: true, sessionToken: authRes.sessionToken, setStatus });
            if (!done) setBusy(false);
          } else {
            setBusy(false);
          }
        } catch (err) {
          setStatus('error', 'Network error. Please try again.');
          setBusy(false);
        }
      });

      googleBtn.addEventListener('click', () => {
        if (busy) return;
        setStatus('info', 'Opening Google sign-in...');
        if (typeof opts.onOAuth === 'function') opts.onOAuth('google', setStatus);
      });

      githubBtn.addEventListener('click', () => {
        if (busy) return;
        setStatus('info', 'Opening GitHub sign-in...');
        if (typeof opts.onOAuth === 'function') opts.onOAuth('github', setStatus);
      });

      guestBtn.addEventListener('click', async () => {
        if (busy) return;
        setBusy(true);
        setStatus('info', 'Saving registration without an account...');
        if (typeof opts.onFinalize === 'function') {
          const done = await opts.onFinalize({ linkAccount: false, sessionToken: '', setStatus });
          if (!done) setBusy(false);
        } else {
          setBusy(false);
        }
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
        <div class="page-shell compact-viewport">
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
                  <iframe src="${playerSrc}" allowfullscreen scrolling="no" title="BVTV Twitch Player"></iframe>
                </div>
                <div id="bvtvChatWrap" class="bvtv-chat-frame">
                  <iframe src="${chatSrc}" scrolling="no" title="BVTV Twitch Chat"></iframe>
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
      if (toggleBtn && grid && chatWrap) {
        toggleBtn.addEventListener('click', () => {
          const hidden = chatWrap.style.display === 'none';
          chatWrap.style.display = hidden ? '' : 'none';
          grid.classList.toggle('chat-hidden', !hidden);
        });
      }
    }

    function render404Page(appEl) {
      const root = getRootPrefix();
      const homeHref = typeof getHomeHref === 'function' ? getHomeHref(root) : (window.location.protocol.startsWith('http') ? '/' : root + 'index.html');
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
                  <a class="portal-card-btn" href="${homeHref}">BACK TO PORTAL &gt;&gt;&gt;</a>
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
        adminBtnWrap.innerHTML = isOwnerAdmin(vaultState.user)
          ? `<a class="admin-action-btn" href="${linkBase}admin/">EDIT IN ADMIN &gt;&gt;&gt;</a>`
          : '';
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

    return {
      renderAdminPage: renderAdminPage,
      renderProfilePage: renderProfilePage,
      renderInventoryPage: renderInventoryPage,
      renderRegAuthSlide: renderRegAuthSlide,
      renderBvtvPage: renderBvtvPage,
      render404Page: render404Page,
      renderInfamousBookPage: renderInfamousBookPage
    };
  }

  window.WotanVaultPages = {
    renderAdminPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderAdminPage(appEl);
    },
    renderProfilePage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderProfilePage(appEl);
    },
    renderInventoryPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderInventoryPage(appEl);
    },
    renderRegAuthSlide: function (containerEl, opts, ctx) {
      return makeVaultPages(ctx).renderRegAuthSlide(containerEl, opts);
    },
    renderBvtvPage: function (appEl, ctx) {
      return makeVaultPages(ctx).renderBvtvPage(appEl);
    },
    render404Page: function (appEl, ctx) {
      return makeVaultPages(ctx).render404Page(appEl);
    },
    renderInfamousBookPage: function (appEl, ctx, bookKey) {
      return makeVaultPages(ctx).renderInfamousBookPage(appEl, bookKey);
    }
  };
})();
