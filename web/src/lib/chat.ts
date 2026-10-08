import { useCallback, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from './api'
import { adminSupportApi, chatApi, notificationApi, supportApi } from './endpoints'

// Chưa dùng WebSocket: web hỏi server định kỳ. Trang đang mở cuộc trò chuyện hỏi vài giây một lần,
// số tin chưa đọc (trên thanh đầu trang, menu) hỏi 20 giây một lần.
export const THREAD_POLL_MS = 3000
const UNREAD_POLL_MS = 20000

// ---------------------------------------------------------------- số tin chưa đọc (dùng chung mọi chỗ)

/**
 * Các loại tin chưa đọc:
 * - messages: chat sinh viên - nhà tuyển dụng
 * - support: tin quản trị viên gửi cho mình (chỉ tài khoản sinh viên, nhà tuyển dụng đang bị khóa, ở trang giải trình)
 * - adminSupport: tin người dùng gửi vào hộp thư hỗ trợ (quản trị viên)
 * - notifications: thông báo chưa xem ở cái chuông (mọi vai trò)
 */
export type UnreadKind = 'messages' | 'support' | 'adminSupport' | 'notifications'

// Mỗi loại một kho: chỉ hỏi server khi có chỗ đang hiển thị số đó, nhiều chỗ dùng chung một lần hỏi
function createUnreadStore(fetchCount: () => Promise<number>) {
  let value = 0
  let timer: ReturnType<typeof setInterval> | undefined
  const listeners = new Set<() => void>()

  const refresh = () => {
    fetchCount()
      .then(v => {
        if (v === value) return
        value = v
        listeners.forEach(l => l())
      })
      .catch(() => {})
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    if (listeners.size === 1) {
      refresh()
      timer = setInterval(() => { if (document.visibilityState === 'visible') refresh() }, UNREAD_POLL_MS)
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) {
        clearInterval(timer)
        value = 0
      }
    }
  }

  return { refresh, subscribe, get: () => value }
}

const stores: Record<UnreadKind, ReturnType<typeof createUnreadStore>> = {
  messages: createUnreadStore(chatApi.unread),
  support: createUnreadStore(supportApi.unread),
  adminSupport: createUnreadStore(adminSupportApi.unread),
  notifications: createUnreadStore(notificationApi.unread),
}

/** Hỏi lại ngay số tin chưa đọc (ví dụ sau khi vừa đọc một cuộc trò chuyện). */
export function refreshUnread(kind: UnreadKind = 'messages') {
  stores[kind].refresh()
}

const noop = () => () => {}

/** Số tin chưa đọc theo loại; vai trò không dùng loại đó (hoặc tài khoản bị khóa với chat) luôn là 0. */
export function useUnread(kind: UnreadKind) {
  const { user } = useAuth()
  const member = user?.role === 'student' || user?.role === 'employer'
  const enabled = kind === 'messages' ? member && !user?.locked
    : kind === 'support' ? member && !!user?.locked
    : kind === 'notifications' ? !!user && !user.locked
    : user?.role === 'admin'
  const store = stores[kind]
  return useSyncExternalStore(enabled ? store.subscribe : noop, () => (enabled ? store.get() : 0))
}

export function useUnreadMessages() {
  return useUnread('messages')
}

/** Trang tin nhắn theo vai trò: /student/messages hoặc /employer/messages */
export function useMessagesPath() {
  const { user } = useAuth()
  return user?.role === 'employer' ? '/employer/messages' : '/student/messages'
}

/** Mở (hoặc lấy lại) cuộc trò chuyện từ một đơn ứng tuyển rồi chuyển sang trang tin nhắn. */
export function useOpenChat() {
  const navigate = useNavigate()
  const base = useMessagesPath()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const open = useCallback(async (applicationId: number) => {
    setError('')
    setBusy(true)
    try {
      const c = await chatApi.open(applicationId)
      navigate(`${base}/${c.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }, [base, navigate])

  return { open, busy, error }
}
