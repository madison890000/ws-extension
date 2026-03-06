import { readFile } from 'node:fs/promises';

const SCRIPT_PATH = new URL('./bridge-quickcheck.page.js', import.meta.url);
const REQUIRED_TOKENS = [
  "sendBridgeCommand('PING')",
  "sendBridgeCommand('GET_RUNTIME_SNAPSHOT')",
  "sendBridgeCommand('RUN_PLUGIN_COMMAND'",
  "pluginId: 'platform-indicator'",
  "Extension context invalidated.",
  "status = failureReasons.length === 0 ? 'PASS' : 'FAIL'"
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const raw = await readFile(SCRIPT_PATH);
assert(!(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf), 'bridge quickcheck script must be UTF-8 without BOM');

const content = raw.toString('utf8');
for (const token of REQUIRED_TOKENS) {
  assert(content.includes(token), `bridge quickcheck script missing token: ${token}`);
}

console.log('PASS check:bridge-quick: script exists, UTF-8 (no BOM), and includes required bridge checks.');
console.log('Usage: copy/paste scripts/bridge-quickcheck.page.js into DevTools Console on logged-in https://web.whatsapp.com/.');
