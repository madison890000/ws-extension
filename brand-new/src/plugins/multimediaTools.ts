import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_MEDIA_TASKS = 'plugin:multimedia-tools:tasks';
const TASK_LIMIT = 100;
const TASK_SETTLE_MS = 1500;

type MediaTaskType = 'image' | 'sticker' | 'audio' | 'video' | 'document';
type MediaTaskStatus = 'pending' | 'completed' | 'failed';

export interface MediaTask {
  id: string;
  type: MediaTaskType;
  prompt: string;
  status: MediaTaskStatus;
  createdAt: number;
  updatedAt: number;
  outputPreview: string;
  sourceName: string;
  sourceSize: number;
  sourceMimeType: string;
  compression: {
    enabled: boolean;
    quality: number;
  };
}

interface CreateMediaTaskPayload {
  type: MediaTaskType;
  prompt: string;
  sourceName: string;
  sourceSize: number;
  sourceMimeType: string;
  compression: {
    enabled: boolean;
    quality: number;
  };
}

interface DeleteMediaTaskPayload {
  id: string;
}

interface RetryMediaTaskPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function clampQuality(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return 0.7;
  return Math.min(1, Math.max(0.1, numeric));
}

function normalizeMediaType(value: unknown): MediaTaskType {
  const raw = assertNonEmptyString('type', value).toLowerCase();
  if (raw === 'image' || raw === 'sticker' || raw === 'audio' || raw === 'video' || raw === 'document') {
    return raw;
  }

  throw new Error('type must be one of: image, sticker, audio, video, document.');
}

function parseCreatePayload(payload: unknown): CreateMediaTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_MEDIA_TASK payload must be an object.');
  }

  const payloadObj = payload as Record<string, unknown>;
  const prompt = typeof payloadObj.prompt === 'string' && payloadObj.prompt.trim().length > 0
    ? payloadObj.prompt.trim()
    : 'Legacy multimedia task';

  const sourceName = typeof payloadObj.sourceName === 'string' && payloadObj.sourceName.trim().length > 0
    ? payloadObj.sourceName.trim()
    : 'mock-source.bin';

  const sourceSize = Number.isFinite(Number(payloadObj.sourceSize)) ? Math.max(0, Number(payloadObj.sourceSize)) : 0;
  const sourceMimeType = typeof payloadObj.sourceMimeType === 'string' ? payloadObj.sourceMimeType : 'application/octet-stream';

  const compressionRaw = typeof payloadObj.compression === 'object' && payloadObj.compression !== null
    ? (payloadObj.compression as Record<string, unknown>)
    : {};

  return {
    type: normalizeMediaType(payloadObj.type),
    prompt,
    sourceName,
    sourceSize,
    sourceMimeType,
    compression: {
      enabled: Boolean(compressionRaw.enabled),
      quality: clampQuality(compressionRaw.quality)
    }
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

function parseRetryPayload(payload: unknown): RetryMediaTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('RETRY_MEDIA_TASK payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeTask(candidate: unknown): MediaTask | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<MediaTask> & {
    sourceName?: unknown;
    sourceSize?: unknown;
    sourceMimeType?: unknown;
    compression?: unknown;
  };

  const validType = value.type === 'image' || value.type === 'sticker' || value.type === 'audio' || value.type === 'video' || value.type === 'document';
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'failed';
  const compression = typeof value.compression === 'object' && value.compression !== null
    ? (value.compression as { enabled?: unknown; quality?: unknown })
    : { enabled: false, quality: 0.7 };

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
    outputPreview: value.outputPreview,
    sourceName: typeof value.sourceName === 'string' ? value.sourceName : 'legacy-source.bin',
    sourceSize: Number.isFinite(Number(value.sourceSize)) ? Math.max(0, Number(value.sourceSize)) : 0,
    sourceMimeType: typeof value.sourceMimeType === 'string' ? value.sourceMimeType : 'application/octet-stream',
    compression: {
      enabled: Boolean(compression.enabled),
      quality: clampQuality(compression.quality)
    }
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
  const signal = `${task.type}:${task.prompt}:${task.sourceName}`.toLowerCase();
  return signal.includes('[fail]') || signal.includes(' fail ') || signal.endsWith('0000');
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

  if (type === 'video') {
    return `simulated://video/${id}.mp4?preview=${encodeURIComponent(shortPrompt)}`;
  }

  if (type === 'document') {
    return `simulated://document/${id}.pdf?preview=${encodeURIComponent(shortPrompt)}`;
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

function makeTask(payload: CreateMediaTaskPayload): MediaTask {
  const now = Date.now();
  const id = generateTaskId();

  return {
    id,
    type: payload.type,
    prompt: payload.prompt,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    outputPreview: makeOutputPreview(payload.type, payload.prompt, id),
    sourceName: payload.sourceName,
    sourceSize: payload.sourceSize,
    sourceMimeType: payload.sourceMimeType,
    compression: payload.compression
  };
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
          tasks,
          ...summarize(tasks)
        };
      }

      if (command === 'CREATE_MEDIA_TASK') {
        const parsed = parseCreatePayload(payload);
        const task = makeTask(parsed);

        const tasks = await loadSettledTasks();
        const nextTasks = [task, ...tasks].slice(0, TASK_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          task,
          tasks: nextTasks,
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
          tasks: nextTasks,
          ...summarize(nextTasks)
        };
      }

      if (command === 'RETRY_MEDIA_TASK') {
        const parsed = parseRetryPayload(payload);
        const tasks = await loadSettledTasks();
        const target = tasks.find((task) => task.id === parsed.id);

        if (!target) {
          throw new Error(`Task not found: ${parsed.id}`);
        }

        const retriedTask = makeTask({
          type: target.type,
          prompt: target.prompt,
          sourceName: `${target.sourceName} (retry)`,
          sourceSize: target.sourceSize,
          sourceMimeType: target.sourceMimeType,
          compression: target.compression
        });

        const nextTasks = [retriedTask, ...tasks].slice(0, TASK_LIMIT);
        await writeTasks(nextTasks);

        return {
          ok: true,
          retriedFromId: target.id,
          task: retriedTask,
          tasks: nextTasks,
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
  parseRetryPayload,
  normalizeTask,
  summarize,
  shouldFail,
  makeOutputPreview,
  settleTasks
};
