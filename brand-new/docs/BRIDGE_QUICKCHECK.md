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
- Latest artifact (auto-generated): `docs/artifacts/bridge-quickcheck-latest.json`
- History artifacts (auto-generated): `docs/artifacts/history/bridge-quickcheck-<timestamp>.json`
- Summary artifact (auto-generated): `docs/artifacts/bridge-quickcheck-summary.json`

## Retention defaults and overrides
- `recent` window default: **10** (summary includes latest 10 runs)
- `history` max keep default: **200** (older files are auto-pruned)

Supported overrides (CLI has priority over env):
- CLI: `--recent=<N>` and `--history-max=<N>`
- Env: `BRIDGE_QUICKCHECK_RECENT_LIMIT` and `BRIDGE_QUICKCHECK_HISTORY_MAX`

Both values must be positive integers.

## npm command
```bash
npm run check:bridge-quick
# alias:
npm run check:bridge-quick:archive
```

Custom examples:
```bash
npm run check:bridge-quick:recent20
npm run check:bridge-quick:history500
npm run check:bridge-quick:custom
npm run check:bridge-quick:env-example
```

Direct CLI/env examples:
```bash
node scripts/check-bridge-quick.mjs --recent=25 --history-max=400
```

```bash
BRIDGE_QUICKCHECK_RECENT_LIMIT=15 BRIDGE_QUICKCHECK_HISTORY_MAX=300 node scripts/check-bridge-quick.mjs
```

Expected output:
- `PASS check:bridge-quick: ...`
- `Artifact written: docs/artifacts/bridge-quickcheck-latest.json`
- `Archive written: docs/artifacts/history/bridge-quickcheck-<timestamp>.json`
- `History retention: kept ... (max ...), deleted ...`
- `Summary written: docs/artifacts/bridge-quickcheck-summary.json (recent=...)`

This command validates the quickcheck script is present, UTF-8 without BOM, and includes required bridge checks.
It rewrites the latest artifact, appends a timestamped history artifact, prunes history above the max keep limit, and rebuilds the summary snapshot.

## Artifact format (delivery evidence)
`docs/artifacts/bridge-quickcheck-latest.json` includes at least:
- `timestamp`
- `overallStatus`
- `checks` (`PING` / `SNAPSHOT` / `PLATFORM`)
- `failureReasons`

`docs/artifacts/history/bridge-quickcheck-<timestamp>.json`:
- same schema as `latest`
- one file per run for traceable history

`docs/artifacts/bridge-quickcheck-summary.json` includes:
- `generatedAt`
- `recentLimit`
- `historyMaxKeep`
- `recent` (latest N runs with `timestamp`, `overallStatus`, `failureReasons`)
- `failureReasonCounts` (aggregated counts from the `recent` window)

Quick read examples:

```bash
cat docs/artifacts/bridge-quickcheck-latest.json
```

```bash
node -e "const r=require('./docs/artifacts/bridge-quickcheck-latest.json'); console.log(r.overallStatus, r.failureReasons)"
```

```bash
ls docs/artifacts/history
```

```bash
cat docs/artifacts/bridge-quickcheck-summary.json
```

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