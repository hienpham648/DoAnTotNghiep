import { ArrowLeft, LifeBuoy } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatThread, { shortTime } from '../../components/ChatThread'
import { Avatar, Badge, EmptyState, ErrorBox, Loading } from '../../components/ui'
import { refreshUnread } from '../../lib/chat'
import { adminSupportApi } from '../../lib/endpoints'
import { isDeletedEmail } from '../../lib/format'
import { CHAT_SOCKET, useLiveReload } from '../../lib/realtime'
import { ROLE_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { SupportThread } from '../../types'
import { ChatLockCell, LockCell } from './AdminUsersPage'

const BASE = '/admin/support'
const LIST_POLL_MS = 10000

function ThreadList({ items, activeId }: { items: SupportThread[]; activeId?: number }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map(t => {
        const active = t.id === activeId
        return (
          <li key={t.id}>
            <Link
              to={`${BASE}/${t.id}`}
              className={`flex gap-3 px-4 py-3 ${active ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
              aria-current={active ? 'page' : undefined}
            >
              <Avatar role={t.role === 'employer' ? 'employer' : 'student'} userId={t.userId} name={t.userName} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-sm ${t.unread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>{t.userName}</span>
                  <span className="shrink-0 text-xs text-slate-400">{shortTime(t.lastMessageAt ?? t.createdAt)}</span>
                </div>
                <p className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                  {ROLE_LABEL[t.role]}
                  {t.locked && <span className="font-medium text-red-600">· Khóa tài khoản</span>}
                  {t.locked && t.chatLocked && <span className="font-medium text-red-600">· Khóa tin nhắn</span>}
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <p className={`min-w-0 flex-1 truncate text-sm ${t.unread ? 'font-medium text-slate-900' : 'text-slate-500'}`}>
                    {t.lastMessage ? `${t.lastFromAdmin ? 'QTV: ' : ''}${t.lastMessage}` : <i>Chưa có tin nhắn</i>}
                  </p>
                  {t.unread > 0 && (
                    <span className="shrink-0 rounded-full bg-brand-600 px-1.5 text-xs font-semibold text-on-brand tabular-nums">{t.unread}</span>
                  )}
                </div>
              </div>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Thread({ thread, onChanged }: { thread: SupportThread; onChanged: () => void }) {
  // Tài khoản đã xóa mang địa chỉ giả đuôi .invalid: không hiện địa chỉ này và không còn nút khóa / mở khóa
  const deleted = isDeletedEmail(thread.email)
  const header = (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <Link to={BASE} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden" title="Danh sách">
          <ArrowLeft className="h-5 w-5" />
          <span className="sr-only">Danh sách</span>
        </Link>
        <Avatar role={thread.role === 'employer' ? 'employer' : 'student'} userId={thread.userId} name={thread.userName} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words text-slate-900">{thread.userName}</p>
          <p className="text-xs break-all text-slate-500">{ROLE_LABEL[thread.role]}{!deleted && ` · ${thread.email}`}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <Badge tone={thread.locked ? 'red' : 'green'}>{thread.locked ? 'Tài khoản đang khóa' : 'Hoạt động'}</Badge>
            {thread.locked && thread.chatLocked && <Badge tone="red">Đang khóa tin nhắn</Badge>}
          </div>
          {thread.lockReason && <p className="mt-1 text-xs text-red-600">Lý do khóa tài khoản: {thread.lockReason}</p>}
        </div>
      </div>
      {/* Trao đổi xong thì quyết định ngay tại đây; hàng riêng để không che thông tin người dùng */}
      {!deleted && (
        <div className="flex flex-wrap items-start justify-end gap-2 border-t border-slate-100 pt-3">
          {thread.locked && <ChatLockCell user={{ id: thread.userId, role: thread.role, chatLocked: thread.chatLocked }} onDone={onChanged} />}
          <LockCell user={{ id: thread.userId, role: thread.role, status: thread.locked ? 'locked' : 'active' }} onDone={onChanged} />
        </div>
      )}
    </div>
  )

  return (
    <ChatThread
      header={header}
      load={after => adminSupportApi.messages(thread.id, after)}
      send={content => adminSupportApi.send(thread.id, content)}
      emptyText="Chưa có tin nhắn. Bạn có thể nhắn trước cho người dùng này."
      readOnlyText={thread.locked ? undefined : 'Tài khoản này không bị khóa nên không trao đổi được nữa, chỉ xem lại.'}
      onActivity={() => { refreshUnread('adminSupport'); onChanged() }}
      liveChannel={`adminSupport:${thread.id}`}
    />
  )
}

/** Giải trình của tài khoản bị khóa: sinh viên, nhà tuyển dụng đang bị khóa gửi kháng nghị, quản trị viên trả lời. */
export default function AdminSupportPage() {
  const { id } = useParams()
  const list = useApi(() => adminSupportApi.threads(), [])
  const activeId = id ? Number(id) : undefined
  const active = list.data?.find(t => t.id === activeId)

  // Danh sách tự làm mới: tức thì nhờ WebSocket, hỏi định kỳ chỉ là dự phòng
  useLiveReload(CHAT_SOCKET, ['list:adminSupport'], () => { void list.reload() }, LIST_POLL_MS)

  // Vừa mở cuộc mới (từ trang Người dùng) mà danh sách chưa có: tải lại
  useEffect(() => {
    if (activeId && list.data && !active) void list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, list.data !== undefined])

  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const items = list.data ?? []

  if (items.length === 0 && !activeId) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-bold">Giải trình tài khoản bị khóa</h1>
        <EmptyState
          title="Chưa có ai liên hệ"
          description="Sinh viên, nhà tuyển dụng (kể cả tài khoản đang bị khóa) nhắn tin cho quản trị viên sẽ hiện ở đây. Bạn cũng có thể nhắn trước từ trang Người dùng."
        />
      </>
    )
  }

  return (
    <>
      <h1 className={`mb-4 text-2xl font-bold ${activeId ? 'hidden md:block' : ''}`}>Giải trình tài khoản bị khóa</h1>
      <div className="card flex h-[calc(100dvh-11rem)] min-h-[420px] overflow-hidden">
        <aside className={`min-h-0 w-full overflow-y-auto border-slate-200 md:block md:w-72 md:shrink-0 md:border-r ${activeId ? 'hidden' : ''}`}>
          <ThreadList items={items} activeId={activeId} />
        </aside>
        <section className={`min-w-0 flex-1 ${activeId ? '' : 'hidden md:block'}`}>
          {active ? (
            <Thread key={active.id} thread={active} onChanged={() => void list.reload()} />
          ) : activeId && !list.loading ? (
            <div className="p-6"><EmptyState title="Không tìm thấy cuộc trò chuyện" /></div>
          ) : activeId ? (
            <Loading />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
              <LifeBuoy className="h-10 w-10 text-slate-300" />
              <p className="text-sm">Chọn một cuộc trò chuyện để trả lời.</p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
