import { useAuth } from '../context/AuthContext'
import { useRealtimeConnections } from '../lib/realtime'

/** Không vẽ gì: giữ các kết nối WebSocket đúng với người đang đăng nhập (đăng nhập thì nối, đăng xuất thì đóng). */
export default function RealtimeBridge() {
  const { user } = useAuth()
  useRealtimeConnections(user)
  return null
}
