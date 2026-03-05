import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { RuntimeDiagnostics, RuntimeRequest, RuntimeResponse } from '../shared/types';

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

  const refresh = async (): Promise<void> => {
    const [snapshot, pong, diagnostics] = await Promise.all([
      send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }),
      send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() }),
      send<RuntimeResponse>({ type: 'GET_DIAGNOSTICS' })
    ]);

    if (snapshot.ok && snapshot.type === 'RUNTIME_SNAPSHOT') setCount(snapshot.snapshot.plugins.length);
    if (pong.ok && pong.type === 'PONG') setPingMs(Math.max(0, pong.receivedAt - pong.sentAt));
    if (diagnostics.ok && diagnostics.type === 'DIAGNOSTICS') setDiag(diagnostics.diagnostics);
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
      <button onClick={() => void refresh()} style={{ marginTop: 10 }}>Refresh diagnostics</button>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<PopupApp />);
