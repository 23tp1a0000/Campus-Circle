import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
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
})
