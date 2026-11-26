import { useState } from 'react'
import { Stars } from '../../components/Stars'
import { EmptyState, ErrorBox, Loading, PageHeader, StatStrip } from '../../components/ui'
import { ratingApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { ServiceKey } from '../../types'

const ROLE_LABEL = { student: 'Sinh viên', employer: 'Nhà tuyển dụng' } as const

/** Phản hồi dịch vụ: điểm trung bình từng dịch vụ và nhận xét của người dùng (quản trị viên). */
export default function AdminServiceRatingsPage() {
  const [service, setService] = useState<ServiceKey | ''>('')
  const data = useApi(() => ratingApi.admin(service || undefined), [service])
  const items = data.data?.items ?? []
  const paged = usePaged(items, 10, service)

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) return <ErrorBox message={data.error} onRetry={data.reload} />
  const { summary } = data.data

  return (
    <>
      <PageHeader title="Phản hồi dịch vụ" />
      <StatStrip items={summary.map(s => ({
        label: s.label,
        value: s.average == null ? 'Chưa có' : `${s.average.toFixed(1)} / 5`,
        note: `${s.count} đánh giá${s.low ? `, ${s.low} thấp` : ''}`,
      }))} />

      <div className="mt-6 mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {[{ value: '' as const, label: 'Tất cả' }, ...summary.map(s => ({ value: s.service, label: s.label }))].map(t => (
          <button key={t.value} type="button" onClick={() => setService(t.value)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              service === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {items.length ? (
        <ul className="space-y-3">
          {paged.shown.map(r => (
            <li key={r.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <Stars value={r.rating} />
                  <p className="mt-1 font-medium text-slate-900">{r.serviceLabel}</p>
                  <p className="text-xs text-slate-500">{r.userName} · {ROLE_LABEL[r.userRole]}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{r.comment}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Chưa có đánh giá dịch vụ nào" />
      )}
      {paged.pager}
    </>
  )
}
