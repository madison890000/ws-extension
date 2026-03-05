import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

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

  useEffect(() => {
    void send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }).then((res) => {
      if (res.ok && res.type === 'RUNTIME_SNAPSHOT') setCount(res.snapshot.plugins.length);
    });
  }, []);

  return <main style={{ fontFamily: 'sans-serif', minWidth: 320, padding: 12 }}>Active features: {count}</main>;
}

createRoot(document.getElementById('root')!).render(<PopupApp />);
