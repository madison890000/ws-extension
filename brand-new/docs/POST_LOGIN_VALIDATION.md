# Post-login validation notes (2026-03-06)

## Scope
Validated clean-slate extension behavior for authenticated WhatsApp Web with dist loaded from:

- `F:\ws-extension\brand-new\dist`

## Runtime checks implemented

1. **Content script and UI injection**
   - Injects floating `WhatsUp+ Runtime Monitor` panel.
   - Detects post-login state using WhatsApp chat list selectors.
   - Shows active chat title and unread count approximation.
   - Supports manual refresh and hide/toggle (`Ctrl+Shift+Y`).

2. **Message bus health**
   - Content script sends `PING` to background service worker.
   - Background returns `PONG`; panel shows bus health and latency.
   - Snapshot persisted to `chrome.storage.local.brandNewLastSnapshot`.

3. **Service worker health path**
   - `GET_HEALTH` support added for typed health payload.
   - Heartbeat alarm writes `brandNewLastHeartbeatAt` every 5 minutes.

## Build evidence

- Command: `npm run build`
- Result: success (vite + manifest copy)
- Updated bundle includes:
  - `dist/assets/content.js`
  - `dist/assets/background.js`
  - `dist/manifest.json`

## Browser validation status

- **Code-level and build-level validation: completed**
- **Live tab instrumentation via OpenClaw browser relay:** blocked until Chrome relay tab is attached (OpenClaw extension badge ON on WhatsApp tab).

Once relay is attached, verify quickly:

1. Open WhatsApp Web logged-in tab.
2. Confirm runtime monitor panel appears.
3. Confirm `Login: Authenticated` and `Message bus: healthy`.
4. Open a chat and verify active title updates.
5. Check unread counter changes when unread badges change.
