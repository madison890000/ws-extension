import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type VoiceProfileStatus = 'training' | 'ready' | 'failed';
type CloneTaskStatus = 'pending' | 'completed' | 'failed';

interface VoiceProfile {
  id: string;
  name: string;
  language: string;
  createdAt: number;
  sampleCount: number;
  status: VoiceProfileStatus;
  updatedAt: number;
}

interface CloneTask {
  id: string;
  profileId: string;
  text: string;
  status: CloneTaskStatus;
  createdAt: number;
  updatedAt: number;
  outputPreview: string;
}

interface VoiceCloningPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

const languages = ['en', 'es', 'fr', 'pt-BR', 'de', 'id'];

function profileBadge(status: VoiceProfileStatus): string {
  if (status === 'ready') return '✅ ready';
  if (status === 'training') return '🛠 training';
  return '⚠ failed';
}

function taskBadge(status: CloneTaskStatus): string {
  if (status === 'completed') return '✅ completed';
  if (status === 'pending') return '🕒 pending';
  return '⚠ failed';
}

export function VoiceCloningPanel({ send }: VoiceCloningPanelProps): JSX.Element {
  const [profiles, setProfiles] = useState<VoiceProfile[]>([]);
  const [tasks, setTasks] = useState<CloneTask[]>([]);
  const [name, setName] = useState('');
  const [language, setLanguage] = useState('en');
  const [sampleCount, setSampleCount] = useState(3);
  const [profileId, setProfileId] = useState('');
  const [text, setText] = useState('Hello from cloned voice');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (command: string, payload?: unknown): Promise<unknown | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'voice-cloning',
      command,
      payload
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      setError(null);
      return response.result;
    }

    if (!response.ok) {
      setError(response.message);
    }

    return null;
  };

  const refresh = async (): Promise<void> => {
    const [profilesResult, tasksResult] = await Promise.all([
      run('LIST_VOICE_PROFILES'),
      run('LIST_CLONE_TASKS')
    ]);

    if (profilesResult && typeof profilesResult === 'object' && Array.isArray((profilesResult as { profiles?: unknown[] }).profiles)) {
      setProfiles((profilesResult as { profiles: VoiceProfile[] }).profiles);
    }

    if (tasksResult && typeof tasksResult === 'object' && Array.isArray((tasksResult as { tasks?: unknown[] }).tasks)) {
      setTasks((tasksResult as { tasks: CloneTask[] }).tasks);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const readyProfiles = useMemo(() => profiles.filter((profile) => profile.status === 'ready'), [profiles]);

  useEffect(() => {
    if (!profileId && readyProfiles.length) {
      setProfileId(readyProfiles[0].id);
      return;
    }

    if (profileId && !readyProfiles.some((profile) => profile.id === profileId)) {
      setProfileId(readyProfiles[0]?.id ?? '');
    }
  }, [profileId, readyProfiles]);

  const createProfile = async (): Promise<void> => {
    if (!name.trim()) {
      setError('Voice name is required.');
      return;
    }

    setIsBusy(true);
    try {
      await run('CREATE_VOICE_PROFILE', { name: name.trim(), language, sampleCount });
      setName('');
      setSampleCount(3);
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const createTask = async (): Promise<void> => {
    if (!profileId) {
      setError('Select a ready voice profile first.');
      return;
    }

    if (!text.trim()) {
      setError('Clone text is required.');
      return;
    }

    setIsBusy(true);
    try {
      await run('CLONE_TEXT', { profileId, text: text.trim() });
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const deleteProfile = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await run('DELETE_VOICE_PROFILE', { id });
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const deleteTask = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await run('DELETE_CLONE_TASK', { id });
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const profileMap = useMemo(() => new Map(profiles.map((profile) => [profile.id, profile.name])), [profiles]);

  return (
    <FeaturePanel
      title="Voice Cloning"
      subtitle="Legacy-aligned flow: create voice clone, monitor training status, then create clone tasks with deterministic local mock"
      testId="ws-voice-cloning-panel"
    >
      <div style={{ fontSize: 11, marginBottom: 8, opacity: 0.85 }}>
        Steps: 1) create voice profile with 3-10 samples, 2) wait until status becomes ready, 3) run clone task. Tip: include <code>[fail]</code> in name/text to simulate training/task failures.
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Voice name</label>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="My support voice" />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Language</label>
            <select value={language} onChange={(event) => setLanguage(event.target.value)} style={{ width: '100%' }}>
              {languages.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 600 }}>Sample count (3-10)</label>
            <input
              type="number"
              min={3}
              max={10}
              value={sampleCount}
              onChange={(event) => setSampleCount(Math.max(3, Math.min(10, Number(event.target.value) || 3)))}
              style={{ width: '100%' }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button disabled={isBusy} onClick={() => { void createProfile(); }}>Create voice clone</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh status</button>
      </div>

      <div style={{ marginTop: 8, maxHeight: 160, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {profiles.length
          ? profiles.map((profile) => (
            <div key={profile.id} style={{ fontSize: 11, marginBottom: 8, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
              <div style={{ fontWeight: 600 }}>{profile.name} · {profileBadge(profile.status)}</div>
              <div>lang={profile.language} | samples={profile.sampleCount}</div>
              <div>updated: {new Date(profile.updatedAt).toLocaleString()}</div>
              <div style={{ marginTop: 4 }}>
                <button disabled={isBusy} onClick={() => { void deleteProfile(profile.id); }}>Delete</button>
              </div>
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No voice profiles yet</div>}
      </div>

      <hr style={{ margin: '10px 0' }} />
      <div style={{ fontWeight: 600, fontSize: 12 }}>Clone text with ready profile</div>

      <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        <select value={profileId} onChange={(event) => setProfileId(event.target.value)}>
          <option value="">Select ready profile</option>
          {readyProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
        </select>

        <textarea value={text} onChange={(event) => setText(event.target.value)} style={{ minHeight: 56 }} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button disabled={isBusy || !profileId} onClick={() => { void createTask(); }}>Create clone task</button>
      </div>

      <div style={{ marginTop: 8, maxHeight: 180, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {tasks.length
          ? tasks.map((task) => (
            <div key={task.id} style={{ fontSize: 11, marginBottom: 8, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
              <div style={{ fontWeight: 600 }}>{taskBadge(task.status)} · {profileMap.get(task.profileId) ?? task.profileId}</div>
              <div>text: {task.text}</div>
              <div>preview: {task.outputPreview}</div>
              <div>updated: {new Date(task.updatedAt).toLocaleString()}</div>
              <div style={{ marginTop: 4 }}>
                <button disabled={isBusy} onClick={() => { void deleteTask(task.id); }}>Delete</button>
              </div>
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No clone tasks yet</div>}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
