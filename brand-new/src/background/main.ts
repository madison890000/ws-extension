import { getPlugin, plugins } from '../plugins/registry';
import type { RuntimeDiagnostics, RuntimeRequest, RuntimeResponse, RuntimeSnapshot } from '../shared/types';

const runtimeStartedAt = Date.now();
const WHATSAPP_URL_PATTERN = 'https://web.whatsapp.com/*';
const CONTENT_SCRIPT_FILE = 'assets/content.js';

async function initPlugins(): Promise<void> {
  for (const plugin of plugins) {
    try {
      await plugin.init();
      plugin.state.health = 'healthy';
    } catch (error) {
      plugin.state.health = 'degraded';
      plugin.state.lastError = error instanceof Error ? error.message : String(error);
    }
  }
}

function snapshot(): RuntimeSnapshot {
  return {
    generatedAt: Date.now(),
    plugins: plugins.map((plugin) => ({ ...plugin.meta, ...plugin.state }))
  };
}

function diagnostics(): RuntimeDiagnostics {
  return {
    extensionId: chrome.runtime.id,
    appVersion: __APP_VERSION__,
    buildStamp: __BUILD_STAMP__,
    runtimeStartedAt,
    now: Date.now()
  };
}

async function injectContentScriptIntoOpenWhatsAppTabs(): Promise<void> {
  const tabs = await chrome.tabs.query({ url: [WHATSAPP_URL_PATTERN] });
  if (!tabs.length) return;

  await Promise.all(
    tabs
      .filter((tab) => typeof tab.id === 'number')
      .map(async (tab) => {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id as number, allFrames: false },
            files: [CONTENT_SCRIPT_FILE]
          });
        } catch {
          // Tab may be in transient state; declarative content script remains as fallback.
        }
      })
  );
}

async function bootstrapRuntime(): Promise<void> {
  await initPlugins();
  await injectContentScriptIntoOpenWhatsAppTabs();
}

chrome.runtime.onInstalled.addListener(() => {
  void bootstrapRuntime();
});

chrome.runtime.onStartup.addListener(() => {
  void bootstrapRuntime();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.url?.startsWith('https://web.whatsapp.com/')) return;
  if (changeInfo.status !== 'complete') return;

  void chrome.scripting.executeScript({
    target: { tabId, allFrames: false },
    files: [CONTENT_SCRIPT_FILE]
  }).catch(() => {
    // Ignore transient failures; declarative content script remains as fallback.
  });
});

void bootstrapRuntime();

chrome.runtime.onMessage.addListener((message: RuntimeRequest, _sender, sendResponse) => {
  (async () => {
    if (message.type === 'PING') {
      const response: RuntimeResponse = {
        ok: true,
        type: 'PONG',
        sentAt: message.sentAt,
        receivedAt: Date.now()
      };
      sendResponse(response);
      return;
    }

    if (message.type === 'GET_RUNTIME_SNAPSHOT') {
      const response: RuntimeResponse = {
        ok: true,
        type: 'RUNTIME_SNAPSHOT',
        snapshot: snapshot()
      };
      sendResponse(response);
      return;
    }

    if (message.type === 'GET_DIAGNOSTICS') {
      const response: RuntimeResponse = {
        ok: true,
        type: 'DIAGNOSTICS',
        diagnostics: diagnostics()
      };
      sendResponse(response);
      return;
    }

    if (message.type === 'RUN_PLUGIN_COMMAND') {
      const plugin = getPlugin(message.pluginId);
      if (!plugin) {
        const response: RuntimeResponse = { ok: false, type: 'ERROR', message: `Unknown plugin: ${message.pluginId}` };
        sendResponse(response);
        return;
      }

      const result = await plugin.execute(message.command, message.payload);
      const response: RuntimeResponse = {
        ok: true,
        type: 'PLUGIN_RESULT',
        pluginId: message.pluginId,
        command: message.command,
        result
      };
      sendResponse(response);
      return;
    }

    const unknown: RuntimeResponse = { ok: false, type: 'ERROR', message: 'Unknown request type' };
    sendResponse(unknown);
  })().catch((error) => {
    const response: RuntimeResponse = {
      ok: false,
      type: 'ERROR',
      message: error instanceof Error ? error.message : String(error)
    };
    sendResponse(response);
  });

  return true;
});