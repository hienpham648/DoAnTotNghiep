import { ArrowLeft, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ChatThread, { shortTime } from '../../components/ChatThread'
import DossierSharePanel from '../../components/DossierShare'
import { Avatar, EmptyState, ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { refreshUnread, useMessagesPath } from '../../lib/chat'
import { chatApi } from '../../lib/endpoints'
import { CHAT_SOCKET, useLiveReload } from '../../lib/realtime'
import { useApi } from '../../lib/useApi'
import type { Conversation } from '../../types'

const LIST_POLL_MS = 10000

// ---------------------------------------------------------------- danh sách

function ConversationList({ items, activeId, base }: { items: Conversation[]; activeId?: number; base: string }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map(c => {
        const active = c.id === activeId
        return (
          <li key={c.id}>
            <Link
              to={`${base}/${c.id}`}
              className={`flex gap-3 px-4 py-3 ${active ? 'bg-brand-50' : 'hover:bg-slate-50'}`}
              aria-current={active ? 'page' : undefined}
            >
              <Avatar role={c.partnerCompanyId ? 'employer' : 'student'} userId={c.partnerId} name={c.partnerName} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-sm ${c.unread ? 'font-bold text-slate-900' : 'font-semibold text-slate-800'}`}>{c.partnerName}</span>
                  <span className="shrink-0 text-xs text-slate-400">{shortTime(c.lastMessageAt ?? c.createdAt)}</span>
                </div>
                <p className="truncate text-xs text-slate-500">{c.topic}</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <p className={`min-w-0 flex-1 truncate text-sm ${c.unread ? 'font-medium text-slate-900' : 'text-slate-500'}`}>
                    {c.lastMessage ? `${c.lastFromMe ? 'Bạn: ' : ''}${c.lastMessage}` : <i>Chưa có tin nhắn</i>}
                  </p>
                  {c.unread > 0 && (
                    <span className="shrink-0 rounded-full bg-brand-600 px-1.5 text-xs font-semibold text-on-brand tabular-nums">{c.unread}</span>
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

// ---------------------------------------------------------------- nội dung một cuộc trò chuyện

function Thread({ conversation, base, onActivity }: { conversation: Conversation; base: string; onActivity: () => void }) {
  const { user } = useAuth()
  const id = conversation.id
  const partnerLink = conversation.partnerCompanyId ? `/companies/${conversation.partnerCompanyId}` : null
  // Có tin mới thì tải lại trạng thái chia sẻ giấy tờ (bên kia vừa yêu cầu, đồng ý, thu hồi đều gửi kèm tin nhắn)
  const [version, setVersion] = useState(0)

  const header = (
    <>
    <div className="flex items-center gap-3">
      <Link to={base} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden" title="Danh sách trò chuyện">
        <ArrowLeft className="h-5 w-5" />
        <span className="sr-only">Danh sách trò chuyện</span>
      </Link>
      <Avatar role={conversation.partnerCompanyId ? 'employer' : 'student'} userId={conversation.partnerId} name={conversation.partnerName} />
      <div className="min-w-0 flex-1">
        {partnerLink
          ? <Link to={partnerLink} className="block truncate font-semibold text-slate-900 hover:text-brand-700">{conversation.partnerName}</Link>
          : <p className="truncate font-semibold text-slate-900">{conversation.partnerName}</p>}
        <p className="truncate text-xs text-slate-500">{[conversation.partnerDetail, conversation.topic].filter(Boolean).join(' · ')}</p>
      </div>
    </div>
    <DossierSharePanel employer={user?.role === 'employer'} partnerId={conversation.partnerId} conversationId={id} version={version} />
    </>
  )

  return (
    <ChatThread
      header={header}
      load={after => chatApi.messages(id, after)}
      send={content => chatApi.send(id, content)}
      emptyText={user?.role === 'employer'
        ? 'Chưa có tin nhắn. Hãy chào ứng viên và hẹn lịch trao đổi.'
        : 'Chưa có tin nhắn. Hãy gửi lời chào tới nhà tuyển dụng.'}
      onActivity={() => { refreshUnread(); onActivity(); setVersion(v => v + 1) }}
      liveChannel={`chat:${id}`}
    />
  )
}

// ---------------------------------------------------------------- trang

export default function MessagesPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const base = useMessagesPath()
  const list = useApi(() => chatApi.conversations(), [])
  const activeId = id ? Number(id) : undefined
  const active = list.data?.find(c => c.id === activeId)

  // Danh sách tự làm mới để thấy tin mới từ các cuộc khác: tức thì nhờ WebSocket, hỏi định kỳ chỉ là dự phòng
  useLiveReload(CHAT_SOCKET, ['list:chat'], () => { void list.reload() }, LIST_POLL_MS)

  // Mở một cuộc vừa tạo mà danh sách chưa có: tải lại danh sách
  useEffect(() => {
    if (activeId && list.data && !active) void list.reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, list.data !== undefined])

  const hint = user?.role === 'employer'
    ? 'Nhận một hồ sơ ứng tuyển rồi bấm "Nhắn tin", hoặc chờ sinh viên đã ứng tuyển nhắn cho bạn.'
    : 'Ứng tuyển một việc rồi bấm "Nhắn tin với nhà tuyển dụng".'

  if (list.loading && !list.data) return <Loading />
  if (list.error && !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const items = list.data ?? []

  if (items.length === 0 && !activeId) {
    return (
      <>
        <h1 className="mb-4 text-2xl font-bold">Tin nhắn</h1>
        <EmptyState title="Chưa có cuộc trò chuyện nào" description={hint} />
      </>
    )
  }

  return (
    <>
      <h1 className={`mb-4 text-2xl font-bold ${activeId ? 'hidden md:block' : ''}`}>Tin nhắn</h1>
      <div className="card flex h-[calc(100dvh-11rem)] min-h-[420px] overflow-hidden">
        <aside className={`min-h-0 w-full overflow-y-auto border-slate-200 md:block md:w-72 md:shrink-0 md:border-r ${activeId ? 'hidden' : ''}`}>
          <ConversationList items={items} activeId={activeId} base={base} />
        </aside>
        <section className={`min-w-0 flex-1 ${activeId ? '' : 'hidden md:block'}`}>
          {active ? (
            <Thread
              key={active.id}
              conversation={active}
              base={base}
              // Có tin mới / vừa đọc: cập nhật dòng xem trước và số chưa đọc trong danh sách
              onActivity={() => void list.reload()}
            />
          ) : activeId && !list.loading ? (
            <div className="p-6"><EmptyState title="Không tìm thấy cuộc trò chuyện" /></div>
          ) : activeId ? (
            <Loading />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
              <MessageCircle className="h-10 w-10 text-slate-300" />
              <p className="text-sm">Chọn một cuộc trò chuyện để xem tin nhắn.</p>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
