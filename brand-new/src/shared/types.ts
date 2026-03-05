export type HealthStatus = 'booting' | 'ready' | 'degraded';

export type RuntimeRequest =
  | { type: 'PING'; sentAt: number }
  | { type: 'GET_HEALTH' };

export type RuntimeResponse =
  | { ok: true; type: 'PONG'; serverTime: number; sentAt: number }
  | {
      ok: true;
      type: 'HEALTH';
      installedAt?: number;
      lastHeartbeatAt?: number;
      serviceWorkerAliveAt: number;
      status: HealthStatus;
    }
  | { ok: false; error: string };

export interface UiSnapshot {
  isLoggedIn: boolean;
  activeChatTitle: string;
  unreadChats: number;
  busStatus: 'healthy' | 'down';
  latencyMs?: number;
  generatedAt: number;
}
