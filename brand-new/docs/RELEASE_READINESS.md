# Release Readiness Report

## Command

Run the one-click pre-release acceptance report:

```bash
npm run check:release-readiness
```

The command will:

1. Run required checks:
   - `npm run check:bridge-quick`
   - `npm run check:content-injection`
2. Read latest bridge quickcheck artifacts:
   - `docs/artifacts/bridge-quickcheck-latest.json`
   - `docs/artifacts/bridge-quickcheck-summary.json`
3. Count current bridge history files under `docs/artifacts/history`
4. Output report JSON:
   - `docs/artifacts/release-readiness-latest.json`

## Report schema (minimum)

`release-readiness-latest.json` includes:

- `timestamp`: UTC ISO timestamp of report generation
- `overallStatus`: `PASS` or `FAIL`
- `checks`: required npm checks with status, exitCode, duration, summary
- `artifacts`: bridge latest/summary snapshot + history file count + report path
- `notes`: non-blocking findings (missing files, non-pass bridge artifact, no history)

## How to interpret

- `overallStatus = PASS`
  - Both required checks passed
  - Latest bridge quickcheck artifact exists and is `PASS`
- `overallStatus = FAIL`
  - At least one required check failed, or
  - Latest bridge quickcheck artifact is missing/not `PASS`

Recommended release gate: only proceed when `overallStatus` is `PASS`.