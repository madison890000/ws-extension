import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { RuntimeMonitorApp, type InjectState } from './App';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

const ROOT_ID = 'ws-brand-new-root';
const INIT_FLAG = '__WS_BRAND_NEW_CONTENT_BOOTSTRAPPED__';
const E2E_RES_TYPE = 'WS_BRAND_NEW_E2E_RESPONSE';

const REINJECT_OBSERVER_FLAG = '__WS_BRAND_NEW_REINJECT_OBSERVER_ATTACHED__';
const REINJECT_VISIBILITY_FLAG = '__WS_BRAND_NEW_VISIBILITY_LISTENER_ATTACHED__';

type E2ERequestData = {
  source: 'ws-brand-new-e2e';
  requestId: string;
  command: 'PING' | 'GET_RUNTIME_SNAPSHOT' | 'RUN_PLUGIN_COMMAND';
  pluginId?: string;
  pluginCommand?: string;
  payload?: unknown;
};

declare global {
  interface Window {
    __WS_BRAND_NEW_CONTENT_BOOTSTRAPPED__?: boolean;
    __WS_BRAND_NEW_REINJECT_OBSERVER_ATTACHED__?: boolean;
    __WS_BRAND_NEW_VISIBILITY_LISTENER_ATTACHED__?: boolean;
  }
}

let runtimeRoot: Root | null = null;
let currentMountNode: HTMLDivElement | null = null;
let injectState: InjectState = 'attached';

async function send<T extends RuntimeResponse>(request: RuntimeRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(request, (response: T) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

function attachE2EBridge(): void {
  window.addEventListener('message', (event: MessageEvent<E2ERequestData>) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== 'ws-brand-new-e2e' || typeof data.requestId !== 'string') return;

    void (async () => {
      let response: RuntimeResponse;

      if (data.command === 'PING') {
        response = await send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() });
      } else if (data.command === 'GET_RUNTIME_SNAPSHOT') {
        response = await send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' });
      } else if (data.command === 'RUN_PLUGIN_COMMAND') {
        if (!data.pluginId || !data.pluginCommand) {
          response = { ok: false, type: 'ERROR', message: 'pluginId and pluginCommand are required' };
        } else {
          response = await send<RuntimeResponse>({
            type: 'RUN_PLUGIN_COMMAND',
            pluginId: data.pluginId,
            command: data.pluginCommand,
            payload: data.payload
          });
        }
      } else {
        response = { ok: false, type: 'ERROR', message: `Unknown command: ${String((data as { command?: string }).command)}` };
      }

      window.postMessage({ type: E2E_RES_TYPE, requestId: data.requestId, response }, '*');
    })().catch((error) => {
      window.postMessage(
        {
          type: E2E_RES_TYPE,
          requestId: data.requestId,
          response: {
            ok: false,
            type: 'ERROR',
            message: error instanceof Error ? error.message : String(error)
          }
        },
        '*'
      );
    });
  });
}

function ensureRoot(): HTMLDivElement {
  let root = document.getElementById(ROOT_ID) as HTMLDivElement | null;
  if (root) return root;

  root = document.createElement('div');
  root.id = ROOT_ID;
  root.style.cssText = [
    'position:fixed',
    'right:16px',
    'bottom:16px',
    'z-index:999999',
    'background:#111b21',
    'color:#e9edef',
    'padding:10px 12px',
    'border-radius:10px',
    'font-family:system-ui,sans-serif',
    'font-size:12px',
    'box-shadow:0 4px 14px rgba(0,0,0,.35)',
    'min-width:280px',
    'max-width:320px',
    'line-height:1.4'
  ].join(';');

  document.body.appendChild(root);
  return root;
}

function renderRuntimePanel(state: InjectState): void {
  const mountNode = ensureRoot();

  if (runtimeRoot && currentMountNode !== mountNode) {
    runtimeRoot.unmount();
    runtimeRoot = null;
  }

  if (!runtimeRoot) {
    runtimeRoot = createRoot(mountNode);
  }

  currentMountNode = mountNode;

  runtimeRoot.render(
    <React.StrictMode>
      <RuntimeMonitorApp injectState={state} />
    </React.StrictMode>
  );
}

function recoverRuntimePanelIfMissing(): void {
  if (!document.body) return;

  const hasRoot = Boolean(document.getElementById(ROOT_ID));
  if (hasRoot) return;

  injectState = 'recovered';
  renderRuntimePanel(injectState);
}

function attachReinjectGuards(): void {
  if (!window[REINJECT_OBSERVER_FLAG]) {
    const observer = new MutationObserver(() => {
      recoverRuntimePanelIfMissing();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });

    window[REINJECT_OBSERVER_FLAG] = true;
  }

  if (!window[REINJECT_VISIBILITY_FLAG]) {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      recoverRuntimePanelIfMissing();
    });

    window[REINJECT_VISIBILITY_FLAG] = true;
  }
}

function mountWhenBodyReady(): void {
  if (window[INIT_FLAG]) return;
  if (!document.body) return;

  window[INIT_FLAG] = true;
  attachE2EBridge();
  renderRuntimePanel(injectState);
  attachReinjectGuards();
}

if (document.readyState === 'loading') {
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      mountWhenBodyReady();
    },
    { once: true }
  );
} else {
  mountWhenBodyReady();
}
