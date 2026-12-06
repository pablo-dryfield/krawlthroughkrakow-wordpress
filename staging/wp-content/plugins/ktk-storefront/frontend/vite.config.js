import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiOrigin = env.KTK_DEV_API_ORIGIN || 'https://omni-lodge.com';
  const apiPath = env.KTK_DEV_API_PATH || '/api/storefront';
  const preactDir = resolve(import.meta.dirname, 'node_modules/preact');
  const preactLicense = readFileSync(resolve(preactDir, 'LICENSE'), 'utf8');
  if (JSON.parse(readFileSync(resolve(preactDir, 'package.json'), 'utf8')).version !== '11.3.0'
    || createHash('sha256').update(preactLicense).digest('hex') !== '1fe6958409c8c257a70c587a18b6f7f412b179b456630790d30b2ec9a8e4b7d4') {
    throw new Error('Reviewed Preact version and complete license required');
  }
  const vendorBanner = '/*! Preact 11.3.0\n' + preactLicense + '\n*/';
  const compatibilityAliases = [
    { find: /^react-dom\/client$/, replacement: resolve(preactDir, 'compat/client.mjs') },
    { find: /^react-dom$/, replacement: resolve(preactDir, 'compat/dist/compat.mjs') },
    { find: /^react\/jsx-runtime$/, replacement: resolve(preactDir, 'compat/jsx-runtime.mjs') },
    { find: /^react\/jsx-dev-runtime$/, replacement: resolve(preactDir, 'compat/jsx-dev-runtime.mjs') },
    { find: /^react$/, replacement: resolve(preactDir, 'compat/dist/compat.mjs') },
  ];
  // Keep the entire vendor notice after minification, with executable code unchanged.
  const vendorLicense = {
    name: 'ktk-preact-license', enforce: 'post',
    generateBundle(_options, bundle) {
      const entry = bundle['storefront.js'];
      if (!entry || entry.type !== 'chunk' || entry.code.includes(vendorBanner)) {
        throw new Error('One complete storefront entry required');
      }
      entry.code = vendorBanner + '\n' + entry.code;
    },
  };


  return {
    base: './',
    plugins: [react(), vendorLicense],
    resolve: { alias: compatibilityAliases },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/ktk-api': {
          target: apiOrigin,
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/ktk-api/, apiPath),
        },
      },
    },
    build: {
      outDir: resolve(import.meta.dirname, '../assets'),
      emptyOutDir: true,
      rollupOptions: {
        input: resolve(import.meta.dirname, 'src/main.jsx'),
        output: {
          entryFileNames: 'storefront.js',
          chunkFileNames: 'storefront-[hash].js',
          assetFileNames: (assetInfo) => {
            if (assetInfo.names?.some((name) => name.endsWith('.css'))) return 'storefront.css';
            if (assetInfo.names?.some((name) => name.endsWith('.woff2'))) {
              return 'storefront-[name][extname]';
            }
            return 'storefront-[hash][extname]';
          },
        },
      },
    },
  };
});
