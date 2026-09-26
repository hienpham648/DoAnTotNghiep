import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Thông báo mang theo khi chuyển trang: navigate(đường dẫn, { state: { notice: '...' } }).
 * Hiện một lần rồi xóa khỏi lịch sử trình duyệt, để tải lại trang không hiện lại.
 */
export default function FlashNotice() {
  const location = useLocation()
  const navigate = useNavigate()
  const incoming = (location.state as { notice?: string } | null)?.notice
  const [message, setMessage] = useState(incoming ?? '')

  useEffect(() => {
    if (!incoming) return
    setMessage(incoming)
    navigate(location.pathname + location.search, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming])

  if (!message) return null
  return (
    <div role="status" className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      <span>{message}</span>
      <button type="button" onClick={() => setMessage('')} className="shrink-0 rounded p-0.5 hover:bg-emerald-100" title="Đóng">
        <X className="h-4 w-4" />
        <span className="sr-only">Đóng</span>
      </button>
    </div>
  )
}
