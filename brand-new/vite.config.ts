import { defineConfig } from 'vite';
import { resolve } from 'node:path';

const buildStamp = new Date().toISOString();
const appVersion = process.env.npm_package_version ?? '0.0.0';

export default defineConfig({
  define: {
    __BUILD_STAMP__: JSON.stringify(buildStamp),
    __APP_VERSION__: JSON.stringify(appVersion)
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        content: resolve(__dirname, 'src/content/main.tsx'),
        background: resolve(__dirname, 'src/background/main.ts'),
        popup: resolve(__dirname, 'popup.html'),
        options: resolve(__dirname, 'options.html')
      },
      output: {
        entryFileNames: 'assets/[name].js'
      }
    }
  }
});
