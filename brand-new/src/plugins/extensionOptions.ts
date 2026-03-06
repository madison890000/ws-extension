import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_OPTIONS = 'plugin:extension-options:settings';

export interface ExtensionOptionsSettings {
  language: string;
  timezone: string;
  autoStart: boolean;
  debugMode: boolean;
}

const DEFAULT_OPTIONS: ExtensionOptionsSettings = {
  language: 'en',
  timezone: 'Pacific/Auckland',
  autoStart: true,
  debugMode: false
};

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function assertBoolean(field: string, value: unknown): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`${field} must be a boolean.`);
  }

  return value;
}

function normalizeSettings(candidate: unknown): ExtensionOptionsSettings {
  if (typeof candidate !== 'object' || candidate === null) {
    return { ...DEFAULT_OPTIONS };
  }

  const raw = candidate as Partial<ExtensionOptionsSettings>;

  const language = typeof raw.language === 'string' && raw.language.trim().length > 0
    ? raw.language.trim()
    : DEFAULT_OPTIONS.language;
  const timezone = typeof raw.timezone === 'string' && raw.timezone.trim().length > 0
    ? raw.timezone.trim()
    : DEFAULT_OPTIONS.timezone;
  const autoStart = typeof raw.autoStart === 'boolean' ? raw.autoStart : DEFAULT_OPTIONS.autoStart;
  const debugMode = typeof raw.debugMode === 'boolean' ? raw.debugMode : DEFAULT_OPTIONS.debugMode;

  return {
    language,
    timezone,
    autoStart,
    debugMode
  };
}

function parseSetOptionsPayload(payload: unknown): ExtensionOptionsSettings {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SET_OPTIONS payload must be an object.');
  }

  const source = payload as Partial<ExtensionOptionsSettings>;

  return {
    language: assertNonEmptyString('language', source.language),
    timezone: assertNonEmptyString('timezone', source.timezone),
    autoStart: assertBoolean('autoStart', source.autoStart),
    debugMode: assertBoolean('debugMode', source.debugMode)
  };
}

async function readOptions(): Promise<ExtensionOptionsSettings> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_OPTIONS);
  return normalizeSettings(stored[STORAGE_KEY_OPTIONS]);
}

async function writeOptions(options: ExtensionOptionsSettings): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_OPTIONS]: options });
}

function createStatus(options: ExtensionOptionsSettings): { enabled: boolean; health: 'healthy'; options: ExtensionOptionsSettings } {
  return {
    enabled: true,
    health: 'healthy',
    options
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
  assertNonEmptyString,
  assertBoolean,
  normalizeSettings,
  parseSetOptionsPayload
};