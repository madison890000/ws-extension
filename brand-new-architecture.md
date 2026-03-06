# Brand-New Architecture (Greenfield, React-first)

## Principles
- No legacy carry-over in code structure; legacy is used only as behavior baseline.
- React-first UX for all extension-controlled surfaces.
- Plugin-first runtime: every feature is a plugin with explicit lifecycle and contracts.
- MV3-compliant separation: background orchestrates privileged work; content handles in-page UX.

## High-level topology
1. **Background Service Worker (Orchestrator)**
   - Owns plugin registry, permissions, alarms/scheduler, network clients, and telemetry.
   - Exposes typed command bus (`runtime.sendMessage`) with strict request/response schemas.
2. **Content Runtime (WhatsApp Web Host)**
   - Injects a single React root and mounts a feature panel/launcher.
   - Uses adapter layer for WhatsApp DOM + WPP hooks (no direct plugin DOM poking).
3. **Popup App (React)**
   - Quick controls, health status, unread telemetry, feature toggles.
4. **Options App (React)**
   - Full settings, API tokens, backup/import/export, diagnostics.
5. **Shared Core**
   - `plugin-sdk`: interfaces, command contracts, lifecycle types.
   - `storage`: versioned schemas + migrations.
   - `events`: typed event bus + audit trail.

## Plugin contract
Each plugin provides:
- `meta`: id, title, category, required permissions.
- `capabilities`: commands/events/storage schema.
- `lifecycle`: `init(ctx)`, `start()`, `stop()`, `health()`.
- `ui`: optional React settings panel + quick actions metadata.

## React UI model
- **Content shell**: docked runtime panel with command palette + per-feature action cards.
- **Popup**: compact status + quick execution of common actions.
- **Options**: tabs for all features, storage inspector, backup/export/import.

## Data and execution flow
1. User action in React UI.
2. UI dispatches typed command to background bus.
3. Background routes to target plugin (or adapter service).
4. Plugin returns structured result and emits telemetry event.
5. UI updates via response + event subscription.

## Reliability and safety
- Per-plugin failure boundary; uncaught plugin errors do not crash global runtime.
- Feature flags and kill-switch in storage for safe rollout.
- Health checks and heartbeat events from each plugin.
- Permission-aware command gate (deny if permission/capability absent).

## Coverage mapping
All legacy baseline features are represented in plugin registry:
- core-bootstrap-runtime, menu-ux-shell, message-broadcast, automation-rules, proxy-network, contact-export, group-management-tools, group-single-link, analytics-dashboard, multimedia-tools, webhook-integration, extension-options, privacy-manager, backup-restore-manager, chatbot-flow-builder, ai-assistant, scheduled-messages, voice-cloning, sticker-maker, group-commands, group-clone, message-translator, auto-update, number-checker, post-status, platform-indicator, send-to-non-contact, private-message, sync-manager.

## Build system
- Vite + TypeScript + React.
- Multi-entry output for: background, content, popup, options.
- Post-build manifest copy and static validation script.
