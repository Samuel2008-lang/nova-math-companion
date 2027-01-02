## 2 January 2027 — ChatGPT follow-up cleanup and fresh verification on `chatgpt-development`
**Status: Code changes committed; CI and preview deployment passed on commit `4e5acb7`; live browser NDD run still awaits the user.**
- Removed the remaining stale memory callback prop from the scientific keypad integration. The basic and scientific keypad components no longer expose calculator memory controls; the calculator page no longer renders the Step-by-Step panel. Calculation steps remain part of the calculator's internal state for saved/exported calculations and are not removed from Nova Math Assistance.
- Corrected React hook dependencies and effect placement in Camera Scanner, Currency Converter, Graphing Calculator, Unit Converter and Nova Math Assistant. Graphing Calculator's memoized data calculation is now pure; error state and calculation reporting are handled in an effect.
- The first TypeScript run after this cleanup caught an omitted `steps` value still used by calculation export/history. Restored it in the `useCalculator` destructuring; did not restore the Step-by-Step panel. The subsequent TypeScript run passed.
- **Fresh GitHub Actions verification:** Phase 2 Engine Checks run 162 (`53293975881`) passed all six jobs: NDD diagnostic tests, full application test suite, TypeScript, production build/NDD exclusion, development build/NDD inclusion, and lint job. Full application tests: 173 passed across 10 files; NDD diagnostic tests: 10 passed.
- **Lint:** 0 errors and 10 remaining Fast Refresh export-structure warnings. The five prior React hook dependency warnings were resolved. The remaining Fast Refresh warnings are not suppressed and are not runtime/test failures.
- **Preview deployment:** NDD Calculation Self-Test Preview run 94 (`53293975950`) passed its test, TypeScript, development build, NDD inclusion and Cloudflare deployment steps.
- **Still not verified:** a human-run NDD session on the deployed preview in both manual and continuous/pause modes. Phase 2 must not be signed off until that report is reviewed.

# NovaCalc — Product and Development Decision Log

Record durable decisions here. Distinguish agreed product direction, implemented work and verified results.

