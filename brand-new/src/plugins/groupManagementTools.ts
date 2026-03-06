import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_GROUPS = 'plugin:group-management-tools:groups';
const STORAGE_KEY_LINK_TOOLS = 'plugin:group-management-tools:link-tools';
const STORAGE_KEY_BATCH_LOGS = 'plugin:group-management-tools:batch-logs';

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

interface GroupLinkToolRecord {
  id: string;
  name: string;
  groupIds: string[];
  links: string[];
  alwaysSameGroup: boolean;
  deleteWhenFull: boolean;
  maxParticipants: number;
  updatedAt: number;
}

interface BatchOperationLog {
  id: string;
  mode: 'add' | 'remove';
  selectedGroupIds: string[];
  members: string[];
  successGroups: string[];
  failedGroups: string[];
  processed: number;
  total: number;
  startedAt: number;
  finishedAt: number;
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

function normalizeLinkTool(candidate: unknown): GroupLinkToolRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<GroupLinkToolRecord>;
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !Array.isArray(value.groupIds) ||
    !Array.isArray(value.links) ||
    typeof value.alwaysSameGroup !== 'boolean' ||
    typeof value.deleteWhenFull !== 'boolean' ||
    typeof value.maxParticipants !== 'number' ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id.trim(),
    name: value.name.trim(),
    groupIds: Array.from(new Set(value.groupIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0).map((id) => id.trim()))),
    links: Array.from(new Set(value.links.filter((link): link is string => typeof link === 'string' && link.trim().length > 0).map((link) => link.trim()))),
    alwaysSameGroup: value.alwaysSameGroup,
    deleteWhenFull: value.deleteWhenFull,
    maxParticipants: value.maxParticipants,
    updatedAt: value.updatedAt
  };
}

function normalizeBatchLog(candidate: unknown): BatchOperationLog | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<BatchOperationLog>;
  if (
    typeof value.id !== 'string' ||
    (value.mode !== 'add' && value.mode !== 'remove') ||
    !Array.isArray(value.selectedGroupIds) ||
    !Array.isArray(value.members) ||
    !Array.isArray(value.successGroups) ||
    !Array.isArray(value.failedGroups) ||
    typeof value.processed !== 'number' ||
    typeof value.total !== 'number' ||
    typeof value.startedAt !== 'number' ||
    typeof value.finishedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id,
    mode: value.mode,
    selectedGroupIds: value.selectedGroupIds.filter((x): x is string => typeof x === 'string'),
    members: value.members.filter((x): x is string => typeof x === 'string'),
    successGroups: value.successGroups.filter((x): x is string => typeof x === 'string'),
    failedGroups: value.failedGroups.filter((x): x is string => typeof x === 'string'),
    processed: value.processed,
    total: value.total,
    startedAt: value.startedAt,
    finishedAt: value.finishedAt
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

async function readLinkTools(): Promise<GroupLinkToolRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LINK_TOOLS);
  const value = stored[STORAGE_KEY_LINK_TOOLS];
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => normalizeLinkTool(item))
    .filter((item): item is GroupLinkToolRecord => item !== null && item.id.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeLinkTools(records: GroupLinkToolRecord[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_LINK_TOOLS]: records });
}

async function readBatchLogs(): Promise<BatchOperationLog[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_BATCH_LOGS);
  const value = stored[STORAGE_KEY_BATCH_LOGS];
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => normalizeBatchLog(item))
    .filter((item): item is BatchOperationLog => item !== null)
    .sort((a, b) => b.startedAt - a.startedAt)
    .slice(0, 12);
}

async function writeBatchLogs(logs: BatchOperationLog[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_BATCH_LOGS]: logs.slice(0, 12) });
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

function toInviteCode(groupId: string): string {
  const clean = groupId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const code = `${clean}WHATSUPPLUSMOCK0000`.slice(0, 22);
  return code.padEnd(22, 'X');
}

