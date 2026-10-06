import { useState } from 'react'
import PostCard from '../../components/PostCard'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { POST_STATUS } from '../../lib/labels'
import { usePagedApi } from '../../lib/usePaged'
import type { JobStatus, TalentPost } from '../../types'

function ReviewFooter({ post, onDone }: { post: TalentPost; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const s = POST_STATUS[post.status]

  async function run(action: () => Promise<unknown>) {
    setError('')
    setBusy(true)
    try {
      await action()
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {/* Trang danh sách chỉ hiện tóm tắt: ở đây in đủ nội dung để duyệt */}
      <p className="text-sm whitespace-pre-line text-slate-700">{post.description}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={s.tone}>{s.label}</Badge>
        {post.rejectReason && <span className="text-sm text-red-600">Lý do từ chối: {post.rejectReason}</span>}
      </div>
      {post.status === 'pending' && (rejecting ? (
        <div className="space-y-2">
          <label htmlFor={`reason-${post.id}`} className="label">Lý do từ chối (gửi cho sinh viên)</label>
          <input id={`reason-${post.id}`} className="input" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="Ví dụ: nội dung chứa thông tin liên hệ, sai quy định" />
          <div className="flex gap-2">
            <button type="button" className="btn btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => void run(() => adminApi.rejectPost(post.id, reason.trim()))}>
              Xác nhận từ chối
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Hủy</button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void run(() => adminApi.approvePost(post.id))}>Duyệt tin</button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Từ chối</button>
        </div>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

const TABS: JobStatus[] = ['pending', 'approved', 'rejected', 'closed']

export default function AdminPostsPage() {
  const [tab, setTab] = useState<JobStatus>('pending')
  const list = usePagedApi((page, size) => adminApi.postsPage(tab, page, size), [tab])

  return (
    <>
      <PageHeader title="Kiểm duyệt tin tìm việc" description="Tin tìm việc của sinh viên chỉ hiển thị công khai sau khi được duyệt." />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {POST_STATUS[t].label}
            {tab === t && list.data && <span className="tabular-nums text-slate-400"> ({list.data.length})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <div className="grid gap-4">
          {list.data.map(p => <PostCard key={p.id} post={p} footer={<ReviewFooter post={p} onDone={list.reload} />} />)}
        </div>
      ) : (
        <EmptyState title="Không có tin nào" />
      )}
      {list.pager}
    </>
  )
}
