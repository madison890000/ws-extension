import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_GROUP_SINGLE_LINK = 'plugin:group-single-link:links';
const STORAGE_KEY_GROUP_SINGLE_LINK_ITEMS = 'plugin:group-single-link:items';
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

type DistributionStrategy = 'least_members' | 'round_robin' | 'random';

interface SingleLinkGroupMapping {
  groupId: string;
  groupName: string;
  inviteLink: string;
  currentMembers: number;
  maxMembers: number;
  priority: number;
}

interface GroupSingleLinkItem {
  id: string;
  linkId: string;
  title: string;
  description: string;
  distributionStrategy: DistributionStrategy;
  maxMembersPerGroup: number;
  isActive: boolean;
  groups: SingleLinkGroupMapping[];
  clickCount: number;
  joinCount: number;
  createdAt: number;
  updatedAt: number;
}

interface UpsertItemPayload {
  id?: string;
  title: string;
  description?: string;
  distributionStrategy?: DistributionStrategy;
  maxMembersPerGroup?: number;
  isActive?: boolean;
  groups: SingleLinkGroupMapping[];
}

const DEFAULT_MOCK_GROUPS: SingleLinkGroupMapping[] = [
  {
    groupId: '120363111111111111@g.us',
    groupName: 'NZ Customers - Auckland',
    inviteLink: 'https://chat.whatsapp.com/AUCKLANDGROUPINVITE1111',
    currentMembers: 142,
    maxMembers: 512,
    priority: 3
  },
  {
    groupId: '120363222222222222@g.us',
    groupName: 'NZ Customers - Wellington',
    inviteLink: 'https://chat.whatsapp.com/WELLINGTONGROUPINVITE22',
    currentMembers: 186,
    maxMembers: 512,
    priority: 2
  },
  {
    groupId: '120363333333333333@g.us',
    groupName: 'Pilot Group - Christchurch',
    inviteLink: 'https://chat.whatsapp.com/CHRISTCHURCHGROUPINVITE3',
    currentMembers: 98,
    maxMembers: 512,
    priority: 1
  }
];

function assertNonEmptyGroupId(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('groupId must be a non-empty string.');
  }

  return value.trim();
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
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

function buildSingleLinkUrl(linkId: string): string {
  return `https://share.whatsup.plus/join/${encodeURIComponent(linkId)}`;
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

function normalizeGroupMapping(candidate: unknown): SingleLinkGroupMapping | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<SingleLinkGroupMapping>;

  if (
    typeof value.groupId !== 'string' ||
    typeof value.groupName !== 'string' ||
    typeof value.inviteLink !== 'string' ||
    typeof value.currentMembers !== 'number' ||
    typeof value.maxMembers !== 'number' ||
    typeof value.priority !== 'number'
  ) {
    return null;
  }

  return {
    groupId: value.groupId.trim(),
    groupName: value.groupName.trim(),
    inviteLink: value.inviteLink.trim(),
    currentMembers: value.currentMembers,
    maxMembers: value.maxMembers,
    priority: value.priority
  };
}

