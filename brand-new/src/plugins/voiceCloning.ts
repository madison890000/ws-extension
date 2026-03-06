import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_PROFILES = 'plugin:voice-cloning:profiles';
const STORAGE_KEY_TASKS = 'plugin:voice-cloning:tasks';

const PROFILE_LIMIT = 50;
const TASK_LIMIT = 100;
const TASK_SETTLE_MS = 1800;
const PROFILE_TRAIN_SETTLE_MS = 4000;

type CloneTaskStatus = 'pending' | 'completed' | 'failed';
type VoiceProfileStatus = 'training' | 'ready' | 'failed';

export interface VoiceProfile {
  id: string;
  name: string;
  language: string;
  createdAt: number;
  sampleCount: number;
  status: VoiceProfileStatus;
  updatedAt: number;
}

export interface CloneTask {
  id: string;
  profileId: string;
  text: string;
  status: CloneTaskStatus;
  createdAt: number;
  updatedAt: number;
  outputPreview: string;
}

interface CreateVoiceProfilePayload {
  name: string;
  language: string;
  sampleCount: number;
}

interface CloneTextPayload {
  profileId: string;
  text: string;
}

interface DeleteVoiceProfilePayload {
  id: string;
}

interface DeleteCloneTaskPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseCreateVoiceProfilePayload(payload: unknown): CreateVoiceProfilePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_VOICE_PROFILE payload must be an object.');
  }

  const name = assertNonEmptyString('name', (payload as { name?: unknown }).name);
  const language = assertNonEmptyString('language', (payload as { language?: unknown }).language);
  const sampleCountRaw = (payload as { sampleCount?: unknown }).sampleCount;

  if (sampleCountRaw !== undefined && (typeof sampleCountRaw !== 'number' || !Number.isInteger(sampleCountRaw) || sampleCountRaw < 3 || sampleCountRaw > 10)) {
    throw new Error('sampleCount must be an integer between 3 and 10 when provided.');
  }

  return {
    name,
    language,
    sampleCount: sampleCountRaw ?? 3
  };
}

function parseCloneTextPayload(payload: unknown): CloneTextPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CLONE_TEXT payload must be an object.');
  }

  return {
    profileId: assertNonEmptyString('profileId', (payload as { profileId?: unknown }).profileId),
    text: assertNonEmptyString('text', (payload as { text?: unknown }).text)
  };
}

function parseDeleteVoiceProfilePayload(payload: unknown): DeleteVoiceProfilePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_VOICE_PROFILE payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function parseDeleteCloneTaskPayload(payload: unknown): DeleteCloneTaskPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_CLONE_TASK payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeVoiceProfile(candidate: unknown): VoiceProfile | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<VoiceProfile>;
  const validStatus = value.status === 'training' || value.status === 'ready' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.language !== 'string' ||
    typeof value.createdAt !== 'number' ||
    typeof value.sampleCount !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    language: value.language,
    createdAt: value.createdAt,
    sampleCount: value.sampleCount,
    status: validStatus ? value.status : 'ready',
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : value.createdAt
  };
}

function normalizeCloneTask(candidate: unknown): CloneTask | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<CloneTask>;
  const validStatus = value.status === 'pending' || value.status === 'completed' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.profileId !== 'string' ||
    typeof value.text !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    typeof value.outputPreview !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    profileId: value.profileId,
    text: value.text,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    outputPreview: value.outputPreview
  };
}

function summarizeTasks(tasks: CloneTask[]): { total: number; pending: number; completed: number; failed: number } {
  return {
    total: tasks.length,
    pending: tasks.filter((task) => task.status === 'pending').length,
    completed: tasks.filter((task) => task.status === 'completed').length,
    failed: tasks.filter((task) => task.status === 'failed').length
  };
}

function summarizeProfiles(profiles: VoiceProfile[]): { profiles: number; training: number; ready: number; failedProfiles: number } {
  return {
    profiles: profiles.length,
    training: profiles.filter((profile) => profile.status === 'training').length,
    ready: profiles.filter((profile) => profile.status === 'ready').length,
    failedProfiles: profiles.filter((profile) => profile.status === 'failed').length
  };
}

function shouldFailTask(text: string): boolean {
  const normalized = text.toLowerCase();
  return normalized.includes('[fail]') || normalized.includes(' fail ');
}

function shouldFailProfile(profile: VoiceProfile): boolean {
  return profile.name.toLowerCase().includes('[fail]');
}

function makeOutputPreview(profile: VoiceProfile, task: CloneTask): string {
  const shortText = task.text.replace(/\s+/g, ' ').trim();
  const clipped = shortText.length > 72 ? `${shortText.slice(0, 69)}...` : shortText;
  const profileSlug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'voice';
  return `simulated://voice/${profileSlug}/${task.id}.wav?lang=${encodeURIComponent(profile.language)}&preview=${encodeURIComponent(clipped)}`;
}

function settleTasks(tasks: CloneTask[], now: number): { tasks: CloneTask[]; changed: boolean } {
  let changed = false;
  const nextTasks = tasks.map((task) => {
    if (task.status !== 'pending') return task;
    if (now - task.createdAt < TASK_SETTLE_MS) return task;

    changed = true;
    return {
      ...task,
      status: shouldFailTask(task.text) ? 'failed' : 'completed',
      updatedAt: now
    };
  });

  return { tasks: nextTasks, changed };
}

