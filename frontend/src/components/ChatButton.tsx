import { MessageCircle } from 'lucide-react'
import { useOpenChat } from '../lib/chat'

/** Nút mở cuộc trò chuyện từ một đơn ứng tuyển (backend kiểm tra quyền: đã ứng tuyển / đã chốt). */
export default function ChatButton({ applicationId, label = 'Nhắn tin', className = 'btn btn-outline btn-sm' }: {
  applicationId: number
  label?: string
  className?: string
}) {
  const { open, busy, error } = useOpenChat()
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => void open(applicationId)}>
        <MessageCircle className="h-4 w-4" />{busy ? 'Đang mở…' : label}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </>
  )
}
