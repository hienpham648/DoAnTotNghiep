import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // Gói lớn nhất là thư viện xuất Excel, chỉ tải khi quản trị viên bấm "Xuất Excel" nên không cần cảnh báo
    chunkSizeWarningLimit: 1000,
  },
  server: {
    // Mở cho các máy cùng mạng Wi-Fi (thử trên điện thoại): mở http://<địa chỉ IP của máy tính>:5173
    host: true,
    // Chuyển các lời gọi /api sang backend Spring Boot, để web và backend coi như cùng một địa chỉ
    proxy: {
      '/api': 'http://localhost:8080',
      // WebSocket (tin nhắn, thông báo tức thì) cũng đi qua API Gateway
      '/ws': { target: 'http://localhost:8080', ws: true },
    },
  },
})
