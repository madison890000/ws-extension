import { readFile } from 'node:fs/promises';

const MANIFEST_PATH = new URL('../public/manifest.json', import.meta.url);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const raw = await readFile(MANIFEST_PATH, 'utf8');
const manifest = JSON.parse(raw);

assert(manifest.manifest_version === 3, 'manifest_version must be 3');
assert(Array.isArray(manifest.host_permissions), 'host_permissions must be an array');
assert(manifest.host_permissions.includes('https://web.whatsapp.com/*'), 'host_permissions must include https://web.whatsapp.com/*');

const permissions = manifest.permissions ?? [];
assert(permissions.includes('scripting'), 'permissions must include scripting');
assert(permissions.includes('tabs'), 'permissions must include tabs');

const cs = (manifest.content_scripts ?? []).find((item) =>
  Array.isArray(item.matches) && item.matches.includes('https://web.whatsapp.com/*')
);
assert(Boolean(cs), 'content_scripts must include a WhatsApp match entry');
assert(cs.run_at === 'document_idle', 'content_scripts WhatsApp entry run_at must be document_idle');
assert(cs.all_frames === false, 'content_scripts WhatsApp entry all_frames must be false');
assert(cs.match_about_blank === false, 'content_scripts WhatsApp entry match_about_blank must be false');
assert(Array.isArray(cs.js) && cs.js.includes('assets/content.js'), 'content_scripts WhatsApp entry must include assets/content.js');

console.log('PASS check-content-injection: manifest injection configuration is deterministic.');