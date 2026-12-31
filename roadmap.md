# NovaCalc STEM build roadmap

**Roadmap revision:** 24 December 2026  
**Current development phase:** Phase 2 — Core Mathematics Engine  
**Phase 2 status:** Repair and verification in progress. Historical checks passed on 15 December, but the latest 19 and 24 December CI runs failed; do not treat Phase 2 as signed off. Native calculator NDD is not a completion requirement by user decision.  
**Phase 3 status:** Not started.  
**ChatGPT development branch:** `chatgpt-development`  
**Lovable development branch:** `lovable/nova-development`  
**Integration / production branch:** `main`  
**Main branch:** Do not modify or merge without explicit user approval.

Phase numbers refer to product roadmap stages, not Git branch names. Intended branches: `main` for integration/production, `chatgpt-development` as ChatGPT's long-term development branch for all NovaCalc work, and `lovable/nova-development` for Lovable. The live branch list also currently contains `claude-development`; do not delete it until its purpose and contents are confirmed. Do not create separate permanent feature, phase or NDD branches. Keep all ChatGPT code, NDD, tests, build/deployment configuration and project documentation on `phase-2-core-engine`. Do not modify or merge `main` without explicit user approval.

## Phase 0 — Repository audit
- [x] Inspect the existing repository, architecture, design tokens, build/test baseline and known risks.
- [x] Continue the existing app rather than replacing or scaffolding a new one.
- [x] Keep the repository as the source of truth for implementation status.

## Phase 1 — Foundation and navigation
- [x] Keep the existing calculator and tools available from responsive navigation.
- [x] Add Mathematics and Physics workspace entry points, with an honest Physics status screen until its solver phase.
- [x] Apply NovaCalc / NovaCalc STEM naming in the app shell and browser metadata.
- [x] Remove reminder notifications and ad placeholders from calculator and personal screens; advertising remains disabled until approved test-mode placements are built.
- [x] Add a return-to-calculator action from Mathematics tools and make Mathematics navigation open Basic Calculator.
- [x] Make Escape close the phone drawer and never clear Basic or Scientific calculations.
- [x] Give the mobile drawer initial focus, keyboard focus containment, and focus return to the hamburger button.
- [x] Rename the assistant label and add a reusable test command.
- [x] Existing recorded verification: 49 engine tests passed and production build succeeded at the time of the Phase 1 handoff.
- [ ] Re-run a current full navigation/device audit before release claims.
- [ ] Lint previously reported 30 existing errors and 15 warnings outside updated navigation/calculator files; re-run and classify current findings.

## Phase 2 — Core Mathematics Engine
**Status: REOPENED FOR REPAIR AND VERIFICATION — 24 December 2026.**

### Verified progress in the current development branch
- [x] Parser precedence, unary signs, negative exponents, right-associative powers, parentheses and malformed-expression regression cases have targeted tests.
- [x] Percentage and modulo cases have targeted tests, including relative percentage changes, percent-of expressions, and separation of postfix percent from modulo.
- [x] Exact rational helpers and compound-expression evaluation cover nested/chained fraction arithmetic, decimals, powers and factorials; regression tests verify exact results and working steps.
- [x] Higher-root normalization and tests cover cube roots, indexed roots, negative odd roots and invalid even roots.
- [x] Mathematical error tests cover division by zero, indeterminate/non-real powers, invalid roots, factorial domain errors and incomplete expressions.
- [x] DEG/RAD options are tested; the calculator hook passes the selected angle unit into its engine calculations.
- [x] Existing linear and quadratic equation behaviour has regression coverage.
- [x] Latest GitHub Actions run on the active development branch passed the configured NDD storage tests, full Vitest suite, TypeScript project check, production build/NDD-exclusion check and development build/NDD-inclusion check (run updated 15 Dec 2026).

### Remaining Phase 2 work / exit checks
- [x] Extend exact rational evaluation to nested and multi-operation expressions; verify exact results and fraction working output.
- [x] Exact fraction arithmetic and compound rational evaluation are covered by automated regression tests. Fraction keypad/display workflow remains Phase 3 UI scope.
- [x] Parser precedence, chained arithmetic, parentheses, unary signs and malformed/incomplete expression engine cases have automated coverage. Scientific expression-entry UI remains Phase 3.
- [x] Core percentage semantics, relative changes, percent-of operations and separation from modulo have automated regression coverage.
- [x] Higher-root normalization and cube/indexed-root real-domain edge cases have automated regression coverage.
- [x] DEG/RAD options are supported and tested in the shared solve API; the active calculator hook passes the selected angle unit. Broader workflow QA can continue during Phase 3/release testing.
- [x] Core calculation routes use the shared engine where applicable; broader user-facing workflow integration is Phase 3 scope.
- [ ] Browser/UI verification of visible error-state presentation remains a Phase 3 and release-quality task; mathematical invalid-input cases are covered by engine tests.
- [x] Native NDD catalogue explicitly excluded from Phase 2 completion by user decision on 15 December 2026. UI-only blockers are Phase 3 scope.
- [x] Keep Basic Calculator focused on ordinary arithmetic. Do not add a full expression-entry box to Basic merely to clear scientific-expression NDD cases.
- [x] Run focused engine tests, full regression tests, TypeScript check, production/development builds and NDD storage tests; the 15 Dec run at commit e677d9bd passed all configured jobs (86 Vitest tests).\n- [x] Automated validation and configured CI checks passed. Native/device checks are deferred to release QA, not required for Phase 2. Full-repository ESLint has a pre-existing baseline of 30 errors and 15 warnings; changed Phase 2 files pass targeted lint.

