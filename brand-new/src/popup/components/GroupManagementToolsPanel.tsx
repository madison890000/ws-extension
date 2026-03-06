import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

interface GroupRecord {
  groupId: string;
  name: string;
  members: string[];
  tags: string[];
  updatedAt: number;
}

interface GroupLinkToolRecord {
  id: string;
  name: string;
  groupIds: string[];
  links: string[];
  alwaysSameGroup: boolean;
  deleteWhenFull: boolean;
  maxParticipants: number;
  updatedAt: number;
}

interface BatchOperationLog {
  id: string;
  mode: 'add' | 'remove';
  selectedGroupIds: string[];
  members: string[];
  successGroups: string[];
  failedGroups: string[];
  processed: number;
  total: number;
  startedAt: number;
  finishedAt: number;
}

interface GroupManagementStatus {
  groups: number;
  members: number;
  lastUpdatedAt: number | null;
  groupsList: GroupRecord[];
  linkTools: GroupLinkToolRecord[];
  batchLogs: BatchOperationLog[];
  mock: {
    sampleMembers: string[];
  };
}

interface GroupManagementToolsPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function formatTime(timestamp: number | null): string {
  if (!timestamp) return 'n/a';
  return new Date(timestamp).toLocaleString();
}

function parseByDelimiter(raw: string): string[] {
  return raw.split(/[\n,;\t]+/g).map((item) => item.trim()).filter(Boolean);
}

