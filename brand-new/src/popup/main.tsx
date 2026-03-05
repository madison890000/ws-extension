import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { RuntimeDiagnostics, RuntimeRequest, RuntimeResponse } from '../shared/types';

interface PlatformIndicatorInfo {
  enabled: boolean;
  os: string;
  arch: string;
  nacl_arch: string;
}

async function send<T extends RuntimeResponse>(request: RuntimeRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(request, (response: T) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      resolve(response);
    });
  });
}

function PopupApp(): JSX.Element {
  const [count, setCount] = useState(0);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [diag, setDiag] = useState<RuntimeDiagnostics | null>(null);
  const [platform, setPlatform] = useState<PlatformIndicatorInfo | null>(null);
  const [platformError, setPlatformError] = useState<string | null>(null);

  const refresh = async (): Promise<void> => {
    const [snapshot, pong, diagnostics, platformInfo] = await Promise.all([
      send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }),
      send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() }),
      send<RuntimeResponse>({ type: 'GET_DIAGNOSTICS' }),
      send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'platform-indicator',
        command: 'GET_PLATFORM_INFO'
      })
    ]);

    if (snapshot.ok && snapshot.type === 'RUNTIME_SNAPSHOT') setCount(snapshot.snapshot.plugins.length);
    if (pong.ok && pong.type === 'PONG') setPingMs(Math.max(0, pong.receivedAt - pong.sentAt));
    if (diagnostics.ok && diagnostics.type === 'DIAGNOSTICS') setDiag(diagnostics.diagnostics);

    if (platformInfo.ok && platformInfo.type === 'PLUGIN_RESULT') {
      setPlatform(platformInfo.result as PlatformIndicatorInfo);
      setPlatformError(null);
    } else if (!platformInfo.ok) {
      setPlatformError(platformInfo.message);
    }
  };

  const togglePlatformIndicator = async (): Promise<void> => {
    if (!platform) return;

    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'platform-indicator',
      command: 'SET_ENABLED',
      payload: { enabled: !platform.enabled }
    });

    if (!response.ok) {
      setPlatformError(response.message);
      return;
    }

    await refresh();
  };

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <main style={{ fontFamily: 'sans-serif', minWidth: 360, padding: 12, lineHeight: 1.4 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>WhatsUp+ Diagnostics</div>
      <div>Active features: {count}</div>
      <div>Runtime ping: {pingMs === null ? 'n/a' : `${pingMs} ms`}</div>
      <div>Version: {diag?.appVersion ?? 'n/a'}</div>
      <div>Build: {diag?.buildStamp ?? 'n/a'}</div>
      <div style={{ fontSize: 11, opacity: 0.8, wordBreak: 'break-all' }}>Ext ID: {diag?.extensionId ?? 'n/a'}</div>

      <hr style={{ margin: '10px 0' }} />
      <div style={{ fontWeight: 600 }}>Platform indicator</div>
      <div data-testid="ws-platform-indicator-enabled">Enabled: {platform?.enabled ? 'yes' : 'no'}</div>
      <div data-testid="ws-platform-indicator-os">OS: {platform?.os ?? 'n/a'}</div>
      <div data-testid="ws-platform-indicator-arch">Arch: {platform?.arch ?? 'n/a'}</div>
      <div data-testid="ws-platform-indicator-nacl">NaCl: {platform?.nacl_arch ?? 'n/a'}</div>
      {platformError ? <div style={{ color: '#b00020' }}>Platform error: {platformError}</div> : null}

      <button onClick={() => void togglePlatformIndicator()} style={{ marginTop: 8 }}>
        {platform?.enabled ? 'Disable' : 'Enable'} platform indicator
      </button>
      <button onClick={() => void refresh()} style={{ marginTop: 10, marginLeft: 8 }}>Refresh diagnostics</button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<PopupApp />);
