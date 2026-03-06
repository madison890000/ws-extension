import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = new URL('./bridge-quickcheck.page.js', import.meta.url);
const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACTS_DIR = path.resolve(CURRENT_DIR, '../docs/artifacts');
const HISTORY_DIR = path.resolve(ARTIFACTS_DIR, 'history');
const LATEST_ARTIFACT_PATH = path.resolve(ARTIFACTS_DIR, 'bridge-quickcheck-latest.json');
const SUMMARY_ARTIFACT_PATH = path.resolve(ARTIFACTS_DIR, 'bridge-quickcheck-summary.json');
const HISTORY_PREFIX = 'bridge-quickcheck-';
const HISTORY_SUFFIX = '.json';
const DEFAULT_SUMMARY_RECENT_LIMIT = 10;
const DEFAULT_HISTORY_MAX_KEEP = 200;
const ENV_RECENT_LIMIT = 'BRIDGE_QUICKCHECK_RECENT_LIMIT';
const ENV_HISTORY_MAX_KEEP = 'BRIDGE_QUICKCHECK_HISTORY_MAX';

const TOKEN_BY_CHECK = {
  PING: "sendBridgeCommand('PING')",
  SNAPSHOT: "sendBridgeCommand('GET_RUNTIME_SNAPSHOT')",
  PLATFORM: "sendBridgeCommand('RUN_PLUGIN_COMMAND'"
};

function hasBom(raw) {
  return raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf;
}

function createCheckStatus(content) {
  return Object.fromEntries(
    Object.entries(TOKEN_BY_CHECK).map(([checkName, token]) => [
      checkName,
      {
        status: content.includes(token) ? 'PASS' : 'FAIL',
        requiredToken: token
      }
    ])
  );
}

function collectFailureReasons({ bomDetected, checks, content }) {
  const reasons = [];

  if (bomDetected) {
    reasons.push('bridge-quickcheck.page.js must be UTF-8 without BOM');
  }

  for (const [checkName, result] of Object.entries(checks)) {
    if (result.status === 'FAIL') {
      reasons.push(`${checkName} token missing: ${result.requiredToken}`);
    }
  }

  if (!content.includes("pluginId: 'platform-indicator'")) {
    reasons.push("PLATFORM plugin id missing: pluginId: 'platform-indicator'");
  }

  if (!content.includes('Extension context invalidated.')) {
    reasons.push('Expected invalidated-context hint missing: Extension context invalidated.');
  }

  if (!content.includes("status = failureReasons.length === 0 ? 'PASS' : 'FAIL'")) {
    reasons.push('Expected PASS/FAIL status expression missing in quickcheck page script.');
  }

  return reasons;
}

function makeTimestampForFilename(isoTimestamp) {
  return isoTimestamp.replaceAll(':', '-').replaceAll('.', '-');
}

function toHistoryFileName(isoTimestamp) {
  return `${HISTORY_PREFIX}${makeTimestampForFilename(isoTimestamp)}${HISTORY_SUFFIX}`;
}

function parseHistoryTimestampFromFileName(fileName) {
  if (!fileName.startsWith(HISTORY_PREFIX) || !fileName.endsWith(HISTORY_SUFFIX)) {
    return null;
  }

  const stamped = fileName.slice(HISTORY_PREFIX.length, -HISTORY_SUFFIX.length);
  if (!stamped) {
    return null;
  }

  const match = stamped.match(/^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/);
  if (!match) {
    return null;
  }

  const [, day, hh, mm, ss, mmm] = match;
  const isoTimestamp = `${day}T${hh}:${mm}:${ss}.${mmm}Z`;
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return isoTimestamp;
}

