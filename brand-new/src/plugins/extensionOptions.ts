import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_OPTIONS = 'plugin:extension-options:settings';

export interface ExtensionOptionsSettings {
  privacy: {
    statusDownload: boolean;
    autoRejectCalls: boolean;
    notificationSound: boolean;
    unlimitedDelete: boolean;
    showNameInMessage: boolean;
    hideOnlineStatus: boolean;
    hideTypingStatus: boolean;
    disableReadReceipts: boolean;
    contactOnlineNotify: boolean;
    specificContactNotify: boolean;
  };
  messages: {
    enableTags: boolean;
    enableAutoMessage: boolean;
  };
  theme: {
    current: 'light' | 'dark';
    autoSwitch: boolean;
  };
  language: {
    current: string;
  };
  runtime: {
    timezone: string;
    autoStart: boolean;
    debugMode: boolean;
  };
}

const DEFAULT_OPTIONS: ExtensionOptionsSettings = {
  privacy: {
    statusDownload: false,
    autoRejectCalls: false,
    notificationSound: true,
    unlimitedDelete: false,
    showNameInMessage: false,
    hideOnlineStatus: false,
    hideTypingStatus: false,
    disableReadReceipts: false,
    contactOnlineNotify: false,
    specificContactNotify: false
  },
  messages: {
    enableTags: false,
    enableAutoMessage: false
  },
  theme: {
    current: 'light',
    autoSwitch: false
  },
  language: {
    current: 'en'
  },
  runtime: {
    timezone: 'Pacific/Auckland',
    autoStart: true,
    debugMode: false
  }
};

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return {};
  }
  return value as Record<string, unknown>;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeSettings(candidate: unknown): ExtensionOptionsSettings {
  const root = asObject(candidate);

  const legacyLanguage = asString(root.language, DEFAULT_OPTIONS.language.current);
  const legacyTimezone = asString(root.timezone, DEFAULT_OPTIONS.runtime.timezone);
  const legacyAutoStart = asBoolean(root.autoStart, DEFAULT_OPTIONS.runtime.autoStart);
  const legacyDebugMode = asBoolean(root.debugMode, DEFAULT_OPTIONS.runtime.debugMode);

  const privacyRaw = asObject(root.privacy);
  const messagesRaw = asObject(root.messages);
  const themeRaw = asObject(root.theme);
  const languageRaw = asObject(root.language);
  const runtimeRaw = asObject(root.runtime);

  const currentTheme = asString(themeRaw.current, DEFAULT_OPTIONS.theme.current);

  return {
    privacy: {
      statusDownload: asBoolean(privacyRaw.statusDownload, DEFAULT_OPTIONS.privacy.statusDownload),
      autoRejectCalls: asBoolean(privacyRaw.autoRejectCalls, DEFAULT_OPTIONS.privacy.autoRejectCalls),
      notificationSound: asBoolean(privacyRaw.notificationSound, DEFAULT_OPTIONS.privacy.notificationSound),
      unlimitedDelete: asBoolean(privacyRaw.unlimitedDelete, DEFAULT_OPTIONS.privacy.unlimitedDelete),
      showNameInMessage: asBoolean(privacyRaw.showNameInMessage, DEFAULT_OPTIONS.privacy.showNameInMessage),
      hideOnlineStatus: asBoolean(privacyRaw.hideOnlineStatus, DEFAULT_OPTIONS.privacy.hideOnlineStatus),
      hideTypingStatus: asBoolean(privacyRaw.hideTypingStatus, DEFAULT_OPTIONS.privacy.hideTypingStatus),
      disableReadReceipts: asBoolean(privacyRaw.disableReadReceipts, DEFAULT_OPTIONS.privacy.disableReadReceipts),
      contactOnlineNotify: asBoolean(privacyRaw.contactOnlineNotify, DEFAULT_OPTIONS.privacy.contactOnlineNotify),
      specificContactNotify: asBoolean(privacyRaw.specificContactNotify, DEFAULT_OPTIONS.privacy.specificContactNotify)
    },
    messages: {
      enableTags: asBoolean(messagesRaw.enableTags, DEFAULT_OPTIONS.messages.enableTags),
      enableAutoMessage: asBoolean(messagesRaw.enableAutoMessage, DEFAULT_OPTIONS.messages.enableAutoMessage)
    },
    theme: {
      current: currentTheme === 'dark' ? 'dark' : 'light',
      autoSwitch: asBoolean(themeRaw.autoSwitch, DEFAULT_OPTIONS.theme.autoSwitch)
    },
    language: {
      current: asString(languageRaw.current, legacyLanguage)
    },
    runtime: {
      timezone: asString(runtimeRaw.timezone, legacyTimezone),
      autoStart: asBoolean(runtimeRaw.autoStart, legacyAutoStart),
      debugMode: asBoolean(runtimeRaw.debugMode, legacyDebugMode)
    }
  };
}

function parseSetOptionsPayload(payload: unknown): ExtensionOptionsSettings {
  return normalizeSettings(payload);
}

async function readOptions(): Promise<ExtensionOptionsSettings> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_OPTIONS);
  return normalizeSettings(stored[STORAGE_KEY_OPTIONS]);
}

async function writeOptions(options: ExtensionOptionsSettings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_OPTIONS]: options });
}

function createStatus(options: ExtensionOptionsSettings): {
  enabled: boolean;
  health: 'healthy';
  options: ExtensionOptionsSettings;
  summary: { language: string; autoStart: boolean; debugMode: boolean; theme: string };
} {
  return {
    enabled: true,
    health: 'healthy',
    options,
    summary: {
      language: options.language.current,
      autoStart: options.runtime.autoStart,
      debugMode: options.runtime.debugMode,
      theme: options.theme.current
    }
  };
}

export function createExtensionOptionsPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'extension-options',
      title: 'Extension Options',
      category: 'settings'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const existing = await readOptions();
      await writeOptions(existing);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        return createStatus(await readOptions());
      }

      if (command === 'GET_OPTIONS') {
        return { options: await readOptions() };
      }

      if (command === 'SET_OPTIONS') {
        const nextOptions = parseSetOptionsPayload(payload);
        await writeOptions(nextOptions);
        return {
          ok: true,
          options: nextOptions
        };
      }

      if (command === 'RESET_OPTIONS') {
        const resetOptions = { ...DEFAULT_OPTIONS };
        await writeOptions(resetOptions);
        return {
          ok: true,
          options: resetOptions
        };
      }

      throw new Error(`Unsupported command for extension-options: ${command}`);
    }
  };
}

export const __extensionOptionsInternals = {
  DEFAULT_OPTIONS,
  normalizeSettings,
  parseSetOptionsPayload
};