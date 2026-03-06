import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_GROUPS = 'plugin:group-management-tools:groups';

export interface GroupRecord {
  groupId: string;
  name: string;
  members: string[];
  tags: string[];
  updatedAt: number;
}

interface GroupStatus {
  groups: number;
  members: number;
  lastUpdatedAt: number | null;
}

interface UpsertGroupPayload {
  group: {
    groupId?: unknown;
    name?: unknown;
    members?: unknown;
    tags?: unknown;
  };
}

interface DeleteGroupPayload {
  groupId: string;
}

interface MembersPayload {
  groupId: string;
  members: unknown;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function normalizeUniqueStrings(values: unknown, field: string): string[] {
  if (values === undefined) return [];
  if (!Array.isArray(values)) {
    throw new Error(`${field} must be an array of non-empty strings.`);
  }

  const unique = new Set<string>();
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index];
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new Error(`${field}[${index}] must be a non-empty string.`);
    }
    unique.add(value.trim());
  }

  return Array.from(unique.values());
}

function parseUpsertPayload(payload: unknown): UpsertGroupPayload {
  if (typeof payload !== 'object' || payload === null || !('group' in payload)) {
    throw new Error('UPSERT_GROUP payload must be an object with `group`.');
  }

  const group = (payload as { group: unknown }).group;
  if (typeof group !== 'object' || group === null) {
    throw new Error('UPSERT_GROUP payload `group` must be an object.');
  }

  return { group: group as UpsertGroupPayload['group'] };
}

function parseDeletePayload(payload: unknown): DeleteGroupPayload {
  if (typeof payload !== 'object' || payload === null || !('groupId' in payload)) {
    throw new Error('DELETE_GROUP payload must be an object with `groupId`.');
  }

  return {
    groupId: assertNonEmptyString('groupId', (payload as { groupId: unknown }).groupId)
  };
}

function parseMembersPayload(command: 'ADD_MEMBERS' | 'REMOVE_MEMBERS', payload: unknown): MembersPayload {
  if (typeof payload !== 'object' || payload === null || !('groupId' in payload) || !('members' in payload)) {
    throw new Error(`${command} payload must be an object with 'groupId' and 'members'.`);
  }

  return {
    groupId: assertNonEmptyString('groupId', (payload as { groupId: unknown }).groupId),
    members: (payload as { members: unknown }).members
  };
}

function normalizeGroup(candidate: unknown): GroupRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<GroupRecord>;
  if (
    typeof value.groupId !== 'string' ||
    typeof value.name !== 'string' ||
    !Array.isArray(value.members) ||
    !Array.isArray(value.tags) ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  const members = value.members.filter((member): member is string => typeof member === 'string' && member.trim().length > 0);
  const tags = value.tags.filter((tag): tag is string => typeof tag === 'string' && tag.trim().length > 0);

  return {
    groupId: value.groupId.trim(),
    name: value.name.trim(),
    members: Array.from(new Set(members.map((member) => member.trim()))),
    tags: Array.from(new Set(tags.map((tag) => tag.trim()))),
    updatedAt: value.updatedAt
  };
}

async function readGroups(): Promise<GroupRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_GROUPS);
  const value = stored[STORAGE_KEY_GROUPS];

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => normalizeGroup(item))
    .filter((item): item is GroupRecord => item !== null && item.groupId.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeGroups(groups: GroupRecord[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_GROUPS]: groups });
}

function buildStatus(groups: GroupRecord[]): GroupStatus {
  const members = groups.reduce((count, group) => count + group.members.length, 0);
  const lastUpdatedAt = groups.length === 0 ? null : Math.max(...groups.map((group) => group.updatedAt));

  return {
    groups: groups.length,
    members,
    lastUpdatedAt
  };
}

