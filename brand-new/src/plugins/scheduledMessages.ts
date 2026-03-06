import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_SCHEDULED_MESSAGES = 'plugin:scheduled-messages:tasks';
const SCHEDULE_LIMIT = 100;
const TICK_MS = 1000;

type ScheduledMessageStatus = 'pending' | 'completed' | 'canceled';

export interface ScheduledMessageTask {
  id: string;
  target: string;
  message: string;
  scheduledAt: number;
  status: ScheduledMessageStatus;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
}

interface CreateSchedulePayload {
  target: string;
  message: string;
  scheduledAt: number;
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

function parseCreatePayload(payload: unknown): CreateSchedulePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_SCHEDULE payload must be an object.');
  }

  const target = assertNonEmptyString('target', (payload as { target?: unknown }).target);
  const message = assertNonEmptyString('message', (payload as { message?: unknown }).message);
  const scheduledAt = parseScheduledAt((payload as { scheduledAt?: unknown }).scheduledAt);

  return {
    target,
    message,
    scheduledAt
  };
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
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'canceled';

  if (
    typeof value.id !== 'string' ||
    typeof value.target !== 'string' ||
    typeof value.message !== 'string' ||
    typeof value.scheduledAt !== 'number' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    !(typeof value.lastRunAt === 'number' || value.lastRunAt === null)
  ) {
    return null;
  }

  return {
    id: value.id,
    target: value.target,
    message: value.message,
    scheduledAt: value.scheduledAt,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    lastRunAt: value.lastRunAt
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

function summarize(tasks: ScheduledMessageTask[]): { total: number; pending: number; completed: number; canceled: number } {
  return {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    canceled: tasks.filter((task) => task.status === 'canceled').length
  };
}

function settleDueTasks(tasks: ScheduledMessageTask[], now: number): { tasks: ScheduledMessageTask[]; changed: boolean } {
  let changed = false;

  const settled = tasks.map((task) => {
    if (task.status !== 'pending') return task;
    if (task.scheduledAt > now) return task;

    changed = true;
    return {
      ...task,
      status: 'completed' as const,
      updatedAt: now,
      lastRunAt: now
    };
  });

  return { tasks: settled, changed };
}

async function loadSettledTasks(): Promise<ScheduledMessageTask[]> {
  const tasks = await readTasks();
  const { tasks: settled, changed } = settleDueTasks(tasks, Date.now());
  if (changed) {
    await writeTasks(settled);
  }

  return settled;
}

function generateTaskId(): string {
  return `sched_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createScheduledMessagesPlugin(): RuntimePlugin {
  let timer: ReturnType<typeof setInterval> | null = null;

  async function tick(): Promise<void> {
    const tasks = await readTasks();
    const { tasks: settled, changed } = settleDueTasks(tasks, Date.now());
    if (changed) {
      await writeTasks(settled);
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
        const tasks = await loadSettledTasks();
        return {
          enabled: true,
          health: 'healthy',
          limit: SCHEDULE_LIMIT,
          ...summarize(tasks)
        };
      }

      if (command === 'CREATE_SCHEDULE') {
        const parsed = parseCreatePayload(payload);
        const tasks = await loadSettledTasks();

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
          createdAt: now,
          updatedAt: now,
          lastRunAt: null
        };

        const nextTasks = [task, ...tasks].slice(0, SCHEDULE_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          task,
          ...summarize(nextTasks)
        };
      }

      if (command === 'LIST_SCHEDULES') {
        const tasks = await loadSettledTasks();
        return {
          tasks,
          ...summarize(tasks)
        };
      }

      if (command === 'CANCEL_SCHEDULE') {
        const parsed = parseTaskByIdPayload(command, payload);
        const tasks = await loadSettledTasks();
        const taskIndex = tasks.findIndex((task) => task.id === parsed.id);

        if (taskIndex < 0) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const task = tasks[taskIndex];
        if (task.status === 'completed') {
          throw new Error(`Cannot cancel completed task: ${parsed.id}`);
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
          ...summarize(tasks)
        };
      }

      if (command === 'TRIGGER_NOW') {
        const parsed = parseTaskByIdPayload(command, payload);
        const tasks = await loadSettledTasks();
        const taskIndex = tasks.findIndex((task) => task.id === parsed.id);

        if (taskIndex < 0) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const task = tasks[taskIndex];
        if (task.status === 'canceled') {
          throw new Error(`Cannot trigger canceled task: ${parsed.id}`);
        }

        if (task.status !== 'completed') {
          const now = Date.now();
          tasks[taskIndex] = {
            ...task,
            status: 'completed',
            updatedAt: now,
            lastRunAt: now
          };
          await writeTasks(tasks);
        }

        return {
          ok: true,
          task: tasks[taskIndex],
          ...summarize(tasks)
        };
      }

      throw new Error(`Unsupported command for scheduled-messages: ${command}`);
    }
  };
}

export const __scheduledMessagesInternals = {
  assertNonEmptyString,
  parseScheduledAt,
  parseCreatePayload,
  parseTaskByIdPayload,
  normalizeTask,
  summarize,
  settleDueTasks
};