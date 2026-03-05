# Rebuild Tracking (Greenfield React-first)

## Phase Plan
1. **Discovery + feature inventory**
   - Parse `manifest.json` + `modules/*` + `js/*` bootstrap/menu wiring.
   - Produce complete feature list and coverage intent.
2. **Per-feature implementation notes**
   - One root-level `<feature-name>.md` per feature with legacy paths, behavior, risks, and greenfield implementation plan.
3. **Brand-new architecture design**
   - Define plugin-based MV3 architecture with React UI surfaces and typed message bus.
4. **Greenfield implementation (`brand-new/`)**
   - Build React-first extension scaffold with plugin registry, background orchestration, content shell, popup/options pages.
   - Incrementally replace stubs with real plugin implementations.
5. **Build + validation**
   - Build artifacts, static validation, extension-load test instructions, WhatsApp login-dependent test boundary.
6. **Milestone commits**
   - Commit after each functional increment with docs + deterministic validation updates.

## Status
- [x] Skill loaded (`learn-english-dairy-and-silence`).
- [x] Project root confirmed (`F:\ws-extension`).
- [x] Documentation baseline complete.
- [x] Greenfield runtime scaffold complete.
- [x] Deterministic build checks wired (`npm run build`, `npm run check:content-injection`).
- [x] First non-stub plugin implemented (`platform-indicator`: runtime commands + persisted enable state + popup/content diagnostics).
