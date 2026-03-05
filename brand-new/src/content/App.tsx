import { useEffect, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

interface PlatformIndicatorInfo {
  enabled: boolean;
  os: string;
  arch: string;
  nacl_arch: string;
}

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

export function RuntimeMonitorApp(): JSX.Element {
  const [status, setStatus] = useState('loading');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [plugins, setPlugins] = useState<Array<{ id: string; title: string; health: string }>>([]);
  const [platform, setPlatform] = useState<PlatformIndicatorInfo | null>(null);

  const refresh = async (): Promise<void> => {
    const [snapshot, pong, platformInfo] = await Promise.all([
      send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }),
      send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() }),
      send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'platform-indicator',
        command: 'GET_PLATFORM_INFO'
      })
    ]);

    if (!snapshot.ok || snapshot.type !== 'RUNTIME_SNAPSHOT') {
      setStatus('runtime unavailable');
      return;
    }

    setStatus('healthy');
    setPlugins(
      snapshot.snapshot.plugins.map((plugin) => ({
        id: plugin.id,
        title: plugin.title,
        health: plugin.health
      }))
    );

    if (pong.ok && pong.type === 'PONG') {
      setPingMs(Math.max(0, pong.receivedAt - pong.sentAt));
    }

    if (platformInfo.ok && platformInfo.type === 'PLUGIN_RESULT') {
      setPlatform(platformInfo.result as PlatformIndicatorInfo);
    }
  };

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div data-testid="ws-runtime-monitor-panel">
      <div style={{ fontWeight: 700, marginBottom: 8 }} data-testid="ws-runtime-monitor-title">WhatsUp+ Greenfield Runtime</div>
      <div style={{ marginBottom: 4 }} data-testid="ws-runtime-bus-status">Bus status: {status}</div>
      <div style={{ marginBottom: 8 }} data-testid="ws-runtime-ping">Ping: {pingMs === null ? 'n/a' : `${pingMs} ms`}</div>
      <div style={{ marginBottom: 8, fontSize: 11 }} data-testid="ws-platform-indicator-inline">
        Platform: {platform?.os ?? 'n/a'} / {platform?.arch ?? 'n/a'} ({platform?.enabled ? 'enabled' : 'disabled'})
      </div>
      <div style={{ maxHeight: 180, overflow: 'auto' }}>
        {plugins.map((plugin) => (
          <div key={plugin.id} style={{ fontSize: 11, marginBottom: 4 }}>
            <strong>{plugin.title}</strong> - {plugin.health}
          </div>
        ))}
      </div>
      <button onClick={() => void refresh()} style={{ marginTop: 8 }}>Refresh</button>
    </div>
  );
}