function settleProfiles(profiles: VoiceProfile[], now: number): { profiles: VoiceProfile[]; changed: boolean } {
  let changed = false;
  const nextProfiles = profiles.map((profile) => {
    if (profile.status !== 'training') return profile;
    if (now - profile.createdAt < PROFILE_TRAIN_SETTLE_MS) return profile;

    changed = true;
    return {
      ...profile,
      status: shouldFailProfile(profile) ? 'failed' : 'ready',
      updatedAt: now
    };
  });

  return { profiles: nextProfiles, changed };
}

async function readProfiles(): Promise<VoiceProfile[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_PROFILES);
  const value = stored[STORAGE_KEY_PROFILES];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeVoiceProfile(entry))
    .filter((entry): entry is VoiceProfile => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, PROFILE_LIMIT);
}

async function writeProfiles(profiles: VoiceProfile[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_PROFILES]: profiles
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, PROFILE_LIMIT)
  });
}

async function readTasks(): Promise<CloneTask[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_TASKS);
  const value = stored[STORAGE_KEY_TASKS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeCloneTask(entry))
    .filter((entry): entry is CloneTask => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, TASK_LIMIT);
}

async function writeTasks(tasks: CloneTask[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY_TASKS]: tasks
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, TASK_LIMIT)
  });
}

async function loadSettledProfiles(): Promise<VoiceProfile[]> {
  const profiles = await readProfiles();
  const { profiles: settled, changed } = settleProfiles(profiles, Date.now());
  if (changed) {
    await writeProfiles(settled);
  }
  return settled;
}

async function loadSettledTasks(): Promise<CloneTask[]> {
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

export function createVoiceCloningPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'voice-cloning',
      title: 'Voice Cloning',
      category: 'ai'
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
        const [profiles, tasks] = await Promise.all([loadSettledProfiles(), loadSettledTasks()]);
        return {
          enabled: true,
          health: 'healthy',
          tasks: tasks.length,
          ...summarizeProfiles(profiles),
          ...summarizeTasks(tasks)
        };
      }

      if (command === 'CREATE_VOICE_PROFILE') {
        const parsed = parseCreateVoiceProfilePayload(payload);
        const profiles = await loadSettledProfiles();

        if (profiles.length >= PROFILE_LIMIT) {
          throw new Error(`Profile limit reached (${PROFILE_LIMIT}). Delete a profile before creating a new one.`);
        }

        const now = Date.now();
        const profile: VoiceProfile = {
          id: generateId('vp'),
          name: parsed.name,
          language: parsed.language,
          createdAt: now,
          sampleCount: parsed.sampleCount,
          status: 'training',
          updatedAt: now
        };

        const nextProfiles = [profile, ...profiles].slice(0, PROFILE_LIMIT);
        await writeProfiles(nextProfiles);

        return {
          ok: true,
          profile,
          totalProfiles: nextProfiles.length
        };
      }

      if (command === 'LIST_VOICE_PROFILES') {
        const profiles = await loadSettledProfiles();
        return {
          profiles,
          total: profiles.length,
          limit: PROFILE_LIMIT,
          ...summarizeProfiles(profiles)
        };
      }

      if (command === 'CLONE_TEXT') {
        const parsed = parseCloneTextPayload(payload);
        const [profiles, tasks] = await Promise.all([loadSettledProfiles(), loadSettledTasks()]);

        const profile = profiles.find((entry) => entry.id === parsed.profileId);
        if (!profile) {
          throw new Error(`Voice profile not found: ${parsed.profileId}`);
        }

        if (profile.status !== 'ready') {
          throw new Error(`Voice profile is not ready: ${profile.name} (${profile.status}).`);
        }

        if (tasks.length >= TASK_LIMIT) {
          throw new Error(`Task limit reached (${TASK_LIMIT}). Delete existing tasks before creating more.`);
        }

        const now = Date.now();
        const task: CloneTask = {
          id: generateId('ct'),
          profileId: profile.id,
          text: parsed.text,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          outputPreview: ''
        };

        task.outputPreview = makeOutputPreview(profile, task);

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
          ...summarizeTasks(tasks),
          limit: TASK_LIMIT
        };
      }

      if (command === 'DELETE_CLONE_TASK') {
        const parsed = parseDeleteCloneTaskPayload(payload);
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

      if (command === 'DELETE_VOICE_PROFILE') {
        const parsed = parseDeleteVoiceProfilePayload(payload);
        const [profiles, tasks] = await Promise.all([loadSettledProfiles(), loadSettledTasks()]);

        const nextProfiles = profiles.filter((entry) => entry.id !== parsed.id);
        if (nextProfiles.length === profiles.length) {
          throw new Error(`Voice profile not found: ${parsed.id}`);
        }

        const nextTasks = tasks.filter((task) => task.profileId !== parsed.id);

        await Promise.all([writeProfiles(nextProfiles), writeTasks(nextTasks)]);

        return {
          ok: true,
          deletedProfileId: parsed.id,
          removedTaskCount: tasks.length - nextTasks.length,
          totalProfiles: nextProfiles.length,
          ...summarizeTasks(nextTasks)
        };
      }

      throw new Error(`Unsupported command for voice-cloning: ${command}`);
    }
  };
}

export const __voiceCloningInternals = {
  assertNonEmptyString,
  parseCreateVoiceProfilePayload,
  parseCloneTextPayload,
  parseDeleteVoiceProfilePayload,
  parseDeleteCloneTaskPayload,
  normalizeVoiceProfile,
  normalizeCloneTask,
  summarizeProfiles,
  summarizeTasks,
  shouldFailTask,
  shouldFailProfile,
  settleProfiles,
  settleTasks,
  makeOutputPreview
};
