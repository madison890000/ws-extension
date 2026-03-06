import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CURRENT_DIR, '..');
const ARTIFACTS_DIR = path.resolve(REPO_ROOT, 'docs/artifacts');
const HISTORY_DIR = path.resolve(ARTIFACTS_DIR, 'history');
const BRIDGE_LATEST_PATH = path.resolve(ARTIFACTS_DIR, 'bridge-quickcheck-latest.json');
const BRIDGE_SUMMARY_PATH = path.resolve(ARTIFACTS_DIR, 'bridge-quickcheck-summary.json');
const REPORT_PATH = path.resolve(ARTIFACTS_DIR, 'release-readiness-latest.json');

const REQUIRED_CHECKS = ['check:bridge-quick', 'check:content-injection'];

const EXIT_CODES = {
  PASS: 0,
  CHECKS_FAILED: 2,
  ARTIFACT_INVALID: 3
};

function parseCliOptions(argv) {
  return {
    strictCurrentRun: argv.includes('--strict-current-run')
  };
}

function parseBooleanEnv(value) {
  if (value == null) {
    return false;
  }

  const normalized = String(value).trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(normalized);
}

function toPosixPath(value) {
  return value.replaceAll('\\', '/');
}

function npmCommand() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

function parseJsonFromLine(line) {
  const candidate = line.trim();
  if (!candidate.startsWith('{') || !candidate.endsWith('}')) {
    return null;
  }

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function toStableCheckSummary(summary) {
  return JSON.stringify({
    status: summary.status,
    mode: summary.mode,
    artifactPath: summary.artifactPath,
    exitCode: summary.exitCode
  });
}

function summarizeOutput(text, fallbackExitCode) {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return toStableCheckSummary({
      status: null,
      mode: null,
      artifactPath: null,
      exitCode: fallbackExitCode
    });
  }

  const jsonObjects = lines
    .map((line) => parseJsonFromLine(line))
    .filter((item) => item && typeof item === 'object');
  const firstObjectWithSignal = jsonObjects.find((item) => (
    typeof item.overallStatus === 'string'
    || typeof item.status === 'string'
    || typeof item.exitCode === 'number'
  ));

  const statusFromText = lines.find((line) => /\b(PASS|FAIL)\b/u.test(line));
  const modeFromText = lines.find((line) => /^mode\s*:/iu.test(line));
  const artifactFromText = lines.find((line) => /^(artifact(\s+written)?|report\s+path)\s*:/iu.test(line));
  const exitFromText = lines.find((line) => /\bexit\s+\d+\b/iu.test(line));

  const stableSummary = {
    status: firstObjectWithSignal?.overallStatus
      ?? firstObjectWithSignal?.status
      ?? (statusFromText ? (statusFromText.match(/\b(PASS|FAIL)\b/u)?.[1] ?? null) : null),
    mode: firstObjectWithSignal?.mode
      ?? (modeFromText ? modeFromText.replace(/^mode\s*:/iu, '').trim() : null),
    artifactPath: firstObjectWithSignal?.reportPath
      ?? firstObjectWithSignal?.artifactPath
      ?? firstObjectWithSignal?.outputPath
      ?? (artifactFromText ? artifactFromText.replace(/^(artifact(\s+written)?|report\s+path)\s*:/iu, '').trim() : null),
    exitCode: typeof firstObjectWithSignal?.exitCode === 'number'
      ? firstObjectWithSignal.exitCode
      : (exitFromText ? Number.parseInt(exitFromText.match(/\bexit\s+(\d+)\b/iu)?.[1] ?? '', 10) : fallbackExitCode)
  };

  if (!Number.isFinite(stableSummary.exitCode)) {
    stableSummary.exitCode = fallbackExitCode;
  }

  return toStableCheckSummary(stableSummary);
}

function runNpmScript(name) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const child = spawn(`${npmCommand()} run ${name}`, {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: true
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', (code) => {
      const combined = `${stdout}\n${stderr}`.trim();
      const durationMs = Date.now() - startedAt;
      resolve({
        name,
        status: code === 0 ? 'PASS' : 'FAIL',
        exitCode: code ?? 1,
        durationMs,
        summary: summarizeOutput(combined, code ?? 1)
      });
    });
  });
}

async function readJsonArtifact(filePath) {
  try {
    const text = await readFile(filePath, 'utf8');
    return {
      exists: true,
      valid: true,
      data: JSON.parse(text),
      error: null
    };
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return {
        exists: false,
        valid: false,
        data: null,
        error: 'missing'
      };
    }

    return {
      exists: true,
      valid: false,
      data: null,
      error: error instanceof Error ? error.message : 'invalid json'
    };
  }
}

async function countHistoryFiles() {
  try {
    const files = await readdir(HISTORY_DIR);
    return files.filter((name) => name.startsWith('bridge-quickcheck-') && name.endsWith('.json')).length;
  } catch {
    return 0;
  }
}

async function writeReport(report) {
  await mkdir(path.dirname(REPORT_PATH), { recursive: true });
  await writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
}

const cliOptions = parseCliOptions(process.argv.slice(2));
const strictCurrentRun = cliOptions.strictCurrentRun || parseBooleanEnv(process.env.RELEASE_READINESS_STRICT_CURRENT_RUN);

