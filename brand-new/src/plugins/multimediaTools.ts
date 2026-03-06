import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_MEDIA_TASKS = 'plugin:multimedia-tools:tasks';
const TASK_LIMIT = 100;
const TASK_SETTLE_MS = 1500;

type MediaTaskType = 'image' | 'sticker' | 'audio';
type MediaTaskStatus = 'pending' | 'completed' | 'failed';

export interface MediaTask {
  id: string;
  type: MediaTaskType;
  prompt: string;
  status: MediaTaskStatus;
  createdAt: number;
  updatedAt: number;
  outputPreview: string;
}

interface CreateMediaTaskPayload {
  type: MediaTaskType;
  prompt: string;
}

interface DeleteMediaTaskPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function parseCreatePayload(payload: unknown): CreateMediaTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_MEDIA_TASK payload must be an object.');
  }

  const typeRaw = assertNonEmptyString('type', (payload as { type?: unknown }).type).toLowerCase();
  const prompt = assertNonEmptyString('prompt', (payload as { prompt?: unknown }).prompt);

  if (typeRaw !== 'image' && typeRaw !== 'sticker' && typeRaw !== 'audio') {
    throw new Error('type must be one of: image, sticker, audio.');
  }

  return {
    type: typeRaw,
    prompt
  };
}

function parseDeletePayload(payload: unknown): DeleteMediaTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_MEDIA_TASK payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeTask(candidate: unknown): MediaTask | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<MediaTask>;
  const validType = value.type === 'image' || value.type === 'sticker' || value.type === 'audio';
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    !validType ||
    typeof value.prompt !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    typeof value.outputPreview !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    type: value.type,
    prompt: value.prompt,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    outputPreview: value.outputPreview
  };
}

async function readTasks(): Promise<MediaTask[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_MEDIA_TASKS);
  const value = stored[STORAGE_KEY_MEDIA_TASKS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeTask(entry))
    .filter((entry): entry is MediaTask => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, TASK_LIMIT);
}

async function writeTasks(tasks: MediaTask[]): Promise<void> {
  const next = tasks
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, TASK_LIMIT);
  await chrome.storage.local.set({ [STORAGE_KEY_MEDIA_TASKS]: next });
}

function summarize(tasks: MediaTask[]): { total: number; pending: number; completed: number; failed: number } {
  return {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    failed: tasks.filter((task) => task.status === 'failed').length
  };
}

function shouldFail(task: MediaTask): boolean {
  const signal = `${task.type}:${task.prompt}`.toLowerCase();
  return signal.includes('[fail]') || signal.includes(' fail ');
}

function makeOutputPreview(type: MediaTaskType, prompt: string, id: string): string {
  const cleanPrompt = prompt.replace(/\s+/g, ' ').trim();
  const shortPrompt = cleanPrompt.length > 72 ? `${cleanPrompt.slice(0, 69)}...` : cleanPrompt;

  if (type === 'audio') {
    return `simulated://audio/${id}.mp3?preview=${encodeURIComponent(shortPrompt)}`;
  }

  if (type === 'sticker') {
    return `simulated://sticker/${id}.webp?preview=${encodeURIComponent(shortPrompt)}`;
  }

  return `simulated://image/${id}.png?preview=${encodeURIComponent(shortPrompt)}`;
}

function settleTasks(tasks: MediaTask[], now: number): { tasks: MediaTask[]; changed: boolean } {
  let changed = false;
  const nextTasks = tasks.map((task) => {
    if (task.status !== 'pending') return task;
    if (now - task.createdAt < TASK_SETTLE_MS) return task;

    changed = true;
    const nextStatus: MediaTaskStatus = shouldFail(task) ? 'failed' : 'completed';
    return {
      ...task,
      status: nextStatus,
      updatedAt: now
    };
  });

  return { tasks: nextTasks, changed };
}

async function loadSettledTasks(): Promise<MediaTask[]> {
  const tasks = await readTasks();
  const { tasks: settled, changed } = settleTasks(tasks, Date.now());
  if (changed) {
    await writeTasks(settled);
  }
  return settled;
}

function generateTaskId(): string {
  return `mt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createMultimediaToolsPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'multimedia-tools',
      title: 'Multimedia Tools',
      category: 'media'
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
          ...summarize(tasks)
        };
      }

      if (command === 'CREATE_MEDIA_TASK') {
        const parsed = parseCreatePayload(payload);
        const now = Date.now();
        const task: MediaTask = {
          id: generateTaskId(),
          type: parsed.type,
          prompt: parsed.prompt,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          outputPreview: ''
        };

        task.outputPreview = makeOutputPreview(task.type, task.prompt, task.id);

        const tasks = await loadSettledTasks();
        const nextTasks = [task, ...tasks].slice(0, TASK_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          task,
          ...summarize(nextTasks)
        };
      }

      if (command === 'LIST_MEDIA_TASKS') {
        const tasks = await loadSettledTasks();
        return {
          tasks,
          ...summarize(tasks)
        };
      }

      if (command === 'DELETE_MEDIA_TASK') {
        const parsed = parseDeletePayload(payload);
        const tasks = await loadSettledTasks();
        const nextTasks = tasks.filter((task) => task.id !== parsed.id);

        if (nextTasks.length === tasks.length) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        await writeTasks(nextTasks);
        return {
          ok: true,
          deletedId: parsed.id,
          ...summarize(nextTasks)
        };
      }

      throw new Error(`Unsupported command for multimedia-tools: ${command}`);
    }
  };
}

export const __multimediaToolsInternals = {
  assertNonEmptyString,
  parseCreatePayload,
  parseDeletePayload,
  normalizeTask,
  summarize,
  shouldFail,
  makeOutputPreview,
  settleTasks
};