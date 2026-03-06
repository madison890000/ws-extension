(() => {
  const REQUEST_SOURCE = 'ws-brand-new-e2e';
  const RESPONSE_TYPE = 'WS_BRAND_NEW_E2E_RESPONSE';
  const REQUEST_TIMEOUT_MS = 3000;
  const INVALIDATED_MSG = 'Extension context invalidated.';

  function makeRequestId(command) {
    return `bridge-quick-${command}-${Math.random().toString(36).slice(2)}`;
  }

  function isOkResponse(entry) {
    return entry && entry.ok === true && entry.response && entry.response.ok === true;
  }

  function isInvalidated(entry) {
    const message = entry?.response?.message;
    return typeof message === 'string' && message.includes(INVALIDATED_MSG);
  }

  function normalizeError(error) {
    if (error instanceof Error) return error.message;
    return String(error);
  }

  function sendBridgeCommand(command, extra = {}) {
    return new Promise((resolve) => {
      const requestId = makeRequestId(command);
      const startedAt = Date.now();

      const timeout = window.setTimeout(() => {
        window.removeEventListener('message', onMessage);
        resolve({
          ok: false,
          command,
          requestId,
          durationMs: Date.now() - startedAt,
          error: `Timeout after ${REQUEST_TIMEOUT_MS}ms (bridge unavailable or not responding)`
        });
      }, REQUEST_TIMEOUT_MS);

      function onMessage(event) {
        if (event.source !== window) return;
        const data = event.data || {};
        if (data.type !== RESPONSE_TYPE || data.requestId !== requestId) return;

        clearTimeout(timeout);
        window.removeEventListener('message', onMessage);

        resolve({
          ok: true,
          command,
          requestId,
          durationMs: Date.now() - startedAt,
          response: data.response
        });
      }

      window.addEventListener('message', onMessage);
      window.postMessage(
        {
          source: REQUEST_SOURCE,
          requestId,
          command,
          ...extra
        },
        '*'
      );
    });
  }

  function buildFailureReasons(results) {
    const reasons = [];

    if (!isOkResponse(results.ping)) {
      reasons.push(`PING failed: ${results.ping.error || results.ping.response?.message || 'unknown error'}`);
    }

    if (!isOkResponse(results.snapshot)) {
      reasons.push(
        `GET_RUNTIME_SNAPSHOT failed: ${
          results.snapshot.error || results.snapshot.response?.message || 'unknown error'
        }`
      );
    }

    if (!isOkResponse(results.platform)) {
      reasons.push(
        `RUN_PLUGIN_COMMAND(platform-indicator) failed: ${
          results.platform.error || results.platform.response?.message || 'unknown error'
        }`
      );
    }

    if (Object.values(results).some((entry) => isInvalidated(entry))) {
      reasons.push(
        'Detected "Extension context invalidated.". Reload unpacked extension in chrome://extensions, then refresh the page and rerun quickcheck.'
      );
    }

    return reasons;
  }

  async function runBridgeQuickcheck() {
    const results = {
      ping: await sendBridgeCommand('PING'),
      snapshot: await sendBridgeCommand('GET_RUNTIME_SNAPSHOT'),
      platform: await sendBridgeCommand('RUN_PLUGIN_COMMAND', {
        pluginId: 'platform-indicator',
        pluginCommand: 'GET_PLATFORM_INFO'
      })
    };

    const failureReasons = buildFailureReasons(results);
    const status = failureReasons.length === 0 ? 'PASS' : 'FAIL';

    const summary = {
      tool: 'bridge-quickcheck',
      status,
      checkedAt: new Date().toISOString(),
      failureReasons,
      results
    };

    if (status === 'PASS') {
      console.log('[bridge-quickcheck] PASS', summary);
    } else {
      console.error('[bridge-quickcheck] FAIL', summary);
    }

    return summary;
  }

  runBridgeQuickcheck().catch((error) => {
    console.error('[bridge-quickcheck] FATAL', normalizeError(error));
    return {
      tool: 'bridge-quickcheck',
      status: 'FAIL',
      failureReasons: [normalizeError(error)]
    };
  });
})();