**Phase 2 boundary:** Scientific mathematical operations belong here at the engine level: trig/inverse trig, angle units, logs/ln/exponentials, powers/roots, fractions, factorial, reciprocal, absolute value, constants and scientific notation. The full scientific keypad, expression editor, secondary functions, display controls and calculator interface belong to Phase 3. Basic Calculator remains simple.

**Phase 2 sign-off:** Not currently approved. Historical tests passed on 15 December, but all six jobs failed in the 19 December run and again in the 24 December run on `chatgpt-development`. Native calculator NDD UI execution is not a gate. Scientific expression-entry/fraction-keypad/display workflows remain Phase 3.

## Phase 3 — Calculator and Math tools
**Status: Not started. Open only after Phase 2 exit checks are met and the user agrees to begin.**
- [ ] Complete the Basic and Scientific Calculator experiences using the existing project design.
- [ ] Scientific keypad, contextual functions, expression editing, secondary functions and useful display controls.
- [ ] Integrate Phase 2 verified scientific engine functions into the scientific calculator UI.
- [ ] Algebra Solver for supported simplification, expansion, factoring, equations, systems and inequalities.
- [ ] Graphing Calculator: function plots, axes/grid/labels, zoom, pan, reset, ranges, multiple functions and coordinate inspection.
- [ ] Mathematics Problem Solver with supported working and verification.
- [ ] Concise searchable Mathematics Reference catalogue.
- [ ] Contextual Mathematics keyboard.
- [ ] Review advanced math modes as scoped features: complex numbers, statistics/distributions, base-N, tables, matrices and vectors. Define individual acceptance tests before implementation.
- [ ] Review scientific display options: normal/fixed/scientific/engineering notation, precision, separators, fraction/decimal presentation and answer-variable behaviour.
- [ ] Review equation and inequality solving modes as actual working workflows, not decorative mode tiles.
- [ ] Graph options may include Cartesian, polar and parametric plots, multiple curves, grid/axes/labels, line/dot styles, range/step controls, zoom and graph appearance settings.
- [ ] Calculator preferences may include angle units, result formatting, keyboard layout, key legends, input behaviour, font/accessibility preferences and sound/haptics where appropriate.
- [ ] Preserve the user's simple Basic Calculator: no full editable expression box; provide a direct shortcut to Scientific Calculator.

## Phase 4 — Physics engine and workspace
- [ ] Physics formula/data model and solver workflow.
- [ ] Units, dimensional analysis and consistency checks.
- [ ] Concise Physics Reference catalogue and Physics keyboard.
- [ ] Physics calculation tests and verified working.
- [ ] Reuse shared mathematical engine functions without mixing subject-specific assumptions.
- [ ] Chemistry periodic table and chemistry calculations are future subject expansion, not part of the current Physics workspace.

## Phase 5 — General tools and local data
- [ ] Unit converter and currency converter, with typed amount input and honest cached-rate freshness.
- [ ] Local calculation history, saved solutions, favourites and notes.
- [ ] Keep calculation History distinct from calculator Memory.
- [ ] Implement the agreed multi-entry numerical Memory: every M+ adds a separate number; M− and RCL open a value picker; STO saves the displayed number; MC manages/deletes entries; no fixed M1/M2/M3 slots.
- [ ] Memory stores numeric results only; History stores expressions and calculation records. Persist Memory locally until entries are deleted.
- [ ] The agreed multi-entry Memory design is not yet verified as implemented; the current inspected calculator hook still uses a single numeric memory accumulator.

## Phase 6 — Input and assistant capabilities
- [ ] Local OCR/camera expression recognition where device support allows, with editable recognition preview.
- [ ] Scan-and-paste / scan-and-calculate / draw-expression workflows only when recognition can be corrected before submission.
- [ ] Voice input with editable transcript.
- [ ] Offline deterministic Mathematics/Physics helper capabilities; no online AI or AI API.

