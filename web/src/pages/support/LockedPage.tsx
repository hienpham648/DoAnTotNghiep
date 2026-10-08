import { Lock } from 'lucide-react'
import { useEffect } from 'react'
import Header from '../../components/Header'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../lib/api'
import { session } from '../../lib/session'
import SupportChat from './SupportChat'

const STATUS_POLL_MS = 10000

/**
 * Tài khoản bị khóa: đăng nhập được nhưng chỉ ở trang này, nhắn tin với quản trị viên để giải trình.
 * Đây là chỗ duy nhất sinh viên, nhà tuyển dụng nhắn được cho quản trị viên (mục "Liên hệ quản trị viên" đã bỏ).
 * Hỏi định kỳ trạng thái tài khoản; quản trị viên mở khóa thì LockGate tự chuyển về trang chính.
 */
export default function LockedPage() {
  const { user } = useAuth()

  useEffect(() => {
    const check = () => {
      authApi.me()
        .then(me => session.updateUser({ locked: me.locked, lockReason: me.lockReason, name: me.name }))
        .catch(() => {})
    }
    check()
    const t = setInterval(() => { if (document.visibilityState === 'visible') check() }, STATUS_POLL_MS)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6 md:py-8">
        <section className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <Lock className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="space-y-1 text-sm">
            <h1 className="text-base font-semibold">Tài khoản của bạn đang bị khóa</h1>
            {user?.lockReason && <p><span className="font-medium">Lý do:</span> {user.lockReason}</p>}
            <p>
              Trong thời gian bị khóa bạn không dùng được các chức năng khác. Hãy nhắn tin cho quản trị viên để giải thích;
              quản trị viên sẽ trao đổi rồi quyết định mở khóa. Khi được mở khóa, trang sẽ tự chuyển về bình thường.
            </p>
          </div>
        </section>
        <div className="card h-[calc(100dvh-17rem)] min-h-[380px] overflow-hidden">
          <SupportChat emptyText="Chưa có tin nhắn. Hãy trình bày lý do để quản trị viên xem xét mở khóa." />
        </div>
      </main>
    </div>
  )
}
