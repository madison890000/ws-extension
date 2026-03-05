import { useEffect, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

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
  const [plugins, setPlugins] = useState<Array<{ id: string; title: string; health: string }>>([]);

  const refresh = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' });
    if (!response.ok || response.type !== 'RUNTIME_SNAPSHOT') {
      setStatus('runtime unavailable');
      return;
    }

    setStatus('healthy');
    setPlugins(
      response.snapshot.plugins.map((plugin) => ({
        id: plugin.id,
        title: plugin.title,
        health: plugin.health
      }))
    );
  };

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>WhatsUp+ Greenfield Runtime</div>
      <div style={{ marginBottom: 8 }}>Bus status: {status}</div>
      <div style={{ maxHeight: 180, overflow: 'auto' }}>
        {plugins.map((plugin) => (
          <div key={plugin.id} style={{ fontSize: 11, marginBottom: 4 }}>
            <strong>{plugin.title}</strong> — {plugin.health}
          </div>
        ))}
      </div>
      <button onClick={() => void refresh()} style={{ marginTop: 8 }}>Refresh</button>
    </div>
  );
}


