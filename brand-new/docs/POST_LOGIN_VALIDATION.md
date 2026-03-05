# Post-login validation (deterministic, existing browser session only)

Date: 2026-03-06
Browser mode: Use the already-open user browser session only (no alternate browser mode, no relay permission prompts)
Extension ID (observed): `hefkeancbfmdkibmhjgidhpcpkehfenh`

## Objective
Close the live-injection validation gap using deterministic checks without requesting any additional user action.

## Preconditions
1. Build completed from `F:\ws-extension\brand-new`:
   - `npm run build` exits 0.
2. Unpacked extension loaded from `F:\ws-extension\brand-new\dist` in the already-open browser session.
3. WhatsApp is logged in at `https://web.whatsapp.com/`.

## Reliability controls now implemented
1. Manifest hardening:
   - host permission and content-script match both pinned to `https://web.whatsapp.com/*`.
   - `run_at: document_idle`, `all_frames: false`, `match_about_blank: false`.
2. Background proactive injection:
   - On worker boot (`onInstalled`, `onStartup`, runtime start), execute `assets/content.js` into all currently open WhatsApp tabs.
   - On `tabs.onUpdated` with `status=complete`, re-execute `assets/content.js` for WhatsApp tabs.
3. Content root idempotency guard:
   - Root mount uses `window.__WS_BRAND_NEW_CONTENT_BOOTSTRAPPED__` and fixed `#ws-brand-new-root` so repeat injection is safe.
4. Platform indicator functional plugin:
   - Real plugin commands wired via runtime bus (`GET_STATUS`, `GET_PLATFORM_INFO`, `SET_ENABLED`).
   - Enabled state persisted in `chrome.storage.local`.

## Deterministic checklist

### A) Extension runtime presence
- Browser target list includes service worker URL:
  - `chrome-extension://hefkeancbfmdkibmhjgidhpcpkehfenh/assets/background.js`
- Expected result: **present**.

### B) WhatsApp authenticated shell present
- On WhatsApp tab, selectors present:
  - `div[role="grid"][aria-label="Chat list"]` OR
  - text/heading `WhatsApp` in left rail.
- Expected result: **present**.

### C) Content script injection marker
- On WhatsApp tab, selector:
  - `#ws-brand-new-root`
- Expected result: **present**.
- If missing while A is present: one manual tab refresh once, then re-check C.

### D) React runtime monitor visible
- Within `#ws-brand-new-root`, selector:
  - `[data-testid="ws-runtime-monitor-title"]`
- Expected text contains:
  - `WhatsUp+ Greenfield Runtime`

### E) Runtime bus health
- Selector:
  - `[data-testid="ws-runtime-bus-status"]`
- Expected text pattern:
  - `Bus status: healthy`

### F) Ping diagnostics
- Selector:
  - `[data-testid="ws-runtime-ping"]`
- Expected text pattern:
  - `Ping: <number> ms` or `Ping: n/a` immediately after load.

### G) Popup diagnostics (extension surface)
- Popup page renders fields:
  - `WhatsUp+ Diagnostics`
  - `Active features:`
  - `Runtime ping:`
  - `Version:`
  - `Build:`
  - `Ext ID:`
- Expected result: all fields visible and populated (except transient ping).

### H) Platform indicator diagnostics (new)
- Popup page fields visible:
  - `[data-testid="ws-platform-indicator-enabled"]`
  - `[data-testid="ws-platform-indicator-os"]`
  - `[data-testid="ws-platform-indicator-arch"]`
  - `[data-testid="ws-platform-indicator-nacl"]`
- Expected result: values populated (`enabled yes/no`, and non-empty OS/arch values).
- Toggle action:
  - Click `Disable platform indicator` then `Refresh diagnostics`.
  - Expected: enabled changes to `no` and survives popup reopen/reload.

## Deterministic local guard (source-level)
Run this after edits:

```bash
npm run check:content-injection
```

Expected output:

- `PASS check-content-injection: manifest injection configuration is deterministic.`

## Failure triage matrix
1. A fails -> extension not loaded in current browser profile.
2. A passes, C fails -> refresh WhatsApp tab once and re-check C/D/E.
3. C passes, E fails -> background bus issue; inspect `PING`/`GET_RUNTIME_SNAPSHOT` responses.
4. D passes, G fails -> popup bundle/runtime issue; rebuild and reload extension.
5. G passes, H fails -> `platform-indicator` plugin command/state path issue; inspect `RUN_PLUGIN_COMMAND` response for `platform-indicator`.

## Notes
This checklist is deterministic and script-friendly for future CI-style browser automation.
