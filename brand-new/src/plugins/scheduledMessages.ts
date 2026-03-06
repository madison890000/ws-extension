import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_SCHEDULED_MESSAGES = 'plugin:scheduled-messages:tasks';
const STORAGE_KEY_SCHEDULED_MESSAGES_LOGS = 'plugin:scheduled-messages:logs';
const SCHEDULE_LIMIT = 100;
const LOG_LIMIT = 200;
const TICK_MS = 1000;

type ScheduledMessageStatus = 'pending' | 'completed' | 'canceled' | 'failed';
type ScheduleRecurrence = 'once' | 'daily' | 'weekly' | 'monthly';
type ScheduleRunStatus = 'sent' | 'failed' | 'manual-trigger';

export interface ScheduledMessageTask {
  id: string;
  target: string;
  message: string;
  scheduledAt: number;
  status: ScheduledMessageStatus;
  recurrence: ScheduleRecurrence;
  timezone: string | null;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
  lastRunStatus: ScheduleRunStatus | null;
  runCount: number;
  lastError: string | null;
}

export interface ScheduledMessageRunLog {
  id: string;
  taskId: string;
  target: string;
  runAt: number;
  scheduledAt: number;
  status: ScheduleRunStatus;
  recurrence: ScheduleRecurrence;
  note: string;
}

interface CreateSchedulePayload {
  target: string;
  message: string;
  scheduledAt: number;
  recurrence: ScheduleRecurrence;
  timezone: string | null;
}

interface UpdateSchedulePayload {
  id: string;
  target?: string;
  message?: string;
  scheduledAt?: number;
  recurrence?: ScheduleRecurrence;
  timezone?: string | null;
  status?: ScheduledMessageStatus;
}

interface TaskByIdPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseScheduledAt(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    const fromNumber = Number(value);
    if (Number.isFinite(fromNumber)) {
      return fromNumber;
    }

    const epoch = Date.parse(value);
    if (Number.isFinite(epoch)) {
      return epoch;
    }
  }

  throw new Error('scheduledAt must be a valid epoch milliseconds number or parseable datetime string.');
}

function parseRecurrence(value: unknown): ScheduleRecurrence {
  if (value === undefined || value === null || value === '') return 'once';
  if (value === 'once' || value === 'daily' || value === 'weekly' || value === 'monthly') return value;
  throw new Error('recurrence must be one of: once, daily, weekly, monthly.');
}

function parseTimezone(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new Error('timezone must be a string when provided.');
  return value.trim() || null;
}

function parseCreatePayload(payload: unknown): CreateSchedulePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_SCHEDULE payload must be an object.');
  }

  const target = assertNonEmptyString('target', (payload as { target?: unknown }).target);
  const message = assertNonEmptyString('message', (payload as { message?: unknown }).message);
  const scheduledAt = parseScheduledAt((payload as { scheduledAt?: unknown }).scheduledAt);
  const recurrence = parseRecurrence((payload as { recurrence?: unknown }).recurrence);
  const timezone = parseTimezone((payload as { timezone?: unknown }).timezone);

  return {
    target,
    message,
    scheduledAt,
    recurrence,
    timezone
  };
}

function parseUpdatePayload(payload: unknown): UpdateSchedulePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('UPDATE_SCHEDULE payload must be an object with id.');
  }

  const id = assertNonEmptyString('id', (payload as { id?: unknown }).id);
  const targetRaw = (payload as { target?: unknown }).target;
  const messageRaw = (payload as { message?: unknown }).message;
  const scheduledAtRaw = (payload as { scheduledAt?: unknown }).scheduledAt;
  const recurrenceRaw = (payload as { recurrence?: unknown }).recurrence;
  const timezoneRaw = (payload as { timezone?: unknown }).timezone;
  const statusRaw = (payload as { status?: unknown }).status;

  const next: UpdateSchedulePayload = { id };

  if (targetRaw !== undefined) next.target = assertNonEmptyString('target', targetRaw);
  if (messageRaw !== undefined) next.message = assertNonEmptyString('message', messageRaw);
  if (scheduledAtRaw !== undefined) next.scheduledAt = parseScheduledAt(scheduledAtRaw);
  if (recurrenceRaw !== undefined) next.recurrence = parseRecurrence(recurrenceRaw);
  if (timezoneRaw !== undefined) next.timezone = parseTimezone(timezoneRaw);

  if (statusRaw !== undefined) {
    if (statusRaw !== 'pending' && statusRaw !== 'completed' && statusRaw !== 'canceled' && statusRaw !== 'failed') {
      throw new Error('status must be one of: pending, completed, canceled, failed.');
    }
    next.status = statusRaw;
  }

  return next;
}

