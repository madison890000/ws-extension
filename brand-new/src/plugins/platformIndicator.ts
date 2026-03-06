import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_ENABLED = 'plugin:platform-indicator:enabled';

interface SetEnabledPayload {
  enabled: boolean;
}

function parseSetEnabledPayload(payload: unknown): SetEnabledPayload {
  if (typeof payload !== 'object' || payload === null || !('enabled' in payload)) {
    throw new Error('SET_ENABLED payload must be an object with boolean `enabled`.');
  }

  const enabled = (payload as { enabled: unknown }).enabled;
  if (typeof enabled !== 'boolean') {
    throw new Error('SET_ENABLED payload `enabled` must be boolean.');
  }

  return { enabled };
}

async function readEnabledFromStorage(defaultValue = true): Promise<boolean> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_ENABLED);
  const value = stored[STORAGE_KEY_ENABLED];
  return typeof value === 'boolean' ? value : defaultValue;
}

async function writeEnabledToStorage(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_ENABLED]: enabled });
}

export function createPlatformIndicatorPlugin(): RuntimePlugin {
  const plugin: RuntimePlugin = {
    meta: {
      id: 'platform-indicator',
      title: 'Platform Indicator',
      category: 'ui'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const enabled = await readEnabledFromStorage(true);
      plugin.state.enabled = enabled;
      plugin.state.health = enabled ? 'healthy' : 'stopped';
      plugin.state.lastError = undefined;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        return {
          enabled: plugin.state.enabled,
          health: plugin.state.health
        };
      }

      if (command === 'SET_ENABLED') {
        const parsed = parseSetEnabledPayload(payload);
        plugin.state.enabled = parsed.enabled;
        plugin.state.health = parsed.enabled ? 'healthy' : 'stopped';
        await writeEnabledToStorage(parsed.enabled);

        return {
          ok: true,
          enabled: plugin.state.enabled,
          health: plugin.state.health
        };
      }

      if (command === 'GET_PLATFORM_INFO') {
        const platformInfo = await chrome.runtime.getPlatformInfo();
        return {
          enabled: plugin.state.enabled,
          ...platformInfo
        };
      }

      throw new Error(`Unsupported command for platform-indicator: ${command}`);
    }
  };

  return plugin;
}

export const __platformIndicatorInternals = {
  parseSetEnabledPayload
};
