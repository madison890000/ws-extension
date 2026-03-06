import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_ENDPOINT = 'plugin:webhook-integration:endpoint';
const STORAGE_KEY_EVENTS = 'plugin:webhook-integration:events';
const EVENT_LIMIT = 100;

type WebhookEventStatus = 'queued' | 'delivered' | 'failed';

export interface WebhookEvent {
  id: string;
  type: string;
  payload: unknown;
  status: WebhookEventStatus;
  createdAt: number;
  deliveredAt: number | null;
  endpoint: string | null;
}

interface SetEndpointPayload {
  endpoint: string | null;
}

interface EmitEventPayload {
  type: string;
  payload: unknown;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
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
  if (endpoint.length === 0) {
    return { endpoint: null };
  }

  return { endpoint };
}

function parseEmitEventPayload(payload: unknown): EmitEventPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('EMIT_EVENT payload must be an object.');
  }

  const type = assertNonEmptyString('type', (payload as { type?: unknown }).type);
  return {
    type,
    payload: (payload as { payload?: unknown }).payload ?? null
  };
}

function normalizeEvent(candidate: unknown): WebhookEvent | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<WebhookEvent>;
  const validStatus = value.status === 'queued' || value.status === 'delivered' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.type !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    (typeof value.deliveredAt !== 'number' && value.deliveredAt !== null) ||
    (typeof value.endpoint !== 'string' && value.endpoint !== null)
  ) {
    return null;
  }

  return {
    id: value.id,
    type: value.type,
    payload: value.payload,
    status: value.status,
    createdAt: value.createdAt,
    deliveredAt: value.deliveredAt,
    endpoint: value.endpoint
  };
}

function withLimit(events: WebhookEvent[]): WebhookEvent[] {
  return events.sort((a, b) => b.createdAt - a.createdAt).slice(0, EVENT_LIMIT);
}

async function readEndpoint(): Promise<string | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_ENDPOINT);
  const endpoint = stored[STORAGE_KEY_ENDPOINT];
  if (typeof endpoint !== 'string') {
    return null;
  }

  const trimmed = endpoint.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function writeEndpoint(endpoint: string | null): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_ENDPOINT]: endpoint });
}

async function readEvents(): Promise<WebhookEvent[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_EVENTS);
  const value = stored[STORAGE_KEY_EVENTS];
  if (!Array.isArray(value)) return [];

  return withLimit(
    value
      .map((entry) => normalizeEvent(entry))
      .filter((entry): entry is WebhookEvent => entry !== null)
  );
}

async function writeEvents(events: WebhookEvent[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_EVENTS]: withLimit(events) });
}

function generateEventId(): string {
  return `wh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function shouldFailDelivery(endpoint: string): boolean {
  return /fail|error|invalid/i.test(endpoint);
}

function processDeliveryQueue(events: WebhookEvent[], endpoint: string | null): { events: WebhookEvent[]; changed: boolean } {
  if (!endpoint) {
    return { events, changed: false };
  }

  let changed = false;
  const now = Date.now();

  const nextEvents = events.map((event) => {
    if (event.status !== 'queued') return event;

    changed = true;
    const nextStatus: WebhookEventStatus = shouldFailDelivery(endpoint) ? 'failed' : 'delivered';
    return {
      ...event,
      status: nextStatus,
      deliveredAt: now,
      endpoint
    };
  });

  return {
    events: nextEvents,
    changed
  };
}

function summarize(events: WebhookEvent[]): { total: number; queued: number; delivered: number; failed: number } {
  return {
    total: events.length,
    queued: events.filter((event) => event.status === 'queued').length,
    delivered: events.filter((event) => event.status === 'delivered').length,
    failed: events.filter((event) => event.status === 'failed').length
  };
}

async function loadStateAndProcessQueue(): Promise<{ endpoint: string | null; events: WebhookEvent[] }> {
  const endpoint = await readEndpoint();
  const events = await readEvents();
  const processed = processDeliveryQueue(events, endpoint);

  if (processed.changed) {
    await writeEvents(processed.events);
  }

  return {
    endpoint,
    events: processed.events
  };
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
      return;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const state = await loadStateAndProcessQueue();
        const status = summarize(state.events);
        return {
          enabled: true,
          health: 'healthy',
          endpointConfigured: Boolean(state.endpoint),
          endpoint: state.endpoint,
          ...status
        };
      }

      if (command === 'SET_ENDPOINT') {
        const parsed = parseSetEndpointPayload(payload);
        await writeEndpoint(parsed.endpoint);

        const events = await readEvents();
        const processed = processDeliveryQueue(events, parsed.endpoint);
        if (processed.changed) {
          await writeEvents(processed.events);
        }

        return {
          ok: true,
          endpointConfigured: Boolean(parsed.endpoint),
          endpoint: parsed.endpoint,
          ...summarize(processed.events)
        };
      }

      if (command === 'EMIT_EVENT') {
        const parsed = parseEmitEventPayload(payload);
        const endpoint = await readEndpoint();
        const now = Date.now();
        const event: WebhookEvent = {
          id: generateEventId(),
          type: parsed.type,
          payload: parsed.payload,
          status: 'queued',
          createdAt: now,
          deliveredAt: null,
          endpoint
        };

        const existing = await readEvents();
        const nextEvents = withLimit([event, ...existing]);
        const processed = processDeliveryQueue(nextEvents, endpoint);
        await writeEvents(processed.events);

        const savedEvent = processed.events.find((entry) => entry.id === event.id) ?? event;

        return {
          ok: true,
          event: savedEvent,
          endpointConfigured: Boolean(endpoint),
          endpoint,
          ...summarize(processed.events)
        };
      }

      if (command === 'LIST_EVENTS') {
        const state = await loadStateAndProcessQueue();
        return {
          events: state.events,
          endpointConfigured: Boolean(state.endpoint),
          endpoint: state.endpoint,
          ...summarize(state.events)
        };
      }

      if (command === 'CLEAR_EVENTS') {
        await writeEvents([]);
        const endpoint = await readEndpoint();
        return {
          ok: true,
          endpointConfigured: Boolean(endpoint),
          endpoint,
          ...summarize([])
        };
      }

      throw new Error(`Unsupported command for webhook-integration: ${command}`);
    }
  };
}

export const __webhookIntegrationInternals = {
  assertNonEmptyString,
  parseSetEndpointPayload,
  parseEmitEventPayload,
  normalizeEvent,
  withLimit,
  shouldFailDelivery,
  processDeliveryQueue,
  summarize
};
