import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_SYNC_CONFIG = 'plugin:sync-manager:config';
const STORAGE_KEY_SYNC_RUNS = 'plugin:sync-manager:runs';
const RUN_LIMIT = 200;

export interface SyncConfig {
  enabled: boolean;
  intervalMin: number;
  scope: string;
}

export type SyncRunStatus = 'running' | 'success' | 'failed';

export interface SyncRunRecord {
  id: string;
  status: SyncRunStatus;
  startedAt: number;
  finishedAt: number | null;
  syncedItems: number;
  error: string | null;
  scope: string;
}

interface SetSyncConfigPayload {
  enabled?: boolean;
  intervalMin?: number;
  scope?: string;
}

interface RunSyncPayload {
  scope?: string;
  simulateError?: boolean;
  simulatedItems?: number;
}

const DEFAULT_CONFIG: SyncConfig = {
  enabled: true,
  intervalMin: 15,
  scope: 'all'
};

function normalizeConfig(candidate: unknown): SyncConfig {
  if (typeof candidate !== 'object' || candidate === null) {
    return { ...DEFAULT_CONFIG };
  }

  const value = candidate as Partial<SyncConfig>;

  const enabled = typeof value.enabled === 'boolean' ? value.enabled : DEFAULT_CONFIG.enabled;
  const intervalMin =
    typeof value.intervalMin === 'number' && Number.isFinite(value.intervalMin) && value.intervalMin > 0
      ? Math.max(1, Math.floor(value.intervalMin))
      : DEFAULT_CONFIG.intervalMin;
  const scope = typeof value.scope === 'string' && value.scope.trim().length > 0 ? value.scope.trim() : DEFAULT_CONFIG.scope;

  return {
    enabled,
    intervalMin,
    scope
  };
}

function normalizeRun(candidate: unknown): SyncRunRecord | null {
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }

  const value = candidate as Partial<SyncRunRecord>;
  const validStatus = value.status === 'running' || value.status === 'success' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    !validStatus ||
    typeof value.startedAt !== 'number' ||
    !(typeof value.finishedAt === 'number' || value.finishedAt === null) ||
    typeof value.syncedItems !== 'number' ||
    !(typeof value.error === 'string' || value.error === null) ||
    typeof value.scope !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    status: value.status,
    startedAt: value.startedAt,
    finishedAt: value.finishedAt,
    syncedItems: value.syncedItems,
    error: value.error,
    scope: value.scope
  };
}

async function readConfig(): Promise<SyncConfig> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SYNC_CONFIG);
  return normalizeConfig(stored[STORAGE_KEY_SYNC_CONFIG]);
}

async function writeConfig(config: SyncConfig): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_SYNC_CONFIG]: normalizeConfig(config) });
}

async function readRuns(): Promise<SyncRunRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SYNC_RUNS);
  const value = stored[STORAGE_KEY_SYNC_RUNS];
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => normalizeRun(entry))
    .filter((entry): entry is SyncRunRecord => entry !== null)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, RUN_LIMIT);
}

async function writeRuns(runs: SyncRunRecord[]): Promise<void> {
  const normalized = runs
    .map((entry) => normalizeRun(entry))
    .filter((entry): entry is SyncRunRecord => entry !== null)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, RUN_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_SYNC_RUNS]: normalized });
}

function parseSetSyncConfigPayload(payload: unknown): SetSyncConfigPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SET_SYNC_CONFIG payload must be an object.');
  }

  const value = payload as SetSyncConfigPayload;

  if (value.enabled !== undefined && typeof value.enabled !== 'boolean') {
    throw new Error('enabled must be a boolean.');
  }

  if (
    value.intervalMin !== undefined &&
    (typeof value.intervalMin !== 'number' || !Number.isFinite(value.intervalMin) || value.intervalMin <= 0)
  ) {
    throw new Error('intervalMin must be a positive number.');
  }

  if (value.scope !== undefined && (typeof value.scope !== 'string' || value.scope.trim().length === 0)) {
    throw new Error('scope must be a non-empty string.');
  }

  return value;
}

