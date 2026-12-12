import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Standalone playground of the graph package:
// `pnpm exec vite --config playground/vite.config.mts`
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: {
    host: true,
    port: 5180,
    allowedHosts: true,
  },
})
