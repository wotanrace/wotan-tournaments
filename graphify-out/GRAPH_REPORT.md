# Graph Report - wotan-tournaments  (2026-12-06)

## Corpus Check
- 10 files · ~814,481 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 265 nodes · 686 edges · 16 communities (15 shown, 1 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 32 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Parallax Studio & Pilot Avatar Popups
- app.js
- Apps Script API & Sheets DB
- getApiUrl
- events.js
- NFSU2 Car Sprite Manifest
- renderEventPage
- Caveman Mode Skill
- Caveman Ultra Skill
- Wotan Project GEMINI Rules
- Repository Documentation
- renderAdminPage
- getVaultPageCtx
- mountCommunityWidget
- renderStandingsPage
- setupCustomDropdown

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 27 edges
2. `Code.gs (Apps Script Backend)` - 26 edges
3. `getVaultPageCtx()` - 24 edges
4. `renderEventPage()` - 19 edges
5. `doPost(e)` - 19 edges
6. `renderHeaderAuthSlot()` - 16 edges
7. `mountCommunityWidget()` - 16 edges
8. `renderInfamousBookPage()` - 15 edges
9. `renderStandingsPage()` - 15 edges
10. `getApiUrl()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `syncVaultFromServer()` --GET ?action=vault--> `doGet(e)`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `mountCommunityWidget()` --POST postComment--> `handlePostComment()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `mountCommunityWidget()` --POST toggleLike--> `handleToggleLikePost()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `fetchLeagueData()` --GET ?action=leagueData--> `getLeagueDataPayload()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `fetchInfamousBook()` --GET ?action=infamousBook--> `getInfamousBooksPayload()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs

## Import Cycles
- None detected.

## Communities (16 total, 1 thin omitted)

### Community 0 - "Parallax Studio & Pilot Avatar Popups"
Cohesion: 0.09
Nodes (62): assets/avatares/manifest.json (21 avatars), applyNoirFilter(), applyServerRigConfig(), buildCharacterVariant(), buildCharacterVariantForExport(), buildPilotAvatarBadgeHtml(), buildToneCurveLUT(), buildUserCustomizerHtml() (+54 more)

### Community 1 - "app.js"
Cohesion: 0.26
Nodes (18): escapeHtml(), fetchInfamousBook(), getHomeHref(), getRootPrefix(), mountVaultPage(), onAuthChange(), openMediaEditionModal(), render404Page() (+10 more)

### Community 2 - "Apps Script API & Sheets DB"
Cohesion: 0.11
Nodes (39): getInfamousBooksPayload(), buildUserPayload(), handleClaimItemPost(), Code.gs (Apps Script Backend), handleToggleCommentLike(), handleDeleteInfamousEntry(), handleDeleteLeagueRound(), doGet(e) (+31 more)

### Community 3 - "getApiUrl"
Cohesion: 0.38
Nodes (10): completeAuthResult(), ensureAuthModals(), getApiUrl(), getOAuthRedirectUri(), launchOAuthPopup(), openNicknameModal(), runPendingAuthAction(), startGitHubSignInFlow() (+2 more)

### Community 4 - "events.js"
Cohesion: 0.17
Nodes (6): admin/index.html (/admin/), inventory/index.html (/inventory/), profile/index.html (/profile/), standings/index.html (/standings/), renderDvdsPage(), renderMagazinesPage()

### Community 5 - "NFSU2 Car Sprite Manifest"
Cohesion: 0.20
Nodes (9): Acura RSX Type-S, Audi A3, Audi TT, Cadillac Escalade, Ford Focus ZX3, Ford Mustang GT, Honda Civic Si, Hummer H2 (+1 more)

### Community 6 - "renderEventPage"
Cohesion: 0.33
Nodes (9): openImageLightbox(), close(), onKey(), renderEventPage(), loadLiveRoster(), renderRoster(), setStatus(), renderFlagDot() (+1 more)

### Community 7 - "Caveman Mode Skill"
Cohesion: 0.12
Nodes (15): 1. Answer first, 2. Kill ceremony, 3. Short word, 4. Articles optional, meaning never, 5. One idea per sentence, 6. Payload verbatim, 7. Tool runs: bounded status, 8. User's language (+7 more)

### Community 8 - "Caveman Ultra Skill"
Cohesion: 0.15
Nodes (12): 1. Fragments, 2. One word when one word is enough, 3. Each fact once, 4. Cut conjunctions only when order survives, 5. Tool runs, 6. Never perform, Floor, Persistence (+4 more)

### Community 9 - "Wotan Project GEMINI Rules"
Cohesion: 0.40
Nodes (4): 1. Caveman Ultra (Always On), 2. Live Production First (Never Localhost-Only), 3. Graphify Knowledge Graph, Wotan Tournaments — Project Rules

### Community 11 - "renderAdminPage"
Cohesion: 0.19
Nodes (15): makeVaultPages(), renderAdminPage(), bindGateActions(), refreshAdminData(), renderAdminBooksTab(), renderAdminRoundsTab(), renderAdminScoresTab(), renderAdminView() (+7 more)

### Community 12 - "getVaultPageCtx"
Cohesion: 0.26
Nodes (13): clearSession(), getDisplayNick(), getEloMeta(), getVaultPageCtx(), isOwnerAdmin(), notifyAuthChange(), openAuthModal(), updateRegGoogleBar() (+5 more)

### Community 13 - "mountCommunityWidget"
Cohesion: 0.36
Nodes (10): apiPostAction(), formatRelativeTime(), getEloClass(), mountCommunityWidget(), isAlive(), loadCommunity(), renderCommunityData(), updatePilotHeader() (+2 more)

### Community 14 - "renderStandingsPage"
Cohesion: 0.47
Nodes (6): fetchEventRosterList(), fetchLeagueData(), renderStandingsPage(), enrichLeaguePilot(), renderRoundsCards(), renderStandingsRows()

### Community 15 - "setupCustomDropdown"
Cohesion: 0.67
Nodes (3): setupCustomDropdown(), openMenu(), renderOptions()

## Knowledge Gaps
- **38 isolated node(s):** `Acura RSX Type-S`, `Audi A3`, `Audi TT`, `Cadillac Escalade`, `Ford Focus ZX3` (+33 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 51 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `syncVaultFromServer()` connect `getApiUrl` to `Parallax Studio & Pilot Avatar Popups`, `app.js`, `Apps Script API & Sheets DB`, `getVaultPageCtx`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Why does `ensureBaseEnvironmentLoaded()` connect `Parallax Studio & Pilot Avatar Popups` to `NFSU2 Car Sprite Manifest`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Are the 22 inferred relationships involving `getVaultPageCtx()` (e.g. with `apiPostAction()` and `clearSession()`) actually correct?**
  _`getVaultPageCtx()` has 22 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Acura RSX Type-S`, `Audi A3`, `Audi TT` to the rest of the system?**
  _38 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Parallax Studio & Pilot Avatar Popups` be split into smaller, more focused modules?**
  _Cohesion score 0.09134615384615384 - nodes in this community are weakly interconnected._
- **Should `Apps Script API & Sheets DB` be split into smaller, more focused modules?**
  _Cohesion score 0.11470985155195682 - nodes in this community are weakly interconnected._
- **Should `Caveman Mode Skill` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._