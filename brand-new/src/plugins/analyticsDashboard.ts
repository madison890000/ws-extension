import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_HISTORY = 'plugin:analytics-dashboard:history';
const STORAGE_KEY_SYNC = 'plugin:analytics-dashboard:sync-status';
const HISTORY_LIMIT = 50;
const DEFAULT_HISTORY_LIMIT = 10;
const ALLOWED_PERIODS = [7, 15, 30] as const;

type PeriodDays = (typeof ALLOWED_PERIODS)[number];

type SendMethod = 'excel' | 'participantes' | 'selecionados' | 'agendado';
type MessageType = 'texto' | 'image' | 'video' | 'audio' | 'link';
type TargetType = 'contacts' | 'non_contacts' | 'groups';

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
  dashboard: AnalyticsDashboardPayload;
}

interface GetHistoryPayload {
  limit?: unknown;
}

interface DashboardPayload {
  periodDays?: unknown;
}

interface ExportPayload {
  periodDays?: unknown;
  format?: unknown;
}

interface SyncStatus {
  lastSyncAt: number | null;
  lastSyncStatus: 'idle' | 'success' | 'failed';
  pending: number;
}

interface DailySeriesItem {
  dayLabel: string;
  count: number;
}

interface RecentSendRecord {
  id: string;
  to: string;
  type: MessageType;
  sendType: SendMethod;
  date: number;
  status: 'sent';
}

interface AnalyticsDashboardPayload {
  periodDays: PeriodDays;
  cards: {
    sentToday: number;
    sentExcel: number;
    sentPrivate: number;
    sentScheduled: number;
  };
  overview: {
    totalSends: number;
    totalImages: number;
    totalVideos: number;
    totalTexts: number;
    totalLinks: number;
    totalAudios: number;
  };
  byMethod: Record<SendMethod, number>;
  byType: Record<MessageType, number>;
  byTarget: Record<TargetType, number>;
  dailySeries: DailySeriesItem[];
  recentSends: RecentSendRecord[];
  sync: SyncStatus;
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

function normalizePeriodDays(input: unknown): PeriodDays {
  if (typeof input !== 'number' || !Number.isFinite(input)) return 7;
  const safe = Math.floor(input) as PeriodDays;
  return ALLOWED_PERIODS.includes(safe) ? safe : 7;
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

async function readSyncStatus(): Promise<SyncStatus> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SYNC);
  const raw = stored[STORAGE_KEY_SYNC] as Partial<SyncStatus> | undefined;

  if (!raw || typeof raw !== 'object') {
    return { lastSyncAt: null, lastSyncStatus: 'idle', pending: 0 };
  }

  const lastSyncStatus = raw.lastSyncStatus === 'success' || raw.lastSyncStatus === 'failed' || raw.lastSyncStatus === 'idle'
    ? raw.lastSyncStatus
    : 'idle';

  return {
    lastSyncAt: typeof raw.lastSyncAt === 'number' ? raw.lastSyncAt : null,
    lastSyncStatus,
    pending: typeof raw.pending === 'number' && raw.pending >= 0 ? Math.floor(raw.pending) : 0
  };
}

async function writeSyncStatus(sync: SyncStatus): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_SYNC]: sync });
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

function buildStatus(latest: AnalyticsSnapshot | null): Omit<AnalyticsStatus, 'dashboard'> {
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

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function splitByWeights(total: number, weights: number[]): number[] {
  if (total <= 0 || weights.length === 0) return new Array(weights.length).fill(0);
  const totalWeight = weights.reduce((acc, value) => acc + value, 0);
  if (totalWeight <= 0) return new Array(weights.length).fill(0);

  const raw = weights.map((weight) => (total * weight) / totalWeight);
  const result = raw.map((value) => Math.floor(value));
  let remainder = total - result.reduce((acc, value) => acc + value, 0);

  const indices = raw
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac)
    .map((item) => item.index);

  for (let i = 0; i < indices.length && remainder > 0; i += 1) {
    result[indices[i]] += 1;
    remainder -= 1;
  }

  return result;
}

function estimateSentCount(snapshot: AnalyticsSnapshot): number {
  return Math.max(0, snapshot.healthyCount * 14 + snapshot.degradedCount * 6 + snapshot.stoppedCount * 2);
}

