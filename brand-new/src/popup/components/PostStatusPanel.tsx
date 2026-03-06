import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type PostVisibility = 'public' | 'contacts' | 'private';
type PostContentType = 'text' | 'media';
type PostLifecycleStatus = 'scheduled' | 'published' | 'failed' | 'canceled';
type ScheduleRecurrence = 'once' | 'daily' | 'weekly' | 'monthly';

interface StatusPost {
  id: string;
  type: PostContentType;
  text: string;
  mediaNames: string[];
  mentions: string[];
  visibility: PostVisibility;
  status: PostLifecycleStatus;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
  scheduledAt: number | null;
  recurrence: ScheduleRecurrence;
  runCount: number;
  lastError: string | null;
}

interface PostStatusActivity {
  id: string;
  postId: string;
  action: 'created' | 'scheduled' | 'published' | 'failed' | 'canceled' | 'deleted' | 'triggered';
  note: string;
  at: number;
}

interface PostStatusStatus {
  total: number;
  published: number;
  failed: number;
  scheduled: number;
  canceled: number;
  lastPublishedAt: number | null;
  posts: StatusPost[];
  activities: PostStatusActivity[];
  analytics: {
    byType: Array<{ type: PostContentType; count: number }>;
    byVisibility: Array<{ visibility: PostVisibility; count: number }>;
    recentDaily: Array<{ date: string; published: number; failed: number }>;
  };
  mockGroups: string[];
}

interface PostStatusPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

interface FormState {
  mode: 'now' | 'scheduled';
  type: PostContentType;
  text: string;
  mediaNames: string;
  mentionGroups: string[];
  visibility: PostVisibility;
  recurrence: ScheduleRecurrence;
  scheduledAtLocal: string;
  simulateFailure: boolean;
}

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

function initialForm(): FormState {
  return {
    mode: 'now',
    type: 'text',
    text: '',
    mediaNames: '',
    mentionGroups: [],
    visibility: 'contacts',
    recurrence: 'once',
    scheduledAtLocal: toLocalDatetimeInputValue(Date.now() + 10 * 60_000),
    simulateFailure: false
  };
}

