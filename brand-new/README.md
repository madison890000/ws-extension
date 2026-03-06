# Brand-New Extension (React-first)

## Commands
- `npm install`
- `npm run build`
- `npm run check:content-injection`
- `npm run check:bridge-quick`
- `npm run check:release-readiness` (default, includes latest artifact gate)
- `npm run check:release-readiness:strict` (current run only)

## Output
- `dist/` contains MV3 package.

## Load in Chrome
1. Open `chrome://extensions`
2. Enable Developer mode
3. Load unpacked -> select `brand-new/dist`
4. Open `https://web.whatsapp.com`

## Validation scope
- Popup renders plugin count from runtime snapshot.
- Options page renders React settings shell.
- Content panel renders runtime plugin health list.
- Platform indicator diagnostics are visible and toggleable.
- Number checker runs deterministic offline E.164 candidate validation and persists latest result.

## Login boundary
- Any chat-action validation beyond runtime health requires WhatsApp login (QR scan by user).

## Release readiness docs
- `docs/RELEASE_READINESS.md`
- Output report: `docs/artifacts/release-readiness-latest.json`

Strict mode can also be enabled via env var: `RELEASE_READINESS_STRICT_CURRENT_RUN=1 npm run check:release-readiness`.

## CI release readiness workflow
- Workflow file: `.github/workflows/release-readiness.yml`
- Trigger conditions:
  - Pull requests (all branches)
  - Push to `main`
- CI runs both checks after dependency installation:
  - `npm run check:release-readiness`
  - `npm run check:release-readiness:strict`
- CI artifact upload:
  - Artifact name: `release-readiness-latest`
  - Artifact source: `docs/artifacts/release-readiness-latest.json`

## CI-friendly release-readiness output
- First stdout line is a single-line JSON summary (machine-readable).
- Exit codes:
  - `0` = PASS
  - `2` = check failed / release gate failed
  - `3` = required artifact missing or corrupted (`bridge-quickcheck-latest.json`, default mode)