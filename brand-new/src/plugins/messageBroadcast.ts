import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_LAST_SUMMARY = 'plugin:message-broadcast:last-summary';
const STORAGE_KEY_LAST_TASKS = 'plugin:message-broadcast:last-tasks';

interface BroadcastPayload {
  numbers: string[];
  message?: string;
  attachments?: string[];
}

type BroadcastTaskStatus = 'queued' | 'sent' | 'failed';

interface BroadcastTask {
  id: string;
  rawInput: string;
  normalizedNumber: string;
  status: BroadcastTaskStatus;
  queuedAt: number;
  sentAt: number | null;
  failedAt: number | null;
  message: string;
  attachments: string[];
}

interface BroadcastSummary {
  total: number;
  sent: number;
  failed: number;
  dryRun: boolean;
  startedAt: number;
  finishedAt: number;
}

interface BroadcastStatus {
  enabled: boolean;
  health: string;
  lastSummary: BroadcastSummary | null;
  lastTasks: BroadcastTask[];
}

function parseBroadcastPayload(payload: unknown): BroadcastPayload {
  if (typeof payload !== 'object' || payload === null || !('numbers' in payload)) {
    throw new Error('Payload must be an object with `numbers` array.');
  }

  const source = payload as { numbers: unknown; message?: unknown; attachments?: unknown };
  if (!Array.isArray(source.numbers)) {
    throw new Error('Payload `numbers` must be an array.');
  }

  const message = typeof source.message === 'string' ? source.message : '';
  const attachments = Array.isArray(source.attachments)
    ? source.attachments.map((value) => String(value ?? '').trim()).filter(Boolean)
    : [];

  return {
    numbers: source.numbers.map((value) => String(value ?? '')),
    message,
    attachments
  };
}

function normalizeNumber(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D+/g, '');
  if (!digits) return null;

  if (trimmed.startsWith('00') && digits.length > 2) {
    return `+${digits.slice(2)}`;
  }

  return hasLeadingPlus ? `+${digits}` : `+${digits}`;
}

function normalizeNumbers(inputs: string[]): Array<{ rawInput: string; normalizedNumber: string }> {
  const seen = new Set<string>();
  const planned: Array<{ rawInput: string; normalizedNumber: string }> = [];

  for (const input of inputs) {
    const normalizedNumber = normalizeNumber(input);
    if (!normalizedNumber) continue;
    if (seen.has(normalizedNumber)) continue;
    seen.add(normalizedNumber);
    planned.push({ rawInput: input, normalizedNumber });
  }

  return planned;
}

function shouldSimulateFailure(normalizedNumber: string): boolean {
  return normalizedNumber.endsWith('0000');
}

function createQueuedTasks(
  planned: Array<{ rawInput: string; normalizedNumber: string }>,
  startedAt: number,
  message: string,
  attachments: string[]
): BroadcastTask[] {
  return planned.map((entry, index) => ({
    id: `mb-${startedAt}-${index + 1}`,
    rawInput: entry.rawInput,
    normalizedNumber: entry.normalizedNumber,
    status: 'queued',
    queuedAt: startedAt,
    sentAt: null,
    failedAt: null,
    message,
    attachments
  }));
}

function summarize(tasks: BroadcastTask[], dryRun: boolean, startedAt: number, finishedAt: number): BroadcastSummary {
  const sent = tasks.filter((task) => task.status === 'sent').length;
  const failed = tasks.filter((task) => task.status === 'failed').length;

  return {
    total: tasks.length,
    sent,
    failed,
    dryRun,
    startedAt,
    finishedAt
  };
}

async function writeLastRun(summary: BroadcastSummary, tasks: BroadcastTask[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_LAST_SUMMARY]: summary,
    [STORAGE_KEY_LAST_TASKS]: tasks
  });
}

async function readLastSummary(): Promise<BroadcastSummary | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LAST_SUMMARY);
  const value = stored[STORAGE_KEY_LAST_SUMMARY];
  if (typeof value !== 'object' || value === null) return null;
  return value as BroadcastSummary;
}

async function readLastTasks(): Promise<BroadcastTask[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LAST_TASKS);
  const value = stored[STORAGE_KEY_LAST_TASKS];
  return Array.isArray(value) ? (value as BroadcastTask[]) : [];
}

async function runBroadcast(payload: BroadcastPayload, dryRun: boolean): Promise<{ summary: BroadcastSummary; tasks: BroadcastTask[] }> {
  const startedAt = Date.now();
  const planned = normalizeNumbers(payload.numbers);
  const tasks = createQueuedTasks(planned, startedAt, payload.message ?? '', payload.attachments ?? []);

  if (!dryRun) {
    for (const task of tasks) {
      const now = Date.now();
      if (shouldSimulateFailure(task.normalizedNumber)) {
        task.status = 'failed';
        task.failedAt = now;
      } else {
        task.status = 'sent';
        task.sentAt = now;
      }
    }
  }

  const finishedAt = Date.now();
  const summary = summarize(tasks, dryRun, startedAt, finishedAt);
  await writeLastRun(summary, tasks);

  return { summary, tasks };
}

export function createMessageBroadcastPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'message-broadcast',
      title: 'Message Broadcast',
      category: 'messaging'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      return;
    },
    async execute(command, payload) {
      if (command === 'PREVIEW_BROADCAST') {
        const parsed = parseBroadcastPayload(payload);
        const { summary, tasks } = await runBroadcast(parsed, true);

        return {
          ok: true,
          summary,
          tasks
        };
      }

      if (command === 'EXECUTE_BROADCAST') {
        const parsed = parseBroadcastPayload(payload);
        const { summary, tasks } = await runBroadcast(parsed, false);

        return {
          ok: true,
          summary,
          tasks
        };
      }

      if (command === 'RETRY_FAILED') {
        const lastTasks = await readLastTasks();
        const failedNumbers = lastTasks.filter((task) => task.status === 'failed').map((task) => task.normalizedNumber);
        const retryPayload: BroadcastPayload = {
          numbers: failedNumbers,
          message: typeof payload === 'object' && payload !== null && 'message' in payload ? String((payload as { message?: unknown }).message ?? '') : '',
          attachments:
            typeof payload === 'object' &&
            payload !== null &&
            'attachments' in payload &&
            Array.isArray((payload as { attachments?: unknown }).attachments)
              ? (payload as { attachments: unknown[] }).attachments.map((item) => String(item ?? ''))
              : []
        };

        const { summary, tasks } = await runBroadcast(retryPayload, false);

        return {
          ok: true,
          summary,
          tasks
        };
      }

      if (command === 'GET_STATUS') {
        const [lastSummary, lastTasks] = await Promise.all([readLastSummary(), readLastTasks()]);
        const status: BroadcastStatus = {
          enabled: true,
          health: 'healthy',
          lastSummary,
          lastTasks
        };

        return status;
      }

      throw new Error(`Unsupported command for message-broadcast: ${command}`);
    }
  };
}

export const __messageBroadcastInternals = {
  parseBroadcastPayload,
  normalizeNumber,
  normalizeNumbers,
  shouldSimulateFailure,
  createQueuedTasks,
  summarize
};