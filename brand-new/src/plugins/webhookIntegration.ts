import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_CONFIGS = 'plugin:webhook-integration:configs';
const STORAGE_KEY_LOGS = 'plugin:webhook-integration:logs';
const STORAGE_KEY_ENDPOINT = 'plugin:webhook-integration:endpoint';
const LOG_LIMIT = 120;

type WebhookDirection = 'incoming' | 'outgoing';
type WebhookLogStatus = 'success' | 'failed' | 'pending' | 'retrying';

interface WebhookSettings {
  retry: boolean;
  retryAttempts: number;
  timeout: number;
  validateSSL: boolean;
  headers: Record<string, string>;
}

interface WebhookConfigItem {
  id: string;
  direction: WebhookDirection;
  name: string;
  active: boolean;
  events: string[];
  createdAt: number;
  updatedAt: number;
  endpoint?: string;
  token?: string;
}

interface WebhookLogItem {
  id: string;
  webhookId: string | null;
  direction: WebhookDirection;
  event: string;
  status: WebhookLogStatus;
  endpoint: string;
  statusCode: number | null;
  error: string | null;
  payload: unknown;
  attempt: number;
  timestamp: number;
}

interface WebhookConfigsState {
  incoming: WebhookConfigItem[];
  outgoing: WebhookConfigItem[];
  settings: WebhookSettings;
}

interface SetEndpointPayload {
  endpoint: string | null;
}

interface EmitEventPayload {
  type: string;
  payload: unknown;
}

interface ListWebhooksPayload {
  direction?: WebhookDirection;
}

interface UpsertWebhookPayload {
  direction: WebhookDirection;
  id?: string;
  name?: string;
  endpoint?: string;
  token?: string;
  active?: boolean;
  events?: string[];
}

interface DeleteWebhookPayload {
  direction: WebhookDirection;
  id: string;
}

interface ToggleWebhookPayload {
  direction: WebhookDirection;
  id: string;
  active: boolean;
}

interface TestWebhookPayload {
  direction: WebhookDirection;
  id: string;
}

interface SetSettingsPayload {
  retry?: boolean;
  retryAttempts?: number;
  timeout?: number;
  validateSSL?: boolean;
  headers?: Record<string, string>;
}

interface ListLogsPayload {
  status?: WebhookLogStatus;
  direction?: WebhookDirection;
}

const DEFAULT_SETTINGS: WebhookSettings = {
  retry: true,
  retryAttempts: 3,
  timeout: 30,
  validateSSL: true,
  headers: {}
};

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function assertDirection(value: unknown): WebhookDirection {
  if (value === 'incoming' || value === 'outgoing') return value;
  throw new Error('direction must be incoming or outgoing.');
}

function nowId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => toNonEmptyString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function createDefaultConfigs(): WebhookConfigsState {
  const now = Date.now();
  return {
    incoming: [
      {
        id: 'wh_in_legacy_messages',
        direction: 'incoming',
        name: 'Incoming messages webhook',
        endpoint: 'https://example.test/webhook/incoming',
        active: true,
        events: ['newMessage', 'groupMessage'],
        createdAt: now,
        updatedAt: now
      }
    ],
    outgoing: [
      {
        id: 'wh_out_legacy_actions',
        direction: 'outgoing',
        name: 'Outgoing action hook',
        token: 'demo-token-123',
        active: true,
        events: ['messageSent', 'messageFailed'],
        createdAt: now,
        updatedAt: now
      }
    ],
    settings: { ...DEFAULT_SETTINGS }
  };
}

function normalizeWebhookConfig(candidate: unknown, expectedDirection: WebhookDirection): WebhookConfigItem | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<WebhookConfigItem>;
  if (value.direction !== expectedDirection) return null;

  const id = toNonEmptyString(value.id);
  const name = toNonEmptyString(value.name);
  const active = typeof value.active === 'boolean' ? value.active : true;
  const events = toStringArray(value.events);
  const createdAt = typeof value.createdAt === 'number' ? value.createdAt : Date.now();
  const updatedAt = typeof value.updatedAt === 'number' ? value.updatedAt : createdAt;

  if (!id || !name) return null;

  const normalized: WebhookConfigItem = {
    id,
    direction: expectedDirection,
    name,
    active,
    events,
    createdAt,
    updatedAt
  };

  const endpoint = toNonEmptyString(value.endpoint);
  const token = toNonEmptyString(value.token);
  if (expectedDirection === 'incoming') {
    normalized.endpoint = endpoint ?? '';
  } else {
    normalized.token = token ?? '';
  }

  return normalized;
}

