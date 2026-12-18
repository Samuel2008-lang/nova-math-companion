# NovaCalc — Product and Development Decision Log

Record durable decisions here. Distinguish agreed product direction, implemented work and verified results.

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
