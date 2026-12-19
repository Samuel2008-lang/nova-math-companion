# NovaCalc — Project Status and Cross-Chat Handoff

**Updated:** 18 December 2026  
**Repository:** https://github.com/Samuel2008-lang/nova-math-companion  
**Primary development branch:** `phase-2-core-engine`  
**Integration / production branch:** `main`  
**Lovable development branch:** `lovable/nova-development`  
**Current product phase:** Phase 2 — Core Mathematics Engine (**completed and signed off 15 December 2026**)  
**Next product phase:** Phase 3 — Calculator and Math Tools (**not started; wait for user review of preview**)

## Branch policy — authoritative
Exactly three intended branches:
- `main`: integration/production only. Do not modify or merge into it without explicit user approval.
- `phase-2-core-engine`: ChatGPT's sole long-term development branch for all NovaCalc work, including calculator features, NDD, tests, deployment configuration, roadmap, project status and decision log. The name is historical; it is not limited to Phase 2.
- `lovable/nova-development`: Lovable's development branch.

Do not create feature/phase/NDD branches. Do not scatter work across additional permanent branches. Older branches are being retired by the user only after their useful work and documentation have been preserved here. This file is the current source of truth for branch roles.

## Product boundaries
- Offline-first calculator and problem-solving app; Mathematics is the default workspace, with a separate Physics workspace.
- Calculator-led product, not a quiz, course or lesson app.
- No online AI/API, mandatory backend, accounts, cloud sync/backup, notifications/reminders, downloadable lessons, or manual export/import.
- Preserve the existing repository and design identity; avoid large redesigns or overcrowded screens.
- Basic Calculator remains focused on ordinary arithmetic. Scientific expression entry and advanced functions belong in the Scientific Calculator workflow.
- Native NDD is a development-only diagnostic tool, not a user-facing Personal setting.

## Phase status
- Phase 1 — Foundation and navigation: marked complete in the roadmap.
- Phase 2 — Core Mathematics Engine: completed and signed off 15 December 2026. User explicitly decided native calculator NDD/APK/device UI testing is not a Phase 2 completion requirement.
- Phase 3 — Calculator and Math Tools: not started. User wants to review the web preview before beginning Phase 3.
- Phase 11 — deferred final Casio-inspired calculator layout refinement; do not start until scheduled.

## Phase 2 completion evidence and boundary
The documented GitHub Actions run 49495702892 (run 95) completed successfully with all six configured jobs passing: full Vitest suite, NDD storage tests, TypeScript check, production build/NDD exclusion, development build/NDD inclusion, and targeted lint for changed Phase 2 engine files. The documented validation included 86 tests across 6 files. Treat this as historical evidence, not a claim that tests were rerun on 18 December.

Scientific expression-entry controls, fraction keypad/display workflows and other missing calculator UI belong to Phase 3. Do not expand Basic Calculator into a full expression editor merely to clear blocked NDD UI tests. Existing full-repository lint baseline was 30 errors and 15 warnings outside the changed Phase 2 files; targeted changed-engine lint passed.

## NDD requirements and interpretation
- NDD must exercise NovaCalc's actual calculator workspace/screens, not a separate calculator preview or test panel.
- Navigate to the appropriate mode before each test and use visible on-screen controls; show the resulting display.
- Keep manual one-by-one testing and a separate continuous mode. Continuous mode must be faster and pausable.
- A BLOCKED test means required UI/functionality is unavailable; it is not a failed calculation.
- Compare numeric values with appropriate tolerance and distinguish exact-fraction/decimal-equivalent formatting from genuine calculation errors.
- Previous user-supplied report (11 December 2026): 108 catalogue tests; 144 recorded entries; 109 passed; 5 failed; 30 blocked; 0 skipped; 0 remaining. This is historical, not current status.

## Current recovery / branch consolidation
On 18 December 2026, `phase-2-core-engine` was fast-forwarded to the `ndd-calculation-suite-v5` commit (4eeb98780c6d47e6983bffed185becd52ad9eb66), preserving that branch's 65 commits of work without merging branches. This brings its NDD catalogue, runner, calculator/keypad integration, diagnostic storage and related tests onto the sole ChatGPT development branch.

The NDD preview workflow and build script must target `phase-2-core-engine`, not historical NDD branch names. Cloudflare Pages production branch remains `main`; preview branch should be `phase-2-core-engine`; build command `bash build.sh`; output `dist`; React/Vite project root remains blank. Cloudflare's GitHub connection/token has not been independently verified by the ChatGPT connector.

## Next steps
1. Inspect the recovered NDD implementation for alignment with the actual-workspace, visible-key, manual/continuous/pausable requirements and keep Basic Calculator simple.
2. Finalize the branch-specific build script and preview workflow on `phase-2-core-engine`.
3. Verify the preview is deployed from that branch and let the user review it.
4. Do not start Phase 3 or change `main` until the user approves.
5. Legacy branches are being deleted by the user on 19 December 2026 (via the GitHub web interface) after useful work was preserved here; see `docs/DECISION_LOG.md` for what was ported, what is HELD for a decision, and the restore commit IDs. Only `main`, `lovable/nova-development` and `phase-2-core-engine` remain.

## Documentation protocol
After substantial work, update `roadmap.md`, this file and `docs/DECISION_LOG.md` on `phase-2-core-engine`. Report the exact branch, files, commit, tests actually run, results and remaining limitations.