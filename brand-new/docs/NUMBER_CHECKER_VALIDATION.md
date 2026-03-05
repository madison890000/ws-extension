# Number Checker plugin validation

Date: 2026-03-06
Scope: `brand-new` runtime plugin increment after platform-indicator

## Implemented commands
- `GET_STATUS`
- `SET_ENABLED` `{ enabled: boolean }`
- `VALIDATE_NUMBER` `{ input: string, defaultCountryCode?: string }`
- `GET_LAST_RESULT`

## Persistence keys
- `plugin:number-checker:enabled`
- `plugin:number-checker:last-result`

## Deterministic rules
- Offline-only normalization (`trim`, digit extraction).
- E.164 candidate generation with bounded digit checks.
- Valid when total digits are 8-15, country code is non-zero, subscriber part has 4-14 digits.
- No network, no relay, no external API calls.

## Popup diagnostics
- `ws-number-checker-enabled`
- `ws-number-checker-input`
- `ws-number-checker-result`
- `ws-number-checker-reason`

## Content diagnostics
- `ws-number-checker-inline`
- `ws-number-checker-inline-input`
- `ws-number-checker-inline-result`

## Quick manual check
1. Build: `npm run build`
2. Reload unpacked extension from `brand-new/dist`.
3. Open popup, input `021 123 4567`, click **Validate number**.
4. Expected: valid candidate like `+64211234567`.
5. Close/reopen popup and refresh diagnostics.
6. Expected: last result persists.
7. Disable Number checker and click validate again.
8. Expected: explicit disabled error from runtime command gate.
