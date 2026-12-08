import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createFrontendCspPlugin } from './scripts/frontend-csp.mjs'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '')
  const apiBaseUrl = env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'

  return {
    plugins: [
      react(),
      // The API cannot protect the separately-hosted SPA document with a CSP
      // header of its own. Embed the policy in production index.html instead.
      createFrontendCspPlugin({ apiBaseUrl, enabled: mode === 'production' }),
    ],
    server: {
      port: 5173,
      // Bind all interfaces so the dev server works inside containers, VMs and
      // hosted/preview environments (not just on the developer's localhost).
      host: '0.0.0.0',
      // The dev server is reached through a proxy host when the app runs in a
      // container/preview environment. Vite rejects unknown Host headers (DNS
      // rebinding protection) with "Blocked request", which would make the app
      // unreachable. Set VITE_ALLOWED_HOSTS (comma-separated) to allow specific
      // hosts, or VITE_ALLOW_ALL_HOSTS=true in a trusted, non-public sandbox.
      allowedHosts:
        env.VITE_ALLOW_ALL_HOSTS === 'true'
          ? true
          : (env.VITE_ALLOWED_HOSTS || 'localhost,127.0.0.1')
              .split(',')
              .map((h) => h.trim())
              .filter(Boolean),
      // The API is same-machine in development; proxy so the browser can call a
      // relative /api path and avoid CORS entirely in proxied environments.
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_TARGET || 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    // The project uses .js files for React components (JSX), not .jsx —
    // esbuild only treats .jsx/.tsx as JSX by default. Vite's esbuild plugin
    // also has its OWN hardcoded default exclude of /\.js$/, which still
    // applies unless overridden here — so `exclude: []` is required, not
    // just `include`, or every .js file is silently skipped by this transform.
    esbuild: {
      loader: 'jsx',
      include: /src\/.*\.js$/,
      exclude: [],
    },
    optimizeDeps: {
      esbuildOptions: {
        loader: { '.js': 'jsx' },
      },
    },
  }
})
