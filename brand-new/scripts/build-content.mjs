import { build } from 'esbuild';

const buildStamp = new Date().toISOString();
const appVersion = process.env.npm_package_version ?? '0.0.0';

await build({
  entryPoints: ['src/content/main.tsx'],
  outfile: 'dist/assets/content.js',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome114'],
  jsx: 'automatic',
  define: {
    __BUILD_STAMP__: JSON.stringify(buildStamp),
    __APP_VERSION__: JSON.stringify(appVersion)
  },
  legalComments: 'none'
});