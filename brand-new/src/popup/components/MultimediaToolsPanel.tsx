import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type TaskType = 'image' | 'sticker' | 'audio' | 'video' | 'document';
type TaskStatus = 'pending' | 'completed' | 'failed';

interface MediaTask {
  id: string;
  type: TaskType;
  prompt: string;
  status: TaskStatus;
  createdAt: number;
  updatedAt: number;
  outputPreview: string;
  sourceName: string;
  sourceSize: number;
  sourceMimeType: string;
  compression: {
    enabled: boolean;
    quality: number;
  };
}

interface MultimediaStatus {
  enabled: boolean;
  health: string;
  tasks: MediaTask[];
  total: number;
  pending: number;
  completed: number;
  failed: number;
}

interface MultimediaToolsPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

interface LocalFileItem {
  id: string;
  file: File;
  type: TaskType;
  previewUrl: string | null;
}

function inferTaskType(file: File): TaskType {
  const mime = file.type.toLowerCase();
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (mime.includes('webp')) return 'sticker';
  return 'document';
}

function formatBytes(size: number): string {
  if (size <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024)));
  const value = size / Math.pow(1024, index);
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[index]}`;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString();
}

export function MultimediaToolsPanel({ send }: MultimediaToolsPanelProps): JSX.Element {
  const [prompt, setPrompt] = useState('Legacy multimedia mock task');
  const [quality, setQuality] = useState(0.7);
  const [enableCompression, setEnableCompression] = useState(true);
  const [localFiles, setLocalFiles] = useState<LocalFileItem[]>([]);
  const [status, setStatus] = useState<MultimediaStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const hasPending = (status?.pending ?? 0) > 0;
  const failedTasks = useMemo(() => (status?.tasks ?? []).filter((task) => task.status === 'failed'), [status]);

  const refresh = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'multimedia-tools',
      command: 'GET_STATUS'
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      setStatus(response.result as MultimediaStatus);
      setError(null);
      return;
    }

    if (!response.ok) {
      setError(response.message);
    }
  };

  const importFiles = (event: ChangeEvent<HTMLInputElement>): void => {
    const selected = Array.from(event.target.files ?? []);
    const nextItems: LocalFileItem[] = selected.map((file) => {
      const type = inferTaskType(file);
      const previewUrl = file.type.startsWith('image/') || file.type.startsWith('video/') || file.type.startsWith('audio/')
        ? URL.createObjectURL(file)
        : null;

      return {
        id: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        type,
        previewUrl
      };
    });

    setLocalFiles(nextItems);
  };

  const createTasks = async (): Promise<void> => {
    if (!localFiles.length) return;

    setIsRunning(true);
    try {
      for (const item of localFiles) {
        const response = await send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'multimedia-tools',
          command: 'CREATE_MEDIA_TASK',
          payload: {
            type: item.type,
            prompt: `${prompt} · ${item.file.name}`,
            sourceName: item.file.name,
            sourceSize: item.file.size,
            sourceMimeType: item.file.type,
            compression: {
              enabled: enableCompression && (item.type === 'image' || item.type === 'video'),
              quality
            }
          }
        });

        if (!response.ok) {
          setError(response.message);
          return;
        }
      }

      await refresh();
    } finally {
      setIsRunning(false);
    }
  };

  const retryFailed = async (): Promise<void> => {
    if (!failedTasks.length) return;

    setIsRunning(true);
    try {
      for (const task of failedTasks) {
        const response = await send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'multimedia-tools',
          command: 'RETRY_MEDIA_TASK',
          payload: { id: task.id }
        });

        if (!response.ok) {
          setError(response.message);
          return;
        }
      }

      await refresh();
    } finally {
      setIsRunning(false);
    }
  };

  const deleteTask = async (taskId: string): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'multimedia-tools',
      command: 'DELETE_MEDIA_TASK',
      payload: { id: taskId }
    });

    if (!response.ok) {
      setError(response.message);
      return;
    }

    await refresh();
  };

  return (
    <FeaturePanel
      title="Multimedia Tools"
      subtitle="Legacy-aligned flow: file selection -> preview/compression -> task queue -> status/preview"
      testId="ws-multimedia-tools-panel"
    >
      <label style={{ fontSize: 12, fontWeight: 600 }}>Upload media files</label>
      <input
        type="file"
        multiple
        onChange={importFiles}
        style={{ marginTop: 6, width: '100%' }}
      />

      <div style={{ marginTop: 8, fontSize: 11 }}>
        Selected: {localFiles.length}
      </div>

      <label style={{ fontSize: 12, fontWeight: 600, marginTop: 8, display: 'block' }}>Task prompt</label>
      <input
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        style={{ marginTop: 6, width: '100%' }}
      />

      <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ fontSize: 12 }}>
          <input
            type="checkbox"
            checked={enableCompression}
            onChange={(event) => setEnableCompression(event.target.checked)}
          />
          {' '}Enable compression (image/video)
        </label>
        <label style={{ fontSize: 12 }}>
          Quality: {quality.toFixed(2)}
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            style={{ marginLeft: 8 }}
          />
        </label>
      </div>

      <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 140, overflow: 'auto' }}>
        {localFiles.length === 0 ? (
          <div style={{ fontSize: 11, opacity: 0.7 }}>No file selected</div>
        ) : (
          localFiles.map((item) => (
            <div key={item.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
              <div style={{ fontSize: 11, width: 64 }}>{item.type}</div>
              <div style={{ fontSize: 11, flex: 1, minWidth: 0 }}>
                <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.file.name}</div>
                <div style={{ opacity: 0.7 }}>{formatBytes(item.file.size)}</div>
              </div>
              {item.previewUrl ? <a style={{ fontSize: 11 }} href={item.previewUrl} target="_blank" rel="noreferrer">Preview</a> : null}
            </div>
          ))
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button disabled={isRunning || localFiles.length === 0} onClick={() => { void createTasks(); }}>Create tasks</button>
        <button disabled={isRunning || failedTasks.length === 0} onClick={() => { void retryFailed(); }}>Retry failed</button>
        <button disabled={isRunning || hasPending} onClick={() => { void refresh(); }}>Refresh status</button>
      </div>

      <div style={{ marginTop: 10, fontSize: 11 }}>
        Queue: total {status?.total ?? 0} | pending {status?.pending ?? 0} | completed {status?.completed ?? 0} | failed {status?.failed ?? 0}
      </div>

      <div style={{ marginTop: 8, border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 180, overflow: 'auto' }}>
        {status?.tasks?.length ? (
          status.tasks.map((task) => (
            <div key={task.id} style={{ borderBottom: '1px solid #f1f1f1', paddingBottom: 6, marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 600 }}>{task.sourceName}</div>
                <div style={{ fontSize: 11 }}>{task.status}</div>
              </div>
              <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>
                {task.type} · {formatBytes(task.sourceSize)} · compression {task.compression.enabled ? `on (${task.compression.quality.toFixed(2)})` : 'off'}
              </div>
              <div style={{ fontSize: 11, opacity: 0.8 }}>Updated: {formatTime(task.updatedAt)}</div>
              <div style={{ marginTop: 4, display: 'flex', gap: 8 }}>
                <a style={{ fontSize: 11 }} href={task.outputPreview} target="_blank" rel="noreferrer">Result preview</a>
                <button style={{ fontSize: 11 }} onClick={() => { void deleteTask(task.id); }}>Delete</button>
              </div>
            </div>
          ))
        ) : (
          <div style={{ fontSize: 11, opacity: 0.7 }}>No multimedia tasks</div>
        )}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}
