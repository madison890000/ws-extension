import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_AUTO_UPDATE_CONFIG = 'plugin:auto-update:config';
const STORAGE_KEY_AUTO_UPDATE_HISTORY = 'plugin:auto-update:history';
const HISTORY_LIMIT = 100;

type UpdateChannel = 'stable' | 'beta' | 'alpha';
type UpdateStatus = 'up-to-date' | 'update-available' | 'applied';

interface AutoUpdateConfig {
  channel: UpdateChannel;
  currentVersion: string;
}

export interface AutoUpdateRecord {
  id: string;
  channel: UpdateChannel;
  currentVersion: string;
  availableVersion: string;
  status: UpdateStatus;
  checkedAt: number;
  appliedAt: number | null;
  notes: string;
}

interface SetChannelPayload {
  channel: UpdateChannel;
}

interface ApplyUpdatePayload {
  id?: string;
}

function getManifestVersion(): string {
  return chrome.runtime.getManifest().version ?? '0.0.0';
}

function isUpdateChannel(value: unknown): value is UpdateChannel {
  return value === 'stable' || value === 'beta' || value === 'alpha';
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseSetChannelPayload(payload: unknown): SetChannelPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SET_CHANNEL payload must be an object with channel.');
  }

  const channel = (payload as { channel?: unknown }).channel;
  if (!isUpdateChannel(channel)) {
    throw new Error('channel must be one of: stable, beta, alpha.');
  }

  return { channel };
}

function parseApplyUpdatePayload(payload: unknown): ApplyUpdatePayload {
  if (payload === undefined) {
    return {};
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new Error('APPLY_UPDATE payload must be an object with optional id.');
  }

  const idValue = (payload as { id?: unknown }).id;
  if (idValue === undefined) {
    return {};
  }

  return {
    id: assertNonEmptyString('id', idValue)
  };
}

function normalizeConfig(value: unknown): AutoUpdateConfig {
  const fallbackVersion = getManifestVersion();

  if (typeof value !== 'object' || value === null) {
    return {
      channel: 'stable',
      currentVersion: fallbackVersion
    };
  }

  const raw = value as Partial<AutoUpdateConfig>;
  return {
    channel: isUpdateChannel(raw.channel) ? raw.channel : 'stable',
    currentVersion:
      typeof raw.currentVersion === 'string' && raw.currentVersion.trim().length > 0
        ? raw.currentVersion.trim()
        : fallbackVersion
  };
}

function normalizeRecord(candidate: unknown): AutoUpdateRecord | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }

  const value = candidate as Partial<AutoUpdateRecord>;

  if (
    typeof value.id !== 'string' ||
    !isUpdateChannel(value.channel) ||
    typeof value.currentVersion !== 'string' ||
    typeof value.availableVersion !== 'string' ||
    (value.status !== 'up-to-date' && value.status !== 'update-available' && value.status !== 'applied') ||
    typeof value.checkedAt !== 'number' ||
    !(typeof value.appliedAt === 'number' || value.appliedAt === null) ||
    typeof value.notes !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    channel: value.channel,
    currentVersion: value.currentVersion,
    availableVersion: value.availableVersion,
    status: value.status,
    checkedAt: value.checkedAt,
    appliedAt: value.appliedAt,
    notes: value.notes
  };
}

function trimHistory(records: AutoUpdateRecord[]): AutoUpdateRecord[] {
  return records
    .sort((a, b) => b.checkedAt - a.checkedAt)
    .slice(0, HISTORY_LIMIT);
}

function parseVersionPart(part: string): number {
  const parsed = Number(part);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
}

function splitVersion(version: string): number[] {
  return version
    .split(/[.-]/g)
    .slice(0, 3)
    .map((part) => parseVersionPart(part));
}

function compareVersions(left: string, right: string): number {
  const l = splitVersion(left);
  const r = splitVersion(right);
  const maxLen = Math.max(l.length, r.length, 3);

  for (let index = 0; index < maxLen; index += 1) {
    const lv = l[index] ?? 0;
    const rv = r[index] ?? 0;
    if (lv > rv) return 1;
    if (lv < rv) return -1;
  }

  return 0;
}

function incrementPatch(version: string): string {
  const parts = splitVersion(version);
  const major = parts[0] ?? 0;
  const minor = parts[1] ?? 0;
  const patch = (parts[2] ?? 0) + 1;
  return `${major}.${minor}.${patch}`;
}

function computeAvailableVersion(currentVersion: string, channel: UpdateChannel): string {
  if (channel === 'stable') {
    return currentVersion;
  }

  if (channel === 'beta') {
    return incrementPatch(currentVersion);
  }

  return incrementPatch(incrementPatch(currentVersion));
}

