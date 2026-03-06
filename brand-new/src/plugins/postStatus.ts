import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_POST_STATUS = 'plugin:post-status:posts';
const STORAGE_KEY_POST_STATUS_ACTIVITY = 'plugin:post-status:activity';
const POST_LIMIT = 200;
const ACTIVITY_LIMIT = 300;

export type PostVisibility = 'public' | 'contacts' | 'private';
export type PostContentType = 'text' | 'media';
export type PostLifecycleStatus = 'scheduled' | 'published' | 'failed' | 'canceled';
export type ScheduleRecurrence = 'once' | 'daily' | 'weekly' | 'monthly';

export interface StatusPost {
  id: string;
  type: PostContentType;
  text: string;
  mediaNames: string[];
  mentions: string[];
  visibility: PostVisibility;
  status: PostLifecycleStatus;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
  scheduledAt: number | null;
  recurrence: ScheduleRecurrence;
  runCount: number;
  lastError: string | null;
}

export interface PostStatusActivity {
  id: string;
  postId: string;
  action: 'created' | 'scheduled' | 'published' | 'failed' | 'canceled' | 'deleted' | 'triggered';
  note: string;
  at: number;
}

interface CreateStatusPostPayload {
  type?: PostContentType;
  text: string;
  mediaNames?: string[];
  mentions?: string[];
  visibility?: PostVisibility;
  simulateFailure?: boolean;
}

interface CreateScheduledStatusPayload extends CreateStatusPostPayload {
  scheduledAt: number;
  recurrence?: ScheduleRecurrence;
}

interface StatusPostIdPayload {
  id: string;
  simulateFailure?: boolean;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function assertOptionalStringArray(field: string, value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new Error(`${field} must be an array of strings when provided.`);
  }

  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function resolveContentType(value: unknown): PostContentType {
  if (value === undefined || value === 'text') return 'text';
  if (value === 'media') return 'media';
  throw new Error('type must be one of: text, media.');
}

function resolveVisibility(value: unknown): PostVisibility {
  if (value === undefined || value === 'contacts') return 'contacts';
  if (value === 'public' || value === 'private') return value;
  throw new Error('visibility must be one of: public, contacts, private.');
}

function resolveRecurrence(value: unknown): ScheduleRecurrence {
  if (value === undefined || value === 'once') return 'once';
  if (value === 'daily' || value === 'weekly' || value === 'monthly') return value;
  throw new Error('recurrence must be one of: once, daily, weekly, monthly.');
}

function parseCreatePayload(payload: unknown): CreateStatusPostPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_STATUS_POST payload must be an object.');
  }

  const record = payload as {
    type?: unknown;
    text?: unknown;
    mediaNames?: unknown;
    mentions?: unknown;
    visibility?: unknown;
    simulateFailure?: unknown;
  };

  const text = assertNonEmptyString('text', record.text);
  const type = resolveContentType(record.type);
  const mediaNames = assertOptionalStringArray('mediaNames', record.mediaNames);

  if (type === 'media' && mediaNames.length === 0) {
    throw new Error('mediaNames must include at least one file when type is media.');
  }

  if (record.simulateFailure !== undefined && typeof record.simulateFailure !== 'boolean') {
    throw new Error('simulateFailure must be a boolean when provided.');
  }

  return {
    type,
    text,
    mediaNames,
    mentions: assertOptionalStringArray('mentions', record.mentions),
    visibility: resolveVisibility(record.visibility),
    simulateFailure: record.simulateFailure === true
  };
}

function parseCreateScheduledPayload(payload: unknown): CreateScheduledStatusPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_SCHEDULED_STATUS payload must be an object.');
  }

  const record = payload as Record<string, unknown>;
  const base = parseCreatePayload(payload);
  const scheduledAt = Number(record.scheduledAt);

  if (!Number.isFinite(scheduledAt)) {
    throw new Error('scheduledAt must be a valid epoch timestamp.');
  }

  if (scheduledAt <= Date.now() - 1_000) {
    throw new Error('scheduledAt must be in the future.');
  }

  return {
    ...base,
    scheduledAt,
    recurrence: resolveRecurrence(record.recurrence)
  };
}