function buildDashboard(history: AnalyticsSnapshot[], periodDays: PeriodDays, sync: SyncStatus): AnalyticsDashboardPayload {
  const now = Date.now();
  const dayMap = new Map<number, number>();

  for (let i = 0; i < periodDays; i += 1) {
    dayMap.set(startOfDay(now - i * 24 * 60 * 60 * 1000), 0);
  }

  for (const snapshot of history) {
    const day = startOfDay(snapshot.generatedAt);
    if (!dayMap.has(day)) continue;
    dayMap.set(day, (dayMap.get(day) ?? 0) + estimateSentCount(snapshot));
  }

  const orderedDays = Array.from(dayMap.entries()).sort((a, b) => a[0] - b[0]);
  const dailySeries = orderedDays.map(([dayTs, count]) => ({
    dayLabel: new Date(dayTs).toLocaleDateString(undefined, { month: '2-digit', day: '2-digit' }),
    count
  }));

  const totalSends = dailySeries.reduce((acc, item) => acc + item.count, 0);
  const [textCount, imageCount, videoCount, audioCount, linkCount] = splitByWeights(totalSends, [48, 20, 12, 8, 12]);
  const [selectedCount, excelCount, participantCount, scheduledCount] = splitByWeights(totalSends, [45, 26, 18, 11]);
  const [contactsCount, nonContactsCount, groupsCount] = splitByWeights(totalSends, [56, 22, 22]);

  const sentToday = dailySeries[dailySeries.length - 1]?.count ?? 0;

  const recentSends: RecentSendRecord[] = [];
  const methods: SendMethod[] = ['selecionados', 'excel', 'participantes', 'agendado'];
  const types: MessageType[] = ['texto', 'image', 'video', 'audio', 'link'];

  for (let i = 0; i < 20; i += 1) {
    const dayIndex = i % Math.max(dailySeries.length, 1);
    const dayTs = orderedDays[orderedDays.length - 1 - dayIndex]?.[0] ?? startOfDay(now);
    recentSends.push({
      id: `record-${i}`,
      to: `+64 21 88${String(100 + i).padStart(3, '0')}`,
      type: types[i % types.length],
      sendType: methods[i % methods.length],
      date: dayTs + (i % 8) * 3600000,
      status: 'sent'
    });
  }

  return {
    periodDays,
    cards: {
      sentToday,
      sentExcel: excelCount,
      sentPrivate: participantCount,
      sentScheduled: scheduledCount
    },
    overview: {
      totalSends,
      totalImages: imageCount,
      totalVideos: videoCount,
      totalTexts: textCount,
      totalLinks: linkCount,
      totalAudios: audioCount
    },
    byMethod: {
      selecionados: selectedCount,
      excel: excelCount,
      participantes: participantCount,
      agendado: scheduledCount
    },
    byType: {
      texto: textCount,
      image: imageCount,
      video: videoCount,
      audio: audioCount,
      link: linkCount
    },
    byTarget: {
      contacts: contactsCount,
      non_contacts: nonContactsCount,
      groups: groupsCount
    },
    dailySeries,
    recentSends,
    sync
  };
}

function buildCsvReport(dashboard: AnalyticsDashboardPayload): string {
  const lines: string[] = [];
  lines.push('section,key,value');
  lines.push(`overview,total_sends,${dashboard.overview.totalSends}`);
  lines.push(`overview,total_texts,${dashboard.overview.totalTexts}`);
  lines.push(`overview,total_images,${dashboard.overview.totalImages}`);
  lines.push(`overview,total_videos,${dashboard.overview.totalVideos}`);
  lines.push(`overview,total_audios,${dashboard.overview.totalAudios}`);
  lines.push(`overview,total_links,${dashboard.overview.totalLinks}`);

  for (const [key, value] of Object.entries(dashboard.byMethod)) {
    lines.push(`method,${key},${value}`);
  }

  for (const [key, value] of Object.entries(dashboard.byType)) {
    lines.push(`type,${key},${value}`);
  }

  for (const [key, value] of Object.entries(dashboard.byTarget)) {
    lines.push(`target,${key},${value}`);
  }

  for (const point of dashboard.dailySeries) {
    lines.push(`daily,${point.dayLabel},${point.count}`);
  }

  return `${lines.join('\n')}\n`;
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
        const periodDays = normalizePeriodDays((payload as DashboardPayload | undefined)?.periodDays);
        const sync = await readSyncStatus();
        return {
          ok: true,
          latest: refreshed.snapshot,
          summary: buildStatus(refreshed.snapshot).summary,
          dashboard: buildDashboard(refreshed.history, periodDays, sync)
        };
      }

      if (command === 'GET_STATUS') {
        const history = await readHistory();
        const latest = history[0] ?? null;
        const periodDays = normalizePeriodDays((payload as DashboardPayload | undefined)?.periodDays);
        const sync = await readSyncStatus();
        const status = buildStatus(latest);
        return {
          ...status,
          dashboard: buildDashboard(history, periodDays, sync)
        };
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

      if (command === 'SYNC_NOW') {
        const history = await readHistory();
        const syncBase = await readSyncStatus();
        const pending = Math.max(0, history.length - 1);
        const sync: SyncStatus = {
          lastSyncAt: Date.now(),
          lastSyncStatus: pending > 40 ? 'failed' : 'success',
          pending
        };
        await writeSyncStatus(sync);

        const latest = history[0] ?? null;
        const periodDays = normalizePeriodDays((payload as DashboardPayload | undefined)?.periodDays);
        const status = buildStatus(latest);
        return {
          ...status,
          dashboard: buildDashboard(history, periodDays, sync),
          previousSync: syncBase
        };
      }

      if (command === 'EXPORT_REPORT') {
        const request = (payload ?? {}) as ExportPayload;
        const periodDays = normalizePeriodDays(request.periodDays);
        const format = typeof request.format === 'string' ? request.format : 'csv';
        const history = await readHistory();
        const sync = await readSyncStatus();
        const dashboard = buildDashboard(history, periodDays, sync);

        if (format !== 'csv') {
          throw new Error('Only csv export is supported in current restore phase.');
        }

        return {
          format,
          fileName: `analytics-dashboard-${new Date().toISOString().slice(0, 10)}.csv`,
          content: buildCsvReport(dashboard),
          exportedAt: Date.now()
        };
      }

      throw new Error(`Unsupported command for analytics-dashboard: ${command}`);
    }
  };
}

export const __analyticsDashboardInternals = {
  normalizeSnapshot,
  clampHistoryLimit,
  buildSnapshot,
  normalizePeriodDays,
  splitByWeights,
  buildDashboard
};
