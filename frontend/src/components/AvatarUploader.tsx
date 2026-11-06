import { useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { avatarApi } from '../lib/avatar'
import { useApi } from '../lib/useApi'
import { Avatar } from './ui'

/**
 * Khối "Ảnh đại diện" trong trang hồ sơ của sinh viên và nhà tuyển dụng: xem ảnh hiện tại, tải ảnh mới, xóa ảnh.
 * Chưa tải ảnh thì dùng hình mặc định theo vai trò. Đổi ảnh có hiệu lực ngay, không cần bấm "Lưu" của form hồ sơ.
 */
/** hint: dòng mô tả dưới tiêu đề; bỏ trống thì không hiện dòng nào. */
export default function AvatarUploader({ hint }: { hint?: string }) {
  const { user } = useAuth()
  const state = useApi(() => avatarApi.state(), [])
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!user || user.id == null || (user.role !== 'student' && user.role !== 'employer')) return null
  const userId = user.id

  async function run(action: () => Promise<{ custom: boolean }>) {
    setError('')
    setBusy(true)
    try {
      const next = await action()
      state.setData(() => next)
    } catch (err) {
      // Lỗi khi xử lý ảnh tại trình duyệt là Error thường; lỗi từ server đi qua errorMessage
      setError(err instanceof Error && !('isAxiosError' in err) ? err.message : errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card mb-6 flex flex-wrap items-center gap-4 p-5">
      <Avatar role={user.role} userId={userId} name={user.name} size="xl" />
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">Ảnh đại diện</h2>
        {hint && <p className="text-sm text-slate-500">{hint} Ảnh JPG, PNG hoặc WebP, tự cắt thành hình vuông.</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0]
              e.target.value = '' // chọn lại đúng file đó lần nữa vẫn chạy
              if (file) void run(() => avatarApi.upload(userId, file))
            }}
          />
          <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? 'Đang xử lý…' : state.data?.custom ? 'Đổi ảnh' : 'Tải ảnh lên'}
          </button>
          {state.data?.custom && (
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void run(() => avatarApi.remove(userId))}>
              Dùng hình mặc định
            </button>
          )}
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </section>
  )
}
