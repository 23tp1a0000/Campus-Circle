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
    server: { port: 5173 },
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
