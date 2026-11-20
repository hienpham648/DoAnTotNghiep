import { useSyncExternalStore } from 'react'
import { api, API_BASE } from './api'

// Trình duyệt giữ ảnh đại diện 5 phút. Khi người dùng vừa đổi ảnh của mình, thêm một số "phiên bản"
// vào đường dẫn ảnh của họ để mọi chỗ đang hiện ảnh đó tải lại ngay, không chờ hết 5 phút.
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

/** Đường dẫn ảnh đại diện của một người dùng (ảnh đã tải lên, hoặc hình mặc định do server trả). */
export function useAvatarUrl(userId: number) {
  const version = useSyncExternalStore(subscribe, () => versions.get(userId) ?? 0)
  return `${API_BASE}/avatars/${userId}${version ? `?v=${version}` : ''}`
}

/** Cạnh của ảnh vuông gửi lên server (điểm ảnh) */
const SIZE = 256

/**
 * Cắt ảnh thành hình vuông ở giữa và thu về 256 × 256 ngay tại trình duyệt, để ảnh nào cũng hiện đều nhau
 * và file gửi lên chỉ vài chục KB dù ảnh gốc chụp bằng điện thoại nặng nhiều MB.
 */
async function toSquare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Không đọc được ảnh. Hãy chọn file JPG, PNG hoặc WebP.')
  })
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const ctx = canvas.getContext('2d')!
  // Nền trắng cho ảnh PNG có vùng trong suốt (JPEG không có trong suốt)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Không xử lý được ảnh.'))), 'image/jpeg', 0.9)
  })
}

export const avatarApi = {
  /** Tài khoản đang đăng nhập có ảnh tự tải lên chưa. */
  state: () => api.get<{ custom: boolean }>('/avatars/me').then(r => r.data),
  async upload(userId: number, file: File) {
    const form = new FormData()
    form.append('file', await toSquare(file), 'avatar.jpg')
    const state = await api.post<{ custom: boolean }>('/avatars/me', form).then(r => r.data)
    bump(userId)
    return state
  },
  async remove(userId: number) {
    const state = await api.delete<{ custom: boolean }>('/avatars/me').then(r => r.data)
    bump(userId)
    return state
  },
}
