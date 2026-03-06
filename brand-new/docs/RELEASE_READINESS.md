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
5. Print a machine-readable single-line JSON summary to stdout (CI-friendly, stable keys/order for parsers)

## Exit codes

- `0`: PASS
- `2`: check failure (required checks failed, or release gate not met)
- `3`: artifact missing/corrupt (default mode only, when `bridge-quickcheck-latest.json` is missing or invalid JSON)

## CI-readable stdout summary

The first stdout line is JSON (single line), for example:

```json
{"tool":"check:release-readiness","mode":"default","overallStatus":"PASS","exitCode":0,"failureCategory":null,"reportPath":"docs/artifacts/release-readiness-latest.json","checkStatus":[{"name":"check:bridge-quick","status":"PASS","exitCode":0},{"name":"check:content-injection","status":"PASS","exitCode":0}]}
```

Suggested CI usage: parse line 1 as JSON, then consume `overallStatus`, `exitCode`, and `checkStatus`.

Stability contract: key names and field order of this first-line JSON are intentionally stable for CI comparison/snapshot tests.

## Report schema (minimum)

`release-readiness-latest.json` includes:

- `timestamp`: UTC ISO timestamp of report generation
- `strictCurrentRun`: boolean flag for current-run-only gate mode
- `overallStatus`: `PASS` or `FAIL`
- `exitCode`: `0 | 2 | 3`
- `failureCategory`: `checks-failed | artifact-missing-or-corrupt | release-gate-failed | null`
- `checks`: required npm checks with status, exitCode, duration, summary
  - `checks[*].summary` is a stable JSON string with only: `status`, `mode`, `artifactPath`, `exitCode`
  - noisy npm banner lines are filtered out before summary generation
- `artifacts`: bridge latest/summary snapshot + history file count + report path
  - includes `exists`, `valid`, and `error` for latest/summary artifacts
- `notes`: non-blocking findings (missing files, invalid JSON, non-pass bridge artifact, no history)

## How to interpret

### Default mode

- `overallStatus = PASS`
  - Both required checks passed
  - Latest bridge quickcheck artifact exists, is valid JSON, and is `PASS`
- `overallStatus = FAIL`
  - At least one required check failed, or
  - Latest bridge quickcheck artifact is missing/invalid/not `PASS`

### Strict current run mode (`--strict-current-run` or `RELEASE_READINESS_STRICT_CURRENT_RUN=1`)

- `overallStatus = PASS`
  - All required checks in this run passed
- `overallStatus = FAIL`
  - Any required check in this run failed
- Historical `bridge-quickcheck-latest.json` status is still recorded in artifacts/notes, but does not block `overallStatus`.

Recommended release gate: only proceed when `overallStatus` is `PASS`, and pick mode according to your release policy.
## GitHub Actions CI

Release readiness is automated in `.github/workflows/release-readiness.yml`.

Triggers:

- `pull_request`
- `push` to `main`

CI steps:

1. `npm ci`
2. `npm run check:release-readiness`
3. `npm run check:release-readiness:strict`
4. Upload `docs/artifacts/release-readiness-latest.json` as artifact `release-readiness-latest`

This makes every PR and mainline push publish the latest release-readiness report for traceability.