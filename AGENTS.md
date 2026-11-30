# NovaCalc — engineering rules

- All math goes through `src/engine` (normalize → parse → classify → solver → verify); never use `eval()` or add solver logic inside UI components. Why: one tested, offline pipeline for every screen.
- UI calls the engine via `solveAsync` in `src/engine/client.ts` (Web Worker, 5s timeout). Why: heavy inputs must never freeze the app.
- Every solver returns the `EngineResult` contract from `src/engine/types.ts` and must verify its answer. Why: consistent steps/export/history and correctness.
- Add a golden test in `src/engine/__tests__/` for every new solver or bug fix; run `npx vitest run`. Why: prevents math regressions.
- Keep workspace navigation in a shared app shell and subject-specific tools isolated by workspace. Why: Physics and later STEM subjects must extend NovaCalc without replacing its working calculator core.
