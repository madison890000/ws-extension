import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_BACKUPS = 'plugin:backup-restore-manager:backups';
const STORAGE_KEY_EXTENSION_OPTIONS = 'plugin:extension-options:settings';
const STORAGE_KEY_MENU_OPENED = 'plugin:menu-ux-shell:opened';
const STORAGE_KEY_MENU_COMPACT = 'plugin:menu-ux-shell:compact';
const STORAGE_KEY_MENU_THEME = 'plugin:menu-ux-shell:theme';
const STORAGE_KEY_AUTOMATION_RULES = 'plugin:automation-rules:rules';
const BACKUP_LIMIT = 20;

type MenuTheme = 'dark' | 'light';

interface ExtensionOptionsSnapshot {
  language: string;
  timezone: string;
  autoStart: boolean;
  debugMode: boolean;
}

interface MenuUxShellSnapshot {
  opened: boolean;
  compact: boolean;
  theme: MenuTheme;
}

interface AutomationRuleSnapshot {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  action: string;
  createdAt: number;
  updatedAt: number;
}

interface BackupSnapshot {
  extensionOptions: ExtensionOptionsSnapshot;
  menuUxShell: MenuUxShellSnapshot;
  automationRules: AutomationRuleSnapshot[];
}

interface ConfigBackup {
  id: string;
  createdAt: number;
  version: string;
  snapshot: BackupSnapshot;
}

interface ImportBackupPayload {
  backup: unknown;
  restoreAfterImport?: unknown;
}

function getManifestVersion(): string {
  return chrome.runtime.getManifest().version ?? '0.0.0';
}

