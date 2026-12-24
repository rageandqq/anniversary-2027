import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages project site: https://<user>.github.io/anniversary-2027/
// If the repository is renamed, update base to '/<repo-name>/'.
export default defineConfig({
  plugins: [react()],
  base: '/anniversary-2027/',
  server: {
    allowedHosts: ['.trycloudflare.com'],
  },
})
