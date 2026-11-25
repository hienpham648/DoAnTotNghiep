import * as Updates from 'expo-updates'
import { Alert } from 'react-native'
import { isDark, saveThemeMode } from '../lib/theme'
import { SwitchRow } from './ui'

/**
 * Công tắc "Chế độ tối" ở trang Tài khoản, gạt là đổi ngay (không hỏi). Giao diện được chọn lúc app khởi động nên
 * gạt xong app tự tải lại trong chốc lát, đăng nhập vẫn giữ nguyên vì phiên đăng nhập lưu riêng.
 */
export default function ThemeRow() {
  async function toggle(on: boolean) {
    saveThemeMode(on ? 'dark' : 'light')
    try {
      await Updates.reloadAsync()
    } catch {
      Alert.alert('Đã lưu giao diện', 'Hãy đóng hẳn ứng dụng rồi mở lại để áp dụng.')
    }
  }

  return <SwitchRow icon="moon-outline" label="Chế độ tối" value={isDark} onChange={v => void toggle(v)} />
}
