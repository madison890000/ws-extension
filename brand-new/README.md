# ws-extension brand-new

Clean-slate MV3 extension scaffold using Vite + TypeScript.

## Commands
- `npm install`
- `npm run build`

## Load in Chrome
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select `F:/ws-extension/brand-new/dist`

## Current baseline
- MV3 service worker heartbeat + storage check.
- WhatsApp Web content script overlay proving load before user login.
- Foundation for incremental feature ports.

## Zero-legacy policy
- This implementation is intentionally independent from legacy code paths.
- Legacy repo is used only to verify feature coverage.
- New modules must follow typed contracts, DI boundaries, and test-first acceptance criteria.
