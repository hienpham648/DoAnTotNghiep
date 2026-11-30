import { API_ORIGIN } from './api'

/** File cài app Android, đặt trên máy chủ của hệ thống (chạy web trên máy thì lấy từ bản trên Internet). */
export const APP_FILE_URL = `${API_ORIGIN || 'https://viecsv-api.duckdns.org'}/downloads/ViecSV.apk`

/** Trang tải app. Mã QR trên web laptop trỏ tới trang này nên đổi bản app không phải đổi mã QR. */
export const APP_PAGE = '/download-app'

/** Người dùng đang mở web bằng gì: điện thoại Android tải được app, iPhone thì chưa có app, máy tính thì quét mã. */
export function device(): 'android' | 'ios' | 'computer' {
  const ua = navigator.userAgent
  if (/Android/i.test(ua)) return 'android'
  // iPad đời mới tự nhận là máy Mac, phân biệt bằng màn hình cảm ứng
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  return 'computer'
}
