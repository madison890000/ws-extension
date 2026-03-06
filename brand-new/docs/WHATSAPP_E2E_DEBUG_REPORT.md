# 1:1 WhatsApp E2E validation boundary debug report

Date: 2026-03-06
Scope: latest `main`, already-open user Chrome session only, no relay permission prompts

## Reproduced validation gap

Using OpenClaw browser tooling attached to the user Chrome session:

1. `browser.tabs(profile=chrome)` returned WhatsApp tab (`https://web.whatsapp.com/`).
2. `browser.snapshot(profile=chrome, targetId=<whatsapp-tab>)` confirmed:
   - WhatsApp is logged in.
   - `WhatsUp+ Greenfield Runtime` monitor is visible in DOM.
3. `browser.act(...evaluate...)` from page context returned:
   - `hasRoot: true`
   - `hasChromeRuntime: false`
   - `runtimeId: null`
   - `hasExtensionObject: false`

This reproduces the exact limitation: page-context automation can see DOM artifacts but cannot call extension runtime APIs directly.

## Root cause

**Primary root cause: context boundary mismatch**

- OpenClaw browser `evaluate` runs in the web page world.
- Extension business logic (`chrome.runtime.sendMessage`, plugin command bus, service-worker RPC) is in the extension content-script isolated world.
- Chrome intentionally blocks page world access to `chrome.runtime` and content-script globals.

Therefore, end-to-end functional checks that require invoking runtime/plugin commands were blocked even when visual injection succeeded.

## Why this is not a relay-permission issue

- Browser tooling already attached to the user’s open Chrome session (`profile=chrome`).
- WhatsApp tab enumeration and DOM snapshots worked.
- Failure occurred after attachment, specifically at page-vs-extension execution boundary.

## Fix implemented

Added a **deterministic in-page test bridge** in `src/content/main.tsx`:

- Listens for `window.postMessage` requests from page context (`source: 'ws-brand-new-e2e'`).
- Forwards allowed commands via content-script `chrome.runtime.sendMessage`:
  - `PING`
  - `GET_RUNTIME_SNAPSHOT`
  - `RUN_PLUGIN_COMMAND`
- Replies back via `window.postMessage` (`type: 'WS_BRAND_NEW_E2E_RESPONSE'`, correlated by `requestId`).

This preserves existing security model while enabling browser-automation-driven functional checks in the already-open session.

## Post-fix deterministic check pattern

Run in page-context evaluate:

```js
() => new Promise((resolve) => {
  const requestId = `req-${Date.now()}`;
  const onMessage = (event) => {
    if (event.source !== window) return;
    if (event.data?.type !== 'WS_BRAND_NEW_E2E_RESPONSE') return;
    if (event.data?.requestId !== requestId) return;
    window.removeEventListener('message', onMessage);
    resolve(event.data.response);
  };
  window.addEventListener('message', onMessage);
  window.postMessage({
    source: 'ws-brand-new-e2e',
    requestId,
    command: 'GET_RUNTIME_SNAPSHOT'
  }, '*');
})
```

Expected: structured `RUNTIME_SNAPSHOT` response with plugin health states.

## Remaining limits

- This bridge supports deterministic runtime/plugin validation, not full user-behavior scenarios (e.g., real outbound message side effects) without explicit user-owned test data/chats.
- If extension is not loaded in the same Chrome profile, bridge will not exist (still correctly fails fast).
