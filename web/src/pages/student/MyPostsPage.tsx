import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import FlashNotice from '../../components/FlashNotice'
import PostCard from '../../components/PostCard'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { POST_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { TalentPost } from '../../types'

function PostFooter({ post, onClosed }: { post: TalentPost; onClosed: (p: TalentPost) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const s = POST_STATUS[post.status]
  const canClose = post.status === 'pending' || post.status === 'approved'

  async function close() {
    if (!confirm('Đóng tin này? Tin sẽ không còn hiển thị với nhà tuyển dụng.')) return
    setError('')
    setBusy(true)
    try {
      onClosed(await studentApi.closePost(post.id))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Badge tone={s.tone}>{s.label}</Badge>
        {post.status === 'pending' && <span className="text-sm text-slate-500">Quản trị viên sẽ duyệt trước khi tin hiển thị công khai.</span>}
        <div className="ml-auto flex gap-2">
          {post.status !== 'closed' && <Link to={`/student/posts/${post.id}/edit`} className="btn btn-outline btn-sm">Sửa</Link>}
          {canClose && (
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void close()}>
              {busy ? 'Đang đóng…' : 'Đóng tin'}
            </button>
          )}
        </div>
      </div>
      {post.rejectReason && <p className="text-sm text-red-600">Lý do từ chối: {post.rejectReason}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default function MyPostsPage() {
  const list = useApi(() => studentApi.myPosts(), [])
  const paged = usePaged(list.data)

  return (
    <>
      <FlashNotice />
      <PageHeader
        title="Tin tìm việc của tôi"
        description="Đăng nhu cầu tìm việc kèm CV để nhà tuyển dụng chủ động liên hệ. Tối đa 3 tin đang hiển thị hoặc chờ duyệt."
        action={<Link to="/student/posts/new" className="btn btn-primary"><Plus className="h-4 w-4" />Đăng tin mới</Link>}
      />
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <div className="grid gap-4">
          {paged.shown.map(p => (
            <PostCard
              key={p.id}
              post={p}
              footer={<PostFooter post={p} onClosed={updated => list.setData(prev => prev?.map(x => (x.id === updated.id ? updated : x)) ?? prev)} />}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Bạn chưa đăng tin tìm việc nào"
          description="Sau khi được duyệt, tin của bạn sẽ hiện ở mục &quot;Danh sách ứng viên&quot; và trên trang chủ."
          action={<Link to="/student/posts/new" className="btn btn-primary">Đăng tin đầu tiên</Link>}
        />
      )}
      {paged.pager}
    </>
  )
}