## 2 January 2027 — Phase 2 close-out on `chatgpt-development`: blocked NDD tests resolved, memory keys removed from tests
**Status: Implemented and unit-tested (engine, catalogue and NDD-expectation tests pass under Bun and Vitest locally); awaiting a green CI run and a fresh on-screen NDD report from the preview. Phase 2 is NOT signed off.**
- **Instruction:** the user asked Claude to work through the outstanding Phase 2 report and keep all of the work on `chatgpt-development` (this supersedes the earlier rule that Claude only pushes to `claude-development`; `main` and `lovable/nova-development` remain untouched).
- **The 30 BLOCKED NDD tests were classified, not relabelled as passed.** Their reasons dated from before the typed-expression box existed. 23 were exact duplicates of runnable `expr-*` tests and were retired with a recorded replacement; 6 were genuinely uncovered and became new runnable tests (`2³²`, `2^(3²)`, `2^(−3)`, `17 mod 5`, leading `× 5`, unmatched bracket); 1 (`error-010`, empty input) is a UI guard (the Calculate button is disabled until text is entered) and is covered by an engine unit test. The full mapping lives in `NDD_RETIRED_TESTS` in `src/diagnostics/nddSelfTest.ts` and is checked by a test. None is a later-phase interface item.
- **Memory keys:** no NDD test uses M+, M−, MR, MC, STO or RCL any more (`negative-009` is a keypad-only chain; `fraction-007/008`, `percent-005/006` use typed expressions; `fraction-006` duplicated `expr-fraction-001` and was retired). A test now fails if a memory key is reintroduced. The calculator's own memory keys were NOT removed; that is an open product question.
- **Catalogue size:** 119 tests (was 144 entries, 30 of them blocked). Expected on-screen result: 119 runnable, 0 blocked. Historical report figures (109 / 5 / 30 of 144) must not be compared directly with new reports.
- **Every typed-expression NDD expectation is replayed through the engine** in `nddExpressionCatalogue.test.ts` using the same number-parsing rule as the runner, so a wrong expectation fails in CI.
- **Engine audit (13 areas in the user's report):** precedence, brackets, negatives, exact fractions and simplification, decimals, powers, roots, percentages, equations, errors and workings were probed with about 150 inputs. Answers were correct; defects found were presentational and are fixed: `sqrt(16)` displayed `4 (≈ 4)` and `sqrt(0)` displayed `√0`; the discriminant working printed `−5²` for (−5)²; whole-number sums used fraction workings ("2/1 + 12/1"). Known, intentional limits: `(-8)^(1/3)` reports "not real" (use `cbrt(-8)` or `root(3,-8)`); `5!!` means (5!)!; `2^x=32` and `|x-2|=5` are reported as unsupported.
- **Not done by Claude (cannot be):** running NDD on the deployed preview; a full `eslint`, `tsc` or production build locally (no network in its sandbox) — CI runs these.

## 31 December 2026 — Phase 2 close-out work on `claude-development` (NOT yet a sign-off)
**Status: Engine fixes implemented and unit-tested with Bun (107 pass; the 8 remaining failures are Bun-only `vi.stubGlobal` gaps and fail identically on the untouched base). `tsc`, `eslint` and the production build have NOT been run by Claude (no network in its sandbox) and must be confirmed green before Phase 2 is signed off.**
- **Why every GitHub Actions run "failed" with no logs:** the check annotation reads "The job was not started because recent account payments have failed or your spending limit needs to be increased." No code ever ran. This is a GitHub billing/spending-limit block on the account, not a Phase 2 defect. Fix it in GitHub → Settings → Billing and plans (or wait for the monthly free-minute reset). Until then, Cloudflare Pages builds (via `build.sh`) are the only automatic build check.
- **Engine fixes:** functions written without brackets bind to the next value only (`sin30+1` = sin(30)+1; same for `log100+1`, `sin-30+1`); scientific notation (`1e5`, `2.5e-3`; `1e-3*2` was silently wrong before); `tan 90°` is an error and `sin 180°`/`cos 90°` are exactly 0; `|x|` absolute value bars; `exp`, `floor`, `ceil`, `round`; equations using x inside `1/x`, `sqrt(x)` and similar report "not supported offline yet" instead of a misleading divide-by-zero or square-root error. Still unsupported (and honestly reported): `2^x=32`, `|x-2|=5`, other non-polynomial equations.
- **One DEG/RAD setting:** `src/engine/angleSetting.ts` (default DEG, stored as `novacalc-angle-unit`) is read by the calculator, Nova Assistant and Algebra Solver. Graphs deliberately use radians.
- **No more `new Function`:** `GraphingCalculator.tsx` and `VoiceInput.tsx` evaluate through the shared engine; injection attempts are covered by tests. Voice square root works again.
- **Offline:** `public/sw.js` rewritten (network-first page so updates arrive, cache-first hashed assets, fonts and OCR CDN files cached after first use, SPA fallback). Verified in real Chromium: offline reload, offline SPA route, and update delivery after going back online. Pinch-zoom is no longer blocked.
- **Previews:** `build.sh` now includes NDD for `claude-development` as well as `chatgpt-development`.
- **Still open for sign-off:** green `tsc`/`eslint`/build, a fresh NDD report against this build (last recorded report is 11 December: 109 pass / 5 fail / 30 blocked), `StepByStep` panel on the calculator page, the Memory-keys question (the Project description says remove memory operations; the STO/RCL panel ported on 19 December contradicts it), OCR files and PWA icons (need files from the user).

## 19 December 2026 — Legacy branch retirement and what was preserved
**Status: Content ported and pushed to `phase-2-core-engine` on 19 December 2026 (commit `90aaa91`). The 10 legacy branches in the table below are SAFE TO DELETE: each was re-checked on 19 December 2026 and its tip still matched the commit recorded here. The user is deleting them in the GitHub web interface (Claude's own delete attempt was refused with HTTP 403). Items marked HELD still need a user decision.**
- **How to tell it is done:** `git ls-remote --heads origin` lists only `main`, `lovable/nova-development` and `phase-2-core-engine`. Do not look for the legacy branches or recreate them; restore one only from the commit IDs in the table below.
- The user asked Claude to port anything important from the legacy branches into `phase-2-core-engine`, then delete them, leaving only `main`, `lovable/nova-development` and `phase-2-core-engine`. This supersedes the 18 December line "Do not delete branches on the user's behalf".
- **Fully contained already** in `phase-2-core-engine` (no unique commits): `ndd-calculation-suite-v4`, `ndd-calculation-suite-v5`, `ndd-live-self-test`, `ndd-live-self-test-v2`, `ndd-report-fixes-v1`, `ndd-screen-native-self-test-v3`.
- **Ported:** Casio feature placement table and missing Phase 3/11 roadmap items (from `phase-2-roadmap-sync`); STO/RCL logic in `useCalculator.ts` (`84707cd`) and a grouped scientific Memory panel with STO and RCL added beside MC/MR/M+/M- (every key keeps its `data-ndd-key`); a changed-engine lint CI job (from `phase-10-ndd-stabilization`).
- **Already equivalent or superseded, not ported:** `phase-10`'s engine commits (the engine on `phase-2-core-engine` is identical); `phase-10` NDD commits `9acceb4`, `6c3d8ed`, `1de791a`, `bc29fa3`, `eed3d6b`, `3d56545`, `7469381` (they target an older 3-step self-test; the current NDD already has run modes, pause and continuous); the `ndd-preview-deploy` workflow and older preview workflows (the current `ndd-live-self-test-preview.yml` already runs tests and a typecheck and targets `phase-2-core-engine`); `phase-10`'s `build.sh` and docs (they target the legacy branch name or are older).
- **HELD — Basic Calculator simplification** (`phase-10` commits `fcc798d` hide expression line, `f6a5546` remove memory row from Basic keypad, `b5d5e8e` remove automatic solution panel and add a Scientific shortcut). Not applied because current NDD Basic-mode tests press MC, M+ and MR on the Basic keypad, so removing those keys would turn them BLOCKED. Needs a product decision and matching NDD catalogue changes.
- **HELD — NDD review recording** (`ndd-phase-calculation-self-test-v4` commits `2eaff28` manual approval and reviewed-result recording, `70434bc` duplicate-record guard). Not applied because they depend on the older self-test flow and could not be verified without running the NDD UI.
- **Memory:** the multi-entry numeric Memory with pickers is still not implemented; the hook still keeps one numeric accumulator. STO/RCL now operate on that single value.
- **Not verified in this session:** no typecheck, lint or production build was run (no installed dependencies, no network). Engine tests were run with Bun only. Check the GitHub Actions run on `phase-2-core-engine` before relying on the UI changes.
- **Retired branch tips** (restore with `git branch NAME SHA`, then push):

| Branch | Final commit |
|---|---|
| `ndd-calculation-suite-v4` | `2acbc7f0d8e1c1299628d8778f11c7996689e46b` |
| `ndd-calculation-suite-v5` | `4eeb98780c6d47e6983bffed185becd52ad9eb66` |
| `ndd-live-self-test` | `199dc1e9269f6138da22186465f237bcf2d764e9` |
| `ndd-live-self-test-v2` | `9fc4b0074e07a16a84ea8659393d48572218156d` |
| `ndd-phase-calculation-self-test-v4` | `5e7903654b83db97a3b3975d825ed4096d2559f7` |
| `ndd-preview-deploy` | `bb12090acd7d177fcb79fb460d2c763e77f70a1e` |
| `ndd-report-fixes-v1` | `34a44e662b43e797b242f6eaf586d1c559d12fe6` |
| `ndd-screen-native-self-test-v3` | `01726f6c226af58a3f76bb59f10db6d34c12c99c` |
| `phase-10-ndd-stabilization` | `2df62d5f59f7e2aaf41d2e95adaad871e5e84b84` |
| `phase-2-roadmap-sync` | `f6465f7122b0dab66710cba789371a8c85551d8b` |

## 18 December 2026 — Permanent branch structure
**Status: User-confirmed and authoritative.**
- Keep exactly three intended branches: `main`, `phase-2-core-engine`, and `lovable/nova-development`.
- `main` is integration/production and must not be changed or merged into without explicit user approval.
- `phase-2-core-engine` is ChatGPT's single long-term development branch for all app work, not merely Phase 2. It owns NDD, tests, build/deployment configuration, roadmap, project status and decision log.
- `lovable/nova-development` is Lovable's development branch.
- Do not create separate permanent feature, phase or NDD branches.
- User will delete legacy branches after important code and documentation are preserved on `phase-2-core-engine`. Do not delete branches on the user's behalf.

## 18 December 2026 — Recovery of NDD calculation suite
**Status: Branch pointer fast-forward completed; runtime validation still required.**
- `phase-2-core-engine` was fast-forwarded from commit 199dc1e to 4eeb987 (the former `ndd-calculation-suite-v5` tip), preserving the complete commit history without a merge commit.
- This recovers the latest NDD calculation catalogue, runner, calculator/keypad integration, diagnostic records and NDD tests found on that branch.
- The recovered implementation still needs code review and build/test validation. Do not describe NDD as fully verified until those checks are actually run.
- Legacy branch names in workflow triggers, build scripts or documentation must be replaced with the permanent branch names before the user deletes the old branches.

## 15 December 2026 — Phase 2 sign-off
**Status: Completed and accepted.**
- Phase 2 — Core Mathematics Engine was signed off on 15 December 2026.
- The user explicitly decided native calculator NDD/APK/device UI testing is not a Phase 2 completion requirement. Do not reopen Phase 2 solely for native/device tests.
- Documented GitHub Actions run 49495702892 (run 95) passed all six configured jobs: full Vitest suite, NDD storage tests, TypeScript check, production build/NDD exclusion, development build/NDD inclusion and targeted changed-engine lint.
- Documented automated validation included 86 tests across 6 files.
- Scientific expression-entry controls, fraction keypad/display workflows and other missing calculator UI are Phase 3 scope.
- Full-repository lint baseline was 30 existing errors and 15 warnings outside changed Phase 2 files; targeted lint for changed engine files passed.

## 11 December 2026 — NDD requirements and interpretation
**Status: User-confirmed requirements.**
- NDD must run inside NovaCalc's actual calculator workspace/screens, not a separate preview panel.
- Navigate to the correct calculator mode before each test; use visible on-screen controls and show the result.
- Keep manual one-by-one testing and a separate continuous-testing mode. Continuous mode must be faster and pausable.
- BLOCKED means the required UI/functionality is unavailable; it is not a failed calculation.
- Inspect exact-fraction versus decimal-equivalent comparisons before changing correct calculation behaviour.
- Keep Basic Calculator simple; do not add a full expression-entry interface there just to clear blocked scientific-expression tests.
- Historical user-supplied report: 108 catalogue tests; 144 recorded; 109 passed; 5 failed; 30 blocked; 0 skipped; 0 remaining. Do not report these as current results.

## 15 December 2026 — Calculator Memory behaviour
**Status: Agreed product direction; implementation not verified.**
- Memory is separate from History and stores numerical values only.
- Every M+ press adds a separate entry; duplicates are allowed.
- M− and RCL open a compact picker; STO saves the displayed number as a separate entry.
- MC manages selected-entry deletion or clearing all entries.
- No fixed M1/M2/M3 slots. History separately stores expressions and calculations.
- Memory persists locally until the user deletes entries.

## 15 December 2026 — Scientific calculator feature placement
**Status: Agreed roadmap direction.**
- Scientific mathematical correctness and shared calculation-engine support belong in Phase 2.
- Full Scientific Calculator keypad/UI, expression editor, secondary functions and display controls belong in Phase 3.
- Algebra Solver, Graphing Calculator, Mathematics Problem Solver, concise Mathematics Reference and contextual Math keyboard are Phase 3 scope.
- Physics reference/catalogue and dimensional data belong in Phase 4; converters and personal data tools in Phase 5; camera/OCR and voice workflows in Phase 6; responsive/device QA in Phase 8; future Chemistry/Engineering/Technology modules in Phase 9.
- Phase 11 is reserved for final Casio-inspired fixed-layout refinement, not a bucket for all scientific functions.
