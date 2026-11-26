import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'

/** Các tài khoản sinh viên, nhà tuyển dụng đã tự xóa, kèm lý do họ nêu (chỉ để xem, không cần duyệt). */
export default function AdminDeletionRequestsPage() {
  const list = useApi(() => adminApi.deletedAccounts(), [])
  return (
    <>
      <PageHeader title="Tài khoản đã xóa" />
      {list.loading ? <Loading /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} />
        : list.data && list.data.length > 0 ? (
          <ul className="space-y-3">
            {list.data.map(r => (
              <li key={r.id} className="card space-y-1 p-4 text-sm">
                <p className="font-semibold text-slate-900">
                  {r.role === 'employer' ? 'Nhà tuyển dụng' : 'Sinh viên'} <span className="font-normal text-slate-500">· mã {r.userId}{r.email && ` · ${r.email}`} · xóa ngày {formatDate(r.createdAt)}</span>
                </p>
                <p className="border-l-2 border-slate-300 pl-3 text-slate-700">{r.reason}</p>
              </li>
            ))}
          </ul>
        ) : <EmptyState title="Chưa có tài khoản nào bị xóa" />}
    </>
  )
}