function parseRunSyncPayload(payload: unknown): RunSyncPayload {
  if (payload === undefined) {
    return {};
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new Error('RUN_SYNC payload must be an object when provided.');
  }

  const value = payload as RunSyncPayload;

  if (value.scope !== undefined && (typeof value.scope !== 'string' || value.scope.trim().length === 0)) {
    throw new Error('scope must be a non-empty string when provided.');
  }

  if (value.simulateError !== undefined && typeof value.simulateError !== 'boolean') {
    throw new Error('simulateError must be a boolean when provided.');
  }

  if (
    value.simulatedItems !== undefined &&
    (typeof value.simulatedItems !== 'number' || !Number.isFinite(value.simulatedItems) || value.simulatedItems < 0)
  ) {
    throw new Error('simulatedItems must be a non-negative number when provided.');
  }

  return value;
}

function summarize(config: SyncConfig, runs: SyncRunRecord[]): {
  enabled: boolean;
  intervalMin: number;
  scope: string;
  totalRuns: number;
  lastStatus: SyncRunStatus | 'idle';
  lastRunAt: number | null;
  syncedItems: number;
} {
  const lastRun = runs[0] ?? null;

  return {
    enabled: config.enabled,
    intervalMin: config.intervalMin,
    scope: config.scope,
    totalRuns: runs.length,
    lastStatus: lastRun?.status ?? 'idle',
    lastRunAt: lastRun?.finishedAt ?? lastRun?.startedAt ?? null,
    syncedItems: lastRun?.syncedItems ?? 0
  };
}

function buildRunId(): string {
  return `sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createSyncManagerPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'sync-manager',
      title: 'Sync Manager',
      category: 'sync'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const config = await readConfig();
      await writeConfig(config);
      const runs = await readRuns();
      await writeRuns(runs);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const [config, runs] = await Promise.all([readConfig(), readRuns()]);
        return {
          ...summarize(config, runs),
          config,
          limit: RUN_LIMIT
        };
      }

      if (command === 'SET_SYNC_CONFIG') {
        const parsed = parseSetSyncConfigPayload(payload);
        const current = await readConfig();
        const nextConfig: SyncConfig = normalizeConfig({
          ...current,
          ...parsed,
          scope: parsed.scope?.trim() ?? current.scope
        });

        await writeConfig(nextConfig);
        const runs = await readRuns();

        return {
          ok: true,
          config: nextConfig,
          ...summarize(nextConfig, runs)
        };
      }

      if (command === 'RUN_SYNC') {
        const parsed = parseRunSyncPayload(payload);
        const [config, runs] = await Promise.all([readConfig(), readRuns()]);
        const now = Date.now();
        const scope = parsed.scope?.trim() || config.scope;
        const syncedItems = Math.max(0, Math.floor(parsed.simulatedItems ?? Math.random() * 50));
        const didFail = parsed.simulateError === true;

        const run: SyncRunRecord = {
          id: buildRunId(),
          status: didFail ? 'failed' : 'success',
          startedAt: now,
          finishedAt: now,
          syncedItems: didFail ? 0 : syncedItems,
          error: didFail ? 'Simulated sync failure.' : null,
          scope
        };

        const nextRuns = [run, ...runs].slice(0, RUN_LIMIT);
        await writeRuns(nextRuns);

        return {
          ok: true,
          run,
          ...summarize(config, nextRuns)
        };
      }

      if (command === 'LIST_SYNC_RUNS') {
        const [config, runs] = await Promise.all([readConfig(), readRuns()]);
        return {
          runs,
          config,
          limit: RUN_LIMIT,
          ...summarize(config, runs)
        };
      }

      if (command === 'CLEAR_SYNC_RUNS') {
        await writeRuns([]);
        const config = await readConfig();
        return {
          ok: true,
          cleared: true,
          ...summarize(config, [])
        };
      }

      throw new Error(`Unsupported command for sync-manager: ${command}`);
    }
  };
}

export const __syncManagerInternals = {
  normalizeConfig,
  normalizeRun,
  parseSetSyncConfigPayload,
  parseRunSyncPayload,
  summarize
};