## Phase 7 — Quality and supporting packs
- [ ] Audit Calculator Packs; ensure every visible tool performs real calculations.
- [ ] Optional mistake detection only where supported and honestly qualified.
- [ ] Copy/share support and optional local Math/Physics question collections.
- [ ] No engagement pressure, reminders or notification system.

## Phase 8 — Responsive polish and platform builds
- [ ] Phone, tablet, laptop and desktop QA.
- [ ] Accessibility, performance and offline verification.
- [ ] Android Capacitor build and desktop Tauri evaluation.
- [ ] Refine display, keyboard and graph settings for supported viewport sizes without hiding essential controls.

## Phase 9 — Future STEM expansion
- [ ] Engineering, Chemistry, Technology/Computing and other modular STEM subjects.
- [ ] Begin only after the current Mathematics and Physics core is stable and tested.
- [ ] Chemistry-specific items such as periodic table, stoichiometry and pH tools belong here, not in current Phase 2.

## Phase 10 — Reserved roadmap capacity
- [ ] Reserved for future approved enhancements after review.
- [ ] Do not displace current core work or assign features here automatically.

## Phase 11 — Casio-inspired calculator refinement
**Status: Planned / deferred final refinement. Do not begin until explicitly scheduled.**
- [ ] Refine the existing Basic Calculator layout while preserving its identity; fixed/non-movable controls and improved vertical use of space.
- [ ] Refine the Scientific Calculator layout using selected useful interaction/arrangement ideas from the supplied Casio screenshots, without copying the Casio interface wholesale.
- [ ] Complete responsive/device QA and regression tests after layout refinement.
- [ ] Keep the complete Casio screenshot feature inventory as a reference catalogue, but assign each functional feature to the phase where it belongs (Phases 2–9) rather than postponing all of it to Phase 11.
- [ ] Phase 11 is primarily the final interface/layout refinement and compatibility pass, not a bucket for all scientific mathematics features.


## Casio reference feature placement summary
| Casio-derived feature group | NovaCalc phase |
|---|---|
| Scientific calculation algorithms: trig, inverse trig, logs, exponentials, powers, roots, factorial, fractions, constants, correct errors | Phase 2 engine; Phase 3 UI |
| Scientific keypad, SHIFT/ALPHA/secondary functions, expression editing, fractions/decimal toggle, Ans, ENG and scientific display | Phase 3 |
| Complex, statistics/distributions, base-N, table, matrix and vector modes | Phase 3 scope review; implement only with defined tests |
| Equation, polynomial, simultaneous-equation and inequality workflows | Phase 2 engine foundations; Phase 3 solver UI |
| Cartesian/polar/parametric graphing and graph controls | Phase 3 |
| Mathematics formulas/reference library | Phase 3 |
| Physics formula/reference catalogue and dimensional data | Phase 4 |
| Unit and currency conversion | Phase 5 |
| Local camera/OCR and draw/scan expression workflows | Phase 6 |
| Voice input and deterministic offline assistant capabilities | Phase 6 |
| Notebook, saved results, favourites and calculation history | Phase 5 |
| Themes, display preferences, keyboard customization, accessibility and device layout validation | Phase 3 for calculator-specific controls; Phase 8 for responsive/release QA |
| Chemistry periodic table and chemistry reference/calculation tools | Phase 9 |
| Final fixed Basic/Scientific calculator layout refinement inspired by Casio references | Phase 11 |

## 24 December 2026 — Phase 2 repair handoff
- Current ChatGPT development branch is `chatgpt-development`.
- Updated Phase 2 and NDD workflow refs to target that branch.
- Corrected NDD fraction/decimal numeric comparison and dynamic catalogue totals (144 cases).
- CI still fails; job logs were unavailable through the current GitHub connection. Phase 2 remains open pending root-cause diagnosis and a clean verification run.
- The live branch list contains an additional `claude-development` branch; preserve it until its purpose is checked.

## 18 December 2026 — Branch consolidation handoff
- The user confirmed the permanent three-branch structure: `main`, `phase-2-core-engine`, and `lovable/nova-development`.
- `phase-2-core-engine` was fast-forwarded to the former `ndd-calculation-suite-v5` tip (commit `4eeb98780c6d47e6983bffed185becd52ad9eb66`), preserving the complete NDD calculation-suite history without a merge.
- The recovered NDD implementation and its automated tests are now on the ChatGPT development branch. Runtime validation and review of alignment with the agreed actual-workspace/key-by-key/manual/continuous/pausable requirements remain outstanding.
- Build and NDD preview configuration must target `phase-2-core-engine`, not a legacy feature branch. User will delete legacy branches only after confirming their important contents have been preserved.
