import { createRuntimeBootstrapController } from './bootstrapController';
import { createPluginRegistry, getPlugin } from '../plugins/registry';
import type { RuntimeDiagnostics, RuntimePlugin, RuntimeRequest, RuntimeResponse, RuntimeSnapshot } from '../shared/types';

const runtimeStartedAt = Date.now();
let plugins: RuntimePlugin[] = [];

const bootstrapController = createRuntimeBootstrapController({
  runtimeStartedAt,
  version: __APP_VERSION__,
  buildStamp: __BUILD_STAMP__,
  getPlugins: () => plugins
});

plugins = createPluginRegistry(bootstrapController, () => plugins);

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

chrome.runtime.onInstalled.addListener(() => {
  void bootstrapController.runBootstrap('onInstalled');
});

chrome.runtime.onStartup.addListener(() => {
  void bootstrapController.runBootstrap('onStartup');
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.url?.startsWith('https://web.whatsapp.com/')) return;
  if (changeInfo.status !== 'complete') return;

  void chrome.scripting.executeScript({
    target: { tabId, allFrames: false },
    files: ['assets/content.js']
  }).catch(() => {
    // Ignore transient failures; declarative content script remains as fallback.
  });
});

void bootstrapController.runBootstrap('startup');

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
      const plugin = getPlugin(plugins, message.pluginId);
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
