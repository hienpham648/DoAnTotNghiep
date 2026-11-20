import { Client, ReconnectionTimeMode } from '@stomp/stompjs'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { CurrentUser } from '../types'
import { API_ORIGIN, freshAccessToken } from './api'

/**
 * Tín hiệu tức thì từ máy chủ qua WebSocket (STOMP), thay cho việc hỏi máy chủ định kỳ.
 *
 * Máy chủ chỉ đẩy "tín hiệu" (tên các kênh vừa có dữ liệu mới, ví dụ "chat:12", "unread:messages"), không đẩy nội dung.
 * Nhận tín hiệu thì web gọi lại API REST như bình thường để lấy dữ liệu, nên mọi quy tắc phân quyền và đánh dấu đã đọc
 * vẫn do các API đó lo.
 *
 * Hai đường kết nối: chat-service (tin nhắn, giải trình) và notification-service (cái chuông).
 * WebSocket đứt hoặc bị chặn (mạng công ty, proxy) thì các nơi dùng tự quay về hỏi định kỳ như cũ, nên chức năng không mất.
 */

export const CHAT_SOCKET = '/ws/chat'
export const NOTIFICATION_SOCKET = '/ws/notifications'

const NAME: Record<string, string> = { [CHAT_SOCKET]: 'chat', [NOTIFICATION_SOCKET]: 'notifications' }

/** Kênh giả: phát mỗi lần (kết nối lại) thành công, để nơi dùng tải bù những gì có thể đã lỡ lúc mất kết nối. */
export const connectedChannel = (path: string) => `connected:${NAME[path]}`

// ---------------------------------------------------------------- bộ phát tín hiệu

const handlers = new Map<string, Set<() => void>>()

/** Đăng ký nghe một kênh. Trả về hàm hủy đăng ký. */
export function onChannel(channel: string, handler: () => void): () => void {
  let set = handlers.get(channel)
  if (!set) handlers.set(channel, (set = new Set()))
  set.add(handler)
  return () => { set.delete(handler) }
}

function emit(channel: string) {
  handlers.get(channel)?.forEach(h => {
    try { h() } catch (err) { console.error('Lỗi khi xử lý tín hiệu', channel, err) }
  })
}

// ---------------------------------------------------------------- trạng thái kết nối

const live = new Set<string>()
const statusListeners = new Set<() => void>()
const setLive = (path: string, on: boolean) => {
  if (on === live.has(path)) return
  if (on) live.add(path)
  else live.delete(path)
  statusListeners.forEach(l => l())
}

/** WebSocket đường này đang nối được không (không nối được thì nơi dùng hỏi định kỳ như cũ). */
export const isLive = (path: string) => live.has(path)

export function useLive(path: string): boolean {
  return useSyncExternalStore(
    l => { statusListeners.add(l); return () => { statusListeners.delete(l) } },
    () => live.has(path),
  )
}

// ---------------------------------------------------------------- kết nối

function wsUrl(path: string) {
  const base = API_ORIGIN || window.location.origin
  return base.replace(/^http/, 'ws') + path
}

/**
 * Mở một kết nối, tự nối lại (chờ 2 giây, gấp đôi mỗi lần thất bại, tối đa 60 giây). Mỗi lần nối đều lấy token mới,
 * vì kết nối lại có thể xảy ra sau khi token cũ đã hết hạn. Trả về hàm đóng kết nối.
 */
function connect(path: string): () => void {
  const client = new Client({
    brokerURL: wsUrl(path),
    reconnectDelay: 2000,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 60_000,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    beforeConnect: async c => {
      const token = await freshAccessToken()
      if (!token) {
        void c.deactivate() // đã đăng xuất giữa chừng
        return
      }
      c.connectHeaders = { Authorization: `Bearer ${token}` }
    },
    onConnect: () => {
      client.subscribe('/user/queue/events', msg => {
        try {
          const body = JSON.parse(msg.body) as { channels?: string[] }
          body.channels?.forEach(emit)
        } catch {
          /* tín hiệu hỏng thì bỏ qua, vòng hỏi định kỳ sẽ bù */
        }
      })
      setLive(path, true)
      emit(connectedChannel(path))
    },
    onWebSocketClose: () => setLive(path, false),
    onStompError: frame => console.warn('WebSocket bị từ chối:', frame.headers.message),
  })
  client.activate()
  return () => {
    setLive(path, false)
    void client.deactivate()
  }
}

/**
 * Giữ các kết nối đúng với người đang đăng nhập: có người dùng thì nối, đăng xuất thì đóng.
 * Chat nối cho mọi vai trò (tài khoản bị khóa vẫn cần cho phần giải trình), chuông thông báo thì không nối khi bị khóa.
 */
export function useRealtimeConnections(user: CurrentUser | null) {
  const id = user?.id
  const locked = !!user?.locked
  useEffect(() => {
    if (id === undefined) return
    const stops = [connect(CHAT_SOCKET), ...(locked ? [] : [connect(NOTIFICATION_SOCKET)])]
    return () => stops.forEach(stop => stop())
  }, [id, locked])
}

// ---------------------------------------------------------------- dùng chung cho các trang

/** Mỗi chừng này lần kiểm tra định kỳ thì vẫn hỏi một lần dù WebSocket đang nối (phòng khi lỡ tín hiệu). */
export const SAFETY_EVERY = 10

/**
 * Tải lại dữ liệu khi có tín hiệu ở các kênh đã chọn (và khi vừa nối lại). Vẫn có hỏi định kỳ làm dự phòng:
 * đều đặn mỗi {@code pollMs} khi WebSocket không nối được, thưa hơn nhiều khi đang nối.
 */
export function useLiveReload(path: string, channels: string[], reload: () => void, pollMs: number) {
  const latest = useRef(reload)
  useEffect(() => { latest.current = reload })
  const key = channels.join(',')
  useEffect(() => {
    const run = () => latest.current()
    const offs = [...key.split(',').filter(Boolean).map(c => onChannel(c, run)), onChannel(connectedChannel(path), run)]
    let ticks = 0
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (!isLive(path) || ++ticks % SAFETY_EVERY === 0) run()
    }, pollMs)
    return () => { offs.forEach(off => off()); clearInterval(timer) }
  }, [path, key, pollMs])
}
