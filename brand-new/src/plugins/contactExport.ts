import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_LAST_SUMMARY = 'plugin:contact-export:last-summary';

const CONTACT_EXPORT_FIELDS = ['name', 'phone', 'tag', 'source', 'createdAt'] as const;

type ContactExportField = (typeof CONTACT_EXPORT_FIELDS)[number];
type ContactExportType = 'selected_contacts' | 'group_participants' | 'all_contacts' | 'all_chats' | 'unsaved_contacts';
type ContactExportFormat = 'csv' | 'xlsx';

interface ContactRecord {
  id: string;
  name: string;
  phone: string;
  tag: string;
  source: string;
  createdAt: string;
  groupIds?: string[];
  isUnsaved?: boolean;
  inChatList?: boolean;
}

interface GroupRecord {
  id: string;
  name: string;
}

interface ExportContactsPayload {
  exportType?: ContactExportType;
  format?: ContactExportFormat;
  selectedContactIds?: string[];
  selectedGroupIds?: string[];
  exportOnlyCount?: boolean;
  contacts?: Array<Partial<ContactRecord>>;
}

interface ContactExportSummary {
  count: number;
  format: ContactExportFormat;
  exportType: ContactExportType;
  exportedAt: number;
}

interface ContactExportStatus {
  enabled: boolean;
  health: string;
  lastSummary: ContactExportSummary | null;
  mock: {
    contacts: ContactRecord[];
    groups: GroupRecord[];
  };
}

const MOCK_GROUPS: GroupRecord[] = [
  { id: 'g-product', name: 'Product Team' },
  { id: 'g-sales', name: 'Sales Leads' },
  { id: 'g-support', name: 'Support Escalation' }
];

const MOCK_CONTACTS: ContactRecord[] = [
  {
    id: 'c-alice',
    name: 'Alice Chen',
    phone: '+64211234567',
    tag: 'vip',
    source: 'wa-contact',
    createdAt: '2026-03-01T08:20:00.000Z',
    groupIds: ['g-product'],
    inChatList: true
  },
  {
    id: 'c-ben',
    name: 'Ben Martin',
    phone: '+64219876543',
    tag: 'lead',
    source: 'wa-contact',
    createdAt: '2026-03-02T10:15:00.000Z',
    groupIds: ['g-sales', 'g-support'],
    inChatList: true
  },
  {
    id: 'c-cleo',
    name: 'Cleo Zhang',
    phone: '+61412345678',
    tag: '',
    source: 'chat-only',
    createdAt: '2026-03-03T11:00:00.000Z',
    groupIds: ['g-sales'],
    isUnsaved: true,
    inChatList: true
  },
  {
    id: 'c-dan',
    name: 'Dan Rossi',
    phone: '+15551230000',
    tag: 'support',
    source: 'wa-contact',
    createdAt: '2026-03-04T09:30:00.000Z',
    groupIds: ['g-support'],
    inChatList: false
  }
];

function stringifyField(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

function ensureStringArray(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error(`Payload \`${field}\` must be an array.`);
  return value.map((item) => stringifyField(item)).filter(Boolean);
}

function parseExportPayload(payload: unknown): Required<ExportContactsPayload> {
  if (payload === undefined || payload === null) {
    return {
      exportType: 'all_contacts',
      format: 'csv',
      selectedContactIds: [],
      selectedGroupIds: [],
      exportOnlyCount: false,
      contacts: []
    };
  }

  if (typeof payload !== 'object') {
    throw new Error('Payload must be an object.');
  }

  const source = payload as ExportContactsPayload;
  const exportType = source.exportType ?? 'all_contacts';
  if (!['selected_contacts', 'group_participants', 'all_contacts', 'all_chats', 'unsaved_contacts'].includes(exportType)) {
    throw new Error('Unsupported exportType.');
  }

  const format = source.format ?? 'csv';
  if (format !== 'csv' && format !== 'xlsx') {
    throw new Error('Unsupported format.');
  }

  return {
    exportType,
    format,
    selectedContactIds: ensureStringArray(source.selectedContactIds, 'selectedContactIds'),
    selectedGroupIds: ensureStringArray(source.selectedGroupIds, 'selectedGroupIds'),
    exportOnlyCount: Boolean(source.exportOnlyCount),
    contacts: Array.isArray(source.contacts) ? source.contacts.map((contact) => (contact ?? {}) as Partial<ContactRecord>) : []
  };
}

function normalizeLegacyContact(contact: Partial<ContactRecord>, index: number): ContactRecord {
  const phone = stringifyField(contact.phone);
  if (phone.length === 0) {
    throw new Error(`contacts[${index}].phone is required.`);
  }

  const createdAtRaw = contact.createdAt;
  const createdAt =
    typeof createdAtRaw === 'number'
      ? new Date(createdAtRaw).toISOString()
      : stringifyField(createdAtRaw) || new Date().toISOString();

  return {
    id: stringifyField(contact.id) || `legacy-${index}`,
    name: stringifyField(contact.name),
    phone,
    tag: stringifyField(contact.tag),
    source: stringifyField(contact.source),
    createdAt,
    groupIds: [],
    isUnsaved: false,
    inChatList: true
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }

  return value;
}

function buildCsv(contacts: ContactRecord[]): string {
  const header = CONTACT_EXPORT_FIELDS.join(',');
  const rows = contacts.map((contact) => CONTACT_EXPORT_FIELDS.map((field: ContactExportField) => escapeCsvCell(contact[field])).join(','));
  return [header, ...rows].join('\n');
}

function buildCsvFromGroupCount(groupIds: string[], contacts: ContactRecord[]): string {
  const header = 'group,participants';
  const rows = groupIds.map((groupId) => {
    const group = MOCK_GROUPS.find((item) => item.id === groupId);
    const count = contacts.filter((contact) => contact.groupIds?.includes(groupId)).length;
    return [escapeCsvCell(group?.name ?? groupId), String(count)].join(',');
  });

  return [header, ...rows].join('\n');
}

function buildSummary(count: number, format: ContactExportFormat, exportType: ContactExportType): ContactExportSummary {
  return {
    count,
    format,
    exportType,
    exportedAt: Date.now()
  };
}

async function writeLastSummary(summary: ContactExportSummary): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_LAST_SUMMARY]: summary });
}

