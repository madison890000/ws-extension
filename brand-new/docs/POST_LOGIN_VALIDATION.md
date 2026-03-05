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
- If missing while A is present: likely stale tab or host permission mismatch.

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

## Failure triage matrix
1. A fails -> extension not loaded in current browser profile.
2. A passes, C fails -> refresh WhatsApp tab once and re-check C/D/E.
3. C passes, E fails -> background bus issue; inspect `PING`/`GET_RUNTIME_SNAPSHOT` responses.
4. D passes, G fails -> popup bundle/runtime issue; rebuild and reload extension.

## Current run result
- A: pass
- B: pass
- C: fail (root missing on inspected tab)
- D/E/F: blocked by C
- G: implemented in code; live popup open for `chrome-extension://` blocked by current automation protocol.

## Notes
This checklist is deterministic and script-friendly for future CI-style browser automation.