function normalizeItem(candidate: unknown): GroupSingleLinkItem | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<GroupSingleLinkItem>;

  if (
    typeof value.id !== 'string' ||
    typeof value.linkId !== 'string' ||
    typeof value.title !== 'string' ||
    typeof value.description !== 'string' ||
    (value.distributionStrategy !== 'least_members' && value.distributionStrategy !== 'round_robin' && value.distributionStrategy !== 'random') ||
    typeof value.maxMembersPerGroup !== 'number' ||
    typeof value.isActive !== 'boolean' ||
    !Array.isArray(value.groups) ||
    typeof value.clickCount !== 'number' ||
    typeof value.joinCount !== 'number' ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  const groups = value.groups
    .map((group) => normalizeGroupMapping(group))
    .filter((group): group is SingleLinkGroupMapping => group !== null)
    .sort((a, b) => b.priority - a.priority);

  if (!groups.length) return null;

  return {
    id: value.id.trim(),
    linkId: value.linkId.trim(),
    title: value.title.trim(),
    description: value.description.trim(),
    distributionStrategy: value.distributionStrategy,
    maxMembersPerGroup: value.maxMembersPerGroup,
    isActive: value.isActive,
    groups,
    clickCount: value.clickCount,
    joinCount: value.joinCount,
    createdAt: value.createdAt,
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

async function readItems(): Promise<GroupSingleLinkItem[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_GROUP_SINGLE_LINK_ITEMS);
  const value = stored[STORAGE_KEY_GROUP_SINGLE_LINK_ITEMS];

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => normalizeItem(item))
    .filter((item): item is GroupSingleLinkItem => item !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeItems(items: GroupSingleLinkItem[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_GROUP_SINGLE_LINK_ITEMS]: items });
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

function normalizeUpsertItemPayload(payload: unknown): UpsertItemPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('payload must be an object.');
  }

  const input = payload as {
    id?: unknown;
    title?: unknown;
    description?: unknown;
    distributionStrategy?: unknown;
    maxMembersPerGroup?: unknown;
    isActive?: unknown;
    groups?: unknown;
  };

  if (!Array.isArray(input.groups) || input.groups.length === 0) {
    throw new Error('groups must be a non-empty array.');
  }

  const groups = input.groups
    .map((item) => {
      if (typeof item !== 'object' || item === null) return null;
      const value = item as Partial<SingleLinkGroupMapping>;
      return {
        groupId: assertNonEmptyString('group.groupId', value.groupId),
        groupName: assertNonEmptyString('group.groupName', value.groupName),
        inviteLink: assertNonEmptyString('group.inviteLink', value.inviteLink),
        currentMembers: Number(value.currentMembers ?? 0),
        maxMembers: Math.max(10, Number(value.maxMembers ?? 256)),
        priority: Math.max(0, Number(value.priority ?? 0))
      } satisfies SingleLinkGroupMapping;
    })
    .filter((item): item is SingleLinkGroupMapping => item !== null)
    .sort((a, b) => b.priority - a.priority);

  if (!groups.length) {
    throw new Error('At least one valid group mapping is required.');
  }

  const strategy = input.distributionStrategy;
  if (strategy !== undefined && strategy !== 'least_members' && strategy !== 'round_robin' && strategy !== 'random') {
    throw new Error('distributionStrategy must be least_members, round_robin, or random.');
  }

  return {
    id: typeof input.id === 'string' && input.id.trim() ? input.id.trim() : undefined,
    title: assertNonEmptyString('title', input.title),
    description: typeof input.description === 'string' ? input.description.trim() : '',
    distributionStrategy: strategy as DistributionStrategy | undefined,
    maxMembersPerGroup: Number.isFinite(Number(input.maxMembersPerGroup)) ? Number(input.maxMembersPerGroup) : undefined,
    isActive: input.isActive === undefined ? undefined : Boolean(input.isActive),
    groups
  };
}

function parseItemIdPayload(command: string, payload: unknown): { id: string } {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error(`${command} payload must include id.`);
  }

  return {
    id: assertNonEmptyString('id', (payload as { id: unknown }).id)
  };
}

