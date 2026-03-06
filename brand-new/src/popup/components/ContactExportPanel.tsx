import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type ContactExportType = 'selected_contacts' | 'group_participants' | 'all_contacts' | 'all_chats' | 'unsaved_contacts';
type ContactExportFormat = 'csv' | 'xlsx';

interface ContactRecord {
  id: string;
  name: string;
  phone: string;
  tag: string;
  source: string;
  createdAt: string;
}

interface GroupRecord {
  id: string;
  name: string;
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

interface ContactExportPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

const exportTypeLabel: Record<ContactExportType, string> = {
  selected_contacts: 'Selected contacts',
  group_participants: 'Group participants',
  all_contacts: 'All contacts',
  all_chats: 'All chats',
  unsaved_contacts: 'All unsaved contacts'
};

function createDefaultSelection(type: ContactExportType, status: ContactExportStatus | null): string[] {
  if (!status) return [];
  if (type === 'selected_contacts') {
    return status.mock.contacts.slice(0, 2).map((contact) => contact.id);
  }

  if (type === 'group_participants') {
    return status.mock.groups.slice(0, 1).map((group) => group.id);
  }

  return [];
}

export function ContactExportPanel({ send }: ContactExportPanelProps): JSX.Element {
  const [status, setStatus] = useState<ContactExportStatus | null>(null);
  const [exportType, setExportType] = useState<ContactExportType>('all_contacts');
  const [format, setFormat] = useState<ContactExportFormat>('xlsx');
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [exportOnlyCount, setExportOnlyCount] = useState(false);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [lastFileName, setLastFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const selectedContactNames = useMemo(() => {
    if (!status) return [];
    return status.mock.contacts.filter((contact) => selectedContactIds.includes(contact.id)).map((contact) => contact.name);
  }, [status, selectedContactIds]);

  const selectedGroupNames = useMemo(() => {
    if (!status) return [];
    return status.mock.groups.filter((group) => selectedGroupIds.includes(group.id)).map((group) => group.name);
  }, [status, selectedGroupIds]);

  const refresh = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'contact-export',
      command: 'GET_STATUS'
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      setStatus(response.result as ContactExportStatus);
      setError(null);
      return;
    }

    if (!response.ok) {
      setError(response.message);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    const defaults = createDefaultSelection(exportType, status);
    if (exportType === 'selected_contacts') {
      setSelectedContactIds(defaults);
      setSelectedGroupIds([]);
      setExportOnlyCount(false);
      return;
    }

    if (exportType === 'group_participants') {
      setSelectedGroupIds(defaults);
      setSelectedContactIds([]);
      return;
    }

    setSelectedContactIds([]);
    setSelectedGroupIds([]);
    setExportOnlyCount(false);
  }, [exportType, status]);

  const run = async (command: 'PREVIEW_EXPORT' | 'EXPORT_CONTACTS'): Promise<void> => {
    setIsBusy(true);
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'contact-export',
        command,
        payload: {
          exportType,
          format,
          selectedContactIds,
          selectedGroupIds,
          exportOnlyCount
        }
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      if (response.type === 'PLUGIN_RESULT') {
        const result = response.result as {
          count?: number;
          csvContent?: string;
          summary?: ContactExportSummary;
        };

        if (command === 'PREVIEW_EXPORT') {
          setPreviewCount(result.count ?? 0);
          setError(null);
          return;
        }

        const csvContent = result.csvContent ?? '';
        const extension = format === 'xlsx' ? 'xlsx' : 'csv';
        const filename = `contact-export-${exportType}-${Date.now()}.${extension}`;
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
        setLastFileName(filename);
        setPreviewCount(result.summary?.count ?? result.count ?? 0);
        setError(null);

        await refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const toggleId = (list: string[], id: string): string[] => {
    return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
  };

  return (
    <FeaturePanel
      title="Contact Export"
      subtitle="Legacy-aligned flow: export type -> optional selectors -> format -> preview/export"
      testId="ws-contact-export-panel"
    >
      <div style={{ display: 'grid', gap: 6, fontSize: 12 }}>
        {Object.entries(exportTypeLabel).map(([value, label]) => (
          <label key={value}>
            <input
              type="radio"
              name="contact-export-type"
              checked={exportType === value}
              onChange={() => setExportType(value as ContactExportType)}
              style={{ marginRight: 6 }}
            />
            {label}
          </label>
        ))}
      </div>

      {exportType === 'selected_contacts' ? (
        <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 110, overflow: 'auto' }}>
          {(status?.mock.contacts ?? []).map((contact) => (
            <label key={contact.id} style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
              <input
                type="checkbox"
                checked={selectedContactIds.includes(contact.id)}
                onChange={() => setSelectedContactIds((prev) => toggleId(prev, contact.id))}
                style={{ marginRight: 6 }}
              />
              {contact.name} ({contact.phone})
            </label>
          ))}
        </div>
      ) : null}

      {exportType === 'group_participants' ? (
        <div style={{ marginTop: 8 }}>
          <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 110, overflow: 'auto' }}>
            {(status?.mock.groups ?? []).map((group) => (
              <label key={group.id} style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={selectedGroupIds.includes(group.id)}
                  onChange={() => setSelectedGroupIds((prev) => toggleId(prev, group.id))}
                  style={{ marginRight: 6 }}
                />
                {group.name}
              </label>
            ))}
          </div>
          <label style={{ display: 'block', fontSize: 11, marginTop: 6 }}>
            <input
              type="checkbox"
              checked={exportOnlyCount}
              onChange={(event) => setExportOnlyCount(event.target.checked)}
              style={{ marginRight: 6 }}
            />
            Export only participant count
          </label>
        </div>
      ) : null}

      <div style={{ marginTop: 10, fontSize: 12, fontWeight: 600 }}>Export as</div>
      <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
        <label style={{ fontSize: 12 }}>
          <input type="radio" checked={format === 'xlsx'} onChange={() => setFormat('xlsx')} style={{ marginRight: 6 }} />
          XLSX Excel
        </label>
        <label style={{ fontSize: 12 }}>
          <input type="radio" checked={format === 'csv'} onChange={() => setFormat('csv')} style={{ marginRight: 6 }} />
          CSV
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button disabled={isBusy} onClick={() => { void run('PREVIEW_EXPORT'); }}>Preview export</button>
        <button disabled={isBusy} onClick={() => { void run('EXPORT_CONTACTS'); }}>Export contacts</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
      </div>

      <div style={{ marginTop: 8, fontSize: 11, lineHeight: 1.6 }}>
        Preview count: {previewCount ?? 'n/a'}
        <br />
        Selected contacts: {selectedContactNames.length ? selectedContactNames.join(', ') : 'n/a'}
        <br />
        Selected groups: {selectedGroupNames.length ? selectedGroupNames.join(', ') : 'n/a'}
        <br />
        Last summary: {status?.lastSummary ? `${status.lastSummary.count} (${status.lastSummary.format})` : 'n/a'}
        <br />
        Last file: {lastFileName ?? 'n/a'}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
