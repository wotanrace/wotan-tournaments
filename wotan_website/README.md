# Wotan Clandestine Series — Registration Portal

Responsive dark web portal (Desktop, Tablet, Mobile) for:
- `/bayview/` — **Bayview Highway Cup** (Elimination Bracket • 250,000 Cash + Street Rewards)
- `/mw/` — **MW Highway Cup** (Elimination Bracket • 250,000 Cash + Street Rewards)
- `/league2027/` — **Clandestine League 2027** (Points Championship • $100 USD Cash Prize Pool)

## Backend Integration
- Tournament data and Pilot Vault run via a private Google Apps Script Web App deployed separately (never committed to this public repository).
- Set the deployed `/exec` URL in `js/events.js` -> `APPS_SCRIPT_URL`.
- Published via GitHub Pages on `www.wotanrace.org`.
