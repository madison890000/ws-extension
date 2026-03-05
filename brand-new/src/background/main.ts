import type { HealthStatus, RuntimeRequest, RuntimeResponse } from '../shared/types';

const HEARTBEAT_ALARM = 'brandNewHeartbeat';

async function bootstrapStorage(): Promise<void> {
  const now = Date.now();
  const existing = await chrome.storage.local.get(['brandNewInstalledAt']);
  if (!existing.brandNewInstalledAt) {
    await chrome.storage.local.set({ brandNewInstalledAt: now });
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  await bootstrapStorage();
});

chrome.runtime.onStartup.addListener(async () => {
  await bootstrapStorage();
});

chrome.alarms.create(HEARTBEAT_ALARM, { periodInMinutes: 5 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== HEARTBEAT_ALARM) return;
  await chrome.storage.local.set({ brandNewLastHeartbeatAt: Date.now() });
});

chrome.runtime.onMessage.addListener((message: RuntimeRequest, _sender, sendResponse) => {
  if (!message || typeof message !== 'object' || !('type' in message)) {
    sendResponse({ ok: false, error: 'Invalid message payload' } satisfies RuntimeResponse);
    return;
  }

  if (message.type === 'PING') {
    sendResponse({
      ok: true,
      type: 'PONG',
      serverTime: Date.now(),
      sentAt: message.sentAt,
    } satisfies RuntimeResponse);
    return;
  }

  if (message.type === 'GET_HEALTH') {
    void (async () => {
      const state = await chrome.storage.local.get(['brandNewInstalledAt', 'brandNewLastHeartbeatAt']);
      const status: HealthStatus = state.brandNewInstalledAt ? 'ready' : 'booting';
      sendResponse({
        ok: true,
        type: 'HEALTH',
        installedAt: state.brandNewInstalledAt,
        lastHeartbeatAt: state.brandNewLastHeartbeatAt,
        serviceWorkerAliveAt: Date.now(),
        status,
      } satisfies RuntimeResponse);
    })();
    return true;
  }

  sendResponse({ ok: false, error: 'Unsupported message type' } satisfies RuntimeResponse);
});
