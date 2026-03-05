import { getPlugin, plugins } from '../plugins/registry';
import type { RuntimeDiagnostics, RuntimeRequest, RuntimeResponse, RuntimeSnapshot } from '../shared/types';

const runtimeStartedAt = Date.now();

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

chrome.runtime.onInstalled.addListener(() => {
  void initPlugins();
});

chrome.runtime.onStartup.addListener(() => {
  void initPlugins();
});

void initPlugins();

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