function captureLinksFromGroupIds(groupIds: string[]): string[] {
  return groupIds.map((groupId) => `https://chat.whatsapp.com/${toInviteCode(groupId)}`);
}

function getDefaultMockGroups(): GroupRecord[] {
  return [
    {
      groupId: '120363111111111111@g.us',
      name: 'NZ Customers - Auckland',
      members: ['+64210000001', '+64210000002'],
      tags: ['sales'],
      updatedAt: Date.now() - 90_000
    },
    {
      groupId: '120363222222222222@g.us',
      name: 'NZ Customers - Wellington',
      members: ['+64210000003'],
      tags: ['support'],
      updatedAt: Date.now() - 60_000
    },
    {
      groupId: '120363333333333333@g.us',
      name: 'Pilot Group - Christchurch',
      members: ['+64210000004', '+64210000005', '+64210000006'],
      tags: ['pilot'],
      updatedAt: Date.now() - 30_000
    }
  ];
}

async function ensureMockGroupsIfEmpty(): Promise<GroupRecord[]> {
  const groups = await readGroups();
  if (groups.length > 0) return groups;
  const seeded = getDefaultMockGroups().sort((a, b) => b.updatedAt - a.updatedAt);
  await writeGroups(seeded);
  return seeded;
}

function parseUpsertLinkToolPayload(payload: unknown): {
  id?: string;
  name: string;
  groupIds: string[];
  links: string[];
  alwaysSameGroup: boolean;
  deleteWhenFull: boolean;
  maxParticipants: number;
} {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('UPSERT_LINK_TOOL payload must be an object.');
  }

  const input = payload as {
    id?: unknown;
    name?: unknown;
    groupIds?: unknown;
    links?: unknown;
    alwaysSameGroup?: unknown;
    deleteWhenFull?: unknown;
    maxParticipants?: unknown;
  };

  const name = assertNonEmptyString('name', input.name);
  const groupIds = normalizeUniqueStrings(input.groupIds ?? [], 'groupIds');
  const links = normalizeUniqueStrings(input.links ?? [], 'links');
  const maxParticipantsNumber = Number(input.maxParticipants ?? 1024);

  if (!Number.isFinite(maxParticipantsNumber) || maxParticipantsNumber < 100 || maxParticipantsNumber > 4096) {
    throw new Error('maxParticipants must be a finite number between 100 and 4096.');
  }

  return {
    id: typeof input.id === 'string' && input.id.trim().length > 0 ? input.id.trim() : undefined,
    name,
    groupIds,
    links,
    alwaysSameGroup: Boolean(input.alwaysSameGroup),
    deleteWhenFull: Boolean(input.deleteWhenFull),
    maxParticipants: Math.round(maxParticipantsNumber)
  };
}

function parseCapturePayload(payload: unknown): { groupIds: string[] } {
  if (typeof payload !== 'object' || payload === null || !('groupIds' in payload)) {
    throw new Error('CAPTURE_GROUP_LINKS payload must contain `groupIds`.');
  }

  return {
    groupIds: normalizeUniqueStrings((payload as { groupIds: unknown }).groupIds, 'groupIds')
  };
}

