import { Check, ChevronDown, ChevronRight, Copy, ExternalLink } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Loading, PageHeader, StatStrip } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate, formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import type { AdminDashboard } from '../../types'

// UC25: xác minh hoặc từ chối nhà tuyển dụng (từ chối phải có lý do).
// Hiện đủ thông tin cần đối chiếu, quan trọng nhất là mã số thuế hoặc số CCCD của chủ cửa hàng.
type ToVerify = AdminDashboard['companiesToVerify'][number]

/** Mã 10 số hoặc 10 số kèm -3 số chi nhánh là mã số thuế, 12 số là CCCD. */
function idKind(code: string | null) {
  const s = (code ?? '').trim()
  if (/^\d{12}$/.test(s)) return 'cccd'
  if (/^\d{10}(-\d{3})?$/.test(s)) return 'mst'
  return 'other'
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="break-words text-sm text-slate-900">{children || <span className="text-slate-400">Chưa có</span>}</dd>
    </div>
  )
}

function VerifyRow({ item, onDone }: { item: ToVerify; onDone: () => void }) {
  const { company, taxCode, loginEmail } = item
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const kind = idKind(taxCode)

  // Lệnh đi tới identity-service, còn danh sách này đọc từ bản sao ở recruitment-service, cập nhật qua Kafka
  // sau khoảng một hai giây. Vì vậy báo kết quả ngay tại dòng, chờ một lúc rồi mới tải lại danh sách.
  const [done, setDone] = useState<'verified' | 'rejected' | null>(null)

  async function run(result: 'verified' | 'rejected', action: () => Promise<unknown>) {
    setError('')
    setBusy(true)
    try {
      await action()
      setDone(result)
      setTimeout(onDone, 2500)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(taxCode ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* trình duyệt không cho chép thì thôi */ }
  }

  if (done) {
    return (
      <li className="flex items-center gap-2 px-5 py-3 text-sm">
        <Check className={`h-4 w-4 shrink-0 ${done === 'verified' ? 'text-emerald-600' : 'text-red-600'}`} />
        <span><b>{company.name}</b> {done === 'verified' ? 'đã được xác minh.' : 'đã bị từ chối.'}</span>
      </li>
    )
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left hover:bg-slate-50"
      >
        <span className="font-semibold text-slate-900">{company.name}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
      <div className="space-y-3 px-5 pb-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-slate-500">{[company.industry, company.size && `${company.size} nhân viên`].filter(Boolean).join(' · ')}</p>
        <Link to={`/companies/${company.id}`} className="text-sm font-medium text-brand-700 hover:underline">Trang công ty</Link>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-l-4 border-brand-500 bg-slate-50 px-4 py-3">
        <div>
          <p className="text-xs text-slate-500">{kind === 'cccd' ? 'Số CCCD của chủ cửa hàng' : 'Mã số thuế'}</p>
          <p className="font-mono text-lg font-bold tracking-wider text-slate-900">{taxCode || 'Chưa có'}</p>
        </div>
        {taxCode && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} className="btn btn-outline btn-sm">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? 'Đã chép' : 'Chép'}
            </button>
            {kind === 'mst' && (
              // Bấm tra cứu thì chép luôn mã, sang trang kia chỉ cần dán
              <a href="https://taihoadon.online/tra-cuu-ma-so-thue" target="_blank" rel="noreferrer" onClick={() => void copy()} className="btn btn-outline btn-sm">
                <ExternalLink className="h-4 w-4" />Tra cứu mã số thuế
              </a>
            )}
          </div>
        )}
      </div>

      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
        <Field label="Người phụ trách">{company.contactName}</Field>
        <Field label="Số điện thoại">{company.phone}</Field>
        <Field label="Email liên hệ">{company.contactEmail}</Field>
        <Field label="Email đăng nhập">{loginEmail}</Field>
        <Field label="Địa chỉ">{[company.address, company.city].filter(Boolean).join(', ')}</Field>
        <Field label="Website">{company.website}</Field>
      </dl>
      {company.description && <p className="line-clamp-3 text-sm text-slate-600">{company.description}</p>}

      {!rejecting ? (
        <div className="flex gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void run('verified', () => adminApi.verifyCompany(company.id))}>Xác minh</button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setRejecting(true)}>Từ chối</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <input
            id={`vr-${company.id}`}
            aria-label="Lý do từ chối"
            className="input min-w-0 flex-1"
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Lý do, ví dụ: mã số thuế không khớp tên doanh nghiệp"
          />
          <button type="button" className="btn btn-danger btn-sm" disabled={busy || !reason.trim()} onClick={() => void run('rejected', () => adminApi.rejectCompany(company.id, reason.trim()))}>
            Xác nhận từ chối
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejecting(false)}>Hủy</button>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
      )}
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
  const dash = useApi(() => adminApi.dashboard(), [], { live: true })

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
                {d.companiesToVerify.map(c => <VerifyRow key={c.company.id} item={c} onDone={dash.reload} />)}
              </ul>
            ) : (
              <p className="px-5 pb-5 text-sm text-slate-500">Không có nhà tuyển dụng nào chờ xác minh.</p>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {/* Doanh thu lấy từ dịch vụ thanh toán; dịch vụ đó tạm ngừng thì hiện dấu gạch */}
          <Panel title="Tổng doanh thu" link={{ to: '/admin/payments', label: 'Giao dịch' }}>
            <div className="px-5 pb-5">
              <p className="text-3xl font-bold tabular-nums text-slate-900">{d.revenue == null ? '-' : `${formatMoney(d.revenue)} đ`}</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Phí đăng tin</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">
                    {d.revenue == null || d.passRevenue == null ? '-' : `${formatMoney(d.revenue - d.passRevenue)} đ`}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Mở khóa xem hồ sơ</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{d.passRevenue == null ? '-' : `${formatMoney(d.passRevenue)} đ`}</dd>
                </div>
              </dl>
              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-sm">
                <div>
                  <dt className="text-slate-500">Đã thanh toán</dt>
                  <dd className="font-semibold tabular-nums text-slate-900">{d.paidPayments ?? '-'} giao dịch</dd>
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
