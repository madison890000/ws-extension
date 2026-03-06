import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_POST_STATUS = 'plugin:post-status:posts';
const POST_LIMIT = 100;

export type PostVisibility = 'public' | 'contacts' | 'private';
export type PostPublishStatus = 'queued' | 'published' | 'failed';

export interface StatusPost {
  id: string;
  text: string;
  visibility: PostVisibility;
  status: PostPublishStatus;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
}

interface CreateStatusPostPayload {
  text: string;
  visibility?: PostVisibility;
  simulateFailure?: boolean;
}

interface StatusPostIdPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseCreatePayload(payload: unknown): CreateStatusPostPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_STATUS_POST payload must be an object.');
  }

  const record = payload as {
    text?: unknown;
    visibility?: unknown;
    simulateFailure?: unknown;
  };

  const text = assertNonEmptyString('text', record.text);

  let visibility: PostVisibility = 'contacts';
  if (record.visibility !== undefined) {
    if (record.visibility !== 'public' && record.visibility !== 'contacts' && record.visibility !== 'private') {
      throw new Error('visibility must be one of: public, contacts, private.');
    }
    visibility = record.visibility;
  }

  if (record.simulateFailure !== undefined && typeof record.simulateFailure !== 'boolean') {
    throw new Error('simulateFailure must be a boolean when provided.');
  }

  return {
    text,
    visibility,
    simulateFailure: record.simulateFailure === true
  };
}

function parseStatusPostIdPayload(command: string, payload: unknown): StatusPostIdPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error(`${command} payload must be an object with id.`);
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeStatusPost(candidate: unknown): StatusPost | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<StatusPost>;
  const validVisibility = value.visibility === 'public' || value.visibility === 'contacts' || value.visibility === 'private';
  const validStatus = value.status === 'queued' || value.status === 'published' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.text !== 'string' ||
    !validVisibility ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    !(typeof value.publishedAt === 'number' || value.publishedAt === null)
  ) {
    return null;
  }

  return {
    id: value.id,
    text: value.text,
    visibility: value.visibility,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    publishedAt: value.publishedAt
  };
}

function summarizePosts(posts: StatusPost[]): { total: number; published: number; failed: number; lastPublishedAt: number | null } {
  return {
    total: posts.length,
    published: posts.filter((post) => post.status === 'published').length,
    failed: posts.filter((post) => post.status === 'failed').length,
    lastPublishedAt: posts
      .map((post) => post.publishedAt)
      .filter((publishedAt): publishedAt is number => typeof publishedAt === 'number')
      .sort((a, b) => b - a)[0] ?? null
  };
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

function generatePostId(): string {
  return `status_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function resolveLocalPublishStatus(text: string, simulateFailure: boolean | undefined): PostPublishStatus {
  if (simulateFailure) return 'failed';
  if (/\b#fail\b/i.test(text) || /\bfail\b/i.test(text.slice(0, 32))) return 'failed';
  return 'published';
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
      if (command === 'GET_STATUS') {
        const posts = await readPosts();
        return {
          enabled: true,
          health: 'healthy',
          limit: POST_LIMIT,
          ...summarizePosts(posts)
        };
      }

      if (command === 'CREATE_STATUS_POST') {
        const parsed = parseCreatePayload(payload);
        const posts = await readPosts();

        const now = Date.now();
        const status = resolveLocalPublishStatus(parsed.text, parsed.simulateFailure);
        const post: StatusPost = {
          id: generatePostId(),
          text: parsed.text,
          visibility: parsed.visibility ?? 'contacts',
          status,
          createdAt: now,
          updatedAt: now,
          publishedAt: status === 'published' ? now : null
        };

        const nextPosts = [post, ...posts].slice(0, POST_LIMIT);
        await writePosts(nextPosts);

        return {
          ok: true,
          post,
          ...summarizePosts(nextPosts)
        };
      }

      if (command === 'LIST_STATUS_POSTS') {
        const posts = await readPosts();
        return {
          posts,
          ...summarizePosts(posts)
        };
      }

      if (command === 'DELETE_STATUS_POST') {
        const parsed = parseStatusPostIdPayload(command, payload);
        const posts = await readPosts();

        const nextPosts = posts.filter((post) => post.id !== parsed.id);
        if (nextPosts.length === posts.length) {
          throw new Error(`Status post not found: ${parsed.id}`);
        }

        await writePosts(nextPosts);

        return {
          ok: true,
          deletedId: parsed.id,
          ...summarizePosts(nextPosts)
        };
      }

      throw new Error(`Unsupported command for post-status: ${command}`);
    }
  };
}

export const __postStatusInternals = {
  assertNonEmptyString,
  parseCreatePayload,
  parseStatusPostIdPayload,
  normalizeStatusPost,
  summarizePosts,
  resolveLocalPublishStatus
};
