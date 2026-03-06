import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

interface SyncStatus {
  lastSyncAt: number | null;
  lastSyncStatus: 'idle' | 'success' | 'failed';
  pending: number;
}

interface AnalyticsDashboardData {
  periodDays: 7 | 15 | 30;
  cards: {
    sentToday: number;
    sentExcel: number;
    sentPrivate: number;
    sentScheduled: number;
  };
  overview: {
    totalSends: number;
    totalImages: number;
    totalVideos: number;
    totalTexts: number;
    totalLinks: number;
    totalAudios: number;
  };
  byMethod: Record<'excel' | 'participantes' | 'selecionados' | 'agendado', number>;
  byType: Record<'texto' | 'image' | 'video' | 'audio' | 'link', number>;
  byTarget: Record<'contacts' | 'non_contacts' | 'groups', number>;
  dailySeries: Array<{ dayLabel: string; count: number }>;
  recentSends: Array<{
    id: string;
    to: string;
    type: 'texto' | 'image' | 'video' | 'audio' | 'link';
    sendType: 'excel' | 'participantes' | 'selecionados' | 'agendado';
    date: number;
    status: 'sent';
  }>;
  sync: SyncStatus;
}

interface AnalyticsDashboardStatus {
  latest: {
    pluginCount: number;
    healthyCount: number;
    stoppedCount: number;
    degradedCount: number;
    generatedAt: number;
  } | null;
  summary: {
    hasSnapshot: boolean;
    pluginCount: number;
    healthyCount: number;
    stoppedCount: number;
    degradedCount: number;
    generatedAt: number | null;
  };
  dashboard: AnalyticsDashboardData;
}

interface ExportReportResult {
  format: string;
  fileName: string;
  content: string;
  exportedAt: number;
}

interface AnalyticsDashboardPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function formatTime(timestamp: number | null): string {
  if (!timestamp) return 'n/a';
  return new Date(timestamp).toLocaleString();
}

function triggerDownload(fileName: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function renderMiniBar(value: number, max: number, color: string): JSX.Element {
  const ratio = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <div style={{ background: '#eee', borderRadius: 999, overflow: 'hidden', height: 8, marginTop: 4 }}>
      <div style={{ width: `${ratio}%`, height: '100%', background: color }} />
    </div>
  );
}