function normalizeSummary(value: unknown): ContactExportSummary | null {
  if (typeof value !== 'object' || value === null) return null;

  const candidate = value as Partial<ContactExportSummary>;
  if (
    typeof candidate.count !== 'number' ||
    (candidate.format !== 'csv' && candidate.format !== 'xlsx') ||
    typeof candidate.exportedAt !== 'number' ||
    !candidate.exportType
  ) {
    return null;
  }

  return {
    count: candidate.count,
    format: candidate.format,
    exportType: candidate.exportType,
    exportedAt: candidate.exportedAt
  };
}

async function readLastSummary(): Promise<ContactExportSummary | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LAST_SUMMARY);
  return normalizeSummary(stored[STORAGE_KEY_LAST_SUMMARY]);
}

function resolveContactsForPayload(payload: Required<ExportContactsPayload>): ContactRecord[] {
  if (payload.contacts.length > 0) {
    return payload.contacts.map((contact, index) => normalizeLegacyContact(contact, index));
  }

  return MOCK_CONTACTS;
}

function selectContactsByType(payload: Required<ExportContactsPayload>, contacts: ContactRecord[]): ContactRecord[] {
  switch (payload.exportType) {
    case 'selected_contacts': {
      if (payload.selectedContactIds.length === 0) {
        throw new Error('Please select contacts first.');
      }

      return contacts.filter((contact) => payload.selectedContactIds.includes(contact.id));
    }

    case 'group_participants': {
      if (payload.selectedGroupIds.length === 0) {
        throw new Error('Please select groups first.');
      }

      return contacts.filter((contact) => {
        const groups = contact.groupIds ?? [];
        return payload.selectedGroupIds.some((groupId) => groups.includes(groupId));
      });
    }

    case 'all_contacts':
      return contacts;

    case 'all_chats':
      return contacts.filter((contact) => contact.inChatList !== false);

    case 'unsaved_contacts':
      return contacts.filter((contact) => contact.isUnsaved);

    default:
      return contacts;
  }
}

export function createContactExportPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'contact-export',
      title: 'Contact Export',
      category: 'contacts'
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
        const status: ContactExportStatus = {
          enabled: true,
          health: 'healthy',
          lastSummary: await readLastSummary(),
          mock: {
            contacts: MOCK_CONTACTS,
            groups: MOCK_GROUPS
          }
        };

        return status;
      }

      if (command === 'PREVIEW_EXPORT' || command === 'EXPORT_CONTACTS') {
        const parsed = parseExportPayload(payload);
        const contacts = resolveContactsForPayload(parsed);
        const selectedContacts = selectContactsByType(parsed, contacts);

        const csvContent =
          parsed.exportType === 'group_participants' && parsed.exportOnlyCount
            ? buildCsvFromGroupCount(parsed.selectedGroupIds, contacts)
            : buildCsv(selectedContacts);

        const fieldMapping =
          parsed.exportType === 'group_participants' && parsed.exportOnlyCount
            ? { group: 'group', participants: 'participants' }
            : { name: 'name', phone: 'phone', tag: 'tag', source: 'source', createdAt: 'createdAt' };

        if (command === 'PREVIEW_EXPORT') {
          return {
            ok: true,
            count: selectedContacts.length,
            format: parsed.format,
            exportType: parsed.exportType,
            fieldMapping
          };
        }

        const summary = buildSummary(selectedContacts.length, parsed.format, parsed.exportType);
        await writeLastSummary(summary);

        return {
          ok: true,
          format: parsed.format,
          exportType: parsed.exportType,
          csvContent,
          summary
        };
      }

      throw new Error(`Unsupported command for contact-export: ${command}`);
    }
  };
}

export const __contactExportInternals = {
  CONTACT_EXPORT_FIELDS,
  parseExportPayload,
  escapeCsvCell,
  buildCsv,
  normalizeSummary,
  selectContactsByType
};
