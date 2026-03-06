# Brand-New Extension (React-first)

## Commands
- `npm install`
- `npm run build`
- `npm run check:content-injection`
- `npm run check:bridge-quick`
- `npm run check:release-readiness`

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