# Feature Inventory (Legacy Analysis -> Greenfield Scope)

Project root: `F:\ws-extension`

This inventory captures the complete feature baseline identified from legacy module naming, menu wiring, and existing root specs. It defines the parity scope for the new implementation in `brand-new/`.

## Feature Set

1. Core Bootstrap Runtime (`core-bootstrap-runtime.md`)
2. Menu UX Shell (`menu-ux-shell.md`)
3. Message Broadcast (`message-broadcast.md`)
4. Automation Rules (`automation-rules.md`)
5. Proxy Network (`proxy-network.md`)
6. Contact Export (`contact-export.md`)
7. Group Management Tools (`group-management-tools.md`)
8. Group Single Link (`group-single-link.md`)
9. Analytics Dashboard (`analytics-dashboard.md`)
10. Multimedia Tools (`multimedia-tools.md`)
11. Webhook Integration (`webhook-integration.md`)
12. Extension Options (`extension-options.md`)
13. Privacy Manager (`privacy-manager.md`)
14. Backup Restore Manager (`backup-restore-manager.md`)
15. Chatbot Flow Builder (`chatbot-flow-builder.md`)
16. AI Assistant (`ai-assistant.md`)
17. Scheduled Messages (`scheduled-messages.md`)
18. Voice Cloning (`voice-cloning.md`)
19. Sticker Maker (`sticker-maker.md`)
20. Group Commands (`group-commands.md`)
21. Group Clone (`group-clone.md`)
22. Message Translator (`message-translator.md`)
23. Auto Update (`auto-update.md`)
24. Number Checker (`number-checker.md`)
25. Post Status (`post-status.md`)
26. Platform Indicator (`platform-indicator.md`)
27. Send to Non Contact (`send-to-non-contact.md`)
28. Private Message (`private-message.md`)
29. Sync Manager (`sync-manager.md`)

## Legacy Constraints Observed

- Legacy extension uses large, tightly-coupled content scripts and implicit load-order behavior.
- WhatsApp Web integration depends on runtime DOM selectors and bridge libraries (WPP/WA-JS style hooks).
- State persistence is mixed (`localStorage`, extension storage, in-memory globals).
- Failure isolation is weak; one failing path can impact unrelated feature flows.

## Greenfield Direction

- Preserve feature intent and user-visible capability, not legacy code structure.
- Use plugin boundaries with typed contracts and health checks.
- Keep React-first surfaces for content panel, popup, and options.
- Move privileged/scheduled/network work to MV3 background service worker.
- Keep content runtime focused on host adaptation and presentation.

## Deliverables Mapping

- Feature inventory: this file (`feature.md`) ✅
- Per-feature implementation approach: one markdown file per feature ✅
- Greenfield architecture design: `brand-new-architecture.md` ✅
- New extension implementation: `brand-new/` (Vite + React + TS) ✅
