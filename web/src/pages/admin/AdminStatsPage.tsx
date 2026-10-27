import { ArrowDown, ArrowUp, Download, Minus, Printer } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import ColumnChart, { type ChartPoint } from '../../components/ColumnChart'
import { ErrorBox, Loading, PageHeader } from '../../components/ui'
import { adminApi } from '../../lib/endpoints'
import { formatDate, formatMoney } from '../../lib/format'
import { APPLICATION_STATUS, JOB_STATUS, JOB_TIER } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { AdminStats, ApplicationStatus, JobStatus, JobTier } from '../../types'

// Các khoảng thời gian chọn nhanh, tính lùi từ hôm nay
const PRESETS = [
  { key: '7', label: '7 ngày', days: 7 },
  { key: '30', label: '30 ngày', days: 30 },
  { key: '90', label: '90 ngày', days: 90 },
  { key: '365', label: '12 tháng', days: 365 },
]

/** Ngày theo giờ máy, dạng yyyy-mm-dd. */
function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoDate(d)
}

/** Nhãn của một kỳ: ngày thì "05/10", tháng thì "10/2026". */
function bucketLabel(date: string, bucket: AdminStats['bucket'], full = false) {
  const [y, m, d] = date.split('-')
  if (bucket === 'month') return full ? `Tháng ${m}/${y}` : `${m}/${y}`
  return full ? `${d}/${m}/${y}` : `${d}/${m}`
}

/** Ô số liệu chính: tổng trong kỳ và mức tăng giảm so với kỳ liền trước có cùng độ dài. */
function Tile({ label, value, previous, format = v => v.toLocaleString('vi-VN') }: {
  label: string
  value: number
  previous: number
  format?: (v: number) => string
}) {
  const diff = value - previous
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus
  return (
    <div className="card p-5">
      <div className="text-sm text-slate-500">{label}</div>
      <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{format(value)}</div>
      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
        <Icon className="h-3.5 w-3.5" />
        {diff === 0 ? 'Bằng kỳ trước' : `${diff > 0 ? 'Tăng' : 'Giảm'} ${format(Math.abs(diff))} so với kỳ trước`}
      </div>
    </div>
  )
}

/** Thanh ngang mảnh thể hiện một giá trị so với giá trị lớn nhất trong cột, kèm con số ở đầu thanh. */
function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 min-w-0 flex-1">
        {value > 0 && <div className="h-2 rounded-r" style={{ width: `${(value / max) * 100}%`, background: 'var(--viz-1)' }} />}
      </div>
      <span className="w-8 shrink-0 text-right tabular-nums text-slate-900">{value}</span>
    </div>
  )
}

