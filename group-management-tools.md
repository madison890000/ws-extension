# Group Management Tools - Legacy Coverage & Greenfield Plan

## Legacy code paths
- `modules/05-group-management/index.js`
- `modules/05-group-management/tools-for-groups.js`
- `modules/05-group-management/clone-group-core.js`

## Legacy behavior summary
- Feature is wired through manifest-loaded scripts and menu/event activation in WhatsApp Web context.
- Runtime behavior depends on WPP/WA-JS bridge availability and WhatsApp DOM selectors.

## Greenfield implementation approach
- Implement as isolated plugin module with typed contract (`capabilities`, `commands`, `state schema`).
- Register plugin in central runtime lifecycle (`init`, `start`, `stop`, `health`).
- Expose feature settings/actions through React surfaces (popup/options/content panel).
- Persist through normalized storage adapter with schema versioning.
- Route network/scheduling through background worker and keep content script UI-focused.

## Acceptance for parity
- Feature appears in runtime registry and UI catalog.
- Commands execute through unified message bus with telemetry events.
- Feature-level config read/write survives extension reload.
- Failures are isolated and visible without breaking other plugins.
