import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Chuyển các lời gọi /api sang backend Spring Boot, để web và backend coi như cùng một địa chỉ
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
