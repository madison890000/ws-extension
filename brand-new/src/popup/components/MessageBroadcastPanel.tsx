import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';

interface MessageBroadcastSummary {
  total: number;
  sent: number;
  failed: number;
  dryRun: boolean;
  startedAt: number;
  finishedAt: number;
}

type BroadcastTaskStatus = 'queued' | 'sent' | 'failed';

interface MessageBroadcastTask {
  id: string;
  rawInput: string;
  normalizedNumber: string;
  status: BroadcastTaskStatus;
  queuedAt: number;
  sentAt: number | null;
  failedAt: number | null;
  message: string;
  attachments: string[];
}

interface MessageBroadcastStatus {
  enabled: boolean;
  health: string;
  lastSummary: MessageBroadcastSummary | null;
  lastTasks: MessageBroadcastTask[];
}

interface MessageBroadcastPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function parseRecipientList(raw: string): string[] {
  return raw
    .split(/[\n,;\t]+/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toCsv(tasks: MessageBroadcastTask[]): string {
  const header = 'id,number,status,queuedAt,sentAt,failedAt';
  const lines = tasks.map((task) => [
    task.id,
    task.normalizedNumber,
    task.status,
    String(task.queuedAt),
    task.sentAt ? String(task.sentAt) : '',
    task.failedAt ? String(task.failedAt) : ''
  ].join(','));

  return [header, ...lines].join('\n');
}

export function MessageBroadcastPanel({ send }: MessageBroadcastPanelProps): JSX.Element {
  const [recipientInput, setRecipientInput] = useState('');
  const [messageTemplate, setMessageTemplate] = useState('Hello from WhatsUp+');
  const [attachmentNames, setAttachmentNames] = useState<string[]>([]);
  const [status, setStatus] = useState<MessageBroadcastStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const recipients = useMemo(() => parseRecipientList(recipientInput), [recipientInput]);

  const refreshStatus = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'message-broadcast',
      command: 'GET_STATUS'
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      setStatus(response.result as MessageBroadcastStatus);
      setError(null);
      return;
    }

    if (!response.ok) {
      setError(response.message);
    }
  };

  const run = async (command: 'PREVIEW_BROADCAST' | 'EXECUTE_BROADCAST'): Promise<void> => {
    setIsRunning(true);
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'message-broadcast',
        command,
        payload: {
          numbers: recipients,
          message: messageTemplate,
          attachments: attachmentNames
        }
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      await refreshStatus();
    } finally {
      setIsRunning(false);
    }
  };

  const retryFailed = async (): Promise<void> => {
    setIsRunning(true);
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'message-broadcast',
        command: 'RETRY_FAILED',
        payload: {
          message: messageTemplate,
          attachments: attachmentNames
        }
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      await refreshStatus();
    } finally {
      setIsRunning(false);
    }
  };

  const importRecipients = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) return;

    const text = await file.text();
    const merged = [...recipients, ...parseRecipientList(text)];
    setRecipientInput(merged.join('\n'));
  };

  const importAttachments = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files ?? []);
    setAttachmentNames(files.map((file) => file.name));
  };

  const exportResult = (): void => {
    if (!status?.lastTasks?.length) return;
    const blob = new Blob([toCsv(status.lastTasks)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `message-broadcast-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const total = status?.lastSummary?.total ?? 0;
  const sent = status?.lastSummary?.sent ?? 0;
  const progress = total > 0 ? Math.round((sent / total) * 100) : 0;
  const failedCount = status?.lastSummary?.failed ?? 0;

  return (
    <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, marginTop: 12 }} data-testid="ws-message-broadcast-panel">
      <div style={{ fontWeight: 700 }}>Message Broadcast</div>
      <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 8 }}>Legacy-aligned flow: recipients 鈫?template 鈫?attachments 鈫?queue 鈫?retry/export</div>

      <label style={{ fontSize: 12, fontWeight: 600 }}>Recipients (manual)</label>
      <textarea
        value={recipientInput}
        onChange={(event) => setRecipientInput(event.target.value)}
        placeholder="One number per line or separated by comma"
        style={{ width: '100%', minHeight: 80, marginTop: 6 }}
      />

      <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ fontSize: 12 }}>Import recipients (.txt/.csv)
          <input type="file" accept=".txt,.csv" onChange={(event) => { void importRecipients(event); }} style={{ marginLeft: 8 }} />
        </label>
        <span style={{ fontSize: 11 }}>Parsed recipients: {recipients.length}</span>
      </div>

      <label style={{ fontSize: 12, fontWeight: 600, marginTop: 8, display: 'block' }}>Message template</label>
      <textarea
        value={messageTemplate}
        onChange={(event) => setMessageTemplate(event.target.value)}
        placeholder="Message template"
        style={{ width: '100%', minHeight: 60, marginTop: 6 }}
      />

      <div style={{ marginTop: 8 }}>
        <label style={{ fontSize: 12 }}>Attachments (mock upload list)
          <input type="file" multiple onChange={importAttachments} style={{ marginLeft: 8 }} />
        </label>
        <div style={{ fontSize: 11, marginTop: 4 }}>
          {attachmentNames.length ? attachmentNames.join(', ') : 'No attachment selected'}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button disabled={isRunning || recipients.length === 0} onClick={() => { void run('PREVIEW_BROADCAST'); }}>Preview queue</button>
        <button disabled={isRunning || recipients.length === 0} onClick={() => { void run('EXECUTE_BROADCAST'); }}>Send broadcast</button>
        <button disabled={isRunning || failedCount === 0} onClick={() => { void retryFailed(); }}>Retry failed</button>
        <button disabled={isRunning || !status?.lastTasks?.length} onClick={exportResult}>Export result CSV</button>
        <button disabled={isRunning} onClick={() => { void refreshStatus(); }}>Refresh</button>
      </div>

      <div style={{ marginTop: 10, fontSize: 11 }}>
        Progress: {progress}% ({sent}/{total}) | failed: {failedCount}
      </div>
      <div style={{ height: 8, background: '#eee', borderRadius: 999, marginTop: 4 }}>
        <div style={{ height: '100%', width: `${progress}%`, background: '#2e7d32', borderRadius: 999 }} />
      </div>

      <div style={{ marginTop: 8, maxHeight: 120, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {status?.lastTasks?.length
          ? status.lastTasks.map((task) => (
            <div key={task.id} style={{ fontSize: 11, marginBottom: 4 }}>
              {task.normalizedNumber} - {task.status}
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No queue yet</div>}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </section>
  );
}
