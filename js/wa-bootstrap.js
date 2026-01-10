/**
 * WA Bootstrap
 * 作用：等待 WhatsApp Web 完全可用后，再加载 mainscript.js
 */

(function () {
  'use strict';

  if (window.__WA_BOOTSTRAP_STARTED__) return;
  window.__WA_BOOTSTRAP_STARTED__ = true;
  console.info("WA Bootstrap 已启动");
  
  const CONFIG = {
    MAIN_SCRIPT_PATH: 'js/mainscript.js', // 你的原文件路径
    CHECK_INTERVAL: 1000,
    MAX_WAIT: 120000 // 2 分钟，3G 下很重要
  };

  function getExtensionId() {
    const scripts = document.scripts;
    for (const s of scripts) {
      const m = s.src?.match(/chrome-extension:\/\/([^\/]+)/);
      if (m) return m[1];
    }
    return null;
  }

  function isWhatsAppFullyReady() {
    // 1️⃣ chat-list 可交互
    const chatList = document.querySelector('#pane-side');
    return !!chatList;
  }

  function waitForWAReady() {
    return new Promise((resolve, reject) => {
      const start = Date.now();

      const tick = () => {
        if (isWhatsAppFullyReady()) {
          resolve();
          return;
        }

        if (Date.now() - start > CONFIG.MAX_WAIT) {
          reject(new Error('WA ready timeout'));
          return;
        }

        setTimeout(tick, CONFIG.CHECK_INTERVAL);
      };

      tick();
    });
  }

  function loadMainScript() {
    return new Promise((resolve, reject) => {
      if (window.__MAIN_SCRIPT_LOADED__) {
        resolve();
        return;
      }

      const extId = getExtensionId();
      if (!extId) {
        reject(new Error('Extension ID not found'));
        return;
      }

      window.postMessage({
        source: 'wa-bootstrap',
        type: 'WA_READY'
      }, '*');
    });
  }

  async function start() {
    try {
      console.log('⏳ Waiting WhatsApp fully ready...');
      await waitForWAReady();

      console.log('🟢 WhatsApp ready, waiting idle slot...');
      requestIdleCallback(
        () => loadMainScript(),
        { timeout: 20000 }
      );
    } catch (err) {
      console.error('❌ WA bootstrap failed:', err);
    }
  }

  start();

  // 🔧 调试 / 兜底
  window.__WA_FORCE_LOAD_MAIN__ = () => {
    console.warn('⚠️ Force loading mainscript.js');
    loadMainScript();
  };
})();
