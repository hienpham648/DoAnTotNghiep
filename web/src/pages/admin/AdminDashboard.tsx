import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui'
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

export default function AdminDashboard() {
  const dash = useApi(() => adminApi.dashboard(), [])

  if (dash.loading && !dash.data) return <Loading />
  if (dash.error || !dash.data) return <ErrorBox message={dash.error} onRetry={dash.reload} />
  const d = dash.data
  const maxCount = Math.max(1, ...d.applicationsByCategory.map(c => c.count))

  return (
    <>
      <PageHeader title="Tổng quan hệ thống" />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Sinh viên" value={d.students} />
        <StatCard label="Nhà tuyển dụng" value={d.employers} />
        <StatCard label="Tin đang tuyển" value={d.openJobs} />
        <StatCard label="Lượt ứng tuyển" value={d.applications} />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <StatCard label="Doanh thu phí đăng tin" value={`${formatMoney(d.revenue)} đ`} />
        <StatCard label="Giao dịch đã thanh toán" value={d.paidPayments} />
        <StatCard label="Tin chờ thanh toán" value={d.awaitingPaymentJobs} hint="Đã duyệt, nhà tuyển dụng chưa trả phí" />
      </div>

      {d.pendingPosts > 0 && (
        <Link to="/admin/posts" className="mt-4 flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 hover:bg-amber-100">
          <span>Có <b>{d.pendingPosts}</b> tin tìm việc của sinh viên đang chờ duyệt.</span>
          <span className="font-semibold">Duyệt ngay</span>
        </Link>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Tin chờ duyệt <span className="text-slate-400">({d.pendingJobs.length})</span></h2>
            <Link to="/admin/jobs" className="text-sm font-semibold text-brand-700 hover:underline">Kiểm duyệt</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {d.pendingJobs.map(j => (
              <li key={j.id} className="px-5 py-3">
                <p className="font-medium text-slate-900">{j.title}</p>
                <p className="text-sm text-slate-500">{j.companyName} · đăng {formatDate(j.postedAt)}</p>
              </li>
            ))}
            {d.pendingJobs.length === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500">Không có tin nào chờ duyệt.</li>}
          </ul>
        </section>

        <section className="card">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Lượt ứng tuyển theo ngành nghề</h2>
          </div>
          <ul className="space-y-3 px-5 py-4">
            {d.applicationsByCategory.map(c => (
              <li key={c.name}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-slate-700">{c.name}</span>
                  <span className="font-medium tabular-nums text-slate-900">{c.count}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100">
                  <div className="h-2 rounded-full bg-brand-500" style={{ width: `${(c.count / maxCount) * 100}%` }} />
                </div>
              </li>
            ))}
            {d.applicationsByCategory.length === 0 && <li className="text-center text-sm text-slate-500">Chưa có lượt ứng tuyển.</li>}
          </ul>
        </section>

        <section className="card lg:col-span-2">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Nhà tuyển dụng chờ xác minh <span className="text-slate-400">({d.companiesToVerify.length})</span></h2>
          </div>
          <ul className="divide-y divide-slate-100">
            {d.companiesToVerify.map(c => <VerifyRow key={c.id} company={c} onDone={dash.reload} />)}
            {d.companiesToVerify.length === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500">Không có nhà tuyển dụng nào chờ xác minh.</li>}
          </ul>
        </section>
      </div>
    </>
  )
}
