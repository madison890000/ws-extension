# Brand-New Architecture (Clean Slate)

## Goals
- High maintainability with explicit module boundaries.
- Strong testability through dependency injection and adapter interfaces.
- Security-first design with least privilege and strict trust boundaries.
- Deterministic build/release pipeline with reproducible artifacts.

## Technology Baseline
- Build: **Vite** + TypeScript.
- Extension target: Manifest V3.
- UI: lightweight vanilla TS + Lit (optional) for componentized panels.
- State: typed store layer over `chrome.storage.local` with schema versioning.
- Messaging: typed event bus over `chrome.runtime.sendMessage` and `window.postMessage` gateway.
- WhatsApp integration: adapter abstraction with pluggable implementations:
  - `WppAdapter` (WPPConnect-based)
  - `DomAdapter` (DOM-only fallback)

## Layered Architecture
1. **Entry Layer**
   - `background/` service worker (alarms, updates, notifications, jobs)
   - `content/` bootstrap on WhatsApp Web
   - `options/` extension options page
2. **Application Layer**
   - Feature orchestrators (Broadcast, Automation, Status, Privacy, etc.)
   - Use-cases with explicit inputs/outputs and no DOM dependencies
3. **Domain Layer**
   - Pure business entities and validation rules
   - Scheduler rules, message templates, translation policies
4. **Infrastructure Layer**
   - Storage repository adapters
   - WhatsApp API adapters
   - Network clients and auth providers

## Feature Packaging
- Each feature in `src/features/<feature>/` with:
  - `domain/`
  - `application/`
  - `infra/`
  - `ui/`
  - `index.ts`
- Feature registration through a central `FeatureRegistry` and runtime capability checks.

## Security Model
- Strict CSP and no remote code execution.
- Minimal host permissions (`https://web.whatsapp.com/*` and explicit API domains only).
- Sanitized user content rendering.
- Signed update metadata verification.
- Sensitive settings encrypted at rest (WebCrypto + per-install key material).

## Test Strategy
- Unit: Vitest for domain/application logic.
- Contract tests: adapter contracts for WPP/DOM integration.
- Integration: Playwright extension load + pre-login UI checks.
- Regression snapshots for menu and modal rendering.

## Build/Release Workflow
1. `npm run lint && npm run test`
2. `npm run build` emits `dist/` unpacked extension
3. `npm run package` creates versioned zip
4. CI publishes checksum + release notes
5. Manual/CI smoke test against WhatsApp Web pre-login and logged-in paths

## Migration Plan
- Phase A: Stand up new shell + options + storage schema.
- Phase B: Implement core features (menu, non-contact send, broadcast, privacy).
- Phase C: Add advanced modules (status, automation, analytics, AI).
- Phase D: deprecate legacy scripts; run compatibility shim window for one release.
