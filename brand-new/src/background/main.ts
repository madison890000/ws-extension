chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ brandNewInstalledAt: Date.now() });
});

chrome.alarms.create('brandNewHeartbeat', { periodInMinutes: 30 });
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== 'brandNewHeartbeat') return;
  await chrome.storage.local.set({ brandNewLastHeartbeatAt: Date.now() });
});
