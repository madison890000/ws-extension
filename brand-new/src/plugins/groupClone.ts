import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_TASKS = 'plugin:group-clone:tasks';
const TASK_LIMIT = 100;
const TASK_SETTLE_MS = 2200;

type GroupCloneTaskStatus = 'pending' | 'completed' | 'failed' | 'canceled';

export interface GroupCloneTask {
  id: string;
  sourceGroupId: string;
  targetGroupName: string;
  memberMode: string;
  status: GroupCloneTaskStatus;
  createdAt: number;
  updatedAt: number;
  finishedAt: number | null;
  resultSummary: string;
}

interface CreateCloneTaskPayload {
  sourceGroupId: string;
  targetGroupName: string;
  memberMode: string;
}

interface TaskIdPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseCreateCloneTaskPayload(payload: unknown): CreateCloneTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_CLONE_TASK payload must be an object.');
  }

  return {
    sourceGroupId: assertNonEmptyString('sourceGroupId', (payload as { sourceGroupId?: unknown }).sourceGroupId),
    targetGroupName: assertNonEmptyString('targetGroupName', (payload as { targetGroupName?: unknown }).targetGroupName),
    memberMode: assertNonEmptyString('memberMode', (payload as { memberMode?: unknown }).memberMode)
  };
}

function parseTaskIdPayload(command: string, payload: unknown): TaskIdPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error(`${command} payload must be an object with id.`);
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeTask(candidate: unknown): GroupCloneTask | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<GroupCloneTask>;
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'failed' || value.status === 'canceled';

  if (
    typeof value.id !== 'string' ||
    typeof value.sourceGroupId !== 'string' ||
    typeof value.targetGroupName !== 'string' ||
    typeof value.memberMode !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    (typeof value.finishedAt !== 'number' && value.finishedAt !== null) ||
    typeof value.resultSummary !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    sourceGroupId: value.sourceGroupId,
    targetGroupName: value.targetGroupName,
    memberMode: value.memberMode,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    finishedAt: value.finishedAt,
    resultSummary: value.resultSummary
  };
}

function summarizeTasks(tasks: GroupCloneTask[]): { total: number; pending: number; completed: number; failed: number; canceled: number } {
  return {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    failed: tasks.filter((task) => task.status === 'failed').length,
    canceled: tasks.filter((task) => task.status === 'canceled').length
  };
}

function shouldFailTask(task: GroupCloneTask): boolean {
  const normalizedName = task.targetGroupName.toLowerCase();
  const normalizedMode = task.memberMode.toLowerCase();
  return normalizedName.includes('[fail]') || normalizedMode.includes('invalid') || normalizedMode.includes('fail');
}

function settleTasks(tasks: GroupCloneTask[], now: number): { tasks: GroupCloneTask[]; changed: boolean } {
  let changed = false;

  const settled = tasks.map((task) => {
    if (task.status !== 'pending') return task;
    if (now - task.createdAt < TASK_SETTLE_MS) return task;

    changed = true;
    const failed = shouldFailTask(task);

    return {
      ...task,
      status: failed ? 'failed' : 'completed',
      updatedAt: now,
      finishedAt: now,
      resultSummary: failed
        ? `Failed to clone group "${task.sourceGroupId}" into "${task.targetGroupName}" (simulated validation failure).`
        : `Group cloned from "${task.sourceGroupId}" into "${task.targetGroupName}" with member mode "${task.memberMode}" (simulated).`
    };
  });

  return {
    tasks: settled,
    changed
  };
}

async function readTasks(): Promise<GroupCloneTask[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_TASKS);
  const value = stored[STORAGE_KEY_TASKS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeTask(entry))
    .filter((entry): entry is GroupCloneTask => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, TASK_LIMIT);
}

async function writeTasks(tasks: GroupCloneTask[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_TASKS]: tasks
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, TASK_LIMIT)
  });
}

async function loadSettledTasks(): Promise<GroupCloneTask[]> {
  const tasks = await readTasks();
  const { tasks: settled, changed } = settleTasks(tasks, Date.now());

  if (changed) {
    await writeTasks(settled);
  }

  return settled;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createGroupClonePlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'group-clone',
      title: 'Group Clone',
      category: 'groups'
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
        const tasks = await loadSettledTasks();
        return {
          enabled: true,
          health: 'healthy',
          ...summarizeTasks(tasks)
        };
      }

      if (command === 'CREATE_CLONE_TASK') {
        const parsed = parseCreateCloneTaskPayload(payload);
        const tasks = await loadSettledTasks();

        if (tasks.length >= TASK_LIMIT) {
          throw new Error(`Task limit reached (${TASK_LIMIT}). Delete existing tasks before creating more.`);
        }

        const now = Date.now();
        const task: GroupCloneTask = {
          id: generateId('gct'),
          sourceGroupId: parsed.sourceGroupId,
          targetGroupName: parsed.targetGroupName,
          memberMode: parsed.memberMode,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          finishedAt: null,
          resultSummary: `Clone task queued from "${parsed.sourceGroupId}" to "${parsed.targetGroupName}".`
        };

        const nextTasks = [task, ...tasks].slice(0, TASK_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          task,
          ...summarizeTasks(nextTasks)
        };
      }

      if (command === 'LIST_CLONE_TASKS') {
        const tasks = await loadSettledTasks();
        return {
          tasks,
          limit: TASK_LIMIT,
          ...summarizeTasks(tasks)
        };
      }

      if (command === 'CANCEL_CLONE_TASK') {
        const parsed = parseTaskIdPayload(command, payload);
        const tasks = await loadSettledTasks();
        const index = tasks.findIndex((task) => task.id === parsed.id);

        if (index < 0) {
          throw new Error(`Clone task not found: ${parsed.id}`);
        }

        const existing = tasks[index];
        if (existing.status !== 'pending') {
          throw new Error(`Clone task cannot be canceled because status is ${existing.status}.`);
        }

        const now = Date.now();
        const updatedTask: GroupCloneTask = {
          ...existing,
          status: 'canceled',
          updatedAt: now,
          finishedAt: now,
          resultSummary: `Clone task canceled for target "${existing.targetGroupName}".`
        };

        const nextTasks = [...tasks];
        nextTasks[index] = updatedTask;
        await writeTasks(nextTasks);

        return {
          ok: true,
          task: updatedTask,
          ...summarizeTasks(nextTasks)
        };
      }

      if (command === 'DELETE_CLONE_TASK') {
        const parsed = parseTaskIdPayload(command, payload);
        const tasks = await loadSettledTasks();
        const nextTasks = tasks.filter((task) => task.id !== parsed.id);

        if (nextTasks.length === tasks.length) {
          throw new Error(`Clone task not found: ${parsed.id}`);
        }

        await writeTasks(nextTasks);

        return {
          ok: true,
          deletedTaskId: parsed.id,
          ...summarizeTasks(nextTasks)
        };
      }

      throw new Error(`Unsupported command for group-clone: ${command}`);
    }
  };
}

export const __groupCloneInternals = {
  assertNonEmptyString,
  parseCreateCloneTaskPayload,
  parseTaskIdPayload,
  normalizeTask,
  summarizeTasks,
  settleTasks,
  shouldFailTask
};