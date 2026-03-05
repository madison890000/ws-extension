import type { RuntimeRequest, RuntimeResponse, UiSnapshot } from '../shared/types';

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
  root.style.minWidth = '280px';
  root.style.maxWidth = '320px';
  root.style.lineHeight = '1.4';

  document.body.appendChild(root);
  return root;
}

function isLoggedIn(): boolean {
  return Boolean(document.querySelector('[data-testid="chat-list"], #pane-side'));
}

function getActiveChatTitle(): string {
  const fromHeader = document.querySelector('[data-testid="conversation-info-header-chat-title"]')?.textContent?.trim();
  if (fromHeader) return fromHeader;

  const fallback = document.querySelector('header span[dir="auto"]')?.textContent?.trim();
  return fallback || 'No chat selected';
}

function parseUnreadFromAriaLabel(label: string): number {
  const match = label.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 1;
}

function getUnreadChats(): number {
  const badges = Array.from(document.querySelectorAll('[aria-label*="unread" i]'));
  if (badges.length === 0) return 0;

  return badges.reduce((sum, el) => {
    const aria = el.getAttribute('aria-label') || '';
    if (aria) return sum + parseUnreadFromAriaLabel(aria);
    const text = el.textContent?.trim() || '';
    const asNumber = Number.parseInt(text, 10);
    return sum + (Number.isFinite(asNumber) ? asNumber : 1);
  }, 0);
}

function sendRuntimeMessage<T extends RuntimeResponse>(msg: RuntimeRequest, timeoutMs = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    let timeoutId: number | undefined;

    const done = (fn: () => void): void => {
      if (timeoutId) window.clearTimeout(timeoutId);
      fn();
    };

    timeoutId = window.setTimeout(() => {
      done(() => reject(new Error('Runtime message timeout')));
    }, timeoutMs);

    chrome.runtime.sendMessage(msg, (response: T) => {
      const runtimeErr = chrome.runtime.lastError;
      if (runtimeErr) {
        done(() => reject(new Error(runtimeErr.message)));
        return;
      }
      done(() => resolve(response));
    });
  });
}

async function probeBus(): Promise<{ busStatus: 'healthy' | 'down'; latencyMs?: number }> {
  const start = performance.now();
  try {
    const response = await sendRuntimeMessage<RuntimeResponse>({ type: 'PING', sentAt: Date.now() });
    if (response.ok && response.type === 'PONG') {
      return { busStatus: 'healthy', latencyMs: Math.round(performance.now() - start) };
    }
  } catch {
    // ignored, fallback below
  }
  return { busStatus: 'down' };
}

async function collectSnapshot(): Promise<UiSnapshot> {
  const bus = await probeBus();
  return {
    isLoggedIn: isLoggedIn(),
    activeChatTitle: getActiveChatTitle(),
    unreadChats: getUnreadChats(),
    busStatus: bus.busStatus,
    latencyMs: bus.latencyMs,
    generatedAt: Date.now(),
  };
}

function controlsHtml(): string {
  return `<div style="margin-top:8px;display:flex;gap:6px;align-items:center;">
    <button id="ws-brand-refresh" style="cursor:pointer;border:0;border-radius:6px;padding:4px 8px;background:#00a884;color:white;font-size:11px;">Refresh</button>
    <button id="ws-brand-hide" style="cursor:pointer;border:1px solid #3b4a54;border-radius:6px;padding:4px 8px;background:transparent;color:#e9edef;font-size:11px;">Hide</button>
    <span style="opacity:.7">Ctrl+Shift+Y to toggle</span>
  </div>`;
}

function renderSnapshot(snapshot: UiSnapshot): void {
  const root = ensureRoot();
  root.innerHTML = `
    <div><strong>WhatsUp+ Runtime Monitor</strong></div>
    <div>Login: ${snapshot.isLoggedIn ? 'Authenticated' : 'Waiting for login'}</div>
    <div>Active chat: ${snapshot.activeChatTitle}</div>
    <div>Unread count: ${snapshot.unreadChats}</div>
    <div>Message bus: ${snapshot.busStatus}${snapshot.latencyMs ? ` (${snapshot.latencyMs} ms)` : ''}</div>
    <div>Updated: ${new Date(snapshot.generatedAt).toLocaleTimeString()}</div>
    ${controlsHtml()}
  `;

  root.querySelector<HTMLButtonElement>('#ws-brand-refresh')?.addEventListener('click', () => {
    void render();
  });

  root.querySelector<HTMLButtonElement>('#ws-brand-hide')?.addEventListener('click', () => {
    root.style.display = 'none';
    chrome.storage.local.set({ brandNewUiHidden: true }).catch(() => undefined);
  });
}

async function render(): Promise<void> {
  const hidden = await chrome.storage.local.get(['brandNewUiHidden']);
  const root = ensureRoot();
  root.style.display = hidden.brandNewUiHidden ? 'none' : 'block';

  const snapshot = await collectSnapshot();
  await chrome.storage.local.set({ brandNewLastSnapshot: snapshot });
  renderSnapshot(snapshot);
}

function wireKeyboardToggle(): void {
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'y') {
      const root = ensureRoot();
      const nextDisplay = root.style.display === 'none' ? 'block' : 'none';
      root.style.display = nextDisplay;
      chrome.storage.local.set({ brandNewUiHidden: nextDisplay === 'none' }).catch(() => undefined);
    }
  });
}

function wireAutoRefresh(): void {
  const observer = new MutationObserver(() => {
    if (!isLoggedIn()) return;
    void render();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: false,
  });

  window.setInterval(() => {
    void render();
  }, 15000);
}

wireKeyboardToggle();
wireAutoRefresh();
void render();
