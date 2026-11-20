import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const apiOrigin = (loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL ?? '').replace(/\/+$/, '')
  return {
  plugins: [
    react(),
    tailwindcss(),
    {
      // Web (Vercel) và API ở hai nơi: mở sẵn kết nối tới API ngay khi tải trang để lời gọi đầu tiên đỡ mất thời gian bắt tay HTTPS
      name: 'preconnect-api',
      transformIndexHtml: () => apiOrigin
        ? [{ tag: 'link', attrs: { rel: 'preconnect', href: apiOrigin, crossorigin: '' }, injectTo: 'head-prepend' as const }]
        : [],
    },
  ],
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
}
})
