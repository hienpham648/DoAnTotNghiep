import * as ImagePicker from 'expo-image-picker'
import { useSyncExternalStore } from 'react'
import { API_BASE, appendFile, request } from './api'

// Điện thoại giữ ảnh theo đường dẫn. Khi người dùng vừa đổi ảnh của mình, thêm một số "phiên bản" vào đường dẫn ảnh
// của họ để mọi chỗ đang hiện ảnh đó tải lại ngay.
// Mỗi lần mở app dùng một số mới, để ảnh cũ (kể cả hình mặc định) do điện thoại giữ lại không hiện thay ảnh vừa đổi
const launchedAt = Date.now()
const versions = new Map<number, number>()
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function bump(userId: number) {
  versions.set(userId, Date.now())
  listeners.forEach(l => l())
}

/** Đường dẫn ảnh đại diện của một người dùng (ảnh đã tải lên, hoặc hình mặc định do máy chủ trả). Ai cũng xem được. */
export function useAvatarUrl(userId: number) {
  const version = useSyncExternalStore(subscribe, () => versions.get(userId) ?? launchedAt)
  return `${API_BASE}/avatars/${userId}?v=${version}`
}

const MAX_BYTES = 2 * 1024 * 1024

/** Chọn ảnh từ máy hoặc chụp mới, cắt vuông ngay trên điện thoại. Trả null nếu hủy. */
export async function pickAvatar(source: 'camera' | 'gallery'): Promise<{ uri: string; name: string; type: string } | null> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync()
    if (!perm.granted) throw new Error('Bạn chưa cho phép dùng camera. Hãy cấp quyền trong cài đặt điện thoại.')
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.3 }
  const r = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options)
  if (r.canceled) return null
  const a = r.assets[0]
  if (a.fileSize != null && a.fileSize > MAX_BYTES) throw new Error('Ảnh quá lớn, tối đa 2 MB. Hãy chọn ảnh khác.')
  const png = (a.mimeType ?? '').includes('png')
  return { uri: a.uri, name: `avatar.${png ? 'png' : 'jpg'}`, type: png ? 'image/png' : 'image/jpeg' }
}

export const avatarApi = {
  /** Tài khoản đang đăng nhập có ảnh tự tải lên chưa. */
  state: () => request<{ custom: boolean }>('/avatars/me'),
  async upload(userId: number, file: { uri: string; name: string; type: string }) {
    const form = new FormData()
    appendFile(form, 'file', file)
    const state = await request<{ custom: boolean }>('/avatars/me', { method: 'POST', form })
    bump(userId)
    return state
  },
  async remove(userId: number) {
    const state = await request<{ custom: boolean }>('/avatars/me', { method: 'DELETE' })
    bump(userId)
    return state
  },
}