function buildGroupRecord(input: UpsertGroupPayload['group'], current: GroupRecord | null): GroupRecord {
  const now = Date.now();
  const groupId = assertNonEmptyString('group.groupId', input.groupId ?? current?.groupId);
  const name = assertNonEmptyString('group.name', input.name ?? current?.name);
  const members = normalizeUniqueStrings(input.members ?? current?.members ?? [], 'group.members');
  const tags = normalizeUniqueStrings(input.tags ?? current?.tags ?? [], 'group.tags');

  return {
    groupId,
    name,
    members,
    tags,
    updatedAt: now
  };
}

export function createGroupManagementToolsPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'group-management-tools',
      title: 'Group Management Tools',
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
        const groups = await readGroups();
        return buildStatus(groups);
      }

      if (command === 'LIST_GROUPS') {
        const groups = await readGroups();
        return {
          groups,
          ...buildStatus(groups)
        };
      }

      if (command === 'UPSERT_GROUP') {
        const parsed = parseUpsertPayload(payload);
        const groups = await readGroups();
        const targetId = assertNonEmptyString('group.groupId', parsed.group.groupId);
        const targetIndex = groups.findIndex((group) => group.groupId === targetId);
        const nextGroup = buildGroupRecord(parsed.group, targetIndex >= 0 ? groups[targetIndex] : null);

        if (targetIndex >= 0) {
          groups[targetIndex] = nextGroup;
        } else {
          groups.push(nextGroup);
        }

        const sorted = groups.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeGroups(sorted);

        return {
          ok: true,
          group: nextGroup,
          ...buildStatus(sorted)
        };
      }

      if (command === 'DELETE_GROUP') {
        const parsed = parseDeletePayload(payload);
        const groups = await readGroups();
        const nextGroups = groups.filter((group) => group.groupId !== parsed.groupId);

        if (nextGroups.length === groups.length) {
          throw new Error(`Group not found: ${parsed.groupId}`);
        }

        await writeGroups(nextGroups);
        return {
          ok: true,
          deletedId: parsed.groupId,
          ...buildStatus(nextGroups)
        };
      }

      if (command === 'ADD_MEMBERS') {
        const parsed = parseMembersPayload('ADD_MEMBERS', payload);
        const toAdd = normalizeUniqueStrings(parsed.members, 'members');
        const groups = await readGroups();
        const targetIndex = groups.findIndex((group) => group.groupId === parsed.groupId);

        if (targetIndex < 0) {
          throw new Error(`Group not found: ${parsed.groupId}`);
        }

        const current = groups[targetIndex];
        const mergedMembers = Array.from(new Set([...current.members, ...toAdd]));
        const updatedGroup: GroupRecord = {
          ...current,
          members: mergedMembers,
          updatedAt: Date.now()
        };

        groups[targetIndex] = updatedGroup;
        const sorted = groups.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeGroups(sorted);

        return {
          ok: true,
          group: updatedGroup,
          ...buildStatus(sorted)
        };
      }

      if (command === 'REMOVE_MEMBERS') {
        const parsed = parseMembersPayload('REMOVE_MEMBERS', payload);
        const toRemove = new Set(normalizeUniqueStrings(parsed.members, 'members'));
        const groups = await readGroups();
        const targetIndex = groups.findIndex((group) => group.groupId === parsed.groupId);

        if (targetIndex < 0) {
          throw new Error(`Group not found: ${parsed.groupId}`);
        }

        const current = groups[targetIndex];
        const nextMembers = current.members.filter((member) => !toRemove.has(member));
        const updatedGroup: GroupRecord = {
          ...current,
          members: nextMembers,
          updatedAt: Date.now()
        };

        groups[targetIndex] = updatedGroup;
        const sorted = groups.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeGroups(sorted);

        return {
          ok: true,
          group: updatedGroup,
          ...buildStatus(sorted)
        };
      }

      throw new Error(`Unsupported command for group-management-tools: ${command}`);
    }
  };
}

export const __groupManagementToolsInternals = {
  assertNonEmptyString,
  normalizeUniqueStrings,
  parseUpsertPayload,
  parseDeletePayload,
  parseMembersPayload,
  normalizeGroup,
  buildStatus
};