function normalizeSettings(value: unknown): WebhookSettings {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_SETTINGS };
  const candidate = value as Partial<WebhookSettings>;

  const retry = typeof candidate.retry === 'boolean' ? candidate.retry : DEFAULT_SETTINGS.retry;
  const retryAttemptsRaw = typeof candidate.retryAttempts === 'number' ? candidate.retryAttempts : DEFAULT_SETTINGS.retryAttempts;
  const timeoutRaw = typeof candidate.timeout === 'number' ? candidate.timeout : DEFAULT_SETTINGS.timeout;
  const validateSSL = typeof candidate.validateSSL === 'boolean' ? candidate.validateSSL : DEFAULT_SETTINGS.validateSSL;

  const headersCandidate = typeof candidate.headers === 'object' && candidate.headers !== null ? candidate.headers : {};
  const headers: Record<string, string> = {};
  Object.entries(headersCandidate).forEach(([key, val]) => {
    const headerKey = toNonEmptyString(key);
    const headerValue = toNonEmptyString(val);
    if (headerKey && headerValue) {
      headers[headerKey] = headerValue;
    }
  });

  return {
    retry,
    retryAttempts: Math.max(1, Math.min(10, Math.trunc(retryAttemptsRaw))),
    timeout: Math.max(5, Math.min(120, Math.trunc(timeoutRaw))),
    validateSSL,
    headers
  };
}

function normalizeConfigs(value: unknown): WebhookConfigsState {
  if (typeof value !== 'object' || value === null) {
    return createDefaultConfigs();
  }

  const candidate = value as Partial<WebhookConfigsState>;
  const incoming = Array.isArray(candidate.incoming)
    ? candidate.incoming
        .map((entry) => normalizeWebhookConfig(entry, 'incoming'))
        .filter((entry): entry is WebhookConfigItem => entry !== null)
    : [];
  const outgoing = Array.isArray(candidate.outgoing)
    ? candidate.outgoing
        .map((entry) => normalizeWebhookConfig(entry, 'outgoing'))
        .filter((entry): entry is WebhookConfigItem => entry !== null)
    : [];

  const normalized: WebhookConfigsState = {
    incoming,
    outgoing,
    settings: normalizeSettings(candidate.settings)
  };

  if (!normalized.incoming.length && !normalized.outgoing.length) {
    return createDefaultConfigs();
  }

  return normalized;
}

function normalizeLog(value: unknown): WebhookLogItem | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as Partial<WebhookLogItem>;
  const status = candidate.status;
  if (status !== 'success' && status !== 'failed' && status !== 'pending' && status !== 'retrying') return null;
  const direction = candidate.direction;
  if (direction !== 'incoming' && direction !== 'outgoing') return null;

  const id = toNonEmptyString(candidate.id);
  const event = toNonEmptyString(candidate.event);
  const endpoint = toNonEmptyString(candidate.endpoint);
  if (!id || !event || !endpoint) return null;

  return {
    id,
    webhookId: toNonEmptyString(candidate.webhookId),
    direction,
    event,
    status,
    endpoint,
    statusCode: typeof candidate.statusCode === 'number' ? candidate.statusCode : null,
    error: toNonEmptyString(candidate.error),
    payload: candidate.payload ?? null,
    attempt: typeof candidate.attempt === 'number' ? candidate.attempt : 1,
    timestamp: typeof candidate.timestamp === 'number' ? candidate.timestamp : Date.now()
  };
}

function withLogLimit(logs: WebhookLogItem[]): WebhookLogItem[] {
  return logs.sort((a, b) => b.timestamp - a.timestamp).slice(0, LOG_LIMIT);
}

async function readConfigs(): Promise<WebhookConfigsState> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_CONFIGS);
  const state = normalizeConfigs(stored[STORAGE_KEY_CONFIGS]);
  return state;
}

async function writeConfigs(configs: WebhookConfigsState): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_CONFIGS]: configs });
}

async function readLogs(): Promise<WebhookLogItem[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LOGS);
  const value = stored[STORAGE_KEY_LOGS];
  if (!Array.isArray(value)) return [];
  return withLogLimit(value.map((entry) => normalizeLog(entry)).filter((entry): entry is WebhookLogItem => entry !== null));
}

async function writeLogs(logs: WebhookLogItem[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_LOGS]: withLogLimit(logs) });
}