function toggleSelection(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

const initialForm = {
  id: null as string | null,
  name: 'Main campaign link',
  groupIds: [] as string[],
  linksText: '',
  alwaysSameGroup: false,
  deleteWhenFull: false,
  maxParticipants: 1024
};

export function GroupManagementToolsPanel({ send }: GroupManagementToolsPanelProps): JSX.Element {
  const [status, setStatus] = useState<GroupManagementStatus | null>(null);
  const [activeTab, setActiveTab] = useState<'links' | 'members'>('links');
  const [linkForm, setLinkForm] = useState(initialForm);
  const [memberInput, setMemberInput] = useState('');
  const [batchGroupIds, setBatchGroupIds] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState<'add' | 'remove'>('add');
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const linkLines = useMemo(() => parseByDelimiter(linkForm.linksText), [linkForm.linksText]);
  const memberList = useMemo(() => parseByDelimiter(memberInput), [memberInput]);

  const run = async (command: string, payload?: unknown): Promise<unknown> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'group-management-tools',
      command,
      payload
    });

    if (!response.ok) {
      throw new Error(response.message);
    }

    if (response.type === 'PLUGIN_RESULT') {
      return response.result;
    }

    return null;
  };

  const refresh = async (): Promise<void> => {
    const result = await run('GET_STATUS');
    setStatus(result as GroupManagementStatus);
    setError(null);
  };

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    const defaultIds = (status?.groupsList ?? []).slice(0, 2).map((group) => group.groupId);
    if (batchGroupIds.length === 0 && defaultIds.length > 0) {
      setBatchGroupIds(defaultIds);
      setLinkForm((prev) => ({ ...prev, groupIds: prev.groupIds.length ? prev.groupIds : defaultIds }));
    }
  }, [status, batchGroupIds.length]);

  const captureLinks = async (): Promise<void> => {
    if (linkForm.groupIds.length === 0) {
      setError('Select at least one group before capture.');
      return;
    }

    setIsBusy(true);
    try {
      const result = await run('CAPTURE_GROUP_LINKS', { groupIds: linkForm.groupIds }) as { links: string[] };
      setLinkForm((prev) => ({ ...prev, linksText: result.links.join('\n') }));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const saveLinkTool = async (): Promise<void> => {
    if (!linkForm.name.trim()) {
      setError('Name is required.');
      return;
    }

    if (!linkLines.length) {
      setError('At least one group link is required.');
      return;
    }

    setIsBusy(true);
    try {
      await run('UPSERT_LINK_TOOL', {
        id: linkForm.id,
        name: linkForm.name,
        groupIds: linkForm.groupIds,
        links: linkLines,
        alwaysSameGroup: linkForm.alwaysSameGroup,
        deleteWhenFull: linkForm.deleteWhenFull,
        maxParticipants: linkForm.maxParticipants
      });
      setLinkForm(initialForm);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const editLinkTool = (item: GroupLinkToolRecord): void => {
    setLinkForm({
      id: item.id,
      name: item.name,
      groupIds: item.groupIds,
      linksText: item.links.join('\n'),
      alwaysSameGroup: item.alwaysSameGroup,
      deleteWhenFull: item.deleteWhenFull,
      maxParticipants: item.maxParticipants
    });
    setActiveTab('links');
  };

  const deleteLinkTool = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await run('DELETE_LINK_TOOL', { groupId: id });
      if (linkForm.id === id) setLinkForm(initialForm);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const runBatchMemberAction = async (): Promise<void> => {
    if (!memberList.length) {
      setError('Provide members for batch operation.');
      return;
    }

    if (!batchGroupIds.length) {
      setError('Select at least one target group.');
      return;
    }

    setIsBusy(true);
    try {
      await run('RUN_MEMBER_BATCH', {
        mode: batchMode,
        groupIds: batchGroupIds,
        members: memberList
      });
      setBatchModalOpen(false);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Group Management Tools"
      subtitle="Legacy-aligned flow: capture group links -> save/edit/delete tool profiles -> member batch operations"
      testId="ws-group-management-tools-panel"
    >
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <button disabled={isBusy} onClick={() => setActiveTab('links')}>Group links</button>
        <button disabled={isBusy} onClick={() => setActiveTab('members')}>Member tools</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
      </div>

      {activeTab === 'links' ? (
        <>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Link profile name</div>
          <input
            value={linkForm.name}
            onChange={(event) => setLinkForm((prev) => ({ ...prev, name: event.target.value }))}
            placeholder="Campaign / batch name"
          />

          <div style={{ marginTop: 10, border: '1px solid #eee', borderRadius: 6, padding: 8, maxHeight: 120, overflow: 'auto' }}>
            {(status?.groupsList ?? []).map((group) => (
              <label key={group.groupId} style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={linkForm.groupIds.includes(group.groupId)}
                  onChange={() => setLinkForm((prev) => ({ ...prev, groupIds: toggleSelection(prev.groupIds, group.groupId) }))}
                  style={{ marginRight: 6 }}
                />
                {group.name} ({group.members.length} members)
              </label>
            ))}
          </div>

          <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button disabled={isBusy || !linkForm.groupIds.length} onClick={() => { void captureLinks(); }}>Capture group links</button>
          </div>

          <textarea
            value={linkForm.linksText}
            onChange={(event) => setLinkForm((prev) => ({ ...prev, linksText: event.target.value }))}
            style={{ width: '100%', minHeight: 90, marginTop: 8 }}
            placeholder="Paste / captured invite links"
          />

          <div style={{ display: 'grid', gap: 6, marginTop: 8, fontSize: 12 }}>
            <label>
              <input
                type="checkbox"
                checked={linkForm.alwaysSameGroup}
                onChange={(event) => setLinkForm((prev) => ({ ...prev, alwaysSameGroup: event.target.checked }))}
                style={{ marginRight: 6 }}
              />
              Always route to same group
            </label>
            <label>
              <input
                type="checkbox"
                checked={linkForm.deleteWhenFull}
                onChange={(event) => setLinkForm((prev) => ({ ...prev, deleteWhenFull: event.target.checked }))}
                style={{ marginRight: 6 }}
              />
              Mark full groups for cleanup
            </label>
            <label>
              Max participants
              <input
                type="number"
                min={100}
                max={4096}
                value={linkForm.maxParticipants}
                onChange={(event) => setLinkForm((prev) => ({ ...prev, maxParticipants: Number(event.target.value || 1024) }))}
                style={{ marginLeft: 8, width: 90 }}
              />
            </label>
          </div>

          <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button disabled={isBusy} onClick={() => { void saveLinkTool(); }}>{linkForm.id ? 'Update profile' : 'Save profile'}</button>
            <button disabled={isBusy || !linkForm.id} onClick={() => setLinkForm(initialForm)}>Reset</button>
          </div>

          <div style={{ marginTop: 8, maxHeight: 140, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {status?.linkTools?.length
              ? status.linkTools.map((item) => (
                <div key={item.id} style={{ fontSize: 11, marginBottom: 6, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
                  <div style={{ fontWeight: 600 }}>{item.name}</div>
                  <div>groups: {item.groupIds.length} | links: {item.links.length} | max: {item.maxParticipants}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button disabled={isBusy} onClick={() => editLinkTool(item)}>Edit</button>
                    <button disabled={isBusy} onClick={() => { void deleteLinkTool(item.id); }}>Delete</button>
                  </div>
                </div>
              ))
              : <div style={{ fontSize: 11, opacity: 0.7 }}>No saved group-link profile</div>}
          </div>
        </>
      ) : (
        <>
          <div style={{ fontSize: 12, fontWeight: 600 }}>Members input</div>
          <textarea
            value={memberInput}
            onChange={(event) => setMemberInput(event.target.value)}
            style={{ width: '100%', minHeight: 70, marginTop: 6 }}
            placeholder="One member number per line (or comma separated)"
          />

          <div style={{ marginTop: 8, fontSize: 11 }}>
            Parsed members: {memberList.length} | quick fill: {(status?.mock.sampleMembers ?? []).join(', ')}
          </div>

          <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button disabled={isBusy} onClick={() => { setBatchMode('add'); setBatchModalOpen(true); }}>Batch add members</button>
            <button disabled={isBusy} onClick={() => { setBatchMode('remove'); setBatchModalOpen(true); }}>Batch remove members</button>
          </div>

          <div style={{ marginTop: 8, maxHeight: 140, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {status?.batchLogs?.length
              ? status.batchLogs.map((log) => (
                <div key={log.id} style={{ fontSize: 11, marginBottom: 5 }}>
                  [{new Date(log.finishedAt).toLocaleTimeString()}] {log.mode} / groups {log.successGroups.length}/{log.total} / members {log.members.length}
                </div>
              ))
              : <div style={{ fontSize: 11, opacity: 0.7 }}>No batch run logs</div>}
          </div>
        </>
      )}

      <div style={{ marginTop: 8, fontSize: 11 }}>
        Groups: {status?.groups ?? 0} | Members: {status?.members ?? 0} | Last update: {formatTime(status?.lastUpdatedAt ?? null)}
      </div>

      {batchModalOpen ? (
        <div style={{ marginTop: 10, border: '1px solid #ccc', borderRadius: 8, padding: 10, background: '#fafafa' }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Batch operation ({batchMode})</div>
          <div style={{ maxHeight: 110, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
            {(status?.groupsList ?? []).map((group) => (
              <label key={group.groupId} style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                <input
                  type="checkbox"
                  checked={batchGroupIds.includes(group.groupId)}
                  onChange={() => setBatchGroupIds((prev) => toggleSelection(prev, group.groupId))}
                  style={{ marginRight: 6 }}
                />
                {group.name}
              </label>
            ))}
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
            <button disabled={isBusy} onClick={() => { void runBatchMemberAction(); }}>Run batch</button>
            <button disabled={isBusy} onClick={() => setBatchModalOpen(false)}>Cancel</button>
          </div>
        </div>
      ) : null}

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