function parseStatusPostIdPayload(command: string, payload: unknown): StatusPostIdPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error(`${command} payload must be an object with id.`);
  }

  const record = payload as { id?: unknown; simulateFailure?: unknown };
  if (record.simulateFailure !== undefined && typeof record.simulateFailure !== 'boolean') {
    throw new Error('simulateFailure must be a boolean when provided.');
  }

  return {
    id: assertNonEmptyString('id', record.id),
    simulateFailure: record.simulateFailure === true
  };
}

function normalizeStatusPost(candidate: unknown): StatusPost | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<StatusPost>;
  const validVisibility = value.visibility === 'public' || value.visibility === 'contacts' || value.visibility === 'private';
  const validType = value.type === 'text' || value.type === 'media';
  const validStatus = value.status === 'scheduled' || value.status === 'published' || value.status === 'failed' || value.status === 'canceled';
  const validRecurrence = value.recurrence === 'once' || value.recurrence === 'daily' || value.recurrence === 'weekly' || value.recurrence === 'monthly';

  if (
    typeof value.id !== 'string' ||
    !validType ||
    typeof value.text !== 'string' ||
    !Array.isArray(value.mediaNames) ||
    !Array.isArray(value.mentions) ||
    !validVisibility ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    !(typeof value.publishedAt === 'number' || value.publishedAt === null) ||
    !(typeof value.scheduledAt === 'number' || value.scheduledAt === null) ||
    !validRecurrence ||
    typeof value.runCount !== 'number' ||
    !(typeof value.lastError === 'string' || value.lastError === null)
  ) {
    return null;
  }

  return {
    id: value.id,
    type: value.type,
    text: value.text,
    mediaNames: value.mediaNames.filter((entry): entry is string => typeof entry === 'string'),
    mentions: value.mentions.filter((entry): entry is string => typeof entry === 'string'),
    visibility: value.visibility,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    publishedAt: value.publishedAt,
    scheduledAt: value.scheduledAt,
    recurrence: value.recurrence,
    runCount: value.runCount,
    lastError: value.lastError
  };
}

function normalizeActivity(candidate: unknown): PostStatusActivity | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<PostStatusActivity>;
  const validAction =
    value.action === 'created' ||
    value.action === 'scheduled' ||
    value.action === 'published' ||
    value.action === 'failed' ||
    value.action === 'canceled' ||
    value.action === 'deleted' ||
    value.action === 'triggered';

  if (
    typeof value.id !== 'string' ||
    typeof value.postId !== 'string' ||
    !validAction ||
    typeof value.note !== 'string' ||
    typeof value.at !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id,
    postId: value.postId,
    action: value.action,
    note: value.note,
    at: value.at
  };
}

function summarizePosts(posts: StatusPost[]): {
  total: number;
  published: number;
  failed: number;
  scheduled: number;
  canceled: number;
  lastPublishedAt: number | null;
} {
  return {
    total: posts.length,
    published: posts.filter((post) => post.status === 'published').length,
    failed: posts.filter((post) => post.status === 'failed').length,
    scheduled: posts.filter((post) => post.status === 'scheduled').length,
    canceled: posts.filter((post) => post.status === 'canceled').length,
    lastPublishedAt: posts
      .map((post) => post.publishedAt)
      .filter((publishedAt): publishedAt is number => typeof publishedAt === 'number')
      .sort((a, b) => b - a)[0] ?? null
  };
}

function getRecurrenceMs(recurrence: ScheduleRecurrence): number {
  if (recurrence === 'daily') return 24 * 60 * 60 * 1000;
  if (recurrence === 'weekly') return 7 * 24 * 60 * 60 * 1000;
  if (recurrence === 'monthly') return 30 * 24 * 60 * 60 * 1000;
  return 0;
}

function resolveLocalPublishStatus(post: Pick<StatusPost, 'text' | 'mediaNames'>, simulateFailure: boolean): { status: 'published' | 'failed'; error: string | null } {
  if (simulateFailure) return { status: 'failed', error: 'Simulated local post failure.' };
  if (/\b#fail\b/i.test(post.text) || /\bfail\b/i.test(post.text.slice(0, 32))) {
    return { status: 'failed', error: 'Mock failure by text rule.' };
  }
  if (post.mediaNames.some((name) => /fail/i.test(name))) {
    return { status: 'failed', error: 'Mock failure by media filename rule.' };
  }
  return { status: 'published', error: null };
}