function createRecordId(): string {
  return `upd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function readConfig(): Promise<AutoUpdateConfig> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_AUTO_UPDATE_CONFIG);
  return normalizeConfig(stored[STORAGE_KEY_AUTO_UPDATE_CONFIG]);
}

async function writeConfig(config: AutoUpdateConfig): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_AUTO_UPDATE_CONFIG]: config
  });
}

async function readHistory(): Promise<AutoUpdateRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_AUTO_UPDATE_HISTORY);
  const value = stored[STORAGE_KEY_AUTO_UPDATE_HISTORY];

  if (!Array.isArray(value)) {
    return [];
  }

  return trimHistory(
    value
      .map((entry) => normalizeRecord(entry))
      .filter((entry): entry is AutoUpdateRecord => entry !== null)
  );
}

async function writeHistory(history: AutoUpdateRecord[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_AUTO_UPDATE_HISTORY]: trimHistory(history)
  });
}

function summarize(config: AutoUpdateConfig, history: AutoUpdateRecord[]): {
  channel: UpdateChannel;
  currentVersion: string;
  lastStatus: UpdateStatus | null;
  lastCheckedAt: number | null;
  historyCount: number;
} {
  const latest = history[0] ?? null;

  return {
    channel: config.channel,
    currentVersion: config.currentVersion,
    lastStatus: latest?.status ?? null,
    lastCheckedAt: latest?.checkedAt ?? null,
    historyCount: history.length
  };
}

export function createAutoUpdatePlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'auto-update',
      title: 'Auto Update',
      category: 'core'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const config = await readConfig();
      await writeConfig(config);

      const history = await readHistory();
      await writeHistory(history);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const [config, history] = await Promise.all([readConfig(), readHistory()]);

        return {
          enabled: true,
          health: 'healthy' as const,
          ...summarize(config, history)
        };
      }

      if (command === 'SET_CHANNEL') {
        const parsed = parseSetChannelPayload(payload);
        const config = await readConfig();
        const nextConfig: AutoUpdateConfig = {
          ...config,
          channel: parsed.channel
        };

        await writeConfig(nextConfig);
        const history = await readHistory();

        return {
          ok: true,
          ...summarize(nextConfig, history)
        };
      }

      if (command === 'CHECK_FOR_UPDATES') {
        const [config, history] = await Promise.all([readConfig(), readHistory()]);
        const checkedAt = Date.now();
        const availableVersion = computeAvailableVersion(config.currentVersion, config.channel);
        const hasUpdate = compareVersions(availableVersion, config.currentVersion) > 0;

        const record: AutoUpdateRecord = {
          id: createRecordId(),
          channel: config.channel,
          currentVersion: config.currentVersion,
          availableVersion,
          status: hasUpdate ? 'update-available' : 'up-to-date',
          checkedAt,
          appliedAt: null,
          notes: hasUpdate
            ? `Local ${config.channel} channel reports update candidate.`
            : 'Local channel is up-to-date.'
        };

        const nextHistory = trimHistory([record, ...history]);
        await writeHistory(nextHistory);

        return {
          ok: true,
          record,
          ...summarize(config, nextHistory)
        };
      }

      if (command === 'APPLY_UPDATE') {
        const { id } = parseApplyUpdatePayload(payload);
        const [config, history] = await Promise.all([readConfig(), readHistory()]);
        const target =
          id !== undefined
            ? history.find((record) => record.id === id)
            : history.find((record) => record.status === 'update-available');

        if (!target) {
          throw new Error(id ? `Update record not found: ${id}` : 'No update-available record to apply.');
        }

        if (compareVersions(target.availableVersion, target.currentVersion) <= 0) {
          throw new Error('Selected record has no newer availableVersion to apply.');
        }

        const appliedAt = Date.now();
        const updatedRecord: AutoUpdateRecord = {
          ...target,
          status: 'applied',
          appliedAt,
          notes: `Applied local update from ${target.currentVersion} to ${target.availableVersion}.`
        };

        const nextHistory = trimHistory(
          history.map((record) => (record.id === target.id ? updatedRecord : record))
        );

        const nextConfig: AutoUpdateConfig = {
          ...config,
          currentVersion: target.availableVersion
        };

        await Promise.all([writeConfig(nextConfig), writeHistory(nextHistory)]);

        return {
          ok: true,
          record: updatedRecord,
          ...summarize(nextConfig, nextHistory)
        };
      }

      if (command === 'LIST_UPDATE_HISTORY') {
        const [config, history] = await Promise.all([readConfig(), readHistory()]);
        return {
          history,
          limit: HISTORY_LIMIT,
          ...summarize(config, history)
        };
      }

      throw new Error(`Unsupported command for auto-update: ${command}`);
    }
  };
}

export const __autoUpdateInternals = {
  HISTORY_LIMIT,
  isUpdateChannel,
  parseSetChannelPayload,
  parseApplyUpdatePayload,
  normalizeConfig,
  normalizeRecord,
  trimHistory,
  compareVersions,
  incrementPatch,
  computeAvailableVersion,
  summarize
};