function CountList({ title, rows, label }: { title: string; rows: { name: string; count: number }[]; label: (name: string) => string }) {
  return (
    <section className="card min-w-0 p-5">
      <h2 className="font-semibold">{title}</h2>
      {rows.length ? (
        <dl className="mt-3 space-y-2 text-sm">
          {rows.map(r => (
            <div key={r.name} className="flex justify-between gap-3">
              <dt className="text-slate-600">{label(r.name)}</dt>
              <dd className="font-medium tabular-nums text-slate-900">{r.count}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Không có số liệu trong kỳ này.</p>
      )}
    </section>
  )
}

/** Xuất bảng số liệu theo kỳ ra file CSV (mở được bằng Excel; có BOM để Excel đọc đúng tiếng Việt). */
function downloadCsv(stats: AdminStats) {
  const header = ['Kỳ', 'Tin đăng mới', 'Lượt ứng tuyển', 'Sinh viên mới', 'Nhà tuyển dụng mới', 'Giao dịch đã thanh toán', 'Doanh thu (đ)']
  const rows = stats.points.map(p => [bucketLabel(p.date, stats.bucket, true), p.jobs, p.applications, p.students, p.employers, p.payments, p.revenue])
  const t = stats.totals
  rows.push(['Tổng', t.jobs, t.applications, t.students, t.employers, t.payments, t.revenue])
  const csv = [header, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `thong-ke-${stats.from}-den-${stats.to}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Thống kê, báo cáo hoạt động theo khoảng ngày: số liệu chính so với kỳ trước, biểu đồ theo ngày hoặc tháng,
 * phân bố theo ngành nghề, địa điểm, trạng thái, và bảng số liệu đầy đủ (xuất CSV hoặc in / lưu PDF được).
 * Khoảng ngày nằm trên đường dẫn nên tải lại trang vẫn giữ.
 */
/**
 * Chất lượng gợi ý việc làm, tính từ khi có chức năng (không theo khoảng thời gian ở trên):
 * bao nhiêu lượt gợi ý, sinh viên bấm vào bao nhiêu, ứng tuyển sau khi bấm bao nhiêu.
 */
function RecommendationQuality() {
  const m = useApi(() => adminApi.recommendationMetrics(), []).data
  if (!m) return null
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '–')
  const tiles = [
    { label: 'Lượt gợi ý (tin × sinh viên)', value: m.shown.toLocaleString('vi-VN') },
    { label: 'Sinh viên được gợi ý', value: m.students.toLocaleString('vi-VN') },
    { label: 'Tỉ lệ bấm vào gợi ý', value: pct(m.clicked, m.shown), note: `${m.clicked} lượt bấm` },
    { label: 'Tỉ lệ ứng tuyển từ gợi ý', value: pct(m.applied, m.shown), note: `${m.applied} đơn, ${pct(m.applied, m.clicked)} số lần bấm` },
  ]
  return (
    <section className="mt-8 break-inside-avoid">
      <h2 className="text-lg font-semibold">Gợi ý việc làm</h2>
      <p className="mb-3 text-sm text-slate-500">Tính từ khi có chức năng, không theo khoảng thời gian ở trên.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map(t => (
          <div key={t.label} className="card p-5">
            <div className="text-sm text-slate-500">{t.label}</div>
            <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900">{t.value}</div>
            {t.note && <div className="mt-1 text-xs text-slate-500">{t.note}</div>}
          </div>
        ))}
      </div>
    </section>
  )
}

export default function AdminStatsPage() {
  const [params, setParams] = useSearchParams()
  const preset = PRESETS.find(p => p.key === params.get('range'))
  const custom = !preset && params.get('from') && params.get('to')
  const days = (preset ?? PRESETS[1]).days
  const from = custom ? params.get('from')! : daysAgo(days - 1)
  const to = custom ? params.get('to')! : isoDate(new Date())
  const stats = useApi(() => adminApi.stats(from, to), [from, to])
  const today = isoDate(new Date())

  const s = stats.data
  const point = (pick: (p: AdminStats['points'][number]) => number[]): ChartPoint[] =>
    (s?.points ?? []).map(p => ({ label: bucketLabel(p.date, s!.bucket), title: bucketLabel(p.date, s!.bucket, true), values: pick(p) }))
  const unit = s?.bucket === 'month' ? 'tháng' : 'ngày'

  return (
    <>
      <PageHeader
        title="Thống kê, báo cáo"
        description="Hoạt động của hệ thống trong một khoảng thời gian: tin đăng, lượt ứng tuyển, người dùng mới và doanh thu phí đăng tin."
        action={s && (
          <div className="flex gap-2 print:hidden">
            <button type="button" className="btn btn-outline" onClick={() => downloadCsv(s)}><Download className="h-4 w-4" />Xuất CSV</button>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}><Printer className="h-4 w-4" />In / lưu PDF</button>
          </div>
        )}
      />

      {/* Bộ lọc thời gian: một hàng phía trên, áp dụng cho mọi biểu đồ và bảng bên dưới */}
      <div className="card mb-6 flex flex-wrap items-end gap-x-4 gap-y-3 p-4 print:hidden">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Khoảng thời gian">
          {PRESETS.map(p => {
            const on = !custom && (preset ?? PRESETS[1]).key === p.key
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={on}
                onClick={() => setParams({ range: p.key }, { replace: true })}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${on ? 'border-brand-600 bg-brand-600 text-on-brand' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
              >
                {p.label}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="st-from" className="label">Từ ngày</label>
            <input id="st-from" type="date" className="input" max={to} value={from} onChange={e => e.target.value && setParams({ from: e.target.value, to }, { replace: true })} />
          </div>
          <div>
            <label htmlFor="st-to" className="label">Đến ngày</label>
            <input id="st-to" type="date" className="input" min={from} max={today} value={to} onChange={e => e.target.value && setParams({ from, to: e.target.value }, { replace: true })} />
          </div>
        </div>
      </div>

      {stats.loading && !s ? (
        <Loading />
      ) : stats.error || !s ? (
        <ErrorBox message={stats.error} onRetry={stats.reload} />
      ) : (
        <div className={stats.loading ? 'opacity-60' : undefined}>
          <p className="mb-4 text-sm text-slate-600">
            Kỳ báo cáo: <b className="text-slate-900">{formatDate(s.from)}</b> đến <b className="text-slate-900">{formatDate(s.to)}</b>, số liệu theo từng {unit}.
          </p>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="Tin đăng mới" value={s.totals.jobs} previous={s.previous.jobs} />
            <Tile label="Lượt ứng tuyển" value={s.totals.applications} previous={s.previous.applications} />
            <Tile label="Người dùng mới" value={s.totals.students + s.totals.employers} previous={s.previous.students + s.previous.employers} />
            <Tile label="Doanh thu phí đăng tin" value={s.totals.revenue} previous={s.previous.revenue} format={v => `${formatMoney(v)} đ`} />
          </div>

          {/* Mỗi đại lượng một biểu đồ riêng, không ghép hai thang đo vào một biểu đồ */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card min-w-0 p-5">
              <h2 className="mb-4 font-semibold">Tin tuyển dụng đăng mới theo {unit}</h2>
              <ColumnChart points={point(p => [p.jobs])} series={[{ name: 'Tin đăng mới', color: '--viz-1' }]} />
            </section>
            <section className="card min-w-0 p-5">
              <h2 className="mb-4 font-semibold">Lượt ứng tuyển theo {unit}</h2>
              <ColumnChart points={point(p => [p.applications])} series={[{ name: 'Lượt ứng tuyển', color: '--viz-1' }]} />
            </section>
            <section className="card min-w-0 p-5">
              <h2 className="mb-4 font-semibold">Người dùng mới theo {unit}</h2>
              <ColumnChart
                points={point(p => [p.students, p.employers])}
                series={[{ name: 'Sinh viên', color: '--viz-1' }, { name: 'Nhà tuyển dụng', color: '--viz-2' }]}
              />
            </section>
            <section className="card min-w-0 p-5">
              <h2 className="mb-4 font-semibold">Doanh thu phí đăng tin theo {unit}</h2>
              <ColumnChart
                points={point(p => [p.revenue])}
                series={[{ name: 'Doanh thu', color: '--viz-1' }]}
                format={v => `${formatMoney(v)} đ`}
                empty="Chưa có giao dịch nào được thanh toán trong kỳ này."
              />
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card min-w-0 p-5">
              <h2 className="font-semibold">Theo ngành nghề</h2>
              <table className="mt-3 w-full table-fixed text-sm">
                <thead className="text-left text-xs text-slate-500">
                  <tr>
                    <th className="w-[34%] pb-2 font-medium">Ngành nghề</th>
                    <th className="pb-2 pl-4 font-medium">Tin đăng mới</th>
                    <th className="pb-2 pl-4 font-medium">Lượt ứng tuyển</th>
                  </tr>
                </thead>
                <tbody>
                  {s.byCategory.map(c => (
                    <tr key={c.name}>
                      <td className="py-1.5 text-slate-700">{c.name}</td>
                      <td className="py-1.5 pl-4"><Bar value={c.jobs} max={Math.max(1, ...s.byCategory.map(x => x.jobs))} /></td>
                      <td className="py-1.5 pl-4"><Bar value={c.applications} max={Math.max(1, ...s.byCategory.map(x => x.applications))} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card min-w-0 p-5">
              <h2 className="font-semibold">Tin đăng mới theo địa điểm</h2>
              {s.jobsByCity.length ? (
                <table className="mt-3 w-full text-sm">
                  <tbody>
                    {s.jobsByCity.map(c => (
                      <tr key={c.name}>
                        <td className="w-2/5 py-1.5 text-slate-700">{c.name}</td>
                        <td className="py-1.5 pl-4"><Bar value={c.count} max={Math.max(1, ...s.jobsByCity.map(x => x.count))} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="mt-3 text-sm text-slate-500">Không có tin nào được đăng trong kỳ này.</p>
              )}
            </section>
          </div>

          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <CountList title="Tin đăng mới theo trạng thái" rows={s.jobsByStatus} label={n => JOB_STATUS[n as JobStatus]?.label ?? n} />
            <CountList title="Tin đăng mới theo loại tin" rows={s.jobsByTier} label={n => JOB_TIER[n as JobTier]?.label ?? n} />
            <CountList title="Lượt ứng tuyển theo kết quả" rows={s.applicationsByStatus} label={n => APPLICATION_STATUS[n as ApplicationStatus]?.label ?? n} />
          </div>

          <section className="card mt-6 overflow-x-auto">
            <h2 className="border-b border-slate-200 px-5 py-4 font-semibold">Nhà tuyển dụng hoạt động nhiều nhất</h2>
            {s.topCompanies.length ? (
              <table className="w-full min-w-[520px] text-sm">
                <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Nhà tuyển dụng</th>
                    <th className="px-5 py-3 text-right font-semibold">Tin đăng mới</th>
                    <th className="px-5 py-3 text-right font-semibold">Lượt ứng tuyển</th>
                    <th className="px-5 py-3 text-right font-semibold">Đã nhận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {s.topCompanies.map(c => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 font-medium text-slate-900">{c.name}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{c.jobs}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{c.applications}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{c.accepted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-slate-500">Không có hoạt động nào trong kỳ này.</p>
            )}
          </section>

          {/* Bảng số liệu đầy đủ: cùng dữ liệu với các biểu đồ, cho người cần con số chính xác và khi in báo cáo */}
          <section className="card mt-6 overflow-x-auto">
            <h2 className="border-b border-slate-200 px-5 py-4 font-semibold">Bảng số liệu theo {unit}</h2>
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">Kỳ</th>
                  <th className="px-5 py-3 text-right font-semibold">Tin đăng mới</th>
                  <th className="px-5 py-3 text-right font-semibold">Lượt ứng tuyển</th>
                  <th className="px-5 py-3 text-right font-semibold">Sinh viên mới</th>
                  <th className="px-5 py-3 text-right font-semibold">Nhà tuyển dụng mới</th>
                  <th className="px-5 py-3 text-right font-semibold">Giao dịch</th>
                  <th className="px-5 py-3 text-right font-semibold">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {s.points.map(p => (
                  <tr key={p.date}>
                    <td className="px-5 py-2">{bucketLabel(p.date, s.bucket, true)}</td>
                    <td className="px-5 py-2 text-right">{p.jobs}</td>
                    <td className="px-5 py-2 text-right">{p.applications}</td>
                    <td className="px-5 py-2 text-right">{p.students}</td>
                    <td className="px-5 py-2 text-right">{p.employers}</td>
                    <td className="px-5 py-2 text-right">{p.payments}</td>
                    <td className="px-5 py-2 text-right">{formatMoney(p.revenue)} đ</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-slate-200 font-semibold tabular-nums text-slate-900">
                <tr>
                  <td className="px-5 py-3">Tổng</td>
                  <td className="px-5 py-3 text-right">{s.totals.jobs}</td>
                  <td className="px-5 py-3 text-right">{s.totals.applications}</td>
                  <td className="px-5 py-3 text-right">{s.totals.students}</td>
                  <td className="px-5 py-3 text-right">{s.totals.employers}</td>
                  <td className="px-5 py-3 text-right">{s.totals.payments}</td>
                  <td className="px-5 py-3 text-right">{formatMoney(s.totals.revenue)} đ</td>
                </tr>
              </tfoot>
            </table>
          </section>
        </div>
      )}
      <RecommendationQuality />
    </>
  )
}
