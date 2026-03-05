# Brand-New Extension (React-first)

## Commands
- `npm install`
- `npm run build`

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

## Login boundary
- Any chat-action validation beyond runtime health requires WhatsApp login (QR scan by user).
