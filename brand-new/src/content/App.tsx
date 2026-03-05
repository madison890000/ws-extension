import { useCallback, useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse, UiSnapshot } from '../shared/types';

function isLoggedIn(): boolean {
  return Boolean(document.querySelector('[data-testid="chat-list"], #pane-side'));
}

function getActiveChatTitle(): string {
  const fromHeader = document
    .querySelector('[data-testid="conversation-info-header-chat-title"]')
    ?.textContent?.trim();
  if (fromHeader) return fromHeader;

  const fallback = document.querySelector('header span[dir="auto"]')?.textContent?.trim();
  return fallback || 'No chat selected';
}

function parseUnreadFromAriaLabel(label: string): number {
  const match = label.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 1;
}

function getUnreadChats(): number {
  const badges = Array.from(document.querySelectorAll('[aria-label*="unread" i]'));
  if (badges.length === 0) return 0;

  return badges.reduce((sum, el) => {
    const aria = el.getAttribute('aria-label') || '';
    if (aria) return sum + parseUnreadFromAriaLabel(aria);
    const text = el.textContent?.trim() || '';
    const asNumber = Number.parseInt(text, 10);
    return sum + (Number.isFinite(asNumber) ? asNumber : 1);
  }, 0);
}

function sendRuntimeMessage<T extends RuntimeResponse>(msg: RuntimeRequest, timeoutMs = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    let timeoutId: number | undefined;

    const done = (fn: () => void): void => {
      if (timeoutId) window.clearTimeout(timeoutId);
      fn();
    };

    timeoutId = window.setTimeout(() => {
      done(() => reject(new Error('Runtime message timeout')));
    }, timeoutMs);

    chrome.runtime.sendMessage(msg, (response: T) => {
      const runtimeErr = chrome.runtime.lastError;
      if (runtimeErr) {
        done(() => reject(new Error(runtimeErr.message)));
        return;
      }
      done(() => resolve(response));
    });
  });
}

async function probeBus(): Promise<{ busStatus: 'healthy' | 'down'; latencyMs?: number }> {
  const start = performance.now();
  try {
    const response = await sendRuntimeMessage<RuntimeResponse>({ type: 'PING', sentAt: Date.now() });
    if (response.ok && response.type === 'PONG') {
      return { busStatus: 'healthy', latencyMs: Math.round(performance.now() - start) };
    }
  } catch {
    // ignored
  }
  return { busStatus: 'down' };
}

async function collectSnapshot(): Promise<UiSnapshot> {
  const bus = await probeBus();
  return {
    isLoggedIn: isLoggedIn(),
    activeChatTitle: getActiveChatTitle(),
    unreadChats: getUnreadChats(),
    busStatus: bus.busStatus,
    latencyMs: bus.latencyMs,
    generatedAt: Date.now(),
  };
}

export function RuntimeMonitorApp(): JSX.Element | null {
  const [hidden, setHidden] = useState(false);
  const [snapshot, setSnapshot] = useState<UiSnapshot | null>(null);

  const refresh = useCallback(async () => {
    const next = await collectSnapshot();
    await chrome.storage.local.set({ brandNewLastSnapshot: next });
    setSnapshot(next);
  }, []);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      const store = await chrome.storage.local.get(['brandNewUiHidden']);
      if (!mounted) return;
      setHidden(Boolean(store.brandNewUiHidden));
      await refresh();
    })();

    return () => {
      mounted = false;
    };
  }, [refresh]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'y') {
        setHidden((prev) => {
          const next = !prev;
          void chrome.storage.local.set({ brandNewUiHidden: next });
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      if (!isLoggedIn()) return;
      void refresh();
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: false,
    });

    const timer = window.setInterval(() => {
      void refresh();
    }, 15000);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [refresh]);

  const latencyLabel = useMemo(() => {
    if (!snapshot?.latencyMs) return snapshot?.busStatus ?? 'down';
    return `${snapshot.busStatus} (${snapshot.latencyMs} ms)`;
  }, [snapshot]);

  if (hidden || !snapshot) return null;

  return (
    <div>
      <div>
        <strong>WhatsUp+ Runtime Monitor</strong>
      </div>
      <div>Login: {snapshot.isLoggedIn ? 'Authenticated' : 'Waiting for login'}</div>
      <div>Active chat: {snapshot.activeChatTitle}</div>
      <div>Unread count: {snapshot.unreadChats}</div>
      <div>Message bus: {latencyLabel}</div>
      <div>Updated: {new Date(snapshot.generatedAt).toLocaleTimeString()}</div>

      <div style={{ marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' }}>
        <button
          onClick={() => {
            void refresh();
          }}
          style={{
            cursor: 'pointer',
            border: 0,
            borderRadius: 6,
            padding: '4px 8px',
            background: '#00a884',
            color: '#fff',
            fontSize: 11,
          }}
        >
          Refresh
        </button>
        <button
          onClick={() => {
            setHidden(true);
            void chrome.storage.local.set({ brandNewUiHidden: true });
          }}
          style={{
            cursor: 'pointer',
            border: '1px solid #3b4a54',
            borderRadius: 6,
            padding: '4px 8px',
            background: 'transparent',
            color: '#e9edef',
            fontSize: 11,
          }}
        >
          Hide
        </button>
        <span style={{ opacity: 0.7 }}>Ctrl+Shift+Y to toggle</span>
      </div>
    </div>
  );
}
