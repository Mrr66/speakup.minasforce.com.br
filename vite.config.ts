import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      Pragma: 'no-cache',
      Expires: '0',
    },
    allowedHosts: ['dev_local.minasforce.com.br'],
    proxy: {
      '/api': 'http://127.0.0.1:3001',
    },
    hmr: {
      protocol: 'wss',
      host: 'dev_local.minasforce.com.br',
      clientPort: 443,
    },
  },
})
