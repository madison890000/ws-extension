import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = new URL('./bridge-quickcheck.page.js', import.meta.url);
const CURRENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ARTIFACT_PATH = path.resolve(CURRENT_DIR, '../docs/artifacts/bridge-quickcheck-latest.json');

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
    reasons.push("Expected PASS/FAIL status expression missing in quickcheck page script.");
  }

  return reasons;
}

async function writeArtifact(report) {
  await mkdir(path.dirname(ARTIFACT_PATH), { recursive: true });
  await writeFile(ARTIFACT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
}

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

await writeArtifact(report);

if (overallStatus !== 'PASS') {
  console.error('FAIL check:bridge-quick. See docs/artifacts/bridge-quickcheck-latest.json for details.');
  throw new Error(failureReasons.join(' | '));
}

console.log('PASS check:bridge-quick: script exists, UTF-8 (no BOM), and includes required bridge checks.');
console.log('Artifact written: docs/artifacts/bridge-quickcheck-latest.json');
console.log('Usage: copy/paste scripts/bridge-quickcheck.page.js into DevTools Console on logged-in https://web.whatsapp.com/.');