function parseTaskByIdPayload(command: string, payload: unknown): TaskByIdPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error(`${command} payload must be an object with id.`);
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeTask(candidate: unknown): ScheduledMessageTask | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<ScheduledMessageTask>;
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'canceled' || value.status === 'failed';
  const validRecurrence = value.recurrence === undefined || value.recurrence === 'once' || value.recurrence === 'daily' || value.recurrence === 'weekly' || value.recurrence === 'monthly';
  const validRunStatus = value.lastRunStatus === undefined || value.lastRunStatus === null || value.lastRunStatus === 'sent' || value.lastRunStatus === 'failed' || value.lastRunStatus === 'manual-trigger';

  if (
    typeof value.id !== 'string' ||
    typeof value.target !== 'string' ||
    typeof value.message !== 'string' ||
    typeof value.scheduledAt !== 'number' ||
    !validStatus ||
    !validRecurrence ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    !(typeof value.lastRunAt === 'number' || value.lastRunAt === null || value.lastRunAt === undefined) ||
    !validRunStatus ||
    !(typeof value.runCount === 'number' || value.runCount === undefined) ||
    !(typeof value.lastError === 'string' || value.lastError === null || value.lastError === undefined)
  ) {
    return null;
  }

  return {
    id: value.id,
    target: value.target,
    message: value.message,
    scheduledAt: value.scheduledAt,
    status: value.status,
    recurrence: value.recurrence ?? 'once',
    timezone: typeof value.timezone === 'string' ? value.timezone : null,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    lastRunAt: value.lastRunAt ?? null,
    lastRunStatus: value.lastRunStatus ?? null,
    runCount: value.runCount ?? 0,
    lastError: value.lastError ?? null
  };
}

function normalizeLog(candidate: unknown): ScheduledMessageRunLog | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<ScheduledMessageRunLog>;
  const validStatus = value.status === 'sent' || value.status === 'failed' || value.status === 'manual-trigger';
  const validRecurrence = value.recurrence === 'once' || value.recurrence === 'daily' || value.recurrence === 'weekly' || value.recurrence === 'monthly';

  if (
    typeof value.id !== 'string' ||
    typeof value.taskId !== 'string' ||
    typeof value.target !== 'string' ||
    typeof value.runAt !== 'number' ||
    typeof value.scheduledAt !== 'number' ||
    !validStatus ||
    !validRecurrence ||
    typeof value.note !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    taskId: value.taskId,
    target: value.target,
    runAt: value.runAt,
    scheduledAt: value.scheduledAt,
    status: value.status,
    recurrence: value.recurrence,
    note: value.note
  };
}

async function readTasks(): Promise<ScheduledMessageTask[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SCHEDULED_MESSAGES);
  const value = stored[STORAGE_KEY_SCHEDULED_MESSAGES];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeTask(entry))
    .filter((entry): entry is ScheduledMessageTask => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, SCHEDULE_LIMIT);
}

async function writeTasks(tasks: ScheduledMessageTask[]): Promise<void> {
  const next = tasks
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, SCHEDULE_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_SCHEDULED_MESSAGES]: next });
}

async function readLogs(): Promise<ScheduledMessageRunLog[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SCHEDULED_MESSAGES_LOGS);
  const value = stored[STORAGE_KEY_SCHEDULED_MESSAGES_LOGS];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeLog(entry))
    .filter((entry): entry is ScheduledMessageRunLog => entry !== null)
    .sort((a, b) => b.runAt - a.runAt)
    .slice(0, LOG_LIMIT);
}

async function writeLogs(logs: ScheduledMessageRunLog[]): Promise<void> {
  const next = logs
    .sort((a, b) => b.runAt - a.runAt)
    .slice(0, LOG_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_SCHEDULED_MESSAGES_LOGS]: next });
}

function summarize(tasks: ScheduledMessageTask[]): { total: number; pending: number; completed: number; canceled: number; failed: number } {
  return {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    canceled: tasks.filter((task) => task.status === 'canceled').length,
    failed: tasks.filter((task) => task.status === 'failed').length
  };
}

function computeNextScheduleTime(current: number, recurrence: ScheduleRecurrence): number {
  const base = new Date(current);
  const next = new Date(current);

  if (recurrence === 'daily') {
    next.setDate(base.getDate() + 1);
    return next.getTime();
  }

  if (recurrence === 'weekly') {
    next.setDate(base.getDate() + 7);
    return next.getTime();
  }

  if (recurrence === 'monthly') {
    next.setMonth(base.getMonth() + 1);
    return next.getTime();
  }

  return current;
}

function shouldMockFail(task: ScheduledMessageTask): boolean {
  return /0000$/.test(task.target) || /\[(fail|error)\]/i.test(task.message);
}

