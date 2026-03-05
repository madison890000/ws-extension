import React from 'react';
import { createRoot } from 'react-dom/client';
import { RuntimeMonitorApp } from './App';

const ROOT_ID = 'ws-brand-new-root';
const INIT_FLAG = '__WS_BRAND_NEW_CONTENT_BOOTSTRAPPED__';

declare global {
  interface Window {
    __WS_BRAND_NEW_CONTENT_BOOTSTRAPPED__?: boolean;
  }
}

function ensureRoot(): HTMLDivElement {
  let root = document.getElementById(ROOT_ID) as HTMLDivElement | null;
  if (root) return root;

  root = document.createElement('div');
  root.id = ROOT_ID;
  root.style.cssText = [
    'position:fixed',
    'right:16px',
    'bottom:16px',
    'z-index:999999',
    'background:#111b21',
    'color:#e9edef',
    'padding:10px 12px',
    'border-radius:10px',
    'font-family:system-ui,sans-serif',
    'font-size:12px',
    'box-shadow:0 4px 14px rgba(0,0,0,.35)',
    'min-width:280px',
    'max-width:320px',
    'line-height:1.4'
  ].join(';');

  document.body.appendChild(root);
  return root;
}

function mountWhenBodyReady(): void {
  if (window[INIT_FLAG]) return;
  if (!document.body) return;

  window[INIT_FLAG] = true;
  const mountNode = ensureRoot();
  createRoot(mountNode).render(
    <React.StrictMode>
      <RuntimeMonitorApp />
    </React.StrictMode>
  );
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    mountWhenBodyReady();
  }, { once: true });
} else {
  mountWhenBodyReady();
}