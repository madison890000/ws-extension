import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_LAST_SUMMARY = 'plugin:contact-export:last-summary';

const CONTACT_EXPORT_FIELDS = ['name', 'phone', 'tag', 'source', 'createdAt'] as const;

type ContactExportField = (typeof CONTACT_EXPORT_FIELDS)[number];

interface ContactInput {
  name?: unknown;
  phone?: unknown;
  tag?: unknown;
  source?: unknown;
  createdAt?: unknown;
}

interface ContactRecord {
  name: string;
  phone: string;
  tag: string;
  source: string;
  createdAt: string;
}

interface ExportContactsPayload {
  contacts: ContactInput[];
}

interface ContactExportSummary {
  count: number;
  format: 'csv';
  exportedAt: number;
}

interface ContactExportStatus {
  enabled: boolean;
  health: string;
  lastSummary: ContactExportSummary | null;
}

function stringifyField(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return '';
}

function parseExportPayload(payload: unknown): ExportContactsPayload {
  if (typeof payload !== 'object' || payload === null || !('contacts' in payload)) {
    throw new Error('Payload must be an object with `contacts` array.');
  }

  const contacts = (payload as { contacts: unknown }).contacts;
  if (!Array.isArray(contacts)) {
    throw new Error('Payload `contacts` must be an array.');
  }

  return {
    contacts: contacts.map((contact) => (typeof contact === 'object' && contact !== null ? (contact as ContactInput) : {}))
  };
}

function normalizeContact(contact: ContactInput, index: number): ContactRecord {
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
    name: stringifyField(contact.name),
    phone,
    tag: stringifyField(contact.tag),
    source: stringifyField(contact.source),
    createdAt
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

function buildSummary(count: number): ContactExportSummary {
  return {
    count,
    format: 'csv',
    exportedAt: Date.now()
  };
}

async function writeLastSummary(summary: ContactExportSummary): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_LAST_SUMMARY]: summary });
}

function normalizeSummary(value: unknown): ContactExportSummary | null {
  if (typeof value !== 'object' || value === null) return null;

  const candidate = value as Partial<ContactExportSummary>;
  if (typeof candidate.count !== 'number' || candidate.format !== 'csv' || typeof candidate.exportedAt !== 'number') {
    return null;
  }

  return {
    count: candidate.count,
    format: 'csv',
    exportedAt: candidate.exportedAt
  };
}

async function readLastSummary(): Promise<ContactExportSummary | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LAST_SUMMARY);
  return normalizeSummary(stored[STORAGE_KEY_LAST_SUMMARY]);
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
          lastSummary: await readLastSummary()
        };

        return status;
      }

      if (command === 'PREVIEW_EXPORT') {
        const parsed = parseExportPayload(payload);
        const contacts = parsed.contacts.map((contact, index) => normalizeContact(contact, index));

        return {
          ok: true,
          count: contacts.length,
          format: 'csv',
          fieldMapping: {
            name: 'name',
            phone: 'phone',
            tag: 'tag',
            source: 'source',
            createdAt: 'createdAt'
          }
        };
      }

      if (command === 'EXPORT_CONTACTS') {
        const parsed = parseExportPayload(payload);
        const contacts = parsed.contacts.map((contact, index) => normalizeContact(contact, index));
        const csvContent = buildCsv(contacts);
        const summary = buildSummary(contacts.length);
        await writeLastSummary(summary);

        return {
          ok: true,
          format: 'csv',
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
  normalizeContact,
  escapeCsvCell,
  buildCsv,
  normalizeSummary
};