function createRunLog(task: ScheduledMessageTask, now: number, status: ScheduleRunStatus): ScheduledMessageRunLog {
  const note = status === 'failed'
    ? 'Mock delivery failed (target ends with 0000 or message contains [fail]/[error]).'
    : status === 'manual-trigger'
      ? 'Triggered manually from popup.'
      : 'Mock delivery completed.';

  return {
    id: `sched_log_${now}_${Math.random().toString(36).slice(2, 8)}`,
    taskId: task.id,
    target: task.target,
    runAt: now,
    scheduledAt: task.scheduledAt,
    status,
    recurrence: task.recurrence,
    note
  };
}

function settleDueTasks(
  tasks: ScheduledMessageTask[],
  now: number
): { tasks: ScheduledMessageTask[]; logs: ScheduledMessageRunLog[]; changed: boolean } {
  let changed = false;
  const logs: ScheduledMessageRunLog[] = [];

  const settled = tasks.map((task) => {
    if (task.status !== 'pending') return task;
    if (task.scheduledAt > now) return task;

    changed = true;
    const failed = shouldMockFail(task);
    logs.push(createRunLog(task, now, failed ? 'failed' : 'sent'));

    if (task.recurrence === 'once') {
      return {
        ...task,
        status: failed ? 'failed' : 'completed',
        updatedAt: now,
        lastRunAt: now,
        lastRunStatus: failed ? 'failed' : 'sent',
        runCount: task.runCount + 1,
        lastError: failed ? 'Mock delivery failed.' : null
      };
    }

    let nextScheduledAt = computeNextScheduleTime(task.scheduledAt, task.recurrence);
    while (nextScheduledAt <= now) {
      nextScheduledAt = computeNextScheduleTime(nextScheduledAt, task.recurrence);
    }

    return {
      ...task,
      scheduledAt: nextScheduledAt,
      status: 'pending',
      updatedAt: now,
      lastRunAt: now,
      lastRunStatus: failed ? 'failed' : 'sent',
      runCount: task.runCount + 1,
      lastError: failed ? 'Mock delivery failed.' : null
    };
  });

  return { tasks: settled, logs, changed };
}

async function loadSettledState(): Promise<{ tasks: ScheduledMessageTask[]; logs: ScheduledMessageRunLog[] }> {
  const tasks = await readTasks();
  const existingLogs = await readLogs();
  const { tasks: settledTasks, logs: generatedLogs, changed } = settleDueTasks(tasks, Date.now());

  if (changed) {
    await writeTasks(settledTasks);
    if (generatedLogs.length > 0) {
      await writeLogs([...generatedLogs, ...existingLogs]);
      return { tasks: settledTasks, logs: [...generatedLogs, ...existingLogs].slice(0, LOG_LIMIT) };
    }
  }

  return { tasks: settledTasks, logs: existingLogs };
}

