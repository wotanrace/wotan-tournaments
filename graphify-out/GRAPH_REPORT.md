# Graph Report - wotan-tournaments  (2026-12-06)

## Corpus Check
- 78 files · ~814,272 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 261 nodes · 730 edges · 11 communities (10 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Parallax Studio & Pilot Avatar Popups
- Race Registration, Standings & App UI
- Vault Auth, Community & Admin CMS
- HTML Routes & Static Assets
- Image Zoom Lightbox
- Repository Documentation
- Apps Script API & Sheets DB
- NFSU2 Car Sprite Manifest
- Caveman Mode Skill
- Caveman Ultra Skill
- Wotan Project GEMINI Rules

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 33 edges
2. `Code.gs (Apps Script Backend)` - 26 edges
3. `doPost(e)` - 20 edges
4. `renderEventPage()` - 19 edges
5. `renderHeaderAuthSlot()` - 18 edges
6. `renderAdminPage()` - 17 edges
7. `mountCommunityWidget()` - 16 edges
8. `renderInfamousBookPage()` - 15 edges
9. `renderStandingsPage()` - 15 edges
10. `renderInventoryPage()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `fetchEventRosterList()` --GET ?event=...--> `getEntriesPayload()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `fetchInfamousBook()` --GET ?action=infamousBook--> `getInfamousBooksPayload()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `fetchLeagueData()` --GET ?action=leagueData--> `getLeagueDataPayload()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs
- `admin/index.html (/admin/)` --loads_or_dispatches--> `renderAdminPage()`  [EXTRACTED]
  admin/index.html → js/app.js
- `wireAdminTabEvents()` --POST saveInfamousEntry--> `handleSaveInfamousEntry()`  [EXTRACTED]
  js/app.js → apps-script/Code.gs

## Import Cycles
- None detected.

## Communities (11 total, 1 thin omitted)

### Community 0 - "Parallax Studio & Pilot Avatar Popups"
Cohesion: 0.09
Nodes (62): applyNoirFilter(), applyServerRigConfig(), buildCharacterVariant(), buildCharacterVariantForExport(), buildPilotAvatarBadgeHtml(), buildToneCurveLUT(), buildUserCustomizerHtml(), chromaKeyImage() (+54 more)

### Community 1 - "Race Registration, Standings & App UI"
Cohesion: 0.10
Nodes (48): clearSession(), escapeHtml(), fetchEventRosterList(), fetchInfamousBook(), fetchLeagueData(), getHomeHref(), getRootPrefix(), isOwnerAdmin() (+40 more)

### Community 3 - "Vault Auth, Community & Admin CMS"
Cohesion: 0.18
Nodes (30): apiPostAction(), completeAuthResult(), ensureAuthModals(), formatRelativeTime(), getApiUrl(), getDisplayNick(), getEloClass(), getEloMeta() (+22 more)

### Community 4 - "HTML Routes & Static Assets"
Cohesion: 0.20
Nodes (7): renderDvdsPage(), renderMagazinesPage(), resolveCountryCode(), admin/index.html (/admin/), inventory/index.html (/inventory/), profile/index.html (/profile/), standings/index.html (/standings/)

### Community 6 - "Image Zoom Lightbox"
Cohesion: 1.00
Nodes (3): openImageLightbox(), close(), onKey()

### Community 2 - "Apps Script API & Sheets DB"
Cohesion: 0.11
Nodes (39): getInfamousBooksPayload(), buildUserPayload(), handleClaimItemPost(), Code.gs (Apps Script Backend), handleToggleCommentLike(), handleDeleteInfamousEntry(), handleDeleteLeagueRound(), doGet(e) (+31 more)

### Community 5 - "NFSU2 Car Sprite Manifest"
Cohesion: 0.20
Nodes (9): Acura RSX Type-S, Audi A3, Audi TT, Cadillac Escalade, Ford Focus ZX3, Ford Mustang GT, Honda Civic Si, Hummer H2 (+1 more)

### Community 7 - "Caveman Mode Skill"
Cohesion: 0.12
Nodes (15): 1. Answer first, 2. Kill ceremony, 3. Short word, 4. Articles optional, meaning never, 5. One idea per sentence, 6. Payload verbatim, 7. Tool runs: bounded status, 8. User's language (+7 more)

### Community 8 - "Caveman Ultra Skill"
Cohesion: 0.15
Nodes (12): 1. Fragments, 2. One word when one word is enough, 3. Each fact once, 4. Cut conjunctions only when order survives, 5. Tool runs, 6. Never perform, Floor, Persistence (+4 more)

### Community 9 - "Wotan Project GEMINI Rules"
Cohesion: 0.40
Nodes (4): 1. Caveman Ultra (Always On), 2. Live Production First (Never Localhost-Only), 3. Graphify Knowledge Graph, Wotan Tournaments — Project Rules

## Knowledge Gaps
- **38 isolated node(s):** `Connecting to Google Drive (3 Spreadsheets)`, `Sheet: Sessions`, `Acura RSX Type-S`, `Audi A3`, `Audi TT` (+33 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 49 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ensureBaseEnvironmentLoaded()` connect `Parallax Studio & Pilot Avatar Popups` to `NFSU2 Car Sprite Manifest`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Why does `mountUserStudio()` connect `Parallax Studio & Pilot Avatar Popups` to `Race Registration, Standings & App UI`, `Vault Auth, Community & Admin CMS`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Why does `wireAdminTabEvents()` connect `Race Registration, Standings & App UI` to `Parallax Studio & Pilot Avatar Popups`, `Apps Script API & Sheets DB`, `Vault Auth, Community & Admin CMS`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **What connects `Connecting to Google Drive (3 Spreadsheets)`, `Sheet: Sessions`, `Acura RSX Type-S` to the rest of the system?**
  _38 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Parallax Studio & Pilot Avatar Popups` be split into smaller, more focused modules?**
  _Cohesion score 0.09134615384615384 - nodes in this community are weakly interconnected._
- **Should `Race Registration, Standings & App UI` be split into smaller, more focused modules?**
  _Cohesion score 0.10196078431372549 - nodes in this community are weakly interconnected._
- **Should `Apps Script API & Sheets DB` be split into smaller, more focused modules?**
  _Cohesion score 0.11470985155195682 - nodes in this community are weakly interconnected._