import { MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StudentRating } from '../../components/Stars'
import { Avatar, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'

/** Ứng viên nhà tuyển dụng đã chốt từ tin tìm việc; chốt xong mới nhắn tin được. */
export default function PicksPage() {
  const list = useApi(() => employerApi.picks(), [])
  const paged = usePaged(list.data)

  return (
    <>
      <PageHeader
        title="Ứng viên đã chốt"
        description="Sinh viên bạn đã chốt từ mục &quot;Danh sách ứng viên&quot;. Chốt xong bạn có thể nhắn tin trực tiếp cho sinh viên."
        action={<Link to="/candidates" className="btn btn-outline">Tìm thêm ứng viên</Link>}
      />
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="grid gap-3">
          {paged.shown.map(p => (
            <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <Avatar role="student" userId={p.studentId} name={p.studentName} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{p.studentName}</p>
                <StudentRating studentId={p.studentId} average={p.rating} count={p.reviewCount} />
                <p className="truncate text-sm text-slate-500">{[p.major, p.school].filter(Boolean).join(' · ') || 'Chưa cập nhật trường, ngành'}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Chốt ngày {formatDate(p.pickedAt)}
                  {p.postTitle && (
                    <>
                      {' · từ tin '}
                      {p.postOpen && p.postId
                        ? <Link to={`/candidates/${p.postId}`} className="text-brand-700 hover:underline">{p.postTitle}</Link>
                        : <span>{p.postTitle} (đã đóng)</span>}
                    </>
                  )}
                </p>
              </div>
              {p.conversationId && (
                <Link to={`/employer/messages/${p.conversationId}`} className="btn btn-primary btn-sm">
                  <MessageCircle className="h-4 w-4" />Nhắn tin
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Bạn chưa chốt ứng viên nào"
          description="Vào mục Danh sách ứng viên, mở tin phù hợp rồi bấm &quot;Chốt ứng viên&quot;."
          action={<Link to="/candidates" className="btn btn-primary">Xem danh sách ứng viên</Link>}
        />
      )}
      {paged.pager}
    </>
  )
}
