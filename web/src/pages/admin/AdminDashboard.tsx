import { ChevronRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Loading, PageHeader, StatStrip } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate, formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import type { Company } from '../../types'

// UC25: xác minh hoặc từ chối nhà tuyển dụng (từ chối phải có lý do)
function VerifyRow({ company, onDone }: { company: Company; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to={`/companies/${company.id}`} className="font-medium text-slate-900 hover:text-brand-700">{company.name}</Link>
          <p className="text-sm text-slate-500">{[company.address, company.city].filter(Boolean).join(', ') || 'Chưa có địa chỉ'}</p>
        </div>
        {!rejecting && (
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void run(() => adminApi.verifyCompany(company.id))}>Xác minh</button>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Từ chối</button>
          </div>
        )}
      </div>
      {rejecting && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            id={`vr-${company.id}`}
            aria-label="Lý do từ chối"
            className="input min-w-0 flex-1"
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Lý do, ví dụ: không cung cấp mã số thuế"
          />
          <button type="button" className="btn btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => void run(() => adminApi.rejectCompany(company.id, reason.trim()))}>
            Xác nhận từ chối
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Hủy</button>
        </div>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </li>
  )
}

/** Khung một khối trên trang: tiêu đề, số đếm, liên kết "xem tất cả" ở góc phải. */
function Panel({ title, count, link, children }: { title: string; count?: number; link?: { to: string; label: string }; children: ReactNode }) {
  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-4 pb-2">
        <h2 className="font-semibold">
          {title}{count != null && <span className="ml-1 font-normal text-slate-400">({count})</span>}
        </h2>
        {link && (
          <Link to={link.to} className="inline-flex shrink-0 items-center text-sm font-medium whitespace-nowrap text-brand-700 hover:underline">
            {link.label}<ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export default function AdminDashboard() {
  const dash = useApi(() => adminApi.dashboard(), [])

  if (dash.loading && !dash.data) return <Loading />
  if (dash.error || !dash.data) return <ErrorBox message={dash.error} onRetry={dash.reload} />
  const d = dash.data
  const top = d.applicationsByCategory.slice(0, 6)
  const maxCount = Math.max(1, ...top.map(c => c.count))

  return (
    <>
      <PageHeader title="Tổng quan hệ thống" />

      <StatStrip items={[
        { label: 'Sinh viên', value: d.students },
        { label: 'Nhà tuyển dụng', value: d.employers },
        { label: 'Tin đang tuyển', value: d.openJobs },
        { label: 'Lượt ứng tuyển', value: d.applications },
      ]} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Panel title="Tin chờ duyệt" count={d.pendingJobs.length} link={{ to: '/admin/jobs', label: 'Kiểm duyệt' }}>
            {d.pendingJobs.length ? (
              <ul className="divide-y divide-slate-100">
                {d.pendingJobs.map(j => (
                  <li key={j.id}>
                    <Link to="/admin/jobs" className="block px-5 py-3 hover:bg-slate-50">
                      <p className="truncate font-medium text-slate-900">{j.title}</p>
                      <p className="truncate text-sm text-slate-500">{j.companyName} · {formatDate(j.postedAt)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-slate-500">Không có tin nào chờ duyệt.</p>
            )}
          </Panel>

          <Panel title="Nhà tuyển dụng chờ xác minh" count={d.companiesToVerify.length}>
            {d.companiesToVerify.length ? (
              <ul className="divide-y divide-slate-100">
                {d.companiesToVerify.map(c => <VerifyRow key={c.id} company={c} onDone={dash.reload} />)}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-slate-500">Không có nhà tuyển dụng nào chờ xác minh.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {/* Doanh thu lấy từ dịch vụ thanh toán; dịch vụ đó tạm ngừng thì hiện dấu gạch */}
          <Panel title="Doanh thu phí đăng tin" link={{ to: '/admin/payments', label: 'Giao dịch' }}>
            <div className="px-5 pb-5">
              <p className="text-3xl font-bold tabular-nums text-slate-900">{d.revenue == null ? '—' : `${formatMoney(d.revenue)} đ`}</p>
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
                <div>
                  <dt className="text-slate-500">Đã thanh toán</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{d.paidPayments ?? '—'} giao dịch</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Chờ thanh toán</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{d.awaitingPaymentJobs} tin</dd>
                </div>
              </dl>
            </div>
          </Panel>

          <Panel title="Top ngành nghề" link={{ to: '/admin/stats', label: 'Thống kê' }}>
            {top.length ? (
              <ul className="space-y-3 px-5 pb-5">
                {top.map(c => (
                  <li key={c.name}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate text-slate-700">{c.name}</span>
                      <span className="font-medium tabular-nums text-slate-900">{c.count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100">
                      <div className="h-1.5 bg-brand-500" style={{ width: `${(c.count / maxCount) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-slate-500">Chưa có lượt ứng tuyển.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