function parseTogglePayload(payload: unknown): { id: string; isActive: boolean } {
  if (typeof payload !== 'object' || payload === null || !('id' in payload) || !('isActive' in payload)) {
    throw new Error('TOGGLE_LINK payload must include id and isActive.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id: unknown }).id),
    isActive: Boolean((payload as { isActive: unknown }).isActive)
  };
}

function buildItemStats(items: GroupSingleLinkItem[]): { total: number; active: number; inactive: number; totalGroups: number; lastUpdatedAt: number | null } {
  const active = items.filter((item) => item.isActive).length;
  const totalGroups = items.reduce((count, item) => count + item.groups.length, 0);

  return {
    total: items.length,
    active,
    inactive: items.length - active,
    totalGroups,
    lastUpdatedAt: items.length > 0 ? items[0].updatedAt : null
  };
}

function buildMockGroups(): SingleLinkGroupMapping[] {
  return DEFAULT_MOCK_GROUPS.map((group) => ({ ...group }));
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
        const items = await readItems();

        if (!parsed) {
          return {
            ...buildStatus(records),
            links: items,
            stats: buildItemStats(items),
            mockGroups: buildMockGroups()
          };
        }

        const record = records.find((item) => item.groupId === parsed.groupId) ?? null;
        return {
          groupId: parsed.groupId,
          hasLink: record !== null,
          updatedAt: record?.updatedAt ?? null
        };
      }

      if (command === 'LIST_LINKS') {
        const items = await readItems();
        return {
          links: items,
          stats: buildItemStats(items)
        };
      }

      if (command === 'CREATE_LINK' || command === 'UPDATE_LINK') {
        const parsed = normalizeUpsertItemPayload(payload);
        const items = await readItems();
        const now = Date.now();
        const defaultRecordId = `gsl-${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        const id = parsed.id ?? defaultRecordId;

        const current = items.find((item) => item.id === id) ?? null;
        if (command === 'UPDATE_LINK' && !current) {
          throw new Error(`Link not found: ${id}`);
        }

        const next: GroupSingleLinkItem = {
          id,
          linkId: current?.linkId ?? `${id.slice(0, 12)}${Math.random().toString(36).slice(2, 6)}`,
          title: parsed.title,
          description: parsed.description ?? current?.description ?? '',
          distributionStrategy: parsed.distributionStrategy ?? current?.distributionStrategy ?? 'least_members',
          maxMembersPerGroup: parsed.maxMembersPerGroup ?? current?.maxMembersPerGroup ?? 256,
          isActive: parsed.isActive ?? current?.isActive ?? true,
          groups: parsed.groups,
          clickCount: current?.clickCount ?? 0,
          joinCount: current?.joinCount ?? 0,
          createdAt: current?.createdAt ?? now,
          updatedAt: now
        };

        const filtered = items.filter((item) => item.id !== id);
        const sorted = [next, ...filtered].sort((a, b) => b.updatedAt - a.updatedAt);
        await writeItems(sorted);

        return {
          ok: true,
          link: {
            ...next,
            shareUrl: buildSingleLinkUrl(next.linkId)
          },
          links: sorted,
          stats: buildItemStats(sorted)
        };
      }

      if (command === 'GET_LINK_DETAILS') {
        const parsed = parseItemIdPayload(command, payload);
        const items = await readItems();
        const link = items.find((item) => item.id === parsed.id) ?? null;

        if (!link) {
          throw new Error(`Link not found: ${parsed.id}`);
        }

        return {
          link: {
            ...link,
            shareUrl: buildSingleLinkUrl(link.linkId)
          }
        };
      }

      if (command === 'DELETE_LINK') {
        const parsed = parseItemIdPayload(command, payload);
        const items = await readItems();
        const next = items.filter((item) => item.id !== parsed.id);

        if (next.length === items.length) {
          throw new Error(`Link not found: ${parsed.id}`);
        }

        await writeItems(next);
        return {
          ok: true,
          deletedId: parsed.id,
          links: next,
          stats: buildItemStats(next)
        };
      }

      if (command === 'TOGGLE_LINK') {
        const parsed = parseTogglePayload(payload);
        const items = await readItems();
        const index = items.findIndex((item) => item.id === parsed.id);

        if (index < 0) {
          throw new Error(`Link not found: ${parsed.id}`);
        }

        const current = items[index];
        const next = {
          ...current,
          isActive: parsed.isActive,
          updatedAt: Date.now()
        };

        items[index] = next;
        const sorted = items.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeItems(sorted);

        return {
          ok: true,
          link: {
            ...next,
            shareUrl: buildSingleLinkUrl(next.linkId)
          },
          links: sorted,
          stats: buildItemStats(sorted)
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