const timestamp = new Date().toISOString();
const checkResults = [];
for (const scriptName of REQUIRED_CHECKS) {
  checkResults.push(await runNpmScript(scriptName));
}

const bridgeLatest = await readJsonArtifact(BRIDGE_LATEST_PATH);
const bridgeSummary = await readJsonArtifact(BRIDGE_SUMMARY_PATH);
const historyFileCount = await countHistoryFiles();

const notes = [];
if (!bridgeLatest.exists) {
  notes.push('Missing docs/artifacts/bridge-quickcheck-latest.json');
}
if (bridgeLatest.exists && !bridgeLatest.valid) {
  notes.push('Corrupted docs/artifacts/bridge-quickcheck-latest.json (invalid JSON).');
}
if (!bridgeSummary.exists) {
  notes.push('Missing docs/artifacts/bridge-quickcheck-summary.json');
}
if (bridgeSummary.exists && !bridgeSummary.valid) {
  notes.push('Corrupted docs/artifacts/bridge-quickcheck-summary.json (invalid JSON).');
}
if (bridgeLatest.valid && bridgeLatest.data?.overallStatus !== 'PASS') {
  notes.push('Latest bridge quickcheck is not PASS.');
}
if (historyFileCount === 0) {
  notes.push('No bridge quickcheck history files detected.');
}
if (strictCurrentRun) {
  notes.push('Strict current run mode enabled: overallStatus ignores historical latest artifact status.');
}

const hasFailedCheck = checkResults.some((item) => item.status !== 'PASS');
const bridgeLatestUsable = bridgeLatest.exists && bridgeLatest.valid;
const bridgeArtifactPass = bridgeLatestUsable && bridgeLatest.data?.overallStatus === 'PASS';

const overallStatus = strictCurrentRun
  ? (hasFailedCheck ? 'FAIL' : 'PASS')
  : (!hasFailedCheck && bridgeArtifactPass ? 'PASS' : 'FAIL');

let failureCategory = null;
if (overallStatus === 'FAIL') {
  if (hasFailedCheck) {
    failureCategory = 'checks-failed';
  } else if (!strictCurrentRun && !bridgeLatestUsable) {
    failureCategory = 'artifact-missing-or-corrupt';
  } else {
    failureCategory = 'release-gate-failed';
  }
}

const exitCode = overallStatus === 'PASS'
  ? EXIT_CODES.PASS
  : (failureCategory === 'artifact-missing-or-corrupt' ? EXIT_CODES.ARTIFACT_INVALID : EXIT_CODES.CHECKS_FAILED);

const report = {
  timestamp,
  strictCurrentRun,
  overallStatus,
  exitCode,
  failureCategory,
  checks: checkResults.map((item) => ({
    name: item.name,
    status: item.status,
    exitCode: item.exitCode,
    durationMs: item.durationMs,
    summary: item.summary
  })),
  artifacts: {
    bridgeQuickcheckLatest: {
      path: toPosixPath(path.relative(REPO_ROOT, BRIDGE_LATEST_PATH)),
      exists: bridgeLatest.exists,
      valid: bridgeLatest.valid,
      error: bridgeLatest.error,
      timestamp: bridgeLatest.data?.timestamp ?? null,
      overallStatus: bridgeLatest.data?.overallStatus ?? null,
      failureReasons: Array.isArray(bridgeLatest.data?.failureReasons) ? bridgeLatest.data.failureReasons : []
    },
    bridgeQuickcheckSummary: {
      path: toPosixPath(path.relative(REPO_ROOT, BRIDGE_SUMMARY_PATH)),
      exists: bridgeSummary.exists,
      valid: bridgeSummary.valid,
      error: bridgeSummary.error,
      generatedAt: bridgeSummary.data?.generatedAt ?? null,
      recentCount: Array.isArray(bridgeSummary.data?.recent) ? bridgeSummary.data.recent.length : 0
    },
    history: {
      path: toPosixPath(path.relative(REPO_ROOT, HISTORY_DIR)),
      fileCount: historyFileCount
    },
    releaseReadinessReport: {
      path: toPosixPath(path.relative(REPO_ROOT, REPORT_PATH))
    }
  },
  notes
};

await writeReport(report);

const stdoutSummary = {
  tool: 'check:release-readiness',
  timestamp,
  mode: strictCurrentRun ? 'strict-current-run' : 'default',
  overallStatus,
  exitCode,
  failureCategory,
  reportPath: toPosixPath(path.relative(REPO_ROOT, REPORT_PATH)),
  checkStatus: checkResults.map((item) => ({
    name: item.name,
    status: item.status,
    exitCode: item.exitCode
  }))
};

console.log(JSON.stringify(stdoutSummary));

if (overallStatus === 'PASS') {
  console.log('PASS check:release-readiness');
  console.log(`Mode: ${strictCurrentRun ? 'strict-current-run' : 'default'}`);
  console.log(`Artifact written: ${toPosixPath(path.relative(REPO_ROOT, REPORT_PATH))}`);
} else {
  console.error(`FAIL check:release-readiness (exit ${exitCode}). See docs/artifacts/release-readiness-latest.json for details.`);
  process.exitCode = exitCode;
}