async function readPosts(): Promise<StatusPost[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_POST_STATUS);
  const value = stored[STORAGE_KEY_POST_STATUS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeStatusPost(entry))
    .filter((entry): entry is StatusPost => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, POST_LIMIT);
}

async function writePosts(posts: StatusPost[]): Promise<void> {
  const bounded = posts
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, POST_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_POST_STATUS]: bounded });
}

async function readActivities(): Promise<PostStatusActivity[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_POST_STATUS_ACTIVITY);
  const value = stored[STORAGE_KEY_POST_STATUS_ACTIVITY];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeActivity(entry))
    .filter((entry): entry is PostStatusActivity => entry !== null)
    .sort((a, b) => b.at - a.at)
    .slice(0, ACTIVITY_LIMIT);
}

async function writeActivities(entries: PostStatusActivity[]): Promise<void> {
  const bounded = entries
    .sort((a, b) => b.at - a.at)
    .slice(0, ACTIVITY_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_POST_STATUS_ACTIVITY]: bounded });
}

function generatePostId(): string {
  return `status_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function generateActivityId(): string {
  return `status_activity_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function pushActivity(logs: PostStatusActivity[], postId: string, action: PostStatusActivity['action'], note: string): PostStatusActivity[] {
  return [
    {
      id: generateActivityId(),
      postId,
      action,
      note,
      at: Date.now()
    },
    ...logs
  ].slice(0, ACTIVITY_LIMIT);
}

function computeAnalytics(posts: StatusPost[]): {
  byType: Array<{ type: PostContentType; count: number }>;
  byVisibility: Array<{ visibility: PostVisibility; count: number }>;
  recentDaily: Array<{ date: string; published: number; failed: number }>;
} {
  const byType: Record<PostContentType, number> = { text: 0, media: 0 };
  const byVisibility: Record<PostVisibility, number> = { public: 0, contacts: 0, private: 0 };

  posts.forEach((post) => {
    byType[post.type] += 1;
    byVisibility[post.visibility] += 1;
  });

  const today = new Date();
  const recentDaily = Array.from({ length: 7 }).map((_, index) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - index));
    d.setHours(0, 0, 0, 0);
    const start = d.getTime();
    const end = start + 24 * 60 * 60 * 1000;

    const dayPosts = posts.filter((post) => typeof post.publishedAt === 'number' && post.publishedAt >= start && post.publishedAt < end);

    return {
      date: d.toISOString().slice(0, 10),
      published: dayPosts.filter((post) => post.status === 'published').length,
      failed: dayPosts.filter((post) => post.status === 'failed').length
    };
  });

  return {
    byType: [
      { type: 'text', count: byType.text },
      { type: 'media', count: byType.media }
    ],
    byVisibility: [
      { visibility: 'public', count: byVisibility.public },
      { visibility: 'contacts', count: byVisibility.contacts },
      { visibility: 'private', count: byVisibility.private }
    ],
    recentDaily
  };
}

async function settleDueScheduledPosts(posts: StatusPost[], activities: PostStatusActivity[]): Promise<{ posts: StatusPost[]; activities: PostStatusActivity[]; changed: boolean }> {
  const now = Date.now();
  let changed = false;
  let nextActivities = [...activities];

  const nextPosts = posts.map((post) => {
    if (post.status !== 'scheduled' || typeof post.scheduledAt !== 'number' || post.scheduledAt > now) {
      return post;
    }

    const resolved = resolveLocalPublishStatus(post, false);
    changed = true;

    if (resolved.status === 'failed') {
      nextActivities = pushActivity(nextActivities, post.id, 'failed', resolved.error ?? 'Scheduled publish failed.');

      if (post.recurrence !== 'once') {
        return {
          ...post,
          updatedAt: now,
          runCount: post.runCount + 1,
          lastError: resolved.error,
          scheduledAt: post.scheduledAt + getRecurrenceMs(post.recurrence)
        };
      }

      return {
        ...post,
        status: 'failed',
        updatedAt: now,
        publishedAt: now,
        runCount: post.runCount + 1,
        lastError: resolved.error,
        scheduledAt: null
      };
    }

    nextActivities = pushActivity(nextActivities, post.id, 'published', 'Scheduled status published.');

    if (post.recurrence !== 'once') {
      return {
        ...post,
        updatedAt: now,
        publishedAt: now,
        runCount: post.runCount + 1,
        lastError: null,
        scheduledAt: post.scheduledAt + getRecurrenceMs(post.recurrence)
      };
    }

    return {
      ...post,
      status: 'published',
      updatedAt: now,
      publishedAt: now,
      runCount: post.runCount + 1,
      lastError: null,
      scheduledAt: null
    };
  });

  return {
    posts: nextPosts,
    activities: nextActivities,
    changed
  };
}