async function readLegacyEndpoint(): Promise<string | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_ENDPOINT);
  return toNonEmptyString(stored[STORAGE_KEY_ENDPOINT]);
}

async function writeLegacyEndpoint(endpoint: string | null): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_ENDPOINT]: endpoint });
}

function parseSetEndpointPayload(payload: unknown): SetEndpointPayload {
  if (typeof payload !== 'object' || payload === null || !('endpoint' in payload)) {
    throw new Error('SET_ENDPOINT payload must be an object with `endpoint`.');
  }

  const endpointRaw = (payload as { endpoint: unknown }).endpoint;
  if (endpointRaw === null) {
    return { endpoint: null };
  }

  if (typeof endpointRaw !== 'string') {
    throw new Error('endpoint must be a string or null.');
  }

  const endpoint = endpointRaw.trim();
  return { endpoint: endpoint.length ? endpoint : null };
}

function parseEmitEventPayload(payload: unknown): EmitEventPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('EMIT_EVENT payload must be an object.');
  }

  const type = toNonEmptyString((payload as { type?: unknown }).type);
  if (!type) throw new Error('type must be a non-empty string.');

  return {
    type,
    payload: (payload as { payload?: unknown }).payload ?? null
  };
}

function parseListWebhooksPayload(payload: unknown): ListWebhooksPayload {
  if (typeof payload !== 'object' || payload === null) return {};
  const directionValue = (payload as { direction?: unknown }).direction;
  if (directionValue === undefined) return {};
  return { direction: assertDirection(directionValue) };
}

function parseUpsertWebhookPayload(payload: unknown): UpsertWebhookPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('UPSERT_WEBHOOK payload must be an object.');
  }

  const value = payload as Record<string, unknown>;
  const direction = assertDirection(value.direction);
  const id = toNonEmptyString(value.id) ?? undefined;
  const name = toNonEmptyString(value.name) ?? undefined;
  const endpoint = toNonEmptyString(value.endpoint) ?? undefined;
  const token = toNonEmptyString(value.token) ?? undefined;
  const active = typeof value.active === 'boolean' ? value.active : undefined;
  const events = Array.isArray(value.events) ? toStringArray(value.events) : undefined;

  return { direction, id, name, endpoint, token, active, events };
}

function parseDeletePayload(payload: unknown): DeleteWebhookPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_WEBHOOK payload must be an object.');
  }
  const value = payload as Record<string, unknown>;
  const direction = assertDirection(value.direction);
  const id = toNonEmptyString(value.id);
  if (!id) throw new Error('id is required.');
  return { direction, id };
}

function parseTogglePayload(payload: unknown): ToggleWebhookPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('TOGGLE_WEBHOOK payload must be an object.');
  }
  const value = payload as Record<string, unknown>;
  const direction = assertDirection(value.direction);
  const id = toNonEmptyString(value.id);
  if (!id) throw new Error('id is required.');
  if (typeof value.active !== 'boolean') throw new Error('active must be boolean.');
  return { direction, id, active: value.active };
}

function parseTestPayload(payload: unknown): TestWebhookPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('TEST_WEBHOOK payload must be an object.');
  }
  const value = payload as Record<string, unknown>;
  const direction = assertDirection(value.direction);
  const id = toNonEmptyString(value.id);
  if (!id) throw new Error('id is required.');
  return { direction, id };
}

function parseSetSettingsPayload(payload: unknown): SetSettingsPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SET_SETTINGS payload must be an object.');
  }

  const value = payload as Record<string, unknown>;
  const next: SetSettingsPayload = {};

  if ('retry' in value) {
    if (typeof value.retry !== 'boolean') throw new Error('retry must be boolean.');
    next.retry = value.retry;
  }
  if ('retryAttempts' in value) {
    if (typeof value.retryAttempts !== 'number') throw new Error('retryAttempts must be number.');
    next.retryAttempts = value.retryAttempts;
  }
  if ('timeout' in value) {
    if (typeof value.timeout !== 'number') throw new Error('timeout must be number.');
    next.timeout = value.timeout;
  }
  if ('validateSSL' in value) {
    if (typeof value.validateSSL !== 'boolean') throw new Error('validateSSL must be boolean.');
    next.validateSSL = value.validateSSL;
  }
  if ('headers' in value) {
    if (typeof value.headers !== 'object' || value.headers === null || Array.isArray(value.headers)) {
      throw new Error('headers must be an object.');
    }

    const headers: Record<string, string> = {};
    Object.entries(value.headers).forEach(([headerKey, headerValue]) => {
      const k = toNonEmptyString(headerKey);
      const v = toNonEmptyString(headerValue);
      if (k && v) headers[k] = v;
    });
    next.headers = headers;
  }

  return next;
}

