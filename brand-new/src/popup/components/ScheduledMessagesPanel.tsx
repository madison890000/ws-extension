import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type ScheduledMessageStatus = 'pending' | 'completed' | 'canceled' | 'failed';
type ScheduleRecurrence = 'once' | 'daily' | 'weekly' | 'monthly';
type ScheduleRunStatus = 'sent' | 'failed' | 'manual-trigger';

interface ScheduledMessageTask {
  id: string;
  target: string;
  message: string;
  scheduledAt: number;
  status: ScheduledMessageStatus;
  recurrence: ScheduleRecurrence;
  timezone: string | null;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
  lastRunStatus: ScheduleRunStatus | null;
  runCount: number;
  lastError: string | null;
}

interface ScheduledMessageRunLog {
  id: string;
  taskId: string;
  target: string;
  runAt: number;
  scheduledAt: number;
  status: ScheduleRunStatus;
  recurrence: ScheduleRecurrence;
  note: string;
}

interface ScheduledMessagesStatus {
  enabled: boolean;
  health: string;
  total: number;
  pending: number;
  completed: number;
  canceled: number;
  failed: number;
  tasks: ScheduledMessageTask[];
  logs: ScheduledMessageRunLog[];
}

interface ScheduledMessagesPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

interface FormState {
  id: string | null;
  target: string;
  message: string;
  datetimeLocal: string;
  recurrence: ScheduleRecurrence;
  timezone: string;
}

const initialForm = (): FormState => ({
  id: null,
  target: '',
  message: '',
  datetimeLocal: toLocalDatetimeInputValue(Date.now() + 10 * 60_000),
  recurrence: 'once',
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Pacific/Auckland'
});

