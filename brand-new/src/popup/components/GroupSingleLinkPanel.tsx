import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

interface SingleLinkGroupMapping {
  groupId: string;
  groupName: string;
  inviteLink: string;
  currentMembers: number;
  maxMembers: number;
  priority: number;
}

interface GroupSingleLinkItem {
  id: string;
  linkId: string;
  title: string;
  description: string;
  distributionStrategy: 'least_members' | 'round_robin' | 'random';
  maxMembersPerGroup: number;
  isActive: boolean;
  groups: SingleLinkGroupMapping[];
  clickCount: number;
  joinCount: number;
  createdAt: number;
  updatedAt: number;
  shareUrl?: string;
}

interface GroupSingleLinkStatus {
  links: GroupSingleLinkItem[];
  stats: {
    total: number;
    active: number;
    inactive: number;
    totalGroups: number;
    lastUpdatedAt: number | null;
  };
  mockGroups: SingleLinkGroupMapping[];
}

interface GroupSingleLinkPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

const initialForm = {
  id: null as string | null,
  title: '',
  description: '',
  distributionStrategy: 'least_members' as 'least_members' | 'round_robin' | 'random',
  maxMembersPerGroup: 256,
  selectedGroupIds: [] as string[]
};

function formatTime(timestamp: number | null): string {
  if (!timestamp) return 'n/a';
  return new Date(timestamp).toLocaleString();
}