function parseListLogsPayload(payload: unknown): ListLogsPayload {
  if (typeof payload !== 'object' || payload === null) return {};
  const value = payload as Record<string, unknown>;

  const next: ListLogsPayload = {};
  if (value.status !== undefined) {
    const status = value.status;
    if (status !== 'success' && status !== 'failed' && status !== 'pending' && status !== 'retrying') {
      throw new Error('status must be success, failed, pending, or retrying.');
    }
    next.status = status;
  }
  if (value.direction !== undefined) {
    next.direction = assertDirection(value.direction);
  }
  return next;
}

function summarizeLogs(logs: WebhookLogItem[]): {
  total: number;
  queued: number;
  delivered: number;
  failed: number;
  success: number;
  pending: number;
  retrying: number;
} {
  const pending = logs.filter((entry) => entry.status === 'pending').length;
  const success = logs.filter((entry) => entry.status === 'success').length;
  const retrying = logs.filter((entry) => entry.status === 'retrying').length;
  const failed = logs.filter((entry) => entry.status === 'failed').length;

  return {
    total: logs.length,
    queued: pending,
    delivered: success,
    failed: failed + retrying,
    success,
    pending,
    retrying
  };
}

function selectConfigs(configs: WebhookConfigsState, direction: WebhookDirection): WebhookConfigItem[] {
  return direction === 'incoming' ? configs.incoming : configs.outgoing;
}

function updateConfigsForDirection(
  configs: WebhookConfigsState,
  direction: WebhookDirection,
  list: WebhookConfigItem[]
): WebhookConfigsState {
  return direction === 'incoming'
    ? { ...configs, incoming: list }
    : { ...configs, outgoing: list };
}

function buildStatus(configs: WebhookConfigsState, logs: WebhookLogItem[], endpoint: string | null) {
  const summary = summarizeLogs(logs);
  return {
    enabled: true,
    health: 'healthy' as const,
    endpointConfigured: Boolean(endpoint),
    endpoint,
    incoming: configs.incoming,
    outgoing: configs.outgoing,
    settings: configs.settings,
    logs,
    ...summary
  };
}

function shouldFailByEndpoint(endpoint: string): boolean {
  return /fail|error|invalid/i.test(endpoint);
}

function shouldFailByToken(token: string): boolean {
  return /fail|error|invalid/i.test(token);
}

function appendLogs(existing: WebhookLogItem[], entries: WebhookLogItem[]): WebhookLogItem[] {
  return withLogLimit([...entries, ...existing]);
}

