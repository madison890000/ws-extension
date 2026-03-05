# Group Management Tools - Legacy Implementation Analysis

## Code Paths
- `modules/05-group-management/index.js`
- `modules/05-group-management/tools-for-groups.js`
- `modules/05-group-management/clone-group-core.js`
- `modules/05-group-management/group-events-handler-wajs.js`

## Data Flow
1. Trigger from menu action / startup hook / content script lifecycle.
2. Module entry (`index.js`) validates dependencies and initializes core/UI/storage helpers.
3. Core logic calls WA/WPP bridge APIs and/or manipulates DOM in WhatsApp Web.
4. State persisted via localStorage/chrome.storage/module storage wrappers.
5. UI feedback via toastr/alertify/custom modal components.

## Dependencies
- Runtime globals: `window`, `chrome.runtime`, `chrome.storage`.
- WhatsApp integration: WPP / WA-JS / in-page bridge scripts.
- UI libs: jQuery, toastr, alertify, SweetAlert2, selectize, flatpickr (feature-dependent).

## Risks
- Tight coupling to obfuscated/unstable WhatsApp DOM and internal objects.
- Global namespace collisions and load-order fragility across many scripts.
- Mixed persistence layers can cause config drift and difficult migrations.
- Hard-to-test side effects due to implicit globals and runtime monkey patches.
- Security/privacy exposure from broad host permissions and injected page-world code.
