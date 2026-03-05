# Feature Inventory (Legacy Extension)

Scope: `F:/ws-extension`

## Inventory
1. **Core Bootstrap & Runtime** (`core-bootstrap-runtime`)
2. **Menu & UX Shell** (`menu-ux-shell`)
3. **Send to Non-Contact** (`send-to-non-contact`)
4. **Message Broadcast** (`message-broadcast`)
5. **Automation Rules** (`automation-rules`)
6. **Group Management Tools** (`group-management-tools`)
7. **Group Single-Link** (`group-single-link`)
8. **Contact Export** (`contact-export`)
9. **Number Checker** (`number-checker`)
10. **Post Status** (`post-status`)
11. **Privacy Manager** (`privacy-manager`)
12. **Analytics Dashboard** (`analytics-dashboard`)
13. **Backup/Restore Manager** (`backup-restore-manager`)
14. **Extension Options** (`extension-options`)
15. **AI Assistant** (`ai-assistant`)
16. **Message Translator** (`message-translator`)
17. **Auto Update** (`auto-update`)
18. **Platform Indicator** (`platform-indicator`)
19. **Group Commands** (`group-commands`)
20. **Sync Manager** (`sync-manager`)

## Architectural Observations
- Monolithic content-script loading from `manifest.json` with many globally-scoped scripts.
- Feature activation primarily from `js/mainscript.js` menu handlers and custom DOM events.
- Mixed state stores: `localStorage`, `chrome.storage`, in-memory singletons, and some module-local stores.
- Runtime coupling to WhatsApp internals and WPP/WA-JS bridges.
- Significant technical debt from duplicate files, migration shims, and compatibility patches.
