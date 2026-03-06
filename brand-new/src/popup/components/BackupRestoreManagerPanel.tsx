import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

interface BackupSnapshot {
  extensionOptions: {
    language: string;
    timezone: string;
    autoStart: boolean;
    debugMode: boolean;
  };
  menuUxShell: {
    opened: boolean;
    compact: boolean;
    theme: 'dark' | 'light';
  };
  automationRules: Array<{
    id: string;
    name: string;
    enabled: boolean;
    trigger: string;
    action: string;
    createdAt: number;
    updatedAt: number;
  }>;
}

interface ConfigBackup {
  id: string;
  createdAt: number;
  version: string;
  snapshot: BackupSnapshot;
}

interface BackupRestoreStatus {
  enabled: boolean;
  health: string;
  backupCount: number;
  lastBackupAt: number | null;
  backups: ConfigBackup[];
}

interface BackupExportEnvelope {
  type: 'whatsup-plus-backup';
  schemaVersion: 1;
  exportedAt: number;
  source: 'popup-backup-restore-manager';
  backup: ConfigBackup;
}

interface BackupRestoreManagerPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function formatTime(epochMs: number): string {
  return new Date(epochMs).toLocaleString();
}

function createExportFilename(backup: ConfigBackup): string {
  const date = new Date(backup.createdAt).toISOString().slice(0, 10);
  return `whatsup-plus-backup-${date}-${backup.id}.json`;
}

function parseImportedBackup(raw: unknown): ConfigBackup {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Backup file must be a JSON object.');
  }

  const envelope = raw as Partial<BackupExportEnvelope>;
  const candidate = envelope.type === 'whatsup-plus-backup' ? envelope.backup : raw;

  if (typeof candidate !== 'object' || candidate === null) {
    throw new Error('Backup payload is missing.');
  }

  const backup = candidate as Partial<ConfigBackup>;
  if (!backup.id || typeof backup.id !== 'string') {
    throw new Error('Backup id is missing.');
  }

  return backup as ConfigBackup;
}

export function BackupRestoreManagerPanel({ send }: BackupRestoreManagerPanelProps): JSX.Element {
  const [status, setStatus] = useState<BackupRestoreStatus | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('Select backup file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [restoreAfterImport, setRestoreAfterImport] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const sortedBackups = useMemo(() => {
    return [...(status?.backups ?? [])].sort((a, b) => b.createdAt - a.createdAt);
  }, [status]);

  const run = async (command: string, payload?: unknown): Promise<BackupRestoreStatus | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'backup-restore-manager',
      command,
      payload
    });

    if (!response.ok) {
      setError(response.message);
      return null;
    }

    if (response.type === 'PLUGIN_RESULT') {
      const result = response.result as Partial<BackupRestoreStatus>;
      const next: BackupRestoreStatus = {
        enabled: true,
        health: 'healthy',
        backupCount: result.backupCount ?? 0,
        lastBackupAt: result.lastBackupAt ?? null,
        backups: (result.backups ?? sortedBackups) as ConfigBackup[]
      };
      setStatus(next);
      setError(null);
      return next;
    }

    return null;
  };

  const refresh = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'backup-restore-manager',
      command: 'LIST_BACKUPS'
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    if (response.type === 'PLUGIN_RESULT') {
      const result = response.result as { backups: ConfigBackup[]; backupCount: number; lastBackupAt: number | null };
      setStatus({
        enabled: true,
        health: 'healthy',
        backups: result.backups,
        backupCount: result.backupCount,
        lastBackupAt: result.lastBackupAt
      });
      setError(null);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const createBackup = async (): Promise<void> => {
    setIsBusy(true);
    setMessage(null);
    try {
      const next = await run('CREATE_BACKUP');
      if (next) {
        setMessage('Backup created successfully.');
        await refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const exportBackup = async (backup: ConfigBackup): Promise<void> => {
    const envelope: BackupExportEnvelope = {
      type: 'whatsup-plus-backup',
      schemaVersion: 1,
      exportedAt: Date.now(),
      source: 'popup-backup-restore-manager',
      backup
    };

    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = createExportFilename(backup);
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`Exported ${backup.id}`);
    setError(null);
  };

  const restoreBackup = async (id: string): Promise<void> => {
    setIsBusy(true);
    setMessage(null);
    try {
      const next = await run('RESTORE_BACKUP', { id });
      if (next) {
        setMessage(`Restored backup ${id}`);
        await refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const deleteBackup = async (id: string): Promise<void> => {
    setIsBusy(true);
    setMessage(null);
    try {
      const next = await run('DELETE_BACKUP', { id });
      if (next) {
        setMessage(`Deleted backup ${id}`);
        await refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const importFile = async (): Promise<void> => {
    if (!selectedFile) {
      setError('Please choose a backup .json file first.');
      return;
    }

    setIsBusy(true);
    setMessage(null);
    try {
      const text = await selectedFile.text();
      const parsed = JSON.parse(text) as unknown;
      const backup = parseImportedBackup(parsed);

      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'backup-restore-manager',
        command: 'IMPORT_BACKUP',
        payload: {
          backup,
          restoreAfterImport
        }
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      setError(null);
      setMessage(restoreAfterImport ? `Imported and restored ${backup.id}` : `Imported ${backup.id}`);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to import backup file.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Backup Restore Manager"
      subtitle="Legacy-aligned export/import flow with JSON validation, rollback-safe restore, and backup list management"
      testId="ws-backup-restore-manager-panel"
    >
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Export backup</div>
          <button disabled={isBusy} onClick={() => { void createBackup(); }}>Export all settings</button>
        </div>

        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Import backup</div>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setSelectedFile(file);
              setSelectedFileName(file ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)` : 'Select backup file');
            }}
          />
          <div style={{ fontSize: 11, marginTop: 4 }}>{selectedFileName}</div>
          <label style={{ display: 'block', marginTop: 6, fontSize: 11 }}>
            <input
              type="checkbox"
              checked={restoreAfterImport}
              onChange={(event) => setRestoreAfterImport(event.target.checked)}
              style={{ marginRight: 6 }}
            />
            Restore immediately after import (with rollback on failure)
          </label>
          <button disabled={isBusy} onClick={() => { void importFile(); }} style={{ marginTop: 6 }}>
            Import all settings
          </button>
        </div>
      </div>

      <div style={{ marginTop: 10, fontSize: 11, lineHeight: 1.6 }}>
        total={status?.backupCount ?? 0} | last backup={status?.lastBackupAt ? formatTime(status.lastBackupAt) : 'n/a'}
      </div>

      <div style={{ marginTop: 8, maxHeight: 190, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {sortedBackups.length ? sortedBackups.map((backup) => (
          <div key={backup.id} style={{ fontSize: 11, marginBottom: 8, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
            <div style={{ fontWeight: 600 }}>{backup.id}</div>
            <div>created: {formatTime(backup.createdAt)}</div>
            <div>version: {backup.version}</div>
            <div>rules: {backup.snapshot.automationRules.length} | theme: {backup.snapshot.menuUxShell.theme}</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <button disabled={isBusy} onClick={() => void exportBackup(backup)}>Export file</button>
              <button disabled={isBusy} onClick={() => { void restoreBackup(backup.id); }}>Restore</button>
              <button disabled={isBusy} onClick={() => { void deleteBackup(backup.id); }}>Delete</button>
            </div>
          </div>
        )) : <div style={{ fontSize: 11, opacity: 0.7 }}>No backup records yet</div>}
      </div>

      {message ? <div style={{ color: '#0a7d22', marginTop: 8, fontSize: 11 }}>{message}</div> : null}
      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
