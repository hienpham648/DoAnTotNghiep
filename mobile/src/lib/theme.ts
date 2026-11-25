import * as SecureStore from 'expo-secure-store'

// Màu và cỡ chữ lấy theo web (frontend/src/index.css) để hai bản trông cùng một sản phẩm.
// Có hai bảng màu: sáng và tối. Giao diện đang dùng được chọn MỘT LẦN lúc app khởi động (đọc lựa chọn đã lưu),
// nên các bảng kiểu (StyleSheet) dùng thẳng `colors` mà không cần theo dõi đổi giao diện. Đổi giao diện thì app tự
// tải lại để áp dụng (xem setThemeMode).

export type ThemeMode = 'light' | 'dark'

const light = {
  brand50: '#f6effe',
  brand100: '#ecdcfd',
  brand500: '#8a2be8',
  brand600: '#7316d6',
  brand700: '#5d10ad',
  text: '#0f172a',
  textMuted: '#64748b',
  textFaint: '#94a3b8',
  textSoft: '#475569',
  border: '#e2e8f0',
  divider: '#f1f5f9',
  background: '#f5f4f9',
  card: '#ffffff',
  surfaceAlt: '#f8fafc',
  chip: '#f1f5f9',
  danger: '#dc2626',
  success: '#059669',
  warning: '#d97706',
  warningText: '#b45309',
  redBg: '#fef2f2',
  redBorder: '#fecaca',
  redText: '#991b1b',
  redChip: '#fee2e2',
  amberBg: '#fffbeb',
  amberBorder: '#fde68a',
  amberText: '#92400e',
  amberChip: '#fef3c7',
  greenBg: '#ecfdf5',
  greenBorder: '#a7f3d0',
  greenText: '#065f46',
  greenChip: '#d1fae5',
  blueChip: '#dbeafe',
  blueText: '#1e40af',
}

const dark: typeof light = {
  brand50: '#2a1745',
  brand100: '#3a2160',
  brand500: '#a259f2',
  brand600: '#8b3df0',
  brand700: '#c9a8ff',
  text: '#e8ecf6',
  textMuted: '#9aa5bf',
  textFaint: '#6b7690',
  textSoft: '#b6bfd4',
  border: '#2b3350',
  divider: '#222a40',
  background: '#0b0f1a',
  card: '#151a2c',
  surfaceAlt: '#1b2136',
  chip: '#232a42',
  danger: '#f87171',
  success: '#34d399',
  warning: '#fbbf24',
  warningText: '#fbbf24',
  redBg: '#3a1618',
  redBorder: '#6b2226',
  redText: '#fca5a5',
  redChip: '#4a1c1f',
  amberBg: '#3a2d10',
  amberBorder: '#6b5316',
  amberText: '#fcd34d',
  amberChip: '#4a3912',
  greenBg: '#10342a',
  greenBorder: '#1f6b55',
  greenText: '#6ee7b7',
  greenChip: '#14463a',
  blueChip: '#16305c',
  blueText: '#93c5fd',
}

const KEY = 'viecsv.theme'

function savedMode(): ThemeMode {
  try {
    return SecureStore.getItem(KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

/** Giao diện đang dùng (cố định từ lúc app khởi động). */
export const themeMode: ThemeMode = savedMode()
export const isDark = themeMode === 'dark'
export const colors = isDark ? dark : light

/** Lưu lựa chọn giao diện. Có hiệu lực sau khi app tải lại. */
export function saveThemeMode(mode: ThemeMode) {
  try {
    SecureStore.setItem(KEY, mode)
  } catch {
    // Không lưu được thì lần sau mở app vẫn là giao diện cũ
  }
}

export const radius = { sm: 8, md: 12, lg: 16 }
