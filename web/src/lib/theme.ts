// Chế độ sáng / tối. Lần đầu theo cài đặt của máy; người dùng bấm đổi thì nhớ lựa chọn.
// index.html có một đoạn script nhỏ áp dụng chế độ trước khi trang hiện, để không bị nháy màu.

export type Theme = 'light' | 'dark'

const KEY = 'viecsv.theme'

export function getTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Trình duyệt chặn localStorage: theo cài đặt của máy
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Không lưu được thì chỉ áp dụng cho lần mở trang này
  }
}