function toLocalDatetimeInputValue(epochMs: number): string {
  const d = new Date(epochMs);
  const year = d.getFullYear();
  const month = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  const hours = `${d.getHours()}`.padStart(2, '0');
  const minutes = `${d.getMinutes()}`.padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatTime(epochMs: number | null): string {
  if (!epochMs) return 'n/a';
  return new Date(epochMs).toLocaleString();
}

function statusBadge(status: ScheduledMessageStatus): string {
  if (status === 'pending') return '🕒 pending';
  if (status === 'completed') return '✅ completed';
  if (status === 'canceled') return '⏹ canceled';
  return '⚠ failed';
}

export function ScheduledMessagesPanel({ send }: ScheduledMessagesPanelProps): JSX.Element {
  const [status, setStatus] = useState<ScheduledMessagesStatus | null>(null);
  const [form, setForm] = useState<FormState>(initialForm());
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const runPluginCommand = async (command: string, payload?: unknown): Promise<ScheduledMessagesStatus | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'scheduled-messages',
      command,
      payload
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      const next = response.result as ScheduledMessagesStatus;
      setStatus(next);
      setError(null);
      return next;
    }

    if (!response.ok) {
      setError(response.message);
    }

    return null;
  };

  const refresh = async (): Promise<void> => {
    await runPluginCommand('GET_STATUS');
  };

  useEffect(() => {
    void refresh();
  }, []);

  const sortedTasks = useMemo(() => {
    return [...(status?.tasks ?? [])].sort((a, b) => b.createdAt - a.createdAt);
  }, [status]);

  const sortedLogs = useMemo(() => {
    return [...(status?.logs ?? [])].sort((a, b) => b.runAt - a.runAt).slice(0, 10);
  }, [status]);

  const upsertSchedule = async (): Promise<void> => {
    if (!form.target.trim() || !form.message.trim() || !form.datetimeLocal.trim()) {
      setError('Target, message, and schedule time are required.');
      return;
    }

    const scheduledAt = new Date(form.datetimeLocal).getTime();
    if (!Number.isFinite(scheduledAt)) {
      setError('Invalid schedule time.');
      return;
    }

    setIsBusy(true);
    try {
      if (form.id) {
        await runPluginCommand('UPDATE_SCHEDULE', {
          id: form.id,
          target: form.target,
          message: form.message,
          scheduledAt,
          recurrence: form.recurrence,
          timezone: form.timezone || null,
          status: 'pending'
        });
      } else {
        await runPluginCommand('CREATE_SCHEDULE', {
          target: form.target,
          message: form.message,
          scheduledAt,
          recurrence: form.recurrence,
          timezone: form.timezone || null
        });
      }

      setForm(initialForm());
    } finally {
      setIsBusy(false);
    }
  };

  const editTask = (task: ScheduledMessageTask): void => {
    setForm({
      id: task.id,
      target: task.target,
      message: task.message,
      datetimeLocal: toLocalDatetimeInputValue(task.scheduledAt),
      recurrence: task.recurrence,
      timezone: task.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Pacific/Auckland'
    });
  };

  const cancelTask = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('CANCEL_SCHEDULE', { id });
    } finally {
      setIsBusy(false);
    }
  };

  const triggerNow = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('TRIGGER_NOW', { id });
    } finally {
      setIsBusy(false);
    }
  };

  const deleteTask = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('DELETE_SCHEDULE', { id });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Scheduled Messages"
      subtitle="Legacy-aligned flow: create/edit schedules, recurrence, trigger now, cancel, and run logs"
      testId="ws-scheduled-messages-panel"
    >
      <div style={{ display: 'grid', gap: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Target</label>
        <input value={form.target} onChange={(event) => setForm((prev) => ({ ...prev, target: event.target.value }))} placeholder="+64211234567" />

        <label style={{ fontSize: 12, fontWeight: 600 }}>Message</label>
        <textarea
          value={form.message}
          onChange={(event) => setForm((prev) => ({ ...prev, message: event.target.value }))}
          placeholder="Scheduled follow-up message"
          style={{ minHeight: 56 }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Schedule time</label>
            <input
              type="datetime-local"
              value={form.datetimeLocal}
              onChange={(event) => setForm((prev) => ({ ...prev, datetimeLocal: event.target.value }))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Recurrence</label>
            <select
              value={form.recurrence}
              onChange={(event) => setForm((prev) => ({ ...prev, recurrence: event.target.value as ScheduleRecurrence }))}
              style={{ width: '100%' }}
            >
              <option value="once">Once</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <label style={{ fontSize: 12, fontWeight: 600 }}>Timezone</label>
        <input value={form.timezone} onChange={(event) => setForm((prev) => ({ ...prev, timezone: event.target.value }))} placeholder="Pacific/Auckland" />
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button disabled={isBusy} onClick={() => { void upsertSchedule(); }}>{form.id ? 'Update schedule' : 'Create schedule'}</button>
        <button disabled={isBusy} onClick={() => setForm(initialForm())}>Reset form</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
      </div>

      <div style={{ marginTop: 10, fontSize: 11, lineHeight: 1.6 }}>
        total={status?.total ?? 0} | pending={status?.pending ?? 0} | completed={status?.completed ?? 0} | failed={status?.failed ?? 0} | canceled={status?.canceled ?? 0}
      </div>

      <div style={{ marginTop: 8, maxHeight: 180, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {sortedTasks.length
          ? sortedTasks.map((task) => (
            <div key={task.id} style={{ fontSize: 11, marginBottom: 8, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
              <div style={{ fontWeight: 600 }}>{statusBadge(task.status)} · {task.target}</div>
              <div>message: {task.message}</div>
              <div>next run: {formatTime(task.scheduledAt)} ({task.recurrence})</div>
              <div>timezone: {task.timezone ?? 'local browser timezone'}</div>
              <div>run count: {task.runCount} | last run: {formatTime(task.lastRunAt)}</div>
              {task.lastError ? <div style={{ color: '#b00020' }}>last error: {task.lastError}</div> : null}
              <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                <button disabled={isBusy} onClick={() => editTask(task)}>Edit</button>
                <button disabled={isBusy || task.status === 'canceled'} onClick={() => { void triggerNow(task.id); }}>Trigger now</button>
                <button disabled={isBusy || task.status === 'completed' || task.status === 'failed' || task.status === 'canceled'} onClick={() => { void cancelTask(task.id); }}>Cancel</button>
                <button disabled={isBusy} onClick={() => { void deleteTask(task.id); }}>Delete</button>
              </div>
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No scheduled task yet</div>}
      </div>

      <div style={{ marginTop: 8, fontSize: 12, fontWeight: 600 }}>Run logs (latest 10)</div>
      <div style={{ marginTop: 6, maxHeight: 120, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {sortedLogs.length
          ? sortedLogs.map((log) => (
            <div key={log.id} style={{ fontSize: 11, marginBottom: 4 }}>
              [{new Date(log.runAt).toLocaleTimeString()}] {log.status} · {log.target} · {log.note}
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No run logs</div>}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
