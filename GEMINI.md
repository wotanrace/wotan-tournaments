# Wotan Tournaments — Project Rules

## 1. Caveman Ultra (Always On)
Follow `.agents/skills/ultracave/SKILL.md` in every response unless user says `"stop caveman"` or `"normal mode"`.
Fragments only, zero fluff, reply in user's language, keep all paths/symbols/commands/errors/negations exact.

## 2. Live Production First (Never Localhost-Only)
- Live repo: `wotanrace/wotan-tournaments` (`main`), live domain: `https://www.wotanrace.org`.
- Apps Script Web App (`apps-script/Code.gs`) powers Google Sheets DB (`Users`, `Inventory`, `Comments`, `PageLikes`, `RaceLinks`, `Sessions`, `LeagueRounds`, `LeagueResults`, `InfamousBooks`, `UserAvatars`, `ParallaxRig`).
- Never leave deliverables only on localhost; push changes to GitHub (`wotanrace/wotan-tournaments`) via `github` MCP or `/browser` (for binary assets) and deploy Apps Script changes directly via `/browser` without asking the user to do manual steps.

## 3. Graphify Knowledge Graph
- `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, and `graphify-out/graph.html` map this codebase.
- Query `graphify-out/` (`graphify query "<question>"` or `graphify explain "<node>"`) before broad searches, and update via `/graphify --update` after code/asset edits.