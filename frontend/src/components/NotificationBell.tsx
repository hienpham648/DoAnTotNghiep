import { Bell, CheckCircle2, Clock, Eye, Mail, Flag, Info, Lightbulb, Star, MessageSquareReply, UserCheck, UserPlus, UserX, Wallet, XCircle, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { refreshUnread, useUnread } from '../lib/chat'
import { notificationApi } from '../lib/endpoints'
import { onChannel } from '../lib/realtime'
import type { AppNotification } from '../types'

// Biểu tượng và màu theo loại thông báo
const ICONS: Record<string, { icon: LucideIcon; cls: string }> = {
  application_accepted: { icon: CheckCircle2, cls: 'text-emerald-600' },
  job_approved: { icon: CheckCircle2, cls: 'text-emerald-600' },
  company_verified: { icon: CheckCircle2, cls: 'text-emerald-600' },
  account_unlocked: { icon: CheckCircle2, cls: 'text-emerald-600' },
  chat_unlocked: { icon: CheckCircle2, cls: 'text-emerald-600' },
  chat_locked: { icon: XCircle, cls: 'text-red-500' },
  application_rejected: { icon: XCircle, cls: 'text-red-500' },
  job_rejected: { icon: XCircle, cls: 'text-red-500' },
  company_rejected: { icon: XCircle, cls: 'text-red-500' },
  new_application: { icon: UserPlus, cls: 'text-brand-600' },
  application_withdrawn: { icon: UserX, cls: 'text-slate-500' },
  application_viewed: { icon: Eye, cls: 'text-sky-600' },
  application_stage: { icon: Info, cls: 'text-sky-600' },
  interview_invited: { icon: Mail, cls: 'text-brand-600' },
  job_invited: { icon: Mail, cls: 'text-brand-600' },
  candidate_viewed: { icon: Eye, cls: 'text-sky-600' },
  profile_discoverable: { icon: UserCheck, cls: 'text-brand-600' },
  job_pending: { icon: Clock, cls: 'text-amber-600' },
  job_awaiting_payment: { icon: Wallet, cls: 'text-brand-600' },
  payment_success: { icon: CheckCircle2, cls: 'text-emerald-600' },
  job_reported: { icon: Flag, cls: 'text-red-500' },
  job_removed: { icon: XCircle, cls: 'text-red-500' },
  report_resolved: { icon: CheckCircle2, cls: 'text-emerald-600' },
  report_dismissed: { icon: Info, cls: 'text-slate-500' },
  feedback_new: { icon: Lightbulb, cls: 'text-amber-600' },
  feedback_accepted: { icon: CheckCircle2, cls: 'text-emerald-600' },
  feedback_declined: { icon: Info, cls: 'text-slate-500' },
  work_confirmed: { icon: CheckCircle2, cls: 'text-brand-600' },
  review_received: { icon: Star, cls: 'text-amber-600' },
  review_hidden: { icon: Info, cls: 'text-slate-500' },
  review_reported: { icon: Flag, cls: 'text-red-500' },
  review_report_kept: { icon: Info, cls: 'text-slate-500' },
  review_report_removed: { icon: CheckCircle2, cls: 'text-emerald-600' },
  review_published: { icon: Star, cls: 'text-amber-600' },
  review_reply: { icon: MessageSquareReply, cls: 'text-brand-600' },
  work_self_confirmed: { icon: CheckCircle2, cls: 'text-brand-600' },
  work_disputed: { icon: UserX, cls: 'text-amber-600' },
  dispute_resolved: { icon: Info, cls: 'text-slate-500' },
}

// Thông báo về tin tuyển dụng mở đúng mục chứa tin đó ở trang Tin tuyển dụng (mặc định trang mở "Đang tuyển")
const JOB_TAB: Record<string, string> = { job_awaiting_payment: 'awaiting_payment', job_rejected: 'rejected', job_removed: 'closed' }

/** "vừa xong","5 phút trước", "3 giờ trước", "2 ngày trước", quá 7 ngày thì ghi ngày */
function timeAgo(iso: string) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return 'vừa xong'
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} ngày trước`
  return new Date(iso).toLocaleDateString('vi-VN')
}

/**
 * Cái chuông: dấu đỏ chỉ hiện khi còn thông báo chưa xem.
 * Mở chuông = đã xem hết (dấu đỏ tắt); các thông báo mới vẫn được tô nổi trong lần mở này.
 */
export default function NotificationBell() {
  const navigate = useNavigate()
  const unread = useUnread('notifications')
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<AppNotification[] | null>(null)
  const [error, setError] = useState('')
  // Lựa chọn nhận email khi có việc quan trọng (quản trị viên không nhận email nên không hiện)
  const { user } = useAuth()
  const [mail, setMail] = useState<{ enabled: boolean; email: string | null } | null>(null)
  const box = useRef<HTMLDivElement>(null)

  // Bấm ra ngoài hoặc nhấn Esc thì đóng
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Đang mở chuông mà có thông báo mới: nạp thêm ngay, giữ nguyên phần tô nổi của các thông báo đã thấy là mới
  useEffect(() => {
    if (!open) return
    return onChannel('unread:notifications', () => {
      notificationApi.list()
        .then(list => {
          setItems(prev => {
            const fresh = new Set((prev ?? []).filter(n => !n.read).map(n => n.id))
            return list.map(n => (fresh.has(n.id) ? { ...n, read: false } : n))
          })
          if (list.some(n => !n.read)) {
            notificationApi.readAll().then(() => refreshUnread('notifications')).catch(() => {})
          }
        })
        .catch(() => {})
    })
  }, [open])

  async function toggle() {
    if (open) return setOpen(false)
    setOpen(true)
    setError('')
    try {
      const list = await notificationApi.list()
      setItems(list)
      if (user?.role !== 'admin') notificationApi.emailSetting().then(setMail).catch(() => { /* không tải được thì ẩn công tắc */ })
      // Đã mở chuông là đã xem: báo backend, tắt dấu đỏ
      if (list.some(n => !n.read)) {
        await notificationApi.readAll()
        refreshUnread('notifications')
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  function go(n: AppNotification) {
    setOpen(false)
    if (!n.link) return
    const tab = n.link === '/employer/jobs' ? JOB_TAB[n.type] : undefined
    navigate(tab ? `${n.link}?tab=${tab}` : n.link)
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => void toggle()}
        className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        title="Thông báo"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500" />}
        <span className="sr-only">Thông báo{unread > 0 ? ` (${unread} chưa xem)` : ''}</span>
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-30 max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96">
          <div className="sticky top-0 border-b border-slate-200 bg-white px-4 py-3">
            <div className="font-semibold text-slate-900">Thông báo</div>
            {mail && (
              <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={mail.enabled}
                  onChange={e => {
                    const enabled = e.target.checked
                    setMail({ ...mail, enabled })
                    notificationApi.setEmailSetting(enabled).then(setMail).catch(() => setMail({ ...mail, enabled: !enabled }))
                  }}
                />
                <span>
                  Gửi email khi có việc quan trọng
                  {mail.email && <span className="block text-slate-500">Tới {mail.email}</span>}
                </span>
              </label>
            )}
          </div>
          {error ? (
            <p className="px-4 py-6 text-center text-sm text-red-600">{error}</p>
          ) : items === null ? (
            <p className="px-4 py-6 text-center text-sm text-slate-500">Đang tải…</p>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-slate-500">
              <Bell className="h-8 w-8 text-slate-300" />
              Chưa có thông báo nào.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map(n => {
                const { icon: Icon, cls } = ICONS[n.type] ?? { icon: Info, cls: 'text-slate-400' }
                const fresh = !n.read // chưa xem lúc mở chuông: tô nổi
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => go(n)}
                      className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 ${fresh ? 'bg-brand-50/60' : ''} ${n.link ? '' : 'cursor-default'}`}
                    >
                      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cls}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm ${fresh ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{n.title}</p>
                        {n.body && <p className="line-clamp-2 text-sm text-slate-500">{n.body}</p>}
                        <p className="mt-0.5 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                      </div>
                      {fresh && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Mới" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
