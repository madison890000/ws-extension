# Bridge quick check (dev tool)

Use this quickcheck on a logged-in `https://web.whatsapp.com/` tab after reloading the unpacked extension.

## What it verifies
The script runs three page→content bridge requests and reports unified `PASS` / `FAIL`:

1. `PING`
2. `GET_RUNTIME_SNAPSHOT`
3. `RUN_PLUGIN_COMMAND` for `platform-indicator` (`GET_PLATFORM_INFO`)

It also detects and reports `Extension context invalidated.` with a direct recovery hint.

## Files
- Browser snippet: `scripts/bridge-quickcheck.page.js`
- Local guard script: `scripts/check-bridge-quick.mjs`

## npm command
```bash
npm run check:bridge-quick
```

Expected output:
- `PASS check:bridge-quick: ...`

This command validates the quickcheck script is present, UTF-8 without BOM, and includes required bridge checks.

## Run on page (logged-in WhatsApp)
1. Open DevTools Console on `https://web.whatsapp.com/`.
2. Paste the full content of `scripts/bridge-quickcheck.page.js`.
3. Press Enter.

Result appears in console as:
- `[bridge-quickcheck] PASS ...`
- or `[bridge-quickcheck] FAIL ...` with `failureReasons`.

## Failure handling
If any result contains `Extension context invalidated.`:
1. Reload unpacked extension in `chrome://extensions`.
2. Refresh WhatsApp tab.
3. Rerun quickcheck.
