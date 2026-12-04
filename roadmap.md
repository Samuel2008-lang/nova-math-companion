# NovaCalc STEM build roadmap

## Phase 1 — Foundation and navigation
- [x] Keep the existing calculator and tools available from responsive navigation.
- [x] Add Mathematics and Physics workspace entry points, with an honest Physics status screen until its solver phase.
- [x] Apply NovaCalc / NovaCalc STEM naming in the app shell and browser metadata.
- [x] Remove reminder notifications and ad placeholders from calculator and personal screens; leave all advertising disabled until approved test-mode placements are built.
- [x] Add a return-to-calculator action from Mathematics tools and make Mathematics navigation open Basic Calculator.
- [x] Make Escape close the phone drawer and never clear Basic or Scientific calculations.
- [x] Give the mobile drawer initial focus, keyboard focus containment, and focus return to the hamburger button.
- [x] Rename the assistant label and add a reusable test command.
- [x] Verify phone, tablet, and desktop navigation and Escape behavior; all 49 engine tests pass and the production build succeeds.
- [x] Run lint; it reports 30 existing errors and 15 warnings outside the updated navigation and calculator files.

## Phase 2 — Core Mathematics Engine
- [ ] Correct parser precedence, unary signs, negative exponents, and percentage/modulo distinction.
- [ ] Add exact rational arithmetic, fraction simplification, and meaningful calculation steps.
- [ ] Implement defined percentage semantics, higher roots, and precise mathematical errors.
- [ ] Make DEG/RAD behavior consistent between the engine and calculator.
- [ ] Route assistant, equation-solving UI, and scientific keypad calculations through the shared engine without losing existing behavior.
- [ ] Add TDD coverage for calculation edge cases and preserve existing linear/quadratic solver behavior.
- [ ] Run focused engine tests, full regression tests, lint, typecheck/build, and relevant browser behavior checks.