function createBackupId(): string {
  return `backup_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function normalizeExtensionOptions(value: unknown): ExtensionOptionsSnapshot {
  if (typeof value !== 'object' || value === null) {
    return {
      language: 'en',
      timezone: 'Pacific/Auckland',
      autoStart: true,
      debugMode: false
    };
  }

  const raw = value as Partial<ExtensionOptionsSnapshot>;
  return {
    language: typeof raw.language === 'string' && raw.language.trim().length > 0 ? raw.language.trim() : 'en',
    timezone: typeof raw.timezone === 'string' && raw.timezone.trim().length > 0 ? raw.timezone.trim() : 'Pacific/Auckland',
    autoStart: typeof raw.autoStart === 'boolean' ? raw.autoStart : true,
    debugMode: typeof raw.debugMode === 'boolean' ? raw.debugMode : false
  };
}

function normalizeMenuUxShell(value: { opened: unknown; compact: unknown; theme: unknown }): MenuUxShellSnapshot {
  return {
    opened: typeof value.opened === 'boolean' ? value.opened : true,
    compact: typeof value.compact === 'boolean' ? value.compact : false,
    theme: value.theme === 'light' ? 'light' : 'dark'
  };
}

function normalizeRule(candidate: unknown): AutomationRuleSnapshot | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }

  const raw = candidate as Partial<AutomationRuleSnapshot>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.name !== 'string' ||
    typeof raw.enabled !== 'boolean' ||
    typeof raw.trigger !== 'string' ||
    typeof raw.action !== 'string' ||
    typeof raw.createdAt !== 'number' ||
    typeof raw.updatedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: raw.id,
    name: raw.name,
    enabled: raw.enabled,
    trigger: raw.trigger,
    action: raw.action,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt
  };
}

function normalizeRules(value: unknown): AutomationRuleSnapshot[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeRule(entry))
    .filter((entry): entry is AutomationRuleSnapshot => entry !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function normalizeBackup(candidate: unknown): ConfigBackup | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }

  const raw = candidate as Partial<ConfigBackup>;
  if (
    typeof raw.id !== 'string' ||
    typeof raw.createdAt !== 'number' ||
    typeof raw.version !== 'string' ||
    typeof raw.snapshot !== 'object' ||
    raw.snapshot === null
  ) {
    return null;
  }

  const snapshotRaw = raw.snapshot as {
    extensionOptions?: unknown;
    menuUxShell?: unknown;
    automationRules?: unknown;
  };

  return {
    id: raw.id,
    createdAt: raw.createdAt,
    version: raw.version,
    snapshot: {
      extensionOptions: normalizeExtensionOptions(snapshotRaw.extensionOptions),
      menuUxShell: normalizeMenuUxShell({
        opened: (snapshotRaw.menuUxShell as { opened?: unknown } | undefined)?.opened,
        compact: (snapshotRaw.menuUxShell as { compact?: unknown } | undefined)?.compact,
        theme: (snapshotRaw.menuUxShell as { theme?: unknown } | undefined)?.theme
      }),
      automationRules: normalizeRules(snapshotRaw.automationRules)
    }
  };
}

function parseImportedBackup(payload: unknown): ConfigBackup {
  if (typeof payload !== 'object' || payload === null || !('backup' in payload)) {
    throw new Error('IMPORT_BACKUP payload must include backup object.');
  }

  const backup = normalizeBackup((payload as ImportBackupPayload).backup);
  if (!backup) {
    throw new Error('Invalid backup payload structure.');
  }

  return backup;
}

function normalizeVersion(version: string): number[] {
  return version
    .split('.')
    .map((segment) => Number.parseInt(segment, 10))
    .map((part) => (Number.isFinite(part) ? part : 0));
}

function isCompatibleVersion(current: string, incoming: string): boolean {
  const [currentMajor] = normalizeVersion(current);
  const [incomingMajor] = normalizeVersion(incoming);
  return currentMajor === incomingMajor;
}

async function readBackups(): Promise<ConfigBackup[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_BACKUPS);
  const value = stored[STORAGE_KEY_BACKUPS];

  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeBackup(entry))
    .filter((entry): entry is ConfigBackup => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function writeBackups(backups: ConfigBackup[]): Promise<void> {
  const next = backups
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, BACKUP_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_BACKUPS]: next });
}

async function readSnapshot(): Promise<BackupSnapshot> {
  const stored = await chrome.storage.local.get([
    STORAGE_KEY_EXTENSION_OPTIONS,
    STORAGE_KEY_MENU_OPENED,
    STORAGE_KEY_MENU_COMPACT,
    STORAGE_KEY_MENU_THEME,
    STORAGE_KEY_AUTOMATION_RULES
  ]);

  return {
    extensionOptions: normalizeExtensionOptions(stored[STORAGE_KEY_EXTENSION_OPTIONS]),
    menuUxShell: normalizeMenuUxShell({
      opened: stored[STORAGE_KEY_MENU_OPENED],
      compact: stored[STORAGE_KEY_MENU_COMPACT],
      theme: stored[STORAGE_KEY_MENU_THEME]
    }),
    automationRules: normalizeRules(stored[STORAGE_KEY_AUTOMATION_RULES])
  };
}

async function restoreSnapshot(snapshot: BackupSnapshot): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_EXTENSION_OPTIONS]: snapshot.extensionOptions,
    [STORAGE_KEY_MENU_OPENED]: snapshot.menuUxShell.opened,
    [STORAGE_KEY_MENU_COMPACT]: snapshot.menuUxShell.compact,
    [STORAGE_KEY_MENU_THEME]: snapshot.menuUxShell.theme,
    [STORAGE_KEY_AUTOMATION_RULES]: snapshot.automationRules
  });
}

function summarize(backups: ConfigBackup[]): { backupCount: number; lastBackupAt: number | null } {
  return {
    backupCount: backups.length,
    lastBackupAt: backups.length > 0 ? backups[0].createdAt : null
  };
}

function parseIdPayload(payload: unknown, command: string): string {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error(`${command} payload must be an object with string id.`);
  }

  return assertNonEmptyString('id', (payload as { id: unknown }).id);
}

export function createBackupRestoreManagerPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'backup-restore-manager',
      title: 'Backup Restore Manager',
      category: 'data'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const backups = await readBackups();
      await writeBackups(backups);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const backups = await readBackups();
        return {
          enabled: true,
          health: 'healthy' as const,
          backups,
          ...summarize(backups)
        };
      }

      if (command === 'CREATE_BACKUP') {
        const backups = await readBackups();
        const createdAt = Date.now();
        const backup: ConfigBackup = {
          id: createBackupId(),
          createdAt,
          version: getManifestVersion(),
          snapshot: await readSnapshot()
        };

        const nextBackups = [backup, ...backups].slice(0, BACKUP_LIMIT);
        await writeBackups(nextBackups);

        return {
          ok: true,
          backup,
          backups: nextBackups,
          ...summarize(nextBackups)
        };
      }

      if (command === 'LIST_BACKUPS') {
        const backups = await readBackups();
        return {
          backups,
          ...summarize(backups)
        };
      }

      if (command === 'RESTORE_BACKUP') {
        const id = parseIdPayload(payload, 'RESTORE_BACKUP');
        const backups = await readBackups();
        const backup = backups.find((entry) => entry.id === id);

        if (!backup) {
          throw new Error(`Backup not found: ${id}`);
        }

        const currentVersion = getManifestVersion();
        if (!isCompatibleVersion(currentVersion, backup.version)) {
          throw new Error(`Version incompatible: current=${currentVersion}, backup=${backup.version}`);
        }

        const beforeRestore = await readSnapshot();

        try {
          await restoreSnapshot(backup.snapshot);
        } catch (cause) {
          await restoreSnapshot(beforeRestore);
          throw new Error(`Restore failed and rolled back: ${cause instanceof Error ? cause.message : 'unknown error'}`);
        }

        return {
          ok: true,
          restoredBackupId: backup.id,
          restoredAt: Date.now(),
          backups,
          ...summarize(backups)
        };
      }

      if (command === 'IMPORT_BACKUP') {
        const importedBackup = parseImportedBackup(payload);
        const restoreAfterImport = typeof (payload as ImportBackupPayload).restoreAfterImport === 'boolean'
          ? ((payload as ImportBackupPayload).restoreAfterImport as boolean)
          : true;

        const currentVersion = getManifestVersion();
        if (!isCompatibleVersion(currentVersion, importedBackup.version)) {
          throw new Error(`Version incompatible: current=${currentVersion}, backup=${importedBackup.version}`);
        }

        const backups = await readBackups();
        const deduped = backups.filter((entry) => entry.id !== importedBackup.id);
        const nextBackups = [importedBackup, ...deduped].slice(0, BACKUP_LIMIT);

        const beforeRestore = await readSnapshot();
        await writeBackups(nextBackups);

        if (restoreAfterImport) {
          try {
            await restoreSnapshot(importedBackup.snapshot);
          } catch (cause) {
            await restoreSnapshot(beforeRestore);
            throw new Error(`Import restore failed and rolled back: ${cause instanceof Error ? cause.message : 'unknown error'}`);
          }
        }

        return {
          ok: true,
          importedBackupId: importedBackup.id,
          restored: restoreAfterImport,
          backups: nextBackups,
          ...summarize(nextBackups)
        };
      }

      if (command === 'DELETE_BACKUP') {
        const id = parseIdPayload(payload, 'DELETE_BACKUP');
        const backups = await readBackups();
        const nextBackups = backups.filter((entry) => entry.id !== id);

        if (nextBackups.length === backups.length) {
          throw new Error(`Backup not found: ${id}`);
        }

        await writeBackups(nextBackups);
        return {
          ok: true,
          deletedBackupId: id,
          backups: nextBackups,
          ...summarize(nextBackups)
        };
      }

      throw new Error(`Unsupported command for backup-restore-manager: ${command}`);
    }
  };
}

export const __backupRestoreManagerInternals = {
  BACKUP_LIMIT,
  normalizeExtensionOptions,
  normalizeMenuUxShell,
  normalizeRule,
  normalizeRules,
  normalizeBackup,
  summarize,
  parseIdPayload,
  parseImportedBackup,
  isCompatibleVersion
};