function toggleSelection(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function buildShareUrl(link: GroupSingleLinkItem): string {
  return link.shareUrl ?? `https://share.whatsup.plus/join/${encodeURIComponent(link.linkId)}`;
}

export function GroupSingleLinkPanel({ send }: GroupSingleLinkPanelProps): JSX.Element {
  const [status, setStatus] = useState<GroupSingleLinkStatus | null>(null);
  const [form, setForm] = useState(initialForm);
  const [activeLinkId, setActiveLinkId] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (command: string, payload?: unknown): Promise<unknown> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'group-single-link',
      command,
      payload
    });

    if (!response.ok) {
      throw new Error(response.message);
    }

    if (response.type === 'PLUGIN_RESULT') return response.result;
    return null;
  };

  const refresh = async (): Promise<void> => {
    const result = await run('GET_STATUS');
    setStatus(result as GroupSingleLinkStatus);
    setError(null);
  };

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (!status) return;
    if (form.selectedGroupIds.length) return;
    setForm((prev) => ({ ...prev, selectedGroupIds: status.mockGroups.slice(0, 2).map((group) => group.groupId) }));
  }, [status, form.selectedGroupIds.length]);

  const activeLink = useMemo(() => status?.links.find((item) => item.id === activeLinkId) ?? null, [status, activeLinkId]);

  const selectedGroups = useMemo(() => {
    if (!status) return [];
    const selected = new Set(form.selectedGroupIds);
    return status.mockGroups
      .filter((group) => selected.has(group.groupId))
      .map((group, index) => ({ ...group, maxMembers: form.maxMembersPerGroup, priority: form.selectedGroupIds.length - index }));
  }, [form.maxMembersPerGroup, form.selectedGroupIds, status]);

  const saveLink = async (): Promise<void> => {
    if (!form.title.trim()) {
      setError('Title is required.');
      return;
    }

    if (!selectedGroups.length) {
      setError('Select at least one target group.');
      return;
    }

    setIsBusy(true);
    try {
      await run(form.id ? 'UPDATE_LINK' : 'CREATE_LINK', {
        id: form.id,
        title: form.title,
        description: form.description,
        distributionStrategy: form.distributionStrategy,
        maxMembersPerGroup: form.maxMembersPerGroup,
        groups: selectedGroups
      });
      setForm(initialForm);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const editLink = (link: GroupSingleLinkItem): void => {
    setForm({
      id: link.id,
      title: link.title,
      description: link.description,
      distributionStrategy: link.distributionStrategy,
      maxMembersPerGroup: link.maxMembersPerGroup,
      selectedGroupIds: link.groups.map((group) => group.groupId)
    });
    setActiveLinkId(link.id);
  };

  const removeLink = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await run('DELETE_LINK', { id });
      if (form.id === id) setForm(initialForm);
      if (activeLinkId === id) setActiveLinkId(null);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const toggleLink = async (id: string, isActive: boolean): Promise<void> => {
    setIsBusy(true);
    try {
      await run('TOGGLE_LINK', { id, isActive: !isActive });
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const copyUrl = async (url: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setError(null);
    } catch {
      setError('Clipboard copy failed.');
    }
  };

  return (
    <FeaturePanel
      title="Group Single Link"
      subtitle="Legacy-aligned flow: create/edit/revoke single links with group mapping visualization"
      testId="ws-group-single-link-panel"
    >
      <div style={{ fontSize: 11, marginBottom: 8 }}>
        Links: {status?.stats.total ?? 0} | Active: {status?.stats.active ?? 0} | Groups mapped: {status?.stats.totalGroups ?? 0} | Last update: {formatTime(status?.stats.lastUpdatedAt ?? null)}
      </div>

      <div style={{ display: 'grid', gap: 6 }}>
        <input
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
          placeholder="Single link title"
        />
        <input
          value={form.description}
          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
          placeholder="Description (optional)"
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label>
            Strategy{' '}
            <select
              value={form.distributionStrategy}
              onChange={(event) => setForm((prev) => ({ ...prev, distributionStrategy: event.target.value as GroupSingleLinkItem['distributionStrategy'] }))}
            >
              <option value="least_members">Least members</option>
              <option value="round_robin">Round robin</option>
              <option value="random">Random</option>
            </select>
          </label>
          <label>
            Max/group{' '}
            <input
              type="number"
              min={10}
              max={1024}
              value={form.maxMembersPerGroup}
              onChange={(event) => setForm((prev) => ({ ...prev, maxMembersPerGroup: Number(event.target.value || 256) }))}
              style={{ width: 90 }}
            />
          </label>
        </div>
      </div>

      <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 6, padding: 8, maxHeight: 120, overflow: 'auto' }}>
        {(status?.mockGroups ?? []).map((group) => (
          <label key={group.groupId} style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
            <input
              type="checkbox"
              checked={form.selectedGroupIds.includes(group.groupId)}
              onChange={() => setForm((prev) => ({ ...prev, selectedGroupIds: toggleSelection(prev.selectedGroupIds, group.groupId) }))}
              style={{ marginRight: 6 }}
            />
            {group.groupName} ({group.currentMembers}/{form.maxMembersPerGroup})
          </label>
        ))}
      </div>

      <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button disabled={isBusy} onClick={() => { void saveLink(); }}>{form.id ? 'Update link' : 'Create link'}</button>
        <button disabled={isBusy} onClick={() => setForm(initialForm)}>Reset</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
      </div>

      <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 200, overflow: 'auto' }}>
        {status?.links.length
          ? status.links.map((link) => {
            const shareUrl = buildShareUrl(link);
            return (
              <div key={link.id} style={{ fontSize: 11, borderBottom: '1px dashed #eee', paddingBottom: 6, marginBottom: 6 }}>
                <div style={{ fontWeight: 600 }}>{link.title} {link.isActive ? '• active' : '• inactive'}</div>
                <div style={{ marginTop: 2, wordBreak: 'break-all' }}>{shareUrl}</div>
                <div>groups: {link.groups.length} | clicks: {link.clickCount} | joins: {link.joinCount}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                  <button disabled={isBusy} onClick={() => editLink(link)}>Edit</button>
                  <button disabled={isBusy} onClick={() => { void toggleLink(link.id, link.isActive); }}>{link.isActive ? 'Disable' : 'Enable'}</button>
                  <button disabled={isBusy} onClick={() => { void removeLink(link.id); }}>Revoke/Delete</button>
                  <button disabled={isBusy} onClick={() => { void copyUrl(shareUrl); }}>Copy URL</button>
                  <button disabled={isBusy} onClick={() => setActiveLinkId(link.id)}>View mapping</button>
                </div>
              </div>
            );
          })
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No single links yet</div>}
      </div>

      {activeLink ? (
        <div style={{ marginTop: 8, border: '1px solid #ddd', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 6 }}>Group mapping - {activeLink.title}</div>
          {activeLink.groups.map((group) => {
            const ratio = Math.min(100, Math.round((group.currentMembers / Math.max(group.maxMembers, 1)) * 100));
            return (
              <div key={`${activeLink.id}-${group.groupId}`} style={{ fontSize: 11, marginBottom: 6 }}>
                <div>{group.priority}. {group.groupName} ({group.currentMembers}/{group.maxMembers})</div>
                <div style={{ background: '#eee', borderRadius: 999, height: 6, overflow: 'hidden' }}>
                  <div style={{ width: `${ratio}%`, height: '100%', background: ratio > 90 ? '#d14343' : '#3a7' }} />
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {error ? <div style={{ marginTop: 8, color: '#b00020', fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
