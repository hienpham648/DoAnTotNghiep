import { Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { errorMessage } from '../lib/api'
import { THREAD_POLL_MS } from '../lib/chat'
import { CHAT_SOCKET, SAFETY_EVERY, connectedChannel, isLive, onChannel } from '../lib/realtime'
import { ErrorBox, Loading } from './ui'

/** Tin nhắn tối thiểu để hiển thị (chat thường và chat với quản trị viên đều có các trường này). */
export interface ThreadMessage {
  id: number
  mine: boolean
  content: string
  sentAt: string
  senderName?: string | null // hiện nhỏ phía trên tin (ví dụ tên quản trị viên đã trả lời)
}

/** Giờ nếu là hôm nay, ngược lại ngày/tháng */
export function shortTime(iso: string) {
  const d = new Date(iso)
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
}

function fullTime(iso: string) {
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
}

/**
 * Khung một cuộc trò chuyện: tải tin, nhận tin mới tức thì qua WebSocket (có tín hiệu ở liveChannel thì tải ngay phần mới),
 * gửi tin. WebSocket không nối được thì hỏi định kỳ vài giây một lần như trước.
 * load(after): after = 0 lấy các tin gần nhất; lớn hơn 0 chỉ lấy tin mới hơn.
 * Đổi cuộc trò chuyện thì đặt key khác để tải lại từ đầu.
 */
export default function ChatThread({ header, load, send, emptyText, onActivity, readOnlyText, liveChannel }: {
  header: ReactNode
  /** Kênh tín hiệu của cuộc trò chuyện này (ví dụ "chat:12"); không đặt thì chỉ hỏi định kỳ */
  liveChannel?: string
  load: (after: number) => Promise<ThreadMessage[]>
  send: (content: string) => Promise<ThreadMessage>
  emptyText: string
  onActivity?: () => void // có tin mới / vừa đọc / vừa gửi
  readOnlyText?: string // có giá trị: chỉ xem, không gửi được (ví dụ bị khóa tin nhắn)
}) {
  const [messages, setMessages] = useState<ThreadMessage[] | null>(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const lastId = useRef(0)
  const bottom = useRef<HTMLDivElement>(null)
  // Luôn gọi bản mới nhất của các hàm truyền vào, không cần đưa vào deps của effect
  const fns = useRef({ load, onActivity })
  fns.current = { load, onActivity }

  // Thêm tin mới, bỏ tin trùng (tin vừa gửi có thể về cả từ lần hỏi định kỳ lẫn từ kết quả gửi)
  function merge(incoming: ThreadMessage[]) {
    if (!incoming.length) return
    lastId.current = Math.max(lastId.current, ...incoming.map(m => m.id))
    setMessages(prev => {
      const known = new Set((prev ?? []).map(m => m.id))
      return [...(prev ?? []), ...incoming.filter(m => !known.has(m.id))]
    })
  }

  useEffect(() => {
    let alive = true
    fns.current.load(0)
      .then(list => {
        if (!alive) return
        lastId.current = list.length ? list[list.length - 1].id : 0
        setMessages(list)
        fns.current.onActivity?.()
      })
      .catch(err => alive && setError(errorMessage(err)))

    // Lấy các tin mới hơn tin cuối đang có. Nhiều tín hiệu dồn dập thì gộp lại, không gọi chồng nhau
    let busy = false
    let again = false
    const fetchNew = () => {
      if (!alive) return
      if (busy) { again = true; return }
      busy = true
      fns.current.load(lastId.current)
        .then(list => {
          if (!alive || !list.length) return
          merge(list)
          fns.current.onActivity?.()
        })
        .catch(() => {})
        .finally(() => {
          busy = false
          if (again) { again = false; fetchNew() }
        })
    }

    const offs = [onChannel(connectedChannel(CHAT_SOCKET), fetchNew)]
    if (liveChannel) offs.push(onChannel(liveChannel, fetchNew))
    // Dự phòng: đều đặn khi WebSocket không nối được, thưa khi đang nối. Quay lại tab thì tải bù ngay
    let ticks = 0
    const t = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      if (!isLive(CHAT_SOCKET) || ++ticks % SAFETY_EVERY === 0) fetchNew()
    }, THREAD_POLL_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') fetchNew() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      clearInterval(t)
      offs.forEach(off => off())
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveChannel])

  // Có tin mới thì cuộn xuống cuối
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [messages?.length])

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    const content = text.trim()
    if (!content || sending) return
    setSendError('')
    setSending(true)
    try {
      merge([await send(content)])
      setText('')
      onActivity?.()
    } catch (err) {
      setSendError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  // Enter để gửi, Shift + Enter để xuống dòng
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void submit()
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-slate-200 px-4 py-3">{header}</div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {error ? (
          <ErrorBox message={error} />
        ) : messages === null ? (
          <Loading />
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">{emptyText}</p>
        ) : (
          messages.map(m => (
            <div key={m.id} className={`flex flex-col ${m.mine ? 'items-end' : 'items-start'}`}>
              {m.senderName && <span className="mb-0.5 px-1 text-[11px] text-slate-400">{m.senderName}</span>}
              <div
                title={fullTime(m.sentAt)}
                className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap ${
                  m.mine ? 'rounded-br-md bg-brand-600 text-on-brand' : 'rounded-bl-md bg-slate-100 text-slate-800'
                }`}
              >
                {m.content}
                <span className={`mt-0.5 block text-right text-[11px] ${m.mine ? 'text-on-brand/70' : 'text-slate-400'}`}>{shortTime(m.sentAt)}</span>
              </div>
            </div>
          ))
        )}
        <div ref={bottom} />
      </div>

      {readOnlyText ? (
        <p className="border-t border-slate-200 px-4 py-3 text-center text-sm text-red-600">{readOnlyText}</p>
      ) : (
        <form onSubmit={submit} className="border-t border-slate-200 p-3">
          {sendError && <p className="mb-2 text-sm text-red-600">{sendError}</p>}
          <div className="flex items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">Tin nhắn</label>
            <textarea
              id="chat-input"
              rows={1}
              maxLength={2000}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Nhập tin nhắn…"
              title="Enter để gửi, Shift + Enter để xuống dòng"
              className="input max-h-32 min-h-[42px] flex-1 resize-none"
            />
            <button className="btn btn-primary h-[42px] shrink-0" disabled={sending || !text.trim()} title="Gửi">
              <Send className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">Gửi</span>
            </button>
          </div>
          <p className="mt-1 hidden text-xs text-slate-400 sm:block">Enter để gửi, Shift + Enter để xuống dòng</p>
        </form>
      )}
    </div>
  )
}
