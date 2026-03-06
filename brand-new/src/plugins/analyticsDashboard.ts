import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_HISTORY = 'plugin:analytics-dashboard:history';
const HISTORY_LIMIT = 50;
const DEFAULT_HISTORY_LIMIT = 10;

export interface AnalyticsSnapshot {
  pluginCount: number;
  healthyCount: number;
  stoppedCount: number;
  degradedCount: number;
  generatedAt: number;
}

interface AnalyticsStatus {
  latest: AnalyticsSnapshot | null;
  summary: {
    hasSnapshot: boolean;
    pluginCount: number;
    healthyCount: number;
    stoppedCount: number;
    degradedCount: number;
    generatedAt: number | null;
  };
}

interface GetHistoryPayload {
  limit?: unknown;
}

function normalizeSnapshot(value: unknown): AnalyticsSnapshot | null {
  if (typeof value !== 'object' || value === null) return null;

  const candidate = value as Partial<AnalyticsSnapshot>;
  if (
    typeof candidate.pluginCount !== 'number' ||
    typeof candidate.healthyCount !== 'number' ||
    typeof candidate.stoppedCount !== 'number' ||
    typeof candidate.degradedCount !== 'number' ||
    typeof candidate.generatedAt !== 'number'
  ) {
    return null;
  }

  return {
    pluginCount: candidate.pluginCount,
    healthyCount: candidate.healthyCount,
    stoppedCount: candidate.stoppedCount,
    degradedCount: candidate.degradedCount,
    generatedAt: candidate.generatedAt
  };
}

function clampHistoryLimit(input: unknown): number {
  if (typeof input !== 'number' || !Number.isFinite(input)) {
    return DEFAULT_HISTORY_LIMIT;
  }

  const safe = Math.floor(input);
  if (safe <= 0) return DEFAULT_HISTORY_LIMIT;
  return Math.min(safe, HISTORY_LIMIT);
}

function buildSnapshot(plugins: RuntimePlugin[]): AnalyticsSnapshot {
  let healthyCount = 0;
  let stoppedCount = 0;
  let degradedCount = 0;

  for (const plugin of plugins) {
    if (plugin.state.health === 'healthy') healthyCount += 1;
    if (plugin.state.health === 'stopped') stoppedCount += 1;
    if (plugin.state.health === 'degraded') degradedCount += 1;
  }

  return {
    pluginCount: plugins.length,
    healthyCount,
    stoppedCount,
    degradedCount,
    generatedAt: Date.now()
  };
}

async function readHistory(): Promise<AnalyticsSnapshot[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_HISTORY);
  const value = stored[STORAGE_KEY_HISTORY];

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => normalizeSnapshot(item))
    .filter((item): item is AnalyticsSnapshot => item !== null)
    .sort((a, b) => b.generatedAt - a.generatedAt)
    .slice(0, HISTORY_LIMIT);
}

async function writeHistory(history: AnalyticsSnapshot[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_HISTORY]: history.slice(0, HISTORY_LIMIT) });
}

async function refreshMetrics(getPlugins: () => RuntimePlugin[]): Promise<{ snapshot: AnalyticsSnapshot; history: AnalyticsSnapshot[] }> {
  const snapshot = buildSnapshot(getPlugins());
  const current = await readHistory();
  const next = [snapshot, ...current].sort((a, b) => b.generatedAt - a.generatedAt).slice(0, HISTORY_LIMIT);
  await writeHistory(next);
  return {
    snapshot,
    history: next
  };
}

function buildStatus(latest: AnalyticsSnapshot | null): AnalyticsStatus {
  if (!latest) {
    return {
      latest: null,
      summary: {
        hasSnapshot: false,
        pluginCount: 0,
        healthyCount: 0,
        stoppedCount: 0,
        degradedCount: 0,
        generatedAt: null
      }
    };
  }

  return {
    latest,
    summary: {
      hasSnapshot: true,
      pluginCount: latest.pluginCount,
      healthyCount: latest.healthyCount,
      stoppedCount: latest.stoppedCount,
      degradedCount: latest.degradedCount,
      generatedAt: latest.generatedAt
    }
  };
}

export function createAnalyticsDashboardPlugin(getPlugins: () => RuntimePlugin[]): RuntimePlugin {
  return {
    meta: {
      id: 'analytics-dashboard',
      title: 'Analytics Dashboard',
      category: 'analytics'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      return;
    },
    async execute(command, payload) {
      if (command === 'REFRESH_METRICS') {
        const refreshed = await refreshMetrics(getPlugins);
        return {
          ok: true,
          latest: refreshed.snapshot,
          summary: buildStatus(refreshed.snapshot).summary
        };
      }

      if (command === 'GET_STATUS') {
        const history = await readHistory();
        const latest = history[0] ?? null;
        return buildStatus(latest);
      }

      if (command === 'GET_HISTORY') {
        const parsedPayload = (payload ?? {}) as GetHistoryPayload;
        const limit = clampHistoryLimit(parsedPayload.limit);
        const history = await readHistory();
        return {
          history: history.slice(0, limit),
          total: history.length,
          limit
        };
      }

      throw new Error(`Unsupported command for analytics-dashboard: ${command}`);
    }
  };
}

export const __analyticsDashboardInternals = {
  normalizeSnapshot,
  clampHistoryLimit,
  buildSnapshot
};
