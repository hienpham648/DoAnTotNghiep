import { LifeBuoy } from 'lucide-react'
import { useEffect } from 'react'
import ChatThread from '../../components/ChatThread'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../lib/api'
import { refreshUnread } from '../../lib/chat'
import { supportApi } from '../../lib/endpoints'
import { session } from '../../lib/session'
import type { SupportMessage } from '../../types'

// Người dùng chỉ cần biết đó là quản trị viên, không cần tên từng người trả lời
const hideSender = (m: SupportMessage) => ({ ...m, senderName: null })

/** Khung chat của sinh viên / nhà tuyển dụng với quản trị viên (hộp thư chung của ViệcSV). */
export default function SupportChat({ emptyText }: { emptyText: string }) {
  const { user } = useAuth()

  // Lấy trạng thái khóa tin nhắn mới nhất (quản trị viên có thể vừa khóa / mở khóa)
  useEffect(() => {
    authApi.me().then(me => session.updateUser({ chatLocked: me.chatLocked, chatLockReason: me.chatLockReason })).catch(() => {})
  }, [])

  return (
    <ChatThread
      header={
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <LifeBuoy className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">Quản trị viên ViệcSV</p>
            <p className="text-xs text-slate-500">Hỗ trợ tài khoản, tin đăng, khiếu nại. Quản trị viên sẽ phản hồi sớm nhất có thể.</p>
          </div>
        </div>
      }
      load={after => supportApi.messages(after).then(list => list.map(hideSender))}
      send={content => supportApi.send(content).then(hideSender)}
      emptyText={emptyText}
      onActivity={() => refreshUnread('support')}
      liveChannel="support:me"
      readOnlyText={user?.chatLocked
        ? `Bạn đã bị khóa nhắn tin với quản trị viên${user.chatLockReason ? ` (lý do: ${user.chatLockReason})` : ''}.`
        : undefined}
    />
  )
}
