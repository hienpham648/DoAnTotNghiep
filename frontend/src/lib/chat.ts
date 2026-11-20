import { useCallback, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from './api'
import { adminSupportApi, chatApi, notificationApi, supportApi } from './endpoints'
import { CHAT_SOCKET, NOTIFICATION_SOCKET, SAFETY_EVERY, connectedChannel, isLive, onChannel } from './realtime'

// Tin mới tới ngay nhờ WebSocket (xem realtime.ts). Hỏi định kỳ chỉ còn là dự phòng: đều đặn khi WebSocket không nối được
// (mỗi 3 giây trong cuộc trò chuyện đang mở, 20 giây cho số tin chưa đọc), thưa hơn nhiều khi đang nối.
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
function createUnreadStore(fetchCount: () => Promise<number>, channel: string, socket: string) {
  let value = 0
  let timer: ReturnType<typeof setInterval> | undefined
  let offs: (() => void)[] = []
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
      // Có tín hiệu từ máy chủ (tin mới, đã đọc ở tab khác, vừa nối lại) thì hỏi lại ngay
      offs = [onChannel(channel, refresh), onChannel(connectedChannel(socket), refresh)]
      let ticks = 0
      timer = setInterval(() => {
        if (document.visibilityState !== 'visible') return
        if (!isLive(socket) || ++ticks % SAFETY_EVERY === 0) refresh()
      }, UNREAD_POLL_MS)
    }
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) {
        clearInterval(timer)
        offs.forEach(off => off())
        offs = []
        value = 0
      }
    }
  }

  return { refresh, subscribe, get: () => value }
}

const stores: Record<UnreadKind, ReturnType<typeof createUnreadStore>> = {
  messages: createUnreadStore(chatApi.unread, 'unread:messages', CHAT_SOCKET),
  support: createUnreadStore(supportApi.unread, 'unread:support', CHAT_SOCKET),
  adminSupport: createUnreadStore(adminSupportApi.unread, 'unread:adminSupport', CHAT_SOCKET),
  notifications: createUnreadStore(notificationApi.unread, 'unread:notifications', NOTIFICATION_SOCKET),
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
