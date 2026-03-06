import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_OPENED = 'plugin:menu-ux-shell:opened';
const STORAGE_KEY_COMPACT = 'plugin:menu-ux-shell:compact';
const STORAGE_KEY_THEME = 'plugin:menu-ux-shell:theme';

type MenuTheme = 'dark' | 'light';

interface MenuUxShellStatus {
  opened: boolean;
  compact: boolean;
  theme: MenuTheme;
  enabled: boolean;
  health: string;
}

interface SetOpenedPayload {
  opened: boolean;
}

interface SetCompactPayload {
  compact: boolean;
}

interface SetThemePayload {
  theme: MenuTheme;
}

function parseSetOpenedPayload(payload: unknown): SetOpenedPayload {
  if (typeof payload !== 'object' || payload === null || !('opened' in payload)) {
    throw new Error('SET_OPENED payload must be an object with boolean `opened`.');
  }

  const opened = (payload as { opened: unknown }).opened;
  if (typeof opened !== 'boolean') {
    throw new Error('SET_OPENED payload `opened` must be boolean.');
  }

  return { opened };
}

function parseSetCompactPayload(payload: unknown): SetCompactPayload {
  if (typeof payload !== 'object' || payload === null || !('compact' in payload)) {
    throw new Error('SET_COMPACT payload must be an object with boolean `compact`.');
  }

  const compact = (payload as { compact: unknown }).compact;
  if (typeof compact !== 'boolean') {
    throw new Error('SET_COMPACT payload `compact` must be boolean.');
  }

  return { compact };
}

function parseSetThemePayload(payload: unknown): SetThemePayload {
  if (typeof payload !== 'object' || payload === null || !('theme' in payload)) {
    throw new Error("SET_THEME payload must be an object with `theme` ('dark' | 'light').");
  }

  const theme = (payload as { theme: unknown }).theme;
  if (theme !== 'dark' && theme !== 'light') {
    throw new Error("SET_THEME payload `theme` must be 'dark' or 'light'.");
  }

  return { theme };
}

async function readStatusFromStorage(): Promise<Pick<MenuUxShellStatus, 'opened' | 'compact' | 'theme'>> {
  const stored = await chrome.storage.local.get([STORAGE_KEY_OPENED, STORAGE_KEY_COMPACT, STORAGE_KEY_THEME]);

  const opened = typeof stored[STORAGE_KEY_OPENED] === 'boolean' ? stored[STORAGE_KEY_OPENED] : true;
  const compact = typeof stored[STORAGE_KEY_COMPACT] === 'boolean' ? stored[STORAGE_KEY_COMPACT] : false;
  const theme = stored[STORAGE_KEY_THEME] === 'light' ? 'light' : 'dark';

  return {
    opened,
    compact,
    theme
  };
}

async function writeOpened(opened: boolean): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_OPENED]: opened });
}

async function writeCompact(compact: boolean): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_COMPACT]: compact });
}

async function writeTheme(theme: MenuTheme): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_THEME]: theme });
}

export function createMenuUxShellPlugin(): RuntimePlugin {
  const current: Pick<MenuUxShellStatus, 'opened' | 'compact' | 'theme'> = {
    opened: true,
    compact: false,
    theme: 'dark'
  };

  async function reloadFromStorage(): Promise<void> {
    const stored = await readStatusFromStorage();
    current.opened = stored.opened;
    current.compact = stored.compact;
    current.theme = stored.theme;
  }

  const plugin: RuntimePlugin = {
    meta: {
      id: 'menu-ux-shell',
      title: 'Menu UX Shell',
      category: 'ui'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      await reloadFromStorage();
      plugin.state.enabled = true;
      plugin.state.health = 'healthy';
      plugin.state.lastError = undefined;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        await reloadFromStorage();
        return {
          ...current,
          enabled: plugin.state.enabled,
          health: plugin.state.health
        } satisfies MenuUxShellStatus;
      }

      if (command === 'SET_OPENED') {
        const parsed = parseSetOpenedPayload(payload);
        current.opened = parsed.opened;
        await writeOpened(parsed.opened);

        return {
          ok: true,
          ...current
        };
      }

      if (command === 'SET_COMPACT') {
        const parsed = parseSetCompactPayload(payload);
        current.compact = parsed.compact;
        await writeCompact(parsed.compact);

        return {
          ok: true,
          ...current
        };
      }

      if (command === 'SET_THEME') {
        const parsed = parseSetThemePayload(payload);
        current.theme = parsed.theme;
        await writeTheme(parsed.theme);

        return {
          ok: true,
          ...current
        };
      }

      throw new Error(`Unsupported command for menu-ux-shell: ${command}`);
    }
  };

  return plugin;
}

export const __menuUxShellInternals = {
  parseSetOpenedPayload,
  parseSetCompactPayload,
  parseSetThemePayload,
  readStatusFromStorage
};