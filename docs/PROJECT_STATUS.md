# NovaCalc — Project Status and Cross-Chat Handoff

**Updated:** 24 December 2026  
**Repository:** https://github.com/Samuel2008-lang/nova-math-companion  
**Primary development branch:** `chatgpt-development`  
**Integration / production branch:** `main`  
**Lovable development branch:** `lovable/nova-development`  
**Current product phase:** Phase 2 — Core Mathematics Engine (**repair and verification in progress; not signed off**)  
**Next product phase:** Phase 3 — Calculator and Math Tools (**not started; wait for user review of preview**)

## Branch policy — current observed state
Intended roles:
- `main`: integration/production only. Do not modify or merge into it without explicit user approval.
- `chatgpt-development`: ChatGPT's long-term development branch for all NovaCalc work.
- `lovable/nova-development`: Lovable's development branch.

The live GitHub branch listing also contains `claude-development`, so the repository currently has four branches rather than the intended three. It points to the same commit as `chatgpt-development` at the time of inspection. Do not delete or rename it until its purpose and contents are confirmed. Do not create more feature/phase/NDD branches.

## Product boundaries
- Offline-first calculator and problem-solving app; Mathematics is the default workspace, with a separate Physics workspace.
- Calculator-led product, not a quiz, course or lesson app.
- No online AI/API, mandatory backend, accounts, cloud sync/backup, notifications/reminders, downloadable lessons, or manual export/import.
- Preserve the existing repository and design identity; avoid large redesigns or overcrowded screens.
- Basic Calculator remains focused on ordinary arithmetic. Scientific expression entry and advanced functions belong in the Scientific Calculator workflow.
- Native NDD is a development-only diagnostic tool, not a user-facing Personal setting.

## Phase status
- Phase 1 — Foundation and navigation: marked complete in the roadmap.
- Phase 2 — Core Mathematics Engine: under repair and re-verification as of 24 December 2026. Native calculator NDD/APK/device UI testing is not a Phase 2 completion requirement, but automated engine tests, TypeScript, builds and targeted lint must pass.
- Phase 3 — Calculator and Math Tools: not started. User wants to review the web preview before beginning Phase 3.
- Phase 11 — deferred final Casio-inspired calculator layout refinement; do not start until scheduled.

## Phase 2 completion evidence and boundary
Historical evidence: GitHub Actions run 49495702892 (run 95) passed six configured jobs with 86 tests across 6 files. This does not establish the current branch state. The 19 December 2026 run 50473903968 failed all six jobs. A fresh run on 24 December 2026 from `chatgpt-development` also failed all six jobs; job logs could not be retrieved through the available GitHub connection, so the precise CI failure causes remain unconfirmed. Do not sign off Phase 2 until these failures are diagnosed and a current clean run is obtained.

Scientific expression-entry controls, fraction keypad/display workflows and other missing calculator UI belong to Phase 3. Do not expand Basic Calculator into a full expression editor merely to clear blocked NDD UI tests. Existing full-repository lint baseline was 30 errors and 15 warnings outside the changed Phase 2 files; targeted changed-engine lint passed.

## NDD requirements and interpretation
- NDD must exercise NovaCalc's actual calculator workspace/screens, not a separate calculator preview or test panel.
- Navigate to the appropriate mode before each test and use visible on-screen controls; show the resulting display.
- Keep manual one-by-one testing and a separate continuous mode. Continuous mode must be faster and pausable.
- A BLOCKED test means required UI/functionality is unavailable; it is not a failed calculation.
- Compare numeric values with appropriate tolerance and distinguish exact-fraction/decimal-equivalent formatting from genuine calculation errors.
- Previous user-supplied report (11 December 2026): 108 catalogue tests; 144 recorded entries; 109 passed; 5 failed; 30 blocked; 0 skipped; 0 remaining. This is historical, not current status.

## Current recovery / branch consolidation
On 18 December 2026, the development history was consolidated onto the former `phase-2-core-engine` tip (commit `4eeb98780c6d47e6983bffed185becd52ad9eb66`). The active ChatGPT branch was subsequently renamed to `chatgpt-development`. This brings its NDD catalogue, runner, calculator/keypad integration, diagnostic storage and related tests onto the sole ChatGPT development branch.

The Phase 2 and NDD preview workflows now target `chatgpt-development`. Cloudflare Pages production branch should remain `main`; preview branch should be `chatgpt-development`; build command `bash build.sh`; output `dist`; React/Vite project root remains blank. Cloudflare's GitHub connection/token has not been independently verified by the ChatGPT connector.

## Current repair work — 24 December 2026
- Corrected both GitHub Actions workflow branch filters and NDD checkout/deployment refs from the obsolete `phase-2-core-engine` name to `chatgpt-development`.
- Corrected NDD numeric comparison to parse fractions on both the actual and expected sides and compare using a scale-aware tolerance.
- Corrected the concise NDD report to use the live 144-case catalogue length instead of a hard-coded 108; added a regression assertion for total and remaining counts.
- These changes are committed to `chatgpt-development`; current CI still fails and Phase 2 remains unverified.

## Next steps
1. Diagnose why every current CI job fails; retrieve usable job logs or reproduce the checks in a local checkout. for alignment with the actual-workspace, visible-key, manual/continuous/pausable requirements and keep Basic Calculator simple.
2. Finalize the branch-specific build script and preview workflow on `phase-2-core-engine`.
3. Verify the preview is deployed from that branch and let the user review it.
4. Do not start Phase 3 or change `main` until the user approves.
5. Legacy branches are being deleted by the user on 19 December 2026 (via the GitHub web interface) after useful work was preserved here; see `docs/DECISION_LOG.md` for what was ported, what is HELD for a decision, and the restore commit IDs. The live branch list currently includes `main`, `lovable/nova-development`, `chatgpt-development`, and `claude-development`; reconcile the extra branch before deleting anything.

## Documentation protocol
After substantial work, update `roadmap.md`, this file and `docs/DECISION_LOG.md` on `phase-2-core-engine`. Report the exact branch, files, commit, tests actually run, results and remaining limitations.