export function createPostStatusPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'post-status',
      title: 'Post Status',
      category: 'status'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      return;
    },
    async execute(command, payload) {
      const currentPosts = await readPosts();
      const currentActivities = await readActivities();
      const settled = await settleDueScheduledPosts(currentPosts, currentActivities);
      const posts = settled.posts;
      const activities = settled.activities;

      if (settled.changed) {
        await writePosts(posts);
        await writeActivities(activities);
      }

      const buildStatusResult = () => ({
        enabled: true,
        health: 'healthy',
        limit: POST_LIMIT,
        activityLimit: ACTIVITY_LIMIT,
        posts,
        activities: activities.slice(0, 30),
        analytics: computeAnalytics(posts),
        mockGroups: ['Auckland VIP Customers', 'Wellington Product Team', 'Christchurch Community'],
        ...summarizePosts(posts)
      });

      if (command === 'GET_STATUS') {
        return buildStatusResult();
      }

      if (command === 'CREATE_STATUS_POST') {
        const parsed = parseCreatePayload(payload);

        const now = Date.now();
        const publishResult = resolveLocalPublishStatus(
          {
            text: parsed.text,
            mediaNames: parsed.mediaNames ?? []
          },
          parsed.simulateFailure === true
        );

        const post: StatusPost = {
          id: generatePostId(),
          type: parsed.type ?? 'text',
          text: parsed.text,
          mediaNames: parsed.mediaNames ?? [],
          mentions: parsed.mentions ?? [],
          visibility: parsed.visibility ?? 'contacts',
          status: publishResult.status,
          createdAt: now,
          updatedAt: now,
          publishedAt: now,
          scheduledAt: null,
          recurrence: 'once',
          runCount: 1,
          lastError: publishResult.error
        };

        const nextPosts = [post, ...posts].slice(0, POST_LIMIT);
        let nextActivities = pushActivity(activities, post.id, 'created', 'Status post created.');
        nextActivities = pushActivity(nextActivities, post.id, post.status === 'published' ? 'published' : 'failed', post.status === 'published' ? 'Status published instantly.' : (post.lastError ?? 'Publish failed.'));

        await writePosts(nextPosts);
        await writeActivities(nextActivities);

        return {
          ok: true,
          post,
          ...buildStatusResult(),
          posts: nextPosts,
          activities: nextActivities.slice(0, 30)
        };
      }

      if (command === 'CREATE_SCHEDULED_STATUS') {
        const parsed = parseCreateScheduledPayload(payload);
        const now = Date.now();

        const post: StatusPost = {
          id: generatePostId(),
          type: parsed.type ?? 'text',
          text: parsed.text,
          mediaNames: parsed.mediaNames ?? [],
          mentions: parsed.mentions ?? [],
          visibility: parsed.visibility ?? 'contacts',
          status: 'scheduled',
          createdAt: now,
          updatedAt: now,
          publishedAt: null,
          scheduledAt: parsed.scheduledAt,
          recurrence: parsed.recurrence ?? 'once',
          runCount: 0,
          lastError: null
        };

        const nextPosts = [post, ...posts].slice(0, POST_LIMIT);
        let nextActivities = pushActivity(activities, post.id, 'created', 'Status draft created.');
        nextActivities = pushActivity(nextActivities, post.id, 'scheduled', `Scheduled for ${new Date(parsed.scheduledAt).toLocaleString()}.`);

        await writePosts(nextPosts);
        await writeActivities(nextActivities);

        return {
          ok: true,
          post,
          ...buildStatusResult(),
          posts: nextPosts,
          activities: nextActivities.slice(0, 30)
        };
      }

      if (command === 'LIST_STATUS_POSTS') {
        return {
          posts,
          activities: activities.slice(0, 50),
          analytics: computeAnalytics(posts),
          ...summarizePosts(posts)
        };
      }

      if (command === 'TRIGGER_SCHEDULED_NOW') {
        const parsed = parseStatusPostIdPayload(command, payload);
        const target = posts.find((post) => post.id === parsed.id);

        if (!target) {
          throw new Error(`Status post not found: ${parsed.id}`);
        }

        if (target.status !== 'scheduled') {
          throw new Error('Only scheduled status can be triggered now.');
        }

        const now = Date.now();
        const result = resolveLocalPublishStatus(target, parsed.simulateFailure === true);

        const nextPosts = posts.map((post) => {
          if (post.id !== target.id) return post;

          if (post.recurrence !== 'once') {
            return {
              ...post,
              updatedAt: now,
              publishedAt: now,
              runCount: post.runCount + 1,
              lastError: result.error,
              scheduledAt: now + getRecurrenceMs(post.recurrence)
            };
          }

          return {
            ...post,
            status: result.status,
            updatedAt: now,
            publishedAt: now,
            runCount: post.runCount + 1,
            lastError: result.error,
            scheduledAt: null
          };
        });

        let nextActivities = pushActivity(activities, target.id, 'triggered', 'Triggered immediately by user.');
        nextActivities = pushActivity(nextActivities, target.id, result.status === 'published' ? 'published' : 'failed', result.status === 'published' ? 'Manual trigger published successfully.' : (result.error ?? 'Manual trigger failed.'));

        await writePosts(nextPosts);
        await writeActivities(nextActivities);

        return {
          ok: true,
          postId: target.id,
          ...buildStatusResult(),
          posts: nextPosts,
          activities: nextActivities.slice(0, 30)
        };
      }

      if (command === 'CANCEL_SCHEDULED_STATUS') {
        const parsed = parseStatusPostIdPayload(command, payload);
        const target = posts.find((post) => post.id === parsed.id);

        if (!target) {
          throw new Error(`Status post not found: ${parsed.id}`);
        }

        if (target.status !== 'scheduled') {
          throw new Error('Only scheduled status can be canceled.');
        }

        const now = Date.now();
        const nextPosts = posts.map((post) => (post.id === target.id
          ? {
            ...post,
            status: 'canceled' as PostLifecycleStatus,
            updatedAt: now,
            scheduledAt: null
          }
          : post));

        const nextActivities = pushActivity(activities, target.id, 'canceled', 'Scheduled status canceled.');
        await writePosts(nextPosts);
        await writeActivities(nextActivities);

        return {
          ok: true,
          canceledId: target.id,
          ...buildStatusResult(),
          posts: nextPosts,
          activities: nextActivities.slice(0, 30)
        };
      }

      if (command === 'DELETE_STATUS_POST') {
        const parsed = parseStatusPostIdPayload(command, payload);
        const postsAfterDelete = posts.filter((post) => post.id !== parsed.id);
        if (postsAfterDelete.length === posts.length) {
          throw new Error(`Status post not found: ${parsed.id}`);
        }

        const nextActivities = pushActivity(activities, parsed.id, 'deleted', 'Status post deleted.');
        await writePosts(postsAfterDelete);
        await writeActivities(nextActivities);

        return {
          ok: true,
          deletedId: parsed.id,
          ...buildStatusResult(),
          posts: postsAfterDelete,
          activities: nextActivities.slice(0, 30)
        };
      }

      if (command === 'CLEAR_ACTIVITIES') {
        await writeActivities([]);
        return {
          ok: true,
          ...buildStatusResult(),
          activities: []
        };
      }

      if (command === 'REFRESH_ANALYTICS') {
        return {
          ok: true,
          ...buildStatusResult()
        };
      }

      throw new Error(`Unsupported command for post-status: ${command}`);
    }
  };
}

export const __postStatusInternals = {
  assertNonEmptyString,
  parseCreatePayload,
  parseCreateScheduledPayload,
  parseStatusPostIdPayload,
  normalizeStatusPost,
  summarizePosts,
  resolveLocalPublishStatus
};