function parseMediaNames(raw: string): string[] {
  return raw
    .split(/\n|,|;|\t/g)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function statusBadge(status: PostLifecycleStatus): string {
  if (status === 'published') return '✅ published';
  if (status === 'scheduled') return '🕒 scheduled';
  if (status === 'failed') return '⚠ failed';
  return '⏹ canceled';
}

export function PostStatusPanel({ send }: PostStatusPanelProps): JSX.Element {
  const [status, setStatus] = useState<PostStatusStatus | null>(null);
  const [tab, setTab] = useState<'compose' | 'scheduled' | 'activities' | 'analytics'>('compose');
  const [form, setForm] = useState<FormState>(initialForm());
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const runPluginCommand = async (command: string, payload?: unknown): Promise<PostStatusStatus | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'post-status',
      command,
      payload
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      const next = response.result as PostStatusStatus;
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

  const sortedPosts = useMemo(() => [...(status?.posts ?? [])].sort((a, b) => b.createdAt - a.createdAt), [status]);
  const scheduledPosts = useMemo(() => sortedPosts.filter((post) => post.status === 'scheduled'), [sortedPosts]);
  const latestActivities = useMemo(() => [...(status?.activities ?? [])].sort((a, b) => b.at - a.at).slice(0, 20), [status]);

  const submit = async (): Promise<void> => {
    if (!form.text.trim()) {
      setError('Text is required.');
      return;
    }

    const mediaNames = parseMediaNames(form.mediaNames);
    if (form.type === 'media' && mediaNames.length === 0) {
      setError('Media mode requires at least one file name (mock).');
      return;
    }

    setIsBusy(true);
    try {
      if (form.mode === 'scheduled') {
        const scheduledAt = new Date(form.scheduledAtLocal).getTime();
        await runPluginCommand('CREATE_SCHEDULED_STATUS', {
          type: form.type,
          text: form.text,
          mediaNames,
          mentions: form.mentionGroups,
          visibility: form.visibility,
          recurrence: form.recurrence,
          scheduledAt,
          simulateFailure: form.simulateFailure
        });
      } else {
        await runPluginCommand('CREATE_STATUS_POST', {
          type: form.type,
          text: form.text,
          mediaNames,
          mentions: form.mentionGroups,
          visibility: form.visibility,
          simulateFailure: form.simulateFailure
        });
      }

      setForm(initialForm());
      setTab(form.mode === 'scheduled' ? 'scheduled' : 'activities');
    } finally {
      setIsBusy(false);
    }
  };

  const deletePost = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('DELETE_STATUS_POST', { id });
    } finally {
      setIsBusy(false);
    }
  };

  const triggerNow = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('TRIGGER_SCHEDULED_NOW', { id });
    } finally {
      setIsBusy(false);
    }
  };

  const cancelSchedule = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('CANCEL_SCHEDULED_STATUS', { id });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Post Status"
      subtitle="Legacy-aligned flow: send now, schedule/recurrence, mention groups, activities, and analytics"
      testId="ws-post-status-panel"
    >
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <button onClick={() => setTab('compose')} disabled={tab === 'compose'}>Send now</button>
        <button onClick={() => setTab('scheduled')} disabled={tab === 'scheduled'}>Scheduled</button>
        <button onClick={() => setTab('activities')} disabled={tab === 'activities'}>Activities</button>
        <button onClick={() => setTab('analytics')} disabled={tab === 'analytics'}>Analytics</button>
      </div>

      <div style={{ fontSize: 11, lineHeight: 1.6 }}>
        total={status?.total ?? 0} | published={status?.published ?? 0} | failed={status?.failed ?? 0} | scheduled={status?.scheduled ?? 0} | canceled={status?.canceled ?? 0}
      </div>
      <div style={{ fontSize: 11 }}>last published: {formatTime(status?.lastPublishedAt ?? null)}</div>

      {tab === 'compose' ? (
        <>
          <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Type</label>
                <select value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value as PostContentType }))} style={{ width: '100%' }}>
                  <option value="text">Text status</option>
                  <option value="media">Media status</option>
                </select>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Visibility</label>
                <select value={form.visibility} onChange={(event) => setForm((prev) => ({ ...prev, visibility: event.target.value as PostVisibility }))} style={{ width: '100%' }}>
                  <option value="contacts">Contacts</option>
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <label style={{ fontSize: 12, fontWeight: 600 }}>Text / caption</label>
            <textarea value={form.text} onChange={(event) => setForm((prev) => ({ ...prev, text: event.target.value }))} style={{ minHeight: 56 }} placeholder="Post update text" />

            {form.type === 'media' ? (
              <>
                <label style={{ fontSize: 12, fontWeight: 600 }}>Media files (mock names, comma/newline separated)</label>
                <textarea value={form.mediaNames} onChange={(event) => setForm((prev) => ({ ...prev, mediaNames: event.target.value }))} style={{ minHeight: 48 }} placeholder="image-01.jpg, promo-video.mp4" />
              </>
            ) : null}

            <label style={{ fontSize: 12, fontWeight: 600 }}>Mention groups (mock)</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(status?.mockGroups ?? []).map((group) => {
                const checked = form.mentionGroups.includes(group);
                return (
                  <label key={group} style={{ fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setForm((prev) => ({
                          ...prev,
                          mentionGroups: checked ? prev.mentionGroups.filter((entry) => entry !== group) : [...prev.mentionGroups, group]
                        }));
                      }}
                    />{' '}
                    {group}
                  </label>
                );
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <label style={{ fontSize: 11 }}>
                <input type="radio" checked={form.mode === 'now'} onChange={() => setForm((prev) => ({ ...prev, mode: 'now' }))} /> Send now
              </label>
              <label style={{ fontSize: 11 }}>
                <input type="radio" checked={form.mode === 'scheduled'} onChange={() => setForm((prev) => ({ ...prev, mode: 'scheduled' }))} /> Schedule
              </label>
              <label style={{ fontSize: 11 }}>
                <input type="checkbox" checked={form.simulateFailure} onChange={(event) => setForm((prev) => ({ ...prev, simulateFailure: event.target.checked }))} /> Simulate failure
              </label>
            </div>

            {form.mode === 'scheduled' ? (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Schedule time</label>
                  <input type="datetime-local" value={form.scheduledAtLocal} onChange={(event) => setForm((prev) => ({ ...prev, scheduledAtLocal: event.target.value }))} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600 }}>Recurrence</label>
                  <select value={form.recurrence} onChange={(event) => setForm((prev) => ({ ...prev, recurrence: event.target.value as ScheduleRecurrence }))} style={{ width: '100%' }}>
                    <option value="once">Once</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>
            ) : null}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button disabled={isBusy} onClick={() => { void submit(); }}>{form.mode === 'scheduled' ? 'Create scheduled status' : 'Post now'}</button>
            <button disabled={isBusy} onClick={() => setForm(initialForm())}>Reset form</button>
            <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
          </div>
        </>
      ) : null}

      {tab === 'scheduled' ? (
        <div style={{ marginTop: 10, maxHeight: 220, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
          {scheduledPosts.length
            ? scheduledPosts.map((post) => (
              <div key={post.id} style={{ fontSize: 11, marginBottom: 8, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
                <div style={{ fontWeight: 600 }}>{post.type.toUpperCase()} · {statusBadge(post.status)}</div>
                <div>{post.text}</div>
                {post.mediaNames.length ? <div>media: {post.mediaNames.join(', ')}</div> : null}
                <div>run count: {post.runCount} · recurrence: {post.recurrence}</div>
                <div>next run: {formatTime(post.scheduledAt)}</div>
                {post.mentions.length ? <div>mentions: {post.mentions.join(', ')}</div> : null}
                {post.lastError ? <div style={{ color: '#b00020' }}>last error: {post.lastError}</div> : null}
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button disabled={isBusy} onClick={() => { void triggerNow(post.id); }}>Trigger now</button>
                  <button disabled={isBusy} onClick={() => { void cancelSchedule(post.id); }}>Cancel</button>
                  <button disabled={isBusy} onClick={() => { void deletePost(post.id); }}>Delete</button>
                </div>
              </div>
            ))
            : <div style={{ fontSize: 11, opacity: 0.7 }}>No scheduled status</div>}
        </div>
      ) : null}

      {tab === 'activities' ? (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
            <button disabled={isBusy} onClick={() => { void runPluginCommand('CLEAR_ACTIVITIES'); }}>Clear activities</button>
            <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
          </div>
          <div style={{ maxHeight: 220, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {latestActivities.length
              ? latestActivities.map((entry) => (
                <div key={entry.id} style={{ fontSize: 11, marginBottom: 4 }}>
                  [{new Date(entry.at).toLocaleTimeString()}] {entry.action} · {entry.note}
                </div>
              ))
              : <div style={{ fontSize: 11, opacity: 0.7 }}>No activities</div>}
          </div>

          <div style={{ marginTop: 8, maxHeight: 180, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {sortedPosts.length
              ? sortedPosts.slice(0, 20).map((post) => (
                <div key={post.id} style={{ fontSize: 11, marginBottom: 6 }}>
                  {statusBadge(post.status)} · {post.type} · {formatTime(post.createdAt)}
                  <button style={{ marginLeft: 8 }} disabled={isBusy} onClick={() => { void deletePost(post.id); }}>Delete</button>
                </div>
              ))
              : <div style={{ fontSize: 11, opacity: 0.7 }}>No post history</div>}
          </div>
        </div>
      ) : null}

      {tab === 'analytics' ? (
        <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
          <button disabled={isBusy} onClick={() => { void runPluginCommand('REFRESH_ANALYTICS'); }}>Refresh analytics</button>

          <div style={{ fontSize: 12, fontWeight: 600 }}>By type</div>
          <div style={{ fontSize: 11 }}>
            {(status?.analytics.byType ?? []).map((row) => `${row.type}: ${row.count}`).join(' | ') || 'n/a'}
          </div>

          <div style={{ fontSize: 12, fontWeight: 600 }}>By visibility</div>
          <div style={{ fontSize: 11 }}>
            {(status?.analytics.byVisibility ?? []).map((row) => `${row.visibility}: ${row.count}`).join(' | ') || 'n/a'}
          </div>

          <div style={{ fontSize: 12, fontWeight: 600 }}>Last 7 days</div>
          <div style={{ maxHeight: 140, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {(status?.analytics.recentDaily ?? []).map((row) => (
              <div key={row.date} style={{ fontSize: 11 }}>
                {row.date}: published={row.published} | failed={row.failed}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