function generateTaskId(): string {
  return `sched_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildStatus(tasks: ScheduledMessageTask[], logs: ScheduledMessageRunLog[]) {
  return {
    enabled: true,
    health: 'healthy' as const,
    limit: SCHEDULE_LIMIT,
    logLimit: LOG_LIMIT,
    tasks,
    logs,
    ...summarize(tasks)
  };
}

export function createScheduledMessagesPlugin(): RuntimePlugin {
  let timer: ReturnType<typeof setInterval> | null = null;

  async function tick(): Promise<void> {
    const tasks = await readTasks();
    const existingLogs = await readLogs();
    const { tasks: settledTasks, logs: generatedLogs, changed } = settleDueTasks(tasks, Date.now());

    if (!changed) return;

    await writeTasks(settledTasks);
    if (generatedLogs.length > 0) {
      await writeLogs([...generatedLogs, ...existingLogs]);
    }
  }

  return {
    meta: {
      id: 'scheduled-messages',
      title: 'Scheduled Messages',
      category: 'messaging'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      if (timer !== null) {
        clearInterval(timer);
      }

      await tick();
      timer = setInterval(() => {
        void tick();
      }, TICK_MS);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const { tasks, logs } = await loadSettledState();
        return buildStatus(tasks, logs);
      }

      if (command === 'CREATE_SCHEDULE') {
        const parsed = parseCreatePayload(payload);
        const { tasks, logs } = await loadSettledState();

        if (tasks.length >= SCHEDULE_LIMIT) {
          throw new Error(`Schedule task limit reached (${SCHEDULE_LIMIT}).`);
        }

        const now = Date.now();
        const task: ScheduledMessageTask = {
          id: generateTaskId(),
          target: parsed.target,
          message: parsed.message,
          scheduledAt: parsed.scheduledAt,
          status: 'pending',
          recurrence: parsed.recurrence,
          timezone: parsed.timezone,
          createdAt: now,
          updatedAt: now,
          lastRunAt: null,
          lastRunStatus: null,
          runCount: 0,
          lastError: null
        };

        const nextTasks = [task, ...tasks].slice(0, SCHEDULE_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          task,
          ...buildStatus(nextTasks, logs)
        };
      }

      if (command === 'UPDATE_SCHEDULE') {
        const parsed = parseUpdatePayload(payload);
        const { tasks, logs } = await loadSettledState();
        const taskIndex = tasks.findIndex((task) => task.id === parsed.id);

        if (taskIndex < 0) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const current = tasks[taskIndex];
        const nextTask: ScheduledMessageTask = {
          ...current,
          target: parsed.target ?? current.target,
          message: parsed.message ?? current.message,
          scheduledAt: parsed.scheduledAt ?? current.scheduledAt,
          recurrence: parsed.recurrence ?? current.recurrence,
          timezone: parsed.timezone === undefined ? current.timezone : parsed.timezone,
          status: parsed.status ?? (current.status === 'canceled' ? 'pending' : current.status),
          updatedAt: Date.now(),
          lastError: parsed.status === 'pending' ? null : current.lastError
        };

        tasks[taskIndex] = nextTask;
        await writeTasks(tasks);

        return {
          ok: true,
          task: nextTask,
          ...buildStatus(tasks, logs)
        };
      }

      if (command === 'LIST_SCHEDULES') {
        const { tasks, logs } = await loadSettledState();
        return {
          tasks,
          logs,
          ...summarize(tasks)
        };
      }

      if (command === 'CANCEL_SCHEDULE') {
        const parsed = parseTaskByIdPayload(command, payload);
        const { tasks, logs } = await loadSettledState();
        const taskIndex = tasks.findIndex((task) => task.id === parsed.id);

        if (taskIndex < 0) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const task = tasks[taskIndex];
        if (task.status === 'completed' || task.status === 'failed') {
          throw new Error(`Cannot cancel finished task: ${parsed.id}`);
        }

        if (task.status !== 'canceled') {
          tasks[taskIndex] = {
            ...task,
            status: 'canceled',
            updatedAt: Date.now()
          };
          await writeTasks(tasks);
        }

        return {
          ok: true,
          task: tasks[taskIndex],
          ...buildStatus(tasks, logs)
        };
      }

      if (command === 'DELETE_SCHEDULE') {
        const parsed = parseTaskByIdPayload(command, payload);
        const { tasks, logs } = await loadSettledState();
        const nextTasks = tasks.filter((task) => task.id !== parsed.id);

        if (nextTasks.length === tasks.length) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        await writeTasks(nextTasks);

        return {
          ok: true,
          ...buildStatus(nextTasks, logs)
        };
      }

      if (command === 'TRIGGER_NOW') {
        const parsed = parseTaskByIdPayload(command, payload);
        const { tasks, logs } = await loadSettledState();
        const taskIndex = tasks.findIndex((task) => task.id === parsed.id);

        if (taskIndex < 0) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const task = tasks[taskIndex];
        if (task.status === 'canceled') {
          throw new Error(`Cannot trigger canceled task: ${parsed.id}`);
        }

        const now = Date.now();
        const runLog = createRunLog(task, now, 'manual-trigger');

        if (task.recurrence === 'once') {
          tasks[taskIndex] = {
            ...task,
            status: 'completed',
            updatedAt: now,
            lastRunAt: now,
            lastRunStatus: 'manual-trigger',
            runCount: task.runCount + 1,
            lastError: null
          };
        } else {
          let nextScheduledAt = computeNextScheduleTime(task.scheduledAt, task.recurrence);
          while (nextScheduledAt <= now) {
            nextScheduledAt = computeNextScheduleTime(nextScheduledAt, task.recurrence);
          }

          tasks[taskIndex] = {
            ...task,
            scheduledAt: nextScheduledAt,
            status: 'pending',
            updatedAt: now,
            lastRunAt: now,
            lastRunStatus: 'manual-trigger',
            runCount: task.runCount + 1,
            lastError: null
          };
        }

        await writeTasks(tasks);
        const nextLogs = [runLog, ...logs].slice(0, LOG_LIMIT);
        await writeLogs(nextLogs);

        return {
          ok: true,
          task: tasks[taskIndex],
          ...buildStatus(tasks, nextLogs)
        };
      }

      throw new Error(`Unsupported command for scheduled-messages: ${command}`);
    }
  };
}

export const __scheduledMessagesInternals = {
  assertNonEmptyString,
  parseScheduledAt,
  parseRecurrence,
  parseCreatePayload,
  parseTaskByIdPayload,
  normalizeTask,
  summarize,
  settleDueTasks
};
