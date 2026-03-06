import { useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type TabKey = 'incoming' | 'outgoing' | 'logs' | 'settings';
type WebhookDirection = 'incoming' | 'outgoing';
type LogStatus = 'success' | 'failed' | 'pending' | 'retrying';

interface WebhookItem {
  id: string;
  direction: WebhookDirection;
  name: string;
  active: boolean;
  events: string[];
  endpoint?: string;
  token?: string;
  createdAt: number;
  updatedAt: number;
}

interface WebhookSettings {
  retry: boolean;
  retryAttempts: number;
  timeout: number;
  validateSSL: boolean;
  headers: Record<string, string>;
}

interface WebhookLog {
  id: string;
  webhookId: string | null;
  direction: WebhookDirection;
  event: string;
  status: LogStatus;
  endpoint: string;
  statusCode: number | null;
  error: string | null;
  payload: unknown;
  attempt: number;
  timestamp: number;
}

interface WebhookStatus {
  enabled: boolean;
  health: string;
  endpointConfigured: boolean;
  endpoint: string | null;
  incoming: WebhookItem[];
  outgoing: WebhookItem[];
  settings: WebhookSettings;
  logs: WebhookLog[];
  total: number;
  success: number;
  failed: number;
  pending: number;
  retrying: number;
}

interface WebhookIntegrationPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleString();
}

function statusColor(status: LogStatus): string {
  if (status === 'success') return '#1e8e3e';
  if (status === 'failed') return '#b00020';
  if (status === 'retrying') return '#6a1b9a';
  return '#d17f00';
}

