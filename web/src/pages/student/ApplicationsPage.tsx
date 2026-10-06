import { useState } from 'react'
import { Link } from 'react-router-dom'
import ChatButton from '../../components/ChatButton'
import { Avatar, Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { formatDate, formatSalary } from '../../lib/format'
import { APPLICATION_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { ApplicationStatus } from '../../types'

const TABS: { value: ApplicationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'pending', label: 'Đang chờ' },
  { value: 'accepted', label: 'Được nhận' },
  { value: 'rejected', label: 'Không phù hợp' },
]

export default function ApplicationsPage() {
  const apps = useApi(() => studentApi.applications(), [])
  const [tab, setTab] = useState<ApplicationStatus | 'all'>('all')
  const [actionError, setActionError] = useState('')

  async function cancel(id: number) {
    setActionError('')
    try {
      const updated = await studentApi.cancel(id)
      apps.setData(list => list?.map(a => (a.id === id ? updated : a)))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  const mine = apps.data ?? []
  const shown = tab === 'all' ? mine : mine.filter(a => a.status === tab)
  const paged = usePaged(shown, 10, tab)

  return (
    <>
      <PageHeader title="Việc đã ứng tuyển" description="Theo dõi trạng thái các hồ sơ bạn đã gửi." />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map(t => {
          const count = t.value === 'all' ? mine.length : mine.filter(a => a.status === t.value).length
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setTab(t.value)}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
                tab === t.value ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label} <span className="tabular-nums text-slate-400">({count})</span>
            </button>
          )
        })}
      </div>

      {actionError && <div className="mb-4"><ErrorBox message={actionError} /></div>}

      {apps.loading ? (
        <Loading />
      ) : apps.error ? (
        <ErrorBox message={apps.error} onRetry={apps.reload} />
      ) : shown.length === 0 ? (
        <EmptyState
          title="Chưa có hồ sơ nào"
          description="Tìm một công việc phù hợp với lịch học và ứng tuyển ngay."
          action={<Link to="/jobs" className="btn btn-primary">Tìm việc</Link>}
        />
      ) : (
        <ul className="space-y-3">
          {paged.shown.map(app => {
            const status = APPLICATION_STATUS[app.status]
            return (
              <li key={app.id} className="card p-4 sm:p-5">
                <div className="flex gap-4">
                  <Avatar role="employer" userId={app.job.companyId} name={app.job.companyName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link to={`/jobs/${app.job.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{app.job.title}</Link>
                        <p className="text-sm text-slate-500">{app.job.companyName} · {formatSalary(app.job)}</p>
                      </div>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      Ứng tuyển ngày {formatDate(app.appliedAt)} · {app.cvFileName ? `CV đã gửi: ${app.cvFileName}` : 'Không gửi kèm CV'}
                    </p>
                    {app.feedback && (
                      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        <span className="font-medium">Phản hồi: </span>{app.feedback}
                      </p>
                    )}
                    {app.status !== 'cancelled' && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <ChatButton applicationId={app.id} label="Nhắn tin với nhà tuyển dụng" />
                        {app.status === 'pending' && (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => void cancel(app.id)}>
                            Hủy ứng tuyển
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
      {paged.pager}
    </>
  )
}