export function AnalyticsDashboardPanel({ send }: AnalyticsDashboardPanelProps): JSX.Element {
  const [periodDays, setPeriodDays] = useState<7 | 15 | 30>(7);
  const [status, setStatus] = useState<AnalyticsDashboardStatus | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (command: string, payload?: unknown): Promise<unknown> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'analytics-dashboard',
      command,
      payload
    });

    if (!response.ok) {
      throw new Error(response.message);
    }

    if (response.type === 'PLUGIN_RESULT') return response.result;
    return null;
  };

  const refresh = async (nextPeriod: 7 | 15 | 30 = periodDays): Promise<void> => {
    const result = await run('GET_STATUS', { periodDays: nextPeriod });
    setStatus(result as AnalyticsDashboardStatus);
    setError(null);
  };

  useEffect(() => {
    void refresh(7);
  }, []);

  const activeDashboard = status?.dashboard;

  const maxDaily = useMemo(() => {
    const values = activeDashboard?.dailySeries.map((item) => item.count) ?? [];
    return values.length ? Math.max(...values, 1) : 1;
  }, [activeDashboard]);

  const doRefreshMetrics = async (): Promise<void> => {
    setIsBusy(true);
    try {
      const result = await run('REFRESH_METRICS', { periodDays });
      setStatus(result as AnalyticsDashboardStatus);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const syncNow = async (): Promise<void> => {
    setIsBusy(true);
    try {
      const result = await run('SYNC_NOW', { periodDays });
      setStatus(result as AnalyticsDashboardStatus);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const exportCsv = async (): Promise<void> => {
    setIsBusy(true);
    try {
      const result = await run('EXPORT_REPORT', { periodDays, format: 'csv' });
      const report = result as ExportReportResult;
      triggerDownload(report.fileName, report.content);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Analytics Dashboard"
      subtitle="Legacy-aligned flow: metric cards -> period switch -> analytics charts -> export/sync feedback"
      testId="ws-analytics-dashboard-panel"
    >
      <div style={{ fontSize: 11, lineHeight: 1.6 }}>
        Plugins: {status?.summary.pluginCount ?? 0} | healthy={status?.summary.healthyCount ?? 0} | degraded={status?.summary.degradedCount ?? 0} | stopped={status?.summary.stoppedCount ?? 0}
        <br />
        Generated: {formatTime(status?.summary.generatedAt ?? null)} | Sync: {activeDashboard?.sync.lastSyncStatus ?? 'idle'} @ {formatTime(activeDashboard?.sync.lastSyncAt ?? null)} | Pending: {activeDashboard?.sync.pending ?? 0}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        {[7, 15, 30].map((value) => (
          <button
            key={value}
            disabled={isBusy}
            onClick={() => {
              const next = value as 7 | 15 | 30;
              setPeriodDays(next);
              void refresh(next);
            }}
            style={{ fontWeight: periodDays === value ? 700 : 400 }}
          >
            {value === 30 ? '1m' : `${value}d`}
          </button>
        ))}
        <button disabled={isBusy} onClick={() => { void doRefreshMetrics(); }}>Refresh metrics</button>
        <button disabled={isBusy} onClick={() => { void syncNow(); }}>Sync now</button>
        <button disabled={isBusy} onClick={() => { void exportCsv(); }}>Export CSV</button>
      </div>

      <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(120px, 1fr))', gap: 8 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8, fontSize: 11 }}><div>Sent today</div><div style={{ fontSize: 16, fontWeight: 700 }}>{activeDashboard?.cards.sentToday ?? 0}</div></div>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8, fontSize: 11 }}><div>Sent by Excel</div><div style={{ fontSize: 16, fontWeight: 700 }}>{activeDashboard?.cards.sentExcel ?? 0}</div></div>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8, fontSize: 11 }}><div>Sent private</div><div style={{ fontSize: 16, fontWeight: 700 }}>{activeDashboard?.cards.sentPrivate ?? 0}</div></div>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8, fontSize: 11 }}><div>Sent scheduled</div><div style={{ fontSize: 16, fontWeight: 700 }}>{activeDashboard?.cards.sentScheduled ?? 0}</div></div>
      </div>

      <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
        <div style={{ fontWeight: 600, fontSize: 12 }}>Daily sends ({periodDays}d)</div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(activeDashboard?.dailySeries.length ?? 1, 1)}, minmax(14px, 1fr))`, gap: 4, alignItems: 'end', height: 90, marginTop: 6 }}>
          {(activeDashboard?.dailySeries ?? []).map((point) => {
            const height = Math.max(4, Math.round((point.count / maxDaily) * 78));
            return (
              <div key={point.dayLabel} title={`${point.dayLabel}: ${point.count}`} style={{ background: '#7aa6ff', height, borderRadius: 3 }} />
            );
          })}
        </div>
        <div style={{ marginTop: 4, fontSize: 10, opacity: 0.8, display: 'flex', justifyContent: 'space-between' }}>
          <span>{activeDashboard?.dailySeries[0]?.dayLabel ?? '--'}</span>
          <span>{activeDashboard?.dailySeries[activeDashboard.dailySeries.length - 1]?.dayLabel ?? '--'}</span>
        </div>
      </div>

      <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>Overview</div>
          <div style={{ fontSize: 11, lineHeight: 1.7 }}>
            Total sends: {activeDashboard?.overview.totalSends ?? 0}<br />
            Texts: {activeDashboard?.overview.totalTexts ?? 0}<br />
            Images: {activeDashboard?.overview.totalImages ?? 0}<br />
            Videos: {activeDashboard?.overview.totalVideos ?? 0}<br />
            Audios: {activeDashboard?.overview.totalAudios ?? 0}<br />
            Links: {activeDashboard?.overview.totalLinks ?? 0}
          </div>
        </div>

        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>Target types</div>
          <div style={{ fontSize: 11 }}>Contacts: {activeDashboard?.byTarget.contacts ?? 0}{renderMiniBar(activeDashboard?.byTarget.contacts ?? 0, activeDashboard?.overview.totalSends ?? 1, '#54b37a')}</div>
          <div style={{ fontSize: 11, marginTop: 6 }}>Non-contacts: {activeDashboard?.byTarget.non_contacts ?? 0}{renderMiniBar(activeDashboard?.byTarget.non_contacts ?? 0, activeDashboard?.overview.totalSends ?? 1, '#f2aa4c')}</div>
          <div style={{ fontSize: 11, marginTop: 6 }}>Groups: {activeDashboard?.byTarget.groups ?? 0}{renderMiniBar(activeDashboard?.byTarget.groups ?? 0, activeDashboard?.overview.totalSends ?? 1, '#7a8cff')}</div>
        </div>
      </div>

      <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 8, maxHeight: 170, overflow: 'auto' }}>
        <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>Recent sends</div>
        {(activeDashboard?.recentSends ?? []).length
          ? (
            <table style={{ width: '100%', fontSize: 11, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>#</th>
                  <th style={{ textAlign: 'left' }}>To</th>
                  <th style={{ textAlign: 'left' }}>Type</th>
                  <th style={{ textAlign: 'left' }}>Send type</th>
                  <th style={{ textAlign: 'left' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {activeDashboard?.recentSends.slice(0, 12).map((row, index) => (
                  <tr key={row.id}>
                    <td>{index + 1}</td>
                    <td>{row.to}</td>
                    <td>{row.type}</td>
                    <td>{row.sendType}</td>
                    <td>{new Date(row.date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No recent sends</div>}
      </div>

      {error ? <div style={{ marginTop: 8, color: '#b00020', fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