export function createWebhookIntegrationPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'webhook-integration',
      title: 'Webhook Integration',
      category: 'integration'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const configs = await readConfigs();
      await writeConfigs(configs);
      return;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const [configs, logs, endpoint] = await Promise.all([readConfigs(), readLogs(), readLegacyEndpoint()]);
        return buildStatus(configs, logs, endpoint);
      }

      if (command === 'LIST_WEBHOOKS') {
        const parsed = parseListWebhooksPayload(payload);
        const configs = await readConfigs();
        if (!parsed.direction) {
          return {
            incoming: configs.incoming,
            outgoing: configs.outgoing
          };
        }

        return {
          direction: parsed.direction,
          items: selectConfigs(configs, parsed.direction)
        };
      }

      if (command === 'UPSERT_WEBHOOK') {
        const parsed = parseUpsertWebhookPayload(payload);
        const configs = await readConfigs();
        const now = Date.now();
        const list = [...selectConfigs(configs, parsed.direction)];

        if (parsed.id) {
          const index = list.findIndex((entry) => entry.id === parsed.id);
          if (index < 0) throw new Error(`Webhook not found: ${parsed.id}`);

          const current = list[index];
          const updated: WebhookConfigItem = {
            ...current,
            name: parsed.name ?? current.name,
            active: parsed.active ?? current.active,
            events: parsed.events ?? current.events,
            updatedAt: now
          };

          if (parsed.direction === 'incoming' && parsed.endpoint !== undefined) {
            updated.endpoint = parsed.endpoint;
          }
          if (parsed.direction === 'outgoing' && parsed.token !== undefined) {
            updated.token = parsed.token;
          }

          list[index] = updated;
        } else {
          const created: WebhookConfigItem = {
            id: nowId(parsed.direction === 'incoming' ? 'wh_in' : 'wh_out'),
            direction: parsed.direction,
            name: parsed.name ?? `${parsed.direction === 'incoming' ? 'Incoming' : 'Outgoing'} webhook`,
            active: parsed.active ?? true,
            events: parsed.events ?? [],
            createdAt: now,
            updatedAt: now,
            ...(parsed.direction === 'incoming'
              ? { endpoint: parsed.endpoint ?? '' }
              : { token: parsed.token ?? '' })
          };
          list.unshift(created);
        }

        const nextConfigs = updateConfigsForDirection(configs, parsed.direction, list);
        await writeConfigs(nextConfigs);
        const [logs, endpoint] = await Promise.all([readLogs(), readLegacyEndpoint()]);
        return {
          ok: true,
          direction: parsed.direction,
          items: selectConfigs(nextConfigs, parsed.direction),
          ...buildStatus(nextConfigs, logs, endpoint)
        };
      }

      if (command === 'DELETE_WEBHOOK') {
        const parsed = parseDeletePayload(payload);
        const configs = await readConfigs();
        const nextList = selectConfigs(configs, parsed.direction).filter((entry) => entry.id !== parsed.id);
        const nextConfigs = updateConfigsForDirection(configs, parsed.direction, nextList);
        await writeConfigs(nextConfigs);
        const [logs, endpoint] = await Promise.all([readLogs(), readLegacyEndpoint()]);

        return {
          ok: true,
          direction: parsed.direction,
          id: parsed.id,
          ...buildStatus(nextConfigs, logs, endpoint)
        };
      }

      if (command === 'TOGGLE_WEBHOOK') {
        const parsed = parseTogglePayload(payload);
        const configs = await readConfigs();
        const nextList = selectConfigs(configs, parsed.direction).map((entry) => {
          if (entry.id !== parsed.id) return entry;
          return {
            ...entry,
            active: parsed.active,
            updatedAt: Date.now()
          };
        });

        const nextConfigs = updateConfigsForDirection(configs, parsed.direction, nextList);
        await writeConfigs(nextConfigs);
        const [logs, endpoint] = await Promise.all([readLogs(), readLegacyEndpoint()]);
        return {
          ok: true,
          direction: parsed.direction,
          id: parsed.id,
          active: parsed.active,
          ...buildStatus(nextConfigs, logs, endpoint)
        };
      }

      if (command === 'TEST_WEBHOOK') {
        const parsed = parseTestPayload(payload);
        const configs = await readConfigs();
        const webhook = selectConfigs(configs, parsed.direction).find((entry) => entry.id === parsed.id);
        if (!webhook) throw new Error(`Webhook not found: ${parsed.id}`);

        const endpoint = parsed.direction === 'incoming' ? webhook.endpoint ?? '' : `token://${webhook.token ?? ''}`;
        const isFailure = parsed.direction === 'incoming'
          ? shouldFailByEndpoint(webhook.endpoint ?? '')
          : shouldFailByToken(webhook.token ?? '');

        const now = Date.now();
        const logs = await readLogs();
        const testPayload = {
          event: 'test',
          timestamp: new Date(now).toISOString(),
          webhookId: webhook.id,
          direction: parsed.direction
        };

        const firstAttempt: WebhookLogItem = {
          id: nowId('wh_log'),
          webhookId: webhook.id,
          direction: parsed.direction,
          event: 'test',
          status: isFailure ? 'failed' : 'success',
          endpoint,
          statusCode: isFailure ? 500 : 200,
          error: isFailure ? 'Mock test request failed' : null,
          payload: testPayload,
          attempt: 1,
          timestamp: now
        };

        const nextEntries: WebhookLogItem[] = [firstAttempt];

        if (isFailure && configs.settings.retry) {
          const retryCount = Math.max(1, configs.settings.retryAttempts);
          for (let i = 1; i <= retryCount; i += 1) {
            nextEntries.push({
              id: nowId('wh_log'),
              webhookId: webhook.id,
              direction: parsed.direction,
              event: 'test',
              status: i === retryCount ? 'failed' : 'retrying',
              endpoint,
              statusCode: 500,
              error: i === retryCount ? 'Max retry attempts reached' : `Retry attempt ${i}`,
              payload: testPayload,
              attempt: i + 1,
              timestamp: now + i
            });
          }
        }

        const nextLogs = appendLogs(logs, nextEntries);
        await writeLogs(nextLogs);
        const legacyEndpoint = await readLegacyEndpoint();
        return {
          ok: true,
          result: isFailure ? 'failed' : 'success',
          webhookId: webhook.id,
          ...buildStatus(configs, nextLogs, legacyEndpoint)
        };
      }

      if (command === 'SET_SETTINGS') {
        const parsed = parseSetSettingsPayload(payload);
        const configs = await readConfigs();
        const settings: WebhookSettings = normalizeSettings({
          ...configs.settings,
          ...parsed
        });

        const nextConfigs: WebhookConfigsState = {
          ...configs,
          settings
        };

        await writeConfigs(nextConfigs);
        const [logs, endpoint] = await Promise.all([readLogs(), readLegacyEndpoint()]);
        return {
          ok: true,
          settings,
          ...buildStatus(nextConfigs, logs, endpoint)
        };
      }

      if (command === 'LIST_LOGS' || command === 'LIST_EVENTS') {
        const parsed = parseListLogsPayload(payload);
        const [configs, endpoint, allLogs] = await Promise.all([readConfigs(), readLegacyEndpoint(), readLogs()]);

        const filteredLogs = allLogs.filter((entry) => {
          if (parsed.status && entry.status !== parsed.status) return false;
          if (parsed.direction && entry.direction !== parsed.direction) return false;
          return true;
        });

        return {
          logs: filteredLogs,
          events: filteredLogs,
          ...buildStatus(configs, allLogs, endpoint)
        };
      }

      if (command === 'CLEAR_LOGS' || command === 'CLEAR_EVENTS') {
        await writeLogs([]);
        const [configs, endpoint] = await Promise.all([readConfigs(), readLegacyEndpoint()]);
        return {
          ok: true,
          ...buildStatus(configs, [], endpoint)
        };
      }

      if (command === 'SET_ENDPOINT') {
        const parsed = parseSetEndpointPayload(payload);
        await writeLegacyEndpoint(parsed.endpoint);

        const configs = await readConfigs();
        if (configs.incoming.length > 0) {
          const updatedIncoming = [...configs.incoming];
          updatedIncoming[0] = {
            ...updatedIncoming[0],
            endpoint: parsed.endpoint ?? '',
            updatedAt: Date.now()
          };
          await writeConfigs({ ...configs, incoming: updatedIncoming });
        }

        const logs = await readLogs();
        return {
          ok: true,
          endpointConfigured: Boolean(parsed.endpoint),
          endpoint: parsed.endpoint,
          ...buildStatus(await readConfigs(), logs, parsed.endpoint)
        };
      }

      if (command === 'EMIT_EVENT') {
        const parsed = parseEmitEventPayload(payload);
        const [configs, logs, endpoint] = await Promise.all([readConfigs(), readLogs(), readLegacyEndpoint()]);

        const incomingActive = configs.incoming.filter((entry) => entry.active);
        const target = incomingActive[0] ?? null;
        const targetEndpoint = target?.endpoint ?? endpoint ?? '';
        const fail = targetEndpoint ? shouldFailByEndpoint(targetEndpoint) : true;

        const baseTime = Date.now();
        const nextLog: WebhookLogItem = {
          id: nowId('wh_log'),
          webhookId: target?.id ?? null,
          direction: 'incoming',
          event: parsed.type,
          status: targetEndpoint ? (fail ? 'failed' : 'success') : 'pending',
          endpoint: targetEndpoint || '(not configured)',
          statusCode: targetEndpoint ? (fail ? 500 : 200) : null,
          error: targetEndpoint ? (fail ? 'Mock delivery failed by endpoint keyword' : null) : 'No endpoint configured',
          payload: parsed.payload,
          attempt: 1,
          timestamp: baseTime
        };

        const nextLogs = appendLogs(logs, [nextLog]);
        await writeLogs(nextLogs);

        const status = buildStatus(configs, nextLogs, endpoint);
        return {
          ok: true,
          event: nextLog,
          events: nextLogs,
          ...status
        };
      }

      throw new Error(`Unsupported command for webhook-integration: ${command}`);
    }
  };
}

export const __webhookIntegrationInternals = {
  toNonEmptyString,
  assertDirection,
  normalizeConfigs,
  normalizeSettings,
  normalizeLog,
  withLogLimit,
  summarizeLogs,
  shouldFailByEndpoint,
  shouldFailByToken
};