function parseBatchPayload(payload: unknown): { mode: 'add' | 'remove'; groupIds: string[]; members: string[] } {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('RUN_MEMBER_BATCH payload must be an object.');
  }

  const input = payload as { mode?: unknown; groupIds?: unknown; members?: unknown };
  if (input.mode !== 'add' && input.mode !== 'remove') {
    throw new Error('mode must be add or remove.');
  }

  const groupIds = normalizeUniqueStrings(input.groupIds ?? [], 'groupIds');
  const members = normalizeUniqueStrings(input.members ?? [], 'members');

  if (groupIds.length === 0) {
    throw new Error('At least one group must be selected.');
  }

  if (members.length === 0) {
    throw new Error('At least one member is required.');
  }

  return { mode: input.mode, groupIds, members };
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
      await ensureMockGroupsIfEmpty();
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const groups = await ensureMockGroupsIfEmpty();
        const linkTools = await readLinkTools();
        const batchLogs = await readBatchLogs();
        return {
          ...buildStatus(groups),
          groupsList: groups,
          linkTools,
          batchLogs,
          mock: {
            adminGroups: groups.map((group) => ({ id: group.groupId, name: group.name, members: group.members.length })),
            sampleMembers: ['+64210012345', '+64210023456', '+64210034567', '+64210045678']
          }
        };
      }

      if (command === 'LIST_GROUPS') {
        const groups = await ensureMockGroupsIfEmpty();
        return {
          groups,
          ...buildStatus(groups)
        };
      }

      if (command === 'UPSERT_GROUP') {
        const parsed = parseUpsertPayload(payload);
        const groups = await ensureMockGroupsIfEmpty();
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
        const groups = await ensureMockGroupsIfEmpty();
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
        const groups = await ensureMockGroupsIfEmpty();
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
        const groups = await ensureMockGroupsIfEmpty();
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

      if (command === 'CAPTURE_GROUP_LINKS') {
        const parsed = parseCapturePayload(payload);
        return {
          links: captureLinksFromGroupIds(parsed.groupIds),
          total: parsed.groupIds.length
        };
      }

      if (command === 'UPSERT_LINK_TOOL') {
        const parsed = parseUpsertLinkToolPayload(payload);
        const records = await readLinkTools();
        const id = parsed.id ?? `gl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        const nextRecord: GroupLinkToolRecord = {
          id,
          name: parsed.name,
          groupIds: parsed.groupIds,
          links: parsed.links,
          alwaysSameGroup: parsed.alwaysSameGroup,
          deleteWhenFull: parsed.deleteWhenFull,
          maxParticipants: parsed.maxParticipants,
          updatedAt: Date.now()
        };

        const index = records.findIndex((item) => item.id === id);
        if (index >= 0) {
          records[index] = nextRecord;
        } else {
          records.push(nextRecord);
        }

        const sorted = records.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeLinkTools(sorted);

        return {
          ok: true,
          record: nextRecord,
          linkTools: sorted
        };
      }

      if (command === 'DELETE_LINK_TOOL') {
        const parsed = parseDeletePayload(payload);
        const records = await readLinkTools();
        const next = records.filter((item) => item.id !== parsed.groupId);
        if (next.length === records.length) {
          throw new Error(`Link tool record not found: ${parsed.groupId}`);
        }
        await writeLinkTools(next);
        return {
          ok: true,
          deletedId: parsed.groupId,
          linkTools: next
        };
      }

      if (command === 'RUN_MEMBER_BATCH') {
        const parsed = parseBatchPayload(payload);
        const groups = await ensureMockGroupsIfEmpty();
        const nextGroups = [...groups];

        const successGroups: string[] = [];
        const failedGroups: string[] = [];

        for (const groupId of parsed.groupIds) {
          const index = nextGroups.findIndex((group) => group.groupId === groupId);
          if (index < 0) {
            failedGroups.push(groupId);
            continue;
          }

          const current = nextGroups[index];
          const members = parsed.mode === 'add'
            ? Array.from(new Set([...current.members, ...parsed.members]))
            : current.members.filter((member) => !parsed.members.includes(member));

          nextGroups[index] = {
            ...current,
            members,
            updatedAt: Date.now()
          };
          successGroups.push(groupId);
        }

        const sorted = nextGroups.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeGroups(sorted);

        const log: BatchOperationLog = {
          id: `batch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          mode: parsed.mode,
          selectedGroupIds: parsed.groupIds,
          members: parsed.members,
          successGroups,
          failedGroups,
          processed: parsed.groupIds.length,
          total: parsed.groupIds.length,
          startedAt: Date.now() - 300,
          finishedAt: Date.now()
        };

        const history = await readBatchLogs();
        await writeBatchLogs([log, ...history]);

        return {
          ok: true,
          log,
          groupsList: sorted,
          batchLogs: [log, ...history].slice(0, 12),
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
