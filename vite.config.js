import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': '/src' }
  },
  server: {
    port: 3004,
    proxy: {
      '/api': 'http://localhost:3005',
      '/uploads': 'http://localhost:3005'
    }
  }
})