function parsePositiveInt(value, label) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer. Received: ${value}`);
  }
  return parsed;
}

function getCliValue(name) {
  const args = process.argv.slice(2);
  const prefix = `--${name}=`;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === `--${name}`) {
      return args[index + 1];
    }

    if (arg.startsWith(prefix)) {
      return arg.slice(prefix.length);
    }
  }

  return undefined;
}

function resolveLimits() {
  const cliRecent = getCliValue('recent');
  const cliHistoryMax = getCliValue('history-max');

  const recentLimitValue = cliRecent ?? process.env[ENV_RECENT_LIMIT] ?? DEFAULT_SUMMARY_RECENT_LIMIT;
  const historyMaxKeepValue = cliHistoryMax ?? process.env[ENV_HISTORY_MAX_KEEP] ?? DEFAULT_HISTORY_MAX_KEEP;

  return {
    recentLimit: parsePositiveInt(recentLimitValue, 'recent limit'),
    historyMaxKeep: parsePositiveInt(historyMaxKeepValue, 'history max keep')
  };
}

async function writeJson(filePath, data) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

async function writeArtifacts(report) {
  const historyFileName = toHistoryFileName(report.timestamp);
  const historyPath = path.join(HISTORY_DIR, historyFileName);

  await Promise.all([
    writeJson(LATEST_ARTIFACT_PATH, report),
    writeJson(historyPath, report)
  ]);

  return historyPath;
}

async function listHistoryCandidates() {
  await mkdir(HISTORY_DIR, { recursive: true });
  const files = await readdir(HISTORY_DIR);

  return files
    .map((fileName) => ({
      fileName,
      isoTimestamp: parseHistoryTimestampFromFileName(fileName)
    }))
    .filter((item) => item.isoTimestamp)
    .sort((a, b) => new Date(b.isoTimestamp).getTime() - new Date(a.isoTimestamp).getTime());
}

async function pruneHistory(maxKeep) {
  const candidates = await listHistoryCandidates();
  const toDelete = candidates.slice(maxKeep);

  await Promise.all(
    toDelete.map((entry) => rm(path.join(HISTORY_DIR, entry.fileName), { force: true }))
  );

  return {
    keptCount: Math.min(candidates.length, maxKeep),
    deletedCount: toDelete.length
  };
}

async function loadRecentHistory(limit) {
  const candidates = (await listHistoryCandidates()).slice(0, limit);

  const entries = [];
  for (const candidate of candidates) {
    const filePath = path.join(HISTORY_DIR, candidate.fileName);
    const json = JSON.parse(await readFile(filePath, 'utf8'));
    entries.push({
      timestamp: json.timestamp ?? candidate.isoTimestamp,
      overallStatus: json.overallStatus ?? 'UNKNOWN',
      failureReasons: Array.isArray(json.failureReasons) ? json.failureReasons : []
    });
  }

  return entries;
}

function buildSummary(entries, limits) {
  const failureReasonCounts = {};

  for (const entry of entries) {
    for (const reason of entry.failureReasons) {
      failureReasonCounts[reason] = (failureReasonCounts[reason] ?? 0) + 1;
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    recentLimit: limits.recentLimit,
    historyMaxKeep: limits.historyMaxKeep,
    recent: entries.map((entry) => ({
      timestamp: entry.timestamp,
      overallStatus: entry.overallStatus,
      failureReasons: entry.failureReasons
    })),
    failureReasonCounts
  };
}

const limits = resolveLimits();
const raw = await readFile(SCRIPT_PATH);
const content = raw.toString('utf8');
const checks = createCheckStatus(content);
const bomDetected = hasBom(raw);
const failureReasons = collectFailureReasons({ bomDetected, checks, content });
const overallStatus = failureReasons.length === 0 ? 'PASS' : 'FAIL';

const report = {
  timestamp: new Date().toISOString(),
  overallStatus,
  checks,
  failureReasons
};

const historyPath = await writeArtifacts(report);
const pruneResult = await pruneHistory(limits.historyMaxKeep);
const recentHistory = await loadRecentHistory(limits.recentLimit);
const summary = buildSummary(recentHistory, limits);
await writeJson(SUMMARY_ARTIFACT_PATH, summary);

if (overallStatus !== 'PASS') {
  console.error('FAIL check:bridge-quick. See docs/artifacts/bridge-quickcheck-latest.json for details.');
  throw new Error(failureReasons.join(' | '));
}

console.log('PASS check:bridge-quick: script exists, UTF-8 (no BOM), and includes required bridge checks.');
console.log('Artifact written: docs/artifacts/bridge-quickcheck-latest.json');
console.log(`Archive written: ${path.relative(path.resolve(CURRENT_DIR, '..'), historyPath).replaceAll('\\', '/')}`);
console.log(`History retention: kept ${pruneResult.keptCount} (max ${limits.historyMaxKeep}), deleted ${pruneResult.deletedCount}.`);
console.log(`Summary written: docs/artifacts/bridge-quickcheck-summary.json (recent=${limits.recentLimit})`);
console.log('Usage: copy/paste scripts/bridge-quickcheck.page.js into DevTools Console on logged-in https://web.whatsapp.com/.');