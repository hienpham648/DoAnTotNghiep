import { RotateCcw, Send, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '../assets/logo.png'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { assistantApi } from '../lib/endpoints'
import { ServiceRatingButton } from './ServiceRating'

interface Message {
  from: 'user' | 'assistant'
  text: string
  /** Câu báo lỗi (không gửi được, hết lượt…), hiện màu đỏ */
  failed?: boolean
}

const SUGGESTIONS = {
  student: ['Tìm việc phục vụ buổi tối', 'Việc nào không cần CV?', 'Hồ sơ của tôi còn thiếu gì?'],
  employer: ['Viết giúp tin tuyển nhân viên bán hàng', 'Phí đăng tin là bao nhiêu?', 'Làm sao để tin hiển thị?'],
}

/**
 * Trợ lý AI: nút nổi ở góc dưới bên phải, chỉ hiện với sinh viên và nhà tuyển dụng đã đăng nhập.
 * Câu hỏi gửi về backend (backend mới là nơi gọi AI và giữ khóa API). Hệ thống chưa bật trợ lý thì nút không hiện.
 */
export default function AssistantWidget() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const role = user?.role === 'student' || user?.role === 'employer' ? user.role : null
  const usable = role !== null && !user?.locked
  const [available, setAvailable] = useState(false)
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [remaining, setRemaining] = useState<number | null>(null)
  const list = useRef<HTMLDivElement>(null)
  // Lần đầu mở sau khi tải trang: xóa cuộc trò chuyện cũ ở server để nó khớp với khung chat đang trống
  const fresh = useRef(true)

  useEffect(() => {
    setAvailable(false)
    setMessages([])
    setOpen(false)
    fresh.current = true
    if (!usable) return
    let alive = true
    assistantApi.status()
      .then(s => { if (alive) { setAvailable(s.available); setRemaining(s.remaining) } })
      .catch(() => undefined)
    return () => { alive = false }
  }, [usable, user?.id])

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages, waiting, open])

  // Trang nhắn tin đã có ô nhập ở đúng góc này nên ẩn nút trợ lý để không che
  const hidden = /\/messages(\/|$)/.test(pathname)
  if (!usable || !available || hidden) return null

  async function ask(text: string) {
    const question = text.trim()
    if (!question || waiting) return
    setDraft('')
    setMessages(m => [...m, { from: 'user', text: question }])
    setWaiting(true)
    try {
      if (fresh.current) {
        fresh.current = false
        await assistantApi.reset().catch(() => undefined)
      }
      const r = await assistantApi.chat(question)
      setRemaining(r.remaining)
      setMessages(m => [...m, { from: 'assistant', text: r.reply }])
    } catch (err) {
      setMessages(m => [...m, { from: 'assistant', text: errorMessage(err), failed: true }])
    } finally {
      setWaiting(false)
    }
  }

  function restart() {
    setMessages([])
    void assistantApi.reset().catch(() => undefined)
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void ask(draft)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Trợ lý AI"
        className="fixed right-4 bottom-4 z-40 h-14 w-14 overflow-hidden rounded-full shadow-lg ring-2 ring-white transition hover:scale-105 print:hidden"
      >
        <img src={logo} alt="" className="h-full w-full object-cover" />
        <span className="sr-only">Mở trợ lý AI</span>
      </button>
    )
  }

  return (
    <section
      aria-label="Trợ lý AI"
      className="fixed inset-x-3 bottom-3 z-40 flex max-h-[80vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 print:hidden"
    >
      <header className="flex items-center gap-2 bg-brand-600 px-4 py-3 text-white">
        <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-full ring-2 ring-white/40" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Trợ lý AI</div>
          <div className="text-xs text-white/80">Hỏi về việc làm và cách dùng ViệcSV</div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={restart} className="rounded-lg p-1.5 hover:bg-white/15" title="Cuộc trò chuyện mới">
            <RotateCcw className="h-4 w-4" />
            <span className="sr-only">Cuộc trò chuyện mới</span>
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/15" title="Thu nhỏ">
          <X className="h-4 w-4" />
          <span className="sr-only">Thu nhỏ</span>
        </button>
      </header>

      <div ref={list} className="min-h-48 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              Chào {user?.name}! Mình có thể {role === 'student'
                ? 'tìm việc theo yêu cầu của bạn, góp ý hồ sơ và hướng dẫn ứng tuyển.'
                : 'giúp bạn viết tin tuyển dụng và giải đáp cách đăng tin, duyệt ứng viên.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS[role].map(s => (
                <button key={s} type="button" onClick={() => void ask(s)} className="border border-slate-200 px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.from === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm break-words ${
                m.from === 'user' ? 'bg-brand-600 text-white'
                  : m.failed ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-800'
              }`}
            >
              {m.from === 'user' ? m.text : <Rich text={m.text} />}
            </div>
          </div>
        ))}
        {waiting && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-slate-100 px-3.5 py-2 text-sm text-slate-500">Đang tìm câu trả lời, có thể mất tới nửa phút…</div>
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t border-slate-200 p-3">
        <div className="flex gap-2">
          <input
            className="input flex-1"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            maxLength={1000}
            placeholder="Nhập câu hỏi…"
            aria-label="Câu hỏi cho trợ lý"
            autoFocus
          />
          <button type="submit" className="btn btn-primary px-3" disabled={waiting || !draft.trim()}>
            <Send className="h-4 w-4" />
            <span className="sr-only">Gửi</span>
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          AI có thể trả lời sai, hãy kiểm tra lại thông tin quan trọng.
          {remaining !== null && remaining <= 10 && ` Hôm nay còn ${remaining} câu hỏi.`}
        </p>
        {messages.some(m => m.from === 'assistant' && !m.failed) && (
          <div className="mt-2 border-t border-slate-100 pt-2">
            <ServiceRatingButton service="assistant" label="Đánh giá trợ lý AI" title="Câu trả lời của trợ lý có hữu ích không?" />
          </div>
        )}
      </form>
    </section>
  )
}

/**
 * Hiện câu trả lời của AI: gạch đầu dòng, chữ đậm (**…**) và liên kết ([chữ](đường dẫn)).
 * Liên kết trong web (bắt đầu bằng "/") mở ngay trong trang; liên kết ngoài mở thẻ mới.
 */
function Rich({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  let items: string[] = []
  const flush = () => {
    if (items.length === 0) return
    const current = items
    blocks.push(
      <ul key={blocks.length} className="list-disc space-y-1 pl-5">
        {current.map((item, i) => <li key={i}>{inline(item)}</li>)}
      </ul>,
    )
    items = []
  }
  for (const line of text.split('\n')) {
    const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
    if (bullet) {
      items.push(bullet[1])
    } else {
      flush()
      if (line.trim()) blocks.push(<p key={blocks.length}>{inline(line.replace(/^#+\s*/, ''))}</p>)
    }
  }
  flush()
  return <div className="space-y-2">{blocks}</div>
}

function inline(text: string): ReactNode {
  const parts = text.replace(/`/g, '').split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part)
    if (link) {
      const [, label, href] = link
      if (href.startsWith('/')) return <Link key={i} to={href} className="font-semibold text-brand-700 underline">{label}</Link>
      if (/^https?:\/\//.test(href)) return <a key={i} href={href} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 underline">{label}</a>
      return <Fragment key={i}>{label}</Fragment>
    }
    const bold = /^\*\*([^*]+)\*\*$/.exec(part)
    if (bold) return <strong key={i}>{bold[1]}</strong>
    return <Fragment key={i}>{part}</Fragment>
  })
}