export function WebhookIntegrationPanel({ send }: WebhookIntegrationPanelProps): JSX.Element {
  const [tab, setTab] = useState<TabKey>('incoming');
  const [status, setStatus] = useState<WebhookStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [incomingName, setIncomingName] = useState('');
  const [incomingEndpoint, setIncomingEndpoint] = useState('');
  const [incomingEvents, setIncomingEvents] = useState('newMessage, groupMessage');

  const [outgoingName, setOutgoingName] = useState('');
  const [outgoingToken, setOutgoingToken] = useState('');
  const [outgoingEvents, setOutgoingEvents] = useState('messageSent, messageFailed');

  const [selectedIncomingId, setSelectedIncomingId] = useState<string>('');
  const [selectedOutgoingId, setSelectedOutgoingId] = useState<string>('');

  const [filterStatus, setFilterStatus] = useState<'' | LogStatus>('');
  const [settingsHeadersJson, setSettingsHeadersJson] = useState('{\n  "Authorization": "Bearer demo"\n}');
  const [isBusy, setIsBusy] = useState(false);

  const filteredLogs = useMemo(() => {
    const all = status?.logs ?? [];
    return filterStatus ? all.filter((entry) => entry.status === filterStatus) : all;
  }, [status, filterStatus]);

  const refresh = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'GET_STATUS'
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      const next = response.result as WebhookStatus;
      setStatus(next);
      setError(null);

      if (!selectedIncomingId && next.incoming.length > 0) {
        setSelectedIncomingId(next.incoming[0].id);
      }
      if (!selectedOutgoingId && next.outgoing.length > 0) {
        setSelectedOutgoingId(next.outgoing[0].id);
      }
      setSettingsHeadersJson(JSON.stringify(next.settings.headers ?? {}, null, 2));
      return;
    }

    if (!response.ok) {
      setError(response.message);
    }
  };

  const saveWebhook = async (direction: WebhookDirection): Promise<void> => {
    setIsBusy(true);
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'webhook-integration',
        command: 'UPSERT_WEBHOOK',
        payload:
          direction === 'incoming'
            ? {
                direction,
                name: incomingName.trim() || 'Incoming webhook',
                endpoint: incomingEndpoint.trim(),
                events: incomingEvents
                  .split(/[\n,;]+/)
                  .map((entry) => entry.trim())
                  .filter(Boolean)
              }
            : {
                direction,
                name: outgoingName.trim() || 'Outgoing webhook',
                token: outgoingToken.trim(),
                events: outgoingEvents
                  .split(/[\n,;]+/)
                  .map((entry) => entry.trim())
                  .filter(Boolean)
              }
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      if (direction === 'incoming') {
        setIncomingName('');
        setIncomingEndpoint('');
      } else {
        setOutgoingName('');
        setOutgoingToken('');
      }

      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const toggleWebhook = async (direction: WebhookDirection, id: string, active: boolean): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'TOGGLE_WEBHOOK',
      payload: { direction, id, active }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  const deleteWebhook = async (direction: WebhookDirection, id: string): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'DELETE_WEBHOOK',
      payload: { direction, id }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  const testWebhook = async (direction: WebhookDirection, id: string): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'TEST_WEBHOOK',
      payload: { direction, id }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  const emitMockEvent = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'EMIT_EVENT',
      payload: {
        type: 'newMessage',
        payload: {
          from: '123456789@c.us',
          body: 'mock webhook event',
          at: new Date().toISOString()
        }
      }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
    setTab('logs');
  };

  const clearLogs = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'CLEAR_LOGS'
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  const exportLogs = (): void => {
    const rows = filteredLogs.map((entry) => ({
      timestamp: formatTime(entry.timestamp),
      direction: entry.direction,
      event: entry.event,
      status: entry.status,
      endpoint: entry.endpoint,
      statusCode: entry.statusCode ?? '',
      attempt: entry.attempt,
      error: entry.error ?? ''
    }));

    const header = ['timestamp', 'direction', 'event', 'status', 'endpoint', 'statusCode', 'attempt', 'error'];
    const csv = [
      header.join(','),
      ...rows.map((entry) =>
        [
          entry.timestamp,
          entry.direction,
          entry.event,
          entry.status,
          entry.endpoint,
          String(entry.statusCode),
          String(entry.attempt),
          entry.error
        ]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `webhook-logs-${Date.now()}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const saveSettings = async (): Promise<void> => {
    if (!status) return;

    let headers: Record<string, string> = {};
    try {
      const parsed = JSON.parse(settingsHeadersJson);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error('Headers must be a JSON object');
      }
      Object.entries(parsed).forEach(([key, val]) => {
        if (typeof val === 'string' && key.trim()) {
          headers[key.trim()] = val.trim();
        }
      });
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : 'Invalid headers JSON');
      return;
    }

    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'webhook-integration',
      command: 'SET_SETTINGS',
      payload: {
        retry: status.settings.retry,
        retryAttempts: status.settings.retryAttempts,
        timeout: status.settings.timeout,
        validateSSL: status.settings.validateSSL,
        headers
      }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  return (
    <FeaturePanel
      title="Webhook Integration"
      subtitle="Legacy-aligned tabs: incoming / outgoing / logs / settings with local deterministic mock delivery"
      testId="ws-webhook-integration-panel"
    >
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        {(['incoming', 'outgoing', 'logs', 'settings'] as TabKey[]).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              fontSize: 11,
              padding: '4px 8px',
              borderRadius: 5,
              border: tab === key ? '1px solid #1a73e8' : '1px solid #ddd',
              background: tab === key ? '#eef4ff' : '#fff'
            }}
          >
            {key}
          </button>
        ))}
      </div>

      <div style={{ fontSize: 11, marginBottom: 8 }}>
        Summary: total {status?.total ?? 0} | success {status?.success ?? 0} | failed {status?.failed ?? 0} | pending {status?.pending ?? 0}
      </div>

      {tab === 'incoming' ? (
        <div>
          <div style={{ fontSize: 12, fontWeight: 600 }}>Add incoming webhook</div>
          <input
            value={incomingName}
            onChange={(event) => setIncomingName(event.target.value)}
            placeholder="Name"
            style={{ width: '100%', marginTop: 6 }}
          />
          <input
            value={incomingEndpoint}
            onChange={(event) => setIncomingEndpoint(event.target.value)}
            placeholder="https://example.com/webhook"
            style={{ width: '100%', marginTop: 6 }}
          />
          <input
            value={incomingEvents}
            onChange={(event) => setIncomingEvents(event.target.value)}
            placeholder="newMessage, groupMessage"
            style={{ width: '100%', marginTop: 6 }}
          />
          <button disabled={isBusy} onClick={() => { void saveWebhook('incoming'); }} style={{ marginTop: 8 }}>
            Add incoming
          </button>

          <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 180, overflow: 'auto' }}>
            {(status?.incoming ?? []).length ? (
              (status?.incoming ?? []).map((item) => (
                <div key={item.id} style={{ borderBottom: '1px solid #f1f1f1', marginBottom: 6, paddingBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{item.name}</div>
                    <label style={{ fontSize: 11 }}>
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(event) => { void toggleWebhook('incoming', item.id, event.target.checked); }}
                      />{' '}
                      active
                    </label>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{item.endpoint || '(no endpoint)'}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>events: {item.events.join(', ') || '-'}</div>
                  <div style={{ marginTop: 4, display: 'flex', gap: 6 }}>
                    <button style={{ fontSize: 11 }} onClick={() => { void testWebhook('incoming', item.id); }}>Test</button>
                    <button style={{ fontSize: 11 }} onClick={() => { void deleteWebhook('incoming', item.id); }}>Delete</button>
                    <button style={{ fontSize: 11 }} onClick={() => setSelectedIncomingId(item.id)}>Select</button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ fontSize: 11, opacity: 0.7 }}>No incoming webhooks</div>
            )}
          </div>

          <button style={{ marginTop: 8 }} onClick={() => { void emitMockEvent(); }}>
            Emit mock incoming event
          </button>
          <div style={{ marginTop: 4, fontSize: 11, opacity: 0.8 }}>Selected incoming: {selectedIncomingId || 'none'}</div>
        </div>
      ) : null}

      {tab === 'outgoing' ? (
        <div>
          <div style={{ fontSize: 12, fontWeight: 600 }}>Add outgoing webhook</div>
          <input
            value={outgoingName}
            onChange={(event) => setOutgoingName(event.target.value)}
            placeholder="Name"
            style={{ width: '100%', marginTop: 6 }}
          />
          <input
            value={outgoingToken}
            onChange={(event) => setOutgoingToken(event.target.value)}
            placeholder="Token"
            style={{ width: '100%', marginTop: 6 }}
          />
          <input
            value={outgoingEvents}
            onChange={(event) => setOutgoingEvents(event.target.value)}
            placeholder="messageSent, messageFailed"
            style={{ width: '100%', marginTop: 6 }}
          />
          <button disabled={isBusy} onClick={() => { void saveWebhook('outgoing'); }} style={{ marginTop: 8 }}>
            Add outgoing
          </button>

          <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 180, overflow: 'auto' }}>
            {(status?.outgoing ?? []).length ? (
              (status?.outgoing ?? []).map((item) => (
                <div key={item.id} style={{ borderBottom: '1px solid #f1f1f1', marginBottom: 6, paddingBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{item.name}</div>
                    <label style={{ fontSize: 11 }}>
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(event) => { void toggleWebhook('outgoing', item.id, event.target.checked); }}
                      />{' '}
                      active
                    </label>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>token: {item.token || '(empty)'}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>events: {item.events.join(', ') || '-'}</div>
                  <div style={{ marginTop: 4, display: 'flex', gap: 6 }}>
                    <button style={{ fontSize: 11 }} onClick={() => { void testWebhook('outgoing', item.id); }}>Test</button>
                    <button style={{ fontSize: 11 }} onClick={() => { void deleteWebhook('outgoing', item.id); }}>Delete</button>
                    <button style={{ fontSize: 11 }} onClick={() => setSelectedOutgoingId(item.id)}>Select</button>
                  </div>
                </div>
              ))
            ) : (
              <div style={{ fontSize: 11, opacity: 0.7 }}>No outgoing webhooks</div>
            )}
          </div>
          <div style={{ marginTop: 4, fontSize: 11, opacity: 0.8 }}>Selected outgoing: {selectedOutgoingId || 'none'}</div>
        </div>
      ) : null}

      {tab === 'logs' ? (
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={filterStatus} onChange={(event) => setFilterStatus(event.target.value as '' | LogStatus)} style={{ fontSize: 11 }}>
              <option value="">All statuses</option>
              <option value="success">success</option>
              <option value="failed">failed</option>
              <option value="pending">pending</option>
              <option value="retrying">retrying</option>
            </select>
            <button style={{ fontSize: 11 }} onClick={() => { void refresh(); }}>Refresh logs</button>
            <button style={{ fontSize: 11 }} onClick={exportLogs}>Export CSV</button>
            <button style={{ fontSize: 11 }} onClick={() => { void clearLogs(); }}>Clear logs</button>
          </div>

          <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 220, overflow: 'auto' }}>
            {filteredLogs.length ? (
              filteredLogs.map((entry) => (
                <div key={entry.id} style={{ borderBottom: '1px solid #f2f2f2', marginBottom: 6, paddingBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{entry.event}</div>
                    <div style={{ fontSize: 11, color: statusColor(entry.status) }}>{entry.status}</div>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>{entry.direction} · {entry.endpoint}</div>
                  <div style={{ fontSize: 11, opacity: 0.8 }}>attempt {entry.attempt} · code {entry.statusCode ?? '-'} · {formatTime(entry.timestamp)}</div>
                  {entry.error ? <div style={{ fontSize: 11, color: '#b00020' }}>{entry.error}</div> : null}
                </div>
              ))
            ) : (
              <div style={{ fontSize: 11, opacity: 0.7 }}>No logs found</div>
            )}
          </div>
        </div>
      ) : null}

      {tab === 'settings' ? (
        <div>
          <label style={{ display: 'block', fontSize: 12 }}>
            <input
              type="checkbox"
              checked={status?.settings.retry ?? true}
              onChange={(event) => {
                if (!status) return;
                setStatus({ ...status, settings: { ...status.settings, retry: event.target.checked } });
              }}
            />{' '}
            Enable retry on failed webhook
          </label>

          <label style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
            Retry attempts
            <input
              type="number"
              min={1}
              max={10}
              value={status?.settings.retryAttempts ?? 3}
              onChange={(event) => {
                if (!status) return;
                const next = Number(event.target.value);
                setStatus({ ...status, settings: { ...status.settings, retryAttempts: next } });
              }}
              style={{ width: '100%', marginTop: 4 }}
            />
          </label>

          <label style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
            Timeout (seconds)
            <input
              type="number"
              min={5}
              max={120}
              value={status?.settings.timeout ?? 30}
              onChange={(event) => {
                if (!status) return;
                const next = Number(event.target.value);
                setStatus({ ...status, settings: { ...status.settings, timeout: next } });
              }}
              style={{ width: '100%', marginTop: 4 }}
            />
          </label>

          <label style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
            <input
              type="checkbox"
              checked={status?.settings.validateSSL ?? true}
              onChange={(event) => {
                if (!status) return;
                setStatus({ ...status, settings: { ...status.settings, validateSSL: event.target.checked } });
              }}
            />{' '}
            Validate SSL
          </label>

          <label style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
            Headers (JSON)
            <textarea
              value={settingsHeadersJson}
              onChange={(event) => setSettingsHeadersJson(event.target.value)}
              rows={5}
              style={{ width: '100%', marginTop: 4, fontFamily: 'monospace', fontSize: 11 }}
            />
          </label>

          <button style={{ marginTop: 8 }} onClick={() => { void saveSettings(); }}>Save settings</button>
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button onClick={() => { void refresh(); }}>Refresh status</button>
      </div>

      {error ? <div style={{ color: '#b00020', fontSize: 11, marginTop: 8 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
