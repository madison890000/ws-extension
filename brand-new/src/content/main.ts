const ROOT_ID = 'ws-brand-new-root';

function ensureRoot(): HTMLDivElement {
  let root = document.getElementById(ROOT_ID) as HTMLDivElement | null;
  if (root) return root;
  root = document.createElement('div');
  root.id = ROOT_ID;
  root.style.position = 'fixed';
  root.style.right = '16px';
  root.style.bottom = '16px';
  root.style.zIndex = '999999';
  root.style.background = '#111b21';
  root.style.color = '#e9edef';
  root.style.padding = '10px 12px';
  root.style.borderRadius = '10px';
  root.style.fontFamily = 'system-ui, sans-serif';
  root.style.fontSize = '12px';
  root.style.boxShadow = '0 4px 14px rgba(0,0,0,.35)';
  document.body.appendChild(root);
  return root;
}

async function render(): Promise<void> {
  const root = ensureRoot();
  const state = await chrome.storage.local.get(['brandNewInstalledAt', 'brandNewLastHeartbeatAt']);
  root.innerHTML = `
    <div><strong>Brand-New Extension Baseline</strong></div>
    <div>Status: pre-login UI loaded</div>
    <div>Installed: ${state.brandNewInstalledAt ? new Date(state.brandNewInstalledAt).toISOString() : 'unknown'}</div>
    <div>Heartbeat: ${state.brandNewLastHeartbeatAt ? new Date(state.brandNewLastHeartbeatAt).toISOString() : 'n/a'}</div>
  `;
}

void render();
