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

function summarizeOutput(text) {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return '';
  }

  return lines.slice(-3).join(' | ');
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
        summary: summarizeOutput(combined)
      });
    });
  });
}

async function safeReadJson(filePath) {
  try {
    const text = await readFile(filePath, 'utf8');
    return { exists: true, data: JSON.parse(text) };
  } catch {
    return { exists: false, data: null };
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

const bridgeLatest = await safeReadJson(BRIDGE_LATEST_PATH);
const bridgeSummary = await safeReadJson(BRIDGE_SUMMARY_PATH);
const historyFileCount = await countHistoryFiles();

const notes = [];
if (!bridgeLatest.exists) {
  notes.push('Missing docs/artifacts/bridge-quickcheck-latest.json');
}
if (!bridgeSummary.exists) {
  notes.push('Missing docs/artifacts/bridge-quickcheck-summary.json');
}
if (bridgeLatest.exists && bridgeLatest.data?.overallStatus !== 'PASS') {
  notes.push('Latest bridge quickcheck is not PASS.');
}
if (historyFileCount === 0) {
  notes.push('No bridge quickcheck history files detected.');
}
if (strictCurrentRun) {
  notes.push('Strict current run mode enabled: overallStatus ignores historical latest artifact status.');
}

const hasFailedCheck = checkResults.some((item) => item.status !== 'PASS');
const bridgeArtifactPass = bridgeLatest.exists && bridgeLatest.data?.overallStatus === 'PASS';
const overallStatus = strictCurrentRun
  ? (hasFailedCheck ? 'FAIL' : 'PASS')
  : (!hasFailedCheck && bridgeArtifactPass ? 'PASS' : 'FAIL');

const report = {
  timestamp,
  strictCurrentRun,
  overallStatus,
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
      timestamp: bridgeLatest.data?.timestamp ?? null,
      overallStatus: bridgeLatest.data?.overallStatus ?? null,
      failureReasons: Array.isArray(bridgeLatest.data?.failureReasons) ? bridgeLatest.data.failureReasons : []
    },
    bridgeQuickcheckSummary: {
      path: toPosixPath(path.relative(REPO_ROOT, BRIDGE_SUMMARY_PATH)),
      exists: bridgeSummary.exists,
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

if (overallStatus === 'PASS') {
  console.log('PASS check:release-readiness');
  console.log(`Mode: ${strictCurrentRun ? 'strict-current-run' : 'default'}`);
  console.log(`Artifact written: ${toPosixPath(path.relative(REPO_ROOT, REPORT_PATH))}`);
} else {
  console.error('FAIL check:release-readiness. See docs/artifacts/release-readiness-latest.json for details.');
  process.exitCode = 1;
}