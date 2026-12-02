import { useEffect, useRef } from 'react'
import { connectedChannel, NOTIFICATION_SOCKET, onChannel } from './realtime'

/** Khoảng hỏi lại dự phòng khi không có tín hiệu (khách, trang công khai, mất WebSocket). */
const POLL_MS = 15_000

/**
 * Tự làm mới dữ liệu của trang mà không cần bấm tải lại: ngay khi có thông báo mới (mọi việc đáng chú ý như tin được
 * gửi duyệt, được duyệt, có người ứng tuyển, hồ sơ được trả lời đều sinh thông báo), khi quay lại thẻ trình duyệt,
 * và định kỳ làm dự phòng. Chỉ chạy khi thẻ đang hiển thị.
 */
export function useAutoRefresh(refresh: () => void, enabled: boolean) {
  const latest = useRef(refresh)
  useEffect(() => { latest.current = refresh })
  useEffect(() => {
    if (!enabled) return
    let delay: ReturnType<typeof setTimeout> | undefined
    // Gộp các tín hiệu đến dồn dập và chờ một nhịp để dịch vụ liên quan kịp ghi xong (đi qua Kafka)
    const run = () => {
      if (document.visibilityState !== 'visible') return
      clearTimeout(delay)
      delay = setTimeout(() => latest.current(), 600)
    }
    const offs = [onChannel('unread:notifications', run), onChannel(connectedChannel(NOTIFICATION_SOCKET), run)]
    window.addEventListener('focus', run)
    document.addEventListener('visibilitychange', run)
    const poll = setInterval(run, POLL_MS)
    return () => {
      offs.forEach(off => off())
      window.removeEventListener('focus', run)
      document.removeEventListener('visibilitychange', run)
      clearInterval(poll)
      clearTimeout(delay)
    }
  }, [enabled])
}
