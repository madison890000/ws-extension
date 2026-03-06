import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_GROUP_SINGLE_LINK = 'plugin:group-single-link:links';
const TOKEN_BYTE_LENGTH = 24;

export interface GroupSingleLinkRecord {
  groupId: string;
  token: string;
  url: string;
  updatedAt: number;
}

interface GroupSingleLinkStatus {
  hasLink: boolean;
  updatedAt: number | null;
  total: number;
}

interface GroupIdPayload {
  groupId: string;
}

function assertNonEmptyGroupId(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('groupId must be a non-empty string.');
  }

  return value.trim();
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function generateSecureToken(): string {
  const bytes = new Uint8Array(TOKEN_BYTE_LENGTH);
  crypto.getRandomValues(bytes);
  const token = base64UrlEncode(bytes);

  if (token.length < 16) {
    throw new Error('Failed to generate a secure token of minimum length 16.');
  }

  return token;
}

function buildShareUrl(groupId: string, token: string): string {
  return `https://share.whatsup.plus/group/${encodeURIComponent(groupId)}?token=${encodeURIComponent(token)}`;
}

function normalizeRecord(candidate: unknown): GroupSingleLinkRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<GroupSingleLinkRecord>;
  if (
    typeof value.groupId !== 'string' ||
    typeof value.token !== 'string' ||
    typeof value.url !== 'string' ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  const groupId = value.groupId.trim();
  const token = value.token.trim();
  const url = value.url.trim();

  if (groupId.length === 0 || token.length < 16 || url.length === 0) {
    return null;
  }

  return {
    groupId,
    token,
    url,
    updatedAt: value.updatedAt
  };
}

async function readRecords(): Promise<GroupSingleLinkRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_GROUP_SINGLE_LINK);
  const value = stored[STORAGE_KEY_GROUP_SINGLE_LINK];

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => normalizeRecord(item))
    .filter((item): item is GroupSingleLinkRecord => item !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeRecords(records: GroupSingleLinkRecord[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_GROUP_SINGLE_LINK]: records });
}

function parseGroupIdPayload(command: string, payload: unknown): GroupIdPayload {
  if (typeof payload !== 'object' || payload === null || !('groupId' in payload)) {
    throw new Error(`${command} payload must be an object with 'groupId'.`);
  }

  return {
    groupId: assertNonEmptyGroupId((payload as { groupId: unknown }).groupId)
  };
}

function parseOptionalGroupIdPayload(payload: unknown): GroupIdPayload | null {
  if (payload === undefined) return null;
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('GET_STATUS payload must be an object with optional groupId.');
  }

  if (!('groupId' in payload)) {
    return null;
  }

  return {
    groupId: assertNonEmptyGroupId((payload as { groupId: unknown }).groupId)
  };
}

function buildStatus(records: GroupSingleLinkRecord[]): GroupSingleLinkStatus {
  return {
    hasLink: records.length > 0,
    updatedAt: records.length > 0 ? records[0].updatedAt : null,
    total: records.length
  };
}

export function createGroupSingleLinkPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'group-single-link',
      title: 'Group Single Link',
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
        const records = await readRecords();
        const parsed = parseOptionalGroupIdPayload(payload);

        if (!parsed) {
          return buildStatus(records);
        }

        const record = records.find((item) => item.groupId === parsed.groupId) ?? null;
        return {
          groupId: parsed.groupId,
          hasLink: record !== null,
          updatedAt: record?.updatedAt ?? null
        };
      }

      if (command === 'GENERATE_LINK') {
        const parsed = parseGroupIdPayload(command, payload);
        const records = await readRecords();
        const index = records.findIndex((item) => item.groupId === parsed.groupId);
        const token = generateSecureToken();
        const nextRecord: GroupSingleLinkRecord = {
          groupId: parsed.groupId,
          token,
          url: buildShareUrl(parsed.groupId, token),
          updatedAt: Date.now()
        };

        if (index >= 0) {
          records[index] = nextRecord;
        } else {
          records.push(nextRecord);
        }

        const sorted = records.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeRecords(sorted);

        return {
          ok: true,
          ...nextRecord,
          ...buildStatus(sorted)
        };
      }

      if (command === 'GET_LINK') {
        const parsed = parseGroupIdPayload(command, payload);
        const records = await readRecords();
        const record = records.find((item) => item.groupId === parsed.groupId) ?? null;

        return {
          groupId: parsed.groupId,
          hasLink: record !== null,
          link: record
        };
      }

      if (command === 'REVOKE_LINK') {
        const parsed = parseGroupIdPayload(command, payload);
        const records = await readRecords();
        const nextRecords = records.filter((item) => item.groupId !== parsed.groupId);
        const removed = records.length !== nextRecords.length;

        if (removed) {
          await writeRecords(nextRecords);
        }

        return {
          ok: true,
          groupId: parsed.groupId,
          revoked: removed,
          ...buildStatus(nextRecords)
        };
      }

      throw new Error(`Unsupported command for group-single-link: ${command}`);
    }
  };
}

export const __groupSingleLinkInternals = {
  assertNonEmptyGroupId,
  generateSecureToken,
  buildShareUrl,
  normalizeRecord,
  parseGroupIdPayload,
  parseOptionalGroupIdPayload,
  buildStatus
};
