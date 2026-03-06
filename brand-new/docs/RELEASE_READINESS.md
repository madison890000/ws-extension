# Release Readiness Report

## Command

Run the one-click pre-release acceptance report:

```bash
# Default mode (keeps historical latest-artifact gate)
npm run check:release-readiness

# Strict current run mode (ignore historical latest-artifact status)
npm run check:release-readiness:strict

# Equivalent env toggle
RELEASE_READINESS_STRICT_CURRENT_RUN=1 npm run check:release-readiness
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
- `strictCurrentRun`: boolean flag for current-run-only gate mode
- `overallStatus`: `PASS` or `FAIL`
- `checks`: required npm checks with status, exitCode, duration, summary
- `artifacts`: bridge latest/summary snapshot + history file count + report path
- `notes`: non-blocking findings (missing files, non-pass bridge artifact, no history)

## How to interpret

### Default mode

- `overallStatus = PASS`
  - Both required checks passed
  - Latest bridge quickcheck artifact exists and is `PASS`
- `overallStatus = FAIL`
  - At least one required check failed, or
  - Latest bridge quickcheck artifact is missing/not `PASS`

### Strict current run mode (`--strict-current-run` or `RELEASE_READINESS_STRICT_CURRENT_RUN=1`)

- `overallStatus = PASS`
  - All required checks in this run passed
- `overallStatus = FAIL`
  - Any required check in this run failed
- Historical `bridge-quickcheck-latest.json` status is still recorded in artifacts/notes, but does not block `overallStatus`.

Recommended release gate: only proceed when `overallStatus` is `PASS`, and pick mode according to your release policy.