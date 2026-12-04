# Wotan Clandestine Series — Registration Portal

Responsive dark web portal (Desktop, Tablet, Mobile) for:
- `/bayview/` — **Bayview Highway Cup** (Elimination Bracket • 250,000 Cash + Street Rewards)
- `/mw/` — **MW Highway Cup** (Elimination Bracket • 250,000 Cash + Street Rewards)
- `/league2027/` — **Clandestine League 2027** (Points Championship • $100 USD Cash Prize Pool)

## Connecting to Google Drive (3 Spreadsheets)
1. Open [Google Apps Script](https://script.google.com) under your Google account (`elementalmovlabel@gmail.com` — the owner of the 3 spreadsheets).
2. Create a new project and paste `apps-script/Code.gs`.
3. Click **Deploy > New deployment > Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Authorize access once and copy the `/exec` Web App URL.
5. Paste that URL into `js/events.js` -> `APPS_SCRIPT_URL`.
6. Push this folder to a GitHub repository under `wotanrace@gmail.com` and enable **Settings > Pages**.
