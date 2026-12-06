# Graph Report - wotan-tournaments  (2026-12-06)

## Corpus Check
- Large corpus: 78 files · ~811,265 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 210 nodes · 646 edges · 7 communities
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Parallax Renderer & Visual Assets
- HTML Routes & Stylesheets
- Apps Script API & Sheets DB
- Vault Auth, Community & UI Helpers
- Owner Admin Console & CMS
- NFSU2 Car Sprite Manifest
- Image Zoom Lightbox

## God Nodes (most connected - your core abstractions)
1. `escapeHtml()` - 33 edges
2. `Code.gs (Apps Script Backend)` - 26 edges
3. `doPost(e)` - 20 edges
4. `renderEventPage()` - 19 edges
5. `renderHeaderAuthSlot()` - 18 edges
6. `renderAdminPage()` - 17 edges
7. `mountCommunityWidget()` - 16 edges
8. `renderInfamousBookPage()` - 15 edges
9. `renderInventoryPage()` - 15 edges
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

## Communities (7 total, 0 thin omitted)

### Community 0 - "Parallax Renderer & Visual Assets"
Cohesion: 0.11
Nodes (49): assets/avatares/manifest.json (21 avatars), applyNoirFilter(), applyServerRigConfig(), buildCharacterVariant(), buildCharacterVariantForExport(), buildToneCurveLUT(), buildUserCustomizerHtml(), chromaKeyImage() (+41 more)

### Community 1 - "HTML Routes & Stylesheets"
Cohesion: 0.12
Nodes (31): admin/index.html (/admin/), inventory/index.html (/inventory/), profile/index.html (/profile/), standings/index.html (/standings/), clearSession(), fetchInfamousBook(), fetchLeagueData(), getHomeHref() (+23 more)

### Community 2 - "Apps Script API & Sheets DB"
Cohesion: 0.11
Nodes (40): getInfamousBooksPayload(), buildUserPayload(), handleClaimItemPost(), Code.gs (Apps Script Backend), handleToggleCommentLike(), handleDeleteInfamousEntry(), handleDeleteLeagueRound(), doGet(e) (+32 more)

### Community 3 - "Vault Auth, Community & UI Helpers"
Cohesion: 0.19
Nodes (30): apiPostAction(), completeAuthResult(), ensureAuthModals(), formatRelativeTime(), getApiUrl(), getDisplayNick(), getEloClass(), getEloMeta() (+22 more)

### Community 4 - "Owner Admin Console & CMS"
Cohesion: 0.15
Nodes (22): escapeHtml(), renderAdminPage(), refreshAdminData(), renderAdminBooksTab(), renderAdminRoundsTab(), renderAdminScoresTab(), renderAdminView(), setAdminStatus() (+14 more)

### Community 5 - "NFSU2 Car Sprite Manifest"
Cohesion: 0.20
Nodes (9): Acura RSX Type-S, Audi A3, Audi TT, Cadillac Escalade, Ford Focus ZX3, Ford Mustang GT, Honda Civic Si, Hummer H2 (+1 more)

### Community 6 - "Image Zoom Lightbox"
Cohesion: 1.00
Nodes (3): openImageLightbox(), close(), onKey()

## Knowledge Gaps
- **11 isolated node(s):** `Acura RSX Type-S`, `Audi A3`, `Audi TT`, `Cadillac Escalade`, `Ford Focus ZX3` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 18 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ensureBaseEnvironmentLoaded()` connect `Parallax Renderer & Visual Assets` to `NFSU2 Car Sprite Manifest`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Why does `mountUserStudio()` connect `Parallax Renderer & Visual Assets` to `HTML Routes & Stylesheets`, `Vault Auth, Community & UI Helpers`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Why does `wireAdminTabEvents()` connect `Owner Admin Console & CMS` to `Parallax Renderer & Visual Assets`, `Apps Script API & Sheets DB`, `Vault Auth, Community & UI Helpers`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **What connects `Acura RSX Type-S`, `Audi A3`, `Audi TT` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Parallax Renderer & Visual Assets` be split into smaller, more focused modules?**
  _Cohesion score 0.10633484162895927 - nodes in this community are weakly interconnected._
- **Should `HTML Routes & Stylesheets` be split into smaller, more focused modules?**
  _Cohesion score 0.12313725490196079 - nodes in this community are weakly interconnected._
- **Should `Apps Script API & Sheets DB` be split into smaller, more focused modules?**
  _Cohesion score 0.11025641025641025 - nodes in this community are weakly interconnected._