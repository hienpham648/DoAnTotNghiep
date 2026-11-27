import { ChevronDown, Download, Printer } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import ColumnChart, { type ChartPoint } from '../../components/ColumnChart'
import { ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { adminApi } from '../../lib/endpoints'
import { formatDate, formatMoney } from '../../lib/format'
import { APPLICATION_STATUS, JOB_TIER } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { AdminStats, ApplicationStatus, JobTier, StatsTotals } from '../../types'

/**
 * Báo cáo hoạt động của hệ thống theo kỳ, trình bày như báo cáo nội bộ của doanh nghiệp:
 * I. Chỉ tiêu chính (kỳ này, kỳ trước, chênh lệch), II. Diễn biến theo ngày / tháng, III. Cơ cấu theo ngành nghề và địa điểm,
 * IV. Kết quả tuyển dụng và doanh thu, V. Nhà tuyển dụng tiêu biểu, Phụ lục: số liệu chi tiết.
 * In ra (hoặc lưu PDF) thì có phần đầu báo cáo, ngày lập, người lập và chỗ ký, luôn in nền trắng.
 * Xuất Excel (.xlsx) gồm đủ các mục như bản in. Khoảng ngày nằm trên đường dẫn nên tải lại trang vẫn giữ.
 */

const PRESETS = [
  { key: '7', label: '7 ngày', days: 7 },
  { key: '30', label: '30 ngày', days: 30 },
  { key: '90', label: '90 ngày', days: 90 },
  { key: '365', label: '12 tháng', days: 365 },
]

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return isoDate(d)
}

function bucketLabel(date: string, bucket: AdminStats['bucket'], full = false) {
  const [y, m, d] = date.split('-')
  if (bucket === 'month') return full ? `Tháng ${m}/${y}` : `${m}/${y}`
  return full ? `${d}/${m}/${y}` : `${d}/${m}`
}

const num = (v: number) => v.toLocaleString('vi-VN')
const money = (v: number) => `${formatMoney(v)} đ`
const pct = (part: number, whole: number) => (whole ? `${((100 * part) / whole).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '-')

/** Doanh thu từ phí đăng tin: tổng trừ phần của gói mở khóa xem hồ sơ. */
const jobFee = (t: { revenue: number; passRevenue: number }) => t.revenue - t.passRevenue

/** Các chỉ tiêu chính, dùng chung cho bảng trên trang và file Excel. */
function indicators(s: AdminStats) {
  const users = (t: StatsTotals) => t.students + t.employers
  return [
    { name: 'Tin tuyển dụng đăng mới', now: s.totals.jobs, prev: s.previous.jobs, fmt: num },
    { name: 'Lượt ứng tuyển', now: s.totals.applications, prev: s.previous.applications, fmt: num },
    { name: 'Người dùng mới', now: users(s.totals), prev: users(s.previous), fmt: num },
    { name: '   Trong đó: sinh viên', now: s.totals.students, prev: s.previous.students, fmt: num, sub: true },
    { name: '   Trong đó: nhà tuyển dụng', now: s.totals.employers, prev: s.previous.employers, fmt: num, sub: true },
    { name: 'Giao dịch đã thanh toán', now: s.totals.payments, prev: s.previous.payments, fmt: num },
    { name: 'Tổng doanh thu', now: s.totals.revenue, prev: s.previous.revenue, fmt: money },
    { name: '   Trong đó: phí đăng tin', now: jobFee(s.totals), prev: jobFee(s.previous), fmt: money, sub: true },
    { name: '   Trong đó: mở khóa xem hồ sơ', now: s.totals.passRevenue, prev: s.previous.passRevenue, fmt: money, sub: true },
  ]
}

function change(now: number, prev: number) {
  if (prev === 0) return now === 0 ? '0%' : 'mới'
  const p = ((now - prev) / prev) * 100
  return `${p > 0 ? '+' : ''}${p.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`
}

/**
 * Xuất báo cáo ra file Excel thật (.xlsx), cùng các mục như bản in: có độ rộng cột, tiêu đề in đậm, kẻ bảng,
 * số có dấu chấm ngăn cách, tiền có "đ", tỉ lệ dạng phần trăm. Ngày ghi dạng chữ dd/mm/yyyy để Excel không tự đổi.
 * Thư viện ExcelJS chỉ được tải khi bấm nút, không làm nặng trang.
 */
async function downloadXlsx(s: AdminStats, author: string) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = author
  const ws = wb.addWorksheet('Báo cáo hoạt động', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } })
  ws.columns = [{ width: 38 }, { width: 16 }, { width: 16 }, { width: 18 }, { width: 18 }, { width: 14 }, { width: 18 }, { width: 20 }, { width: 18 }]
  const NUM = '#,##0'
  const MONEY = '#,##0 "đ"'
  const PCT = '0.0%'
  const thin = { style: 'thin' as const, color: { argb: 'FFBFBFBF' } }
  const ratio = (a: number, b: number) => (b ? a / b : null)

  const title = (text: string, size = 12) => {
    const r = ws.addRow([text])
    r.font = { bold: true, size }
    return r
  }
  /** Một bảng: dòng tiêu đề cột tô nền, các dòng số liệu có định dạng theo cột, kẻ viền. */
  const table = (head: string[], rows: (string | number | null)[][], fmts: (string | null)[], boldLast = false) => {
    const h = ws.addRow(head)
    h.eachCell(c => {
      c.font = { bold: true }
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEDE9F7' } }
      c.border = { top: thin, bottom: thin, left: thin, right: thin }
      c.alignment = { vertical: 'middle', wrapText: true }
    })
    rows.forEach((values, i) => {
      const r = ws.addRow(values)
      values.forEach((_, k) => {
        const c = r.getCell(k + 1)
        if (fmts[k]) c.numFmt = fmts[k]!
        c.border = { top: thin, bottom: thin, left: thin, right: thin }
        if (k > 0) c.alignment = { horizontal: 'right' }
      })
      if (boldLast && i === rows.length - 1) r.font = { bold: true }
    })
    ws.addRow([])
  }

  const t1 = ws.addRow(['HỆ THỐNG VIỆC LÀM BÁN THỜI GIAN VIỆCSV'])
  t1.font = { bold: true, size: 11, color: { argb: 'FF555555' } }
  ws.mergeCells(t1.number, 1, t1.number, 7)
  t1.getCell(1).alignment = { horizontal: 'center' }
  const t2 = ws.addRow(['BÁO CÁO HOẠT ĐỘNG'])
  t2.font = { bold: true, size: 16 }
  ws.mergeCells(t2.number, 1, t2.number, 7)
  t2.getCell(1).alignment = { horizontal: 'center' }
  const t3 = ws.addRow([`Kỳ báo cáo: ${formatDate(s.from)} đến ${formatDate(s.to)}. Ngày lập: ${formatDate(isoDate(new Date()))}. Người lập: ${author}`])
  ws.mergeCells(t3.number, 1, t3.number, 7)
  t3.getCell(1).alignment = { horizontal: 'center' }
  ws.addRow([])

  title('I. CHỈ TIÊU CHÍNH')
  table(['Chỉ tiêu', 'Kỳ này', 'Kỳ trước', 'Chênh lệch', 'Tỉ lệ thay đổi'],
    indicators(s).map(i => [i.name.trim(), i.now, i.prev, i.now - i.prev, i.prev ? (i.now - i.prev) / i.prev : null]),
    [null, NUM, NUM, NUM, PCT])
  // Ba dòng doanh thu cuối bảng (tổng và hai khoản) định dạng tiền
  for (let back = 1; back <= 3; back++) {
    const revRow = ws.getRow(ws.rowCount - back)
    ;[2, 3, 4].forEach(k => { revRow.getCell(k).numFmt = MONEY })
  }

  title('III. CƠ CẤU THEO NGÀNH NGHỀ')
  table(['Ngành nghề', 'Tin đăng mới', 'Lượt ứng tuyển', 'Tỉ trọng ứng tuyển'],
    s.byCategory.filter(c => c.jobs || c.applications).map(c => [c.name, c.jobs, c.applications, ratio(c.applications, s.totals.applications)]),
    [null, NUM, NUM, PCT])

  title('CƠ CẤU THEO ĐỊA ĐIỂM')
  table(['Địa điểm', 'Tin đăng mới', 'Tỉ trọng'], s.jobsByCity.map(c => [c.name, c.count, ratio(c.count, s.totals.jobs)]), [null, NUM, PCT])

  const accepted = s.applicationsByStatus.find(a => a.name === 'accepted')?.count ?? 0
  title('IV. KẾT QUẢ TUYỂN DỤNG VÀ DOANH THU')
  table(['Kết quả ứng tuyển', 'Số lượt', 'Tỉ lệ'],
    [...s.applicationsByStatus.map(a => [APPLICATION_STATUS[a.name as ApplicationStatus]?.label ?? a.name, a.count, ratio(a.count, s.totals.applications)]),
      ['Tỉ lệ được nhận', null, ratio(accepted, s.totals.applications)]],
    [null, NUM, PCT], true)
  table(['Loại tin', 'Số tin', 'Tỉ lệ'],
    s.jobsByTier.map(t => [JOB_TIER[t.name as JobTier]?.label ?? t.name, t.count, ratio(t.count, s.totals.jobs)]), [null, NUM, PCT])
  const avg = ws.addRow(['Doanh thu bình quân mỗi giao dịch', s.totals.payments ? Math.round(s.totals.revenue / s.totals.payments) : null])
  avg.font = { bold: true }
  avg.getCell(2).numFmt = MONEY
  ws.addRow([])

  title('V. NHÀ TUYỂN DỤNG TIÊU BIỂU')
  table(['Nhà tuyển dụng', 'Tin đăng mới', 'Lượt ứng tuyển', 'Đã nhận', 'Tỉ lệ nhận'],
    s.topCompanies.map(c => [c.name, c.jobs, c.applications, c.accepted, ratio(c.accepted, c.applications)]), [null, NUM, NUM, NUM, PCT])

  title(`PHỤ LỤC: SỐ LIỆU CHI TIẾT THEO ${s.bucket === 'month' ? 'THÁNG' : 'NGÀY'}`)
  table(['Kỳ', 'Tin đăng mới', 'Lượt ứng tuyển', 'Sinh viên mới', 'Nhà tuyển dụng mới', 'Giao dịch', 'Phí đăng tin', 'Mở khóa xem hồ sơ', 'Tổng doanh thu'],
    [...s.points.map(p => [bucketLabel(p.date, s.bucket, true), p.jobs, p.applications, p.students, p.employers, p.payments, jobFee(p), p.passRevenue, p.revenue]),
      ['Tổng', s.totals.jobs, s.totals.applications, s.totals.students, s.totals.employers, s.totals.payments, jobFee(s.totals), s.totals.passRevenue, s.totals.revenue]],
    [null, NUM, NUM, NUM, NUM, NUM, MONEY, MONEY, MONEY], true)

  const buf = await wb.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `bao-cao-hoat-dong-${s.from}-den-${s.to}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}

/** In luôn ở nền trắng: tạm tắt chế độ tối trong lúc in (cả khi bấm Ctrl + P). */
function usePrintLight() {
  useEffect(() => {
    const root = document.documentElement
    let wasDark = false
    const before = () => { wasDark = root.classList.contains('dark'); root.classList.remove('dark') }
    const after = () => { if (wasDark) root.classList.add('dark') }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after) }
  }, [])
}

function Section({ no, title, children, action }: { no: string; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-8 break-inside-avoid">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-2">
        <h2 className="text-base font-bold uppercase tracking-wide text-slate-900">{no}. {title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

const TH = 'border-b border-slate-300 px-3 py-2 text-left text-xs font-semibold text-slate-600'
const THR = `${TH} text-right`
const TD = 'border-b border-slate-100 px-3 py-2'
const TDR = `${TD} text-right tabular-nums`

const METRICS = [
  { key: 'jobs', label: 'Tin đăng mới' },
  { key: 'applications', label: 'Lượt ứng tuyển' },
  { key: 'users', label: 'Người dùng mới' },
  { key: 'revenue', label: 'Doanh thu' },
] as const
type Metric = (typeof METRICS)[number]['key']

export default function AdminStatsPage() {
  usePrintLight()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const preset = PRESETS.find(p => p.key === params.get('range'))
  const custom = !preset && params.get('from') && params.get('to')
  const days = (preset ?? PRESETS[1]).days
  const from = custom ? params.get('from')! : daysAgo(days - 1)
  const to = custom ? params.get('to')! : isoDate(new Date())
  const stats = useApi(() => adminApi.stats(from, to), [from, to])
  const reco = useApi(() => adminApi.recommendationMetrics(), []).data
  const today = isoDate(new Date())
  const [metric, setMetric] = useState<Metric>('applications')
  const [showDetail, setShowDetail] = useState(false)
  const [exporting, setExporting] = useState(false)
  const author = user?.name ?? 'Quản trị viên'

  const s = stats.data
  const unit = s?.bucket === 'month' ? 'tháng' : 'ngày'
  const chartPoints: ChartPoint[] = (s?.points ?? []).map(p => ({
    label: bucketLabel(p.date, s!.bucket),
    title: bucketLabel(p.date, s!.bucket, true),
    values: metric === 'users' ? [p.students, p.employers]
      : metric === 'revenue' ? [jobFee(p), p.passRevenue]
      : [metric === 'jobs' ? p.jobs : p.applications],
  }))
  const accepted = s?.applicationsByStatus.find(a => a.name === 'accepted')?.count ?? 0

  return (
    <>
      {/* Thanh công cụ: chỉ hiện trên màn hình */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-bold">Báo cáo hoạt động</h1>
        {s && (
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline" disabled={exporting} onClick={() => { setExporting(true); void downloadXlsx(s, author).finally(() => setExporting(false)) }}><Download className="h-4 w-4" />{exporting ? 'Đang xuất…' : 'Xuất Excel'}</button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" />In báo cáo</button>
          </div>
        )}
      </div>

      <div className="card mb-6 flex flex-wrap items-end gap-x-4 gap-y-3 p-4 print:hidden">
        <div>
          <span className="label">Kỳ báo cáo</span>
          <div className="flex flex-wrap" role="group" aria-label="Kỳ báo cáo">
            {PRESETS.map(p => {
              const on = !custom && (preset ?? PRESETS[1]).key === p.key
              return (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setParams({ range: p.key }, { replace: true })}
                  className={`-ml-px border px-3 py-2 text-sm font-medium first:ml-0 ${on ? 'relative border-brand-600 bg-brand-600 text-on-brand' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>
        </div>
        <div>
          <label htmlFor="st-from" className="label">Từ ngày</label>
          <input id="st-from" type="date" className="input" max={to} value={from} onChange={e => e.target.value && setParams({ from: e.target.value, to }, { replace: true })} />
        </div>
        <div>
          <label htmlFor="st-to" className="label">Đến ngày</label>
          <input id="st-to" type="date" className="input" min={from} max={today} value={to} onChange={e => e.target.value && setParams({ from, to: e.target.value }, { replace: true })} />
        </div>
      </div>

      {stats.loading && !s ? (
        <Loading />
      ) : stats.error || !s ? (
        <ErrorBox message={stats.error} onRetry={stats.reload} />
      ) : (
        <article className={`card p-6 md:p-8 print:border-0 print:p-0 print:shadow-none ${stats.loading ? 'opacity-60' : ''}`}>
          {/* Đầu báo cáo */}
          <header className="border-b-2 border-slate-900 pb-4 text-center">
            <p className="text-sm font-semibold tracking-wide text-slate-600">HỆ THỐNG VIỆC LÀM BÁN THỜI GIAN VIỆCSV</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">BÁO CÁO HOẠT ĐỘNG</h2>
            <p className="mt-1 text-sm text-slate-700">
              Kỳ báo cáo: <b>{formatDate(s.from)}</b> đến <b>{formatDate(s.to)}</b> · Số liệu theo {unit}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Ngày lập: {formatDate(today)} · Người lập: {author}</p>
          </header>

          <Section no="I" title="Chỉ tiêu chính">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Chỉ tiêu</th>
                    <th className={THR}>Kỳ này</th>
                    <th className={THR}>Kỳ trước</th>
                    <th className={THR}>Chênh lệch</th>
                    <th className={THR}>Tỉ lệ</th>
                  </tr>
                </thead>
                <tbody>
                  {indicators(s).map(i => {
                    const diff = i.now - i.prev
                    return (
                      <tr key={i.name}>
                        <td className={`${TD} ${i.sub ? 'pl-8 text-slate-500' : 'font-medium text-slate-900'}`}>{i.name.trim()}</td>
                        <td className={`${TDR} font-semibold text-slate-900`}>{i.fmt(i.now)}</td>
                        <td className={`${TDR} text-slate-500`}>{i.fmt(i.prev)}</td>
                        <td className={`${TDR} ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-700' : 'text-slate-500'}`}>
                          {diff > 0 ? '+' : diff < 0 ? '-' : ''}{i.fmt(Math.abs(diff))}
                        </td>
                        <td className={`${TDR} ${diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-700' : 'text-slate-500'}`}>{change(i.now, i.prev)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500">Kỳ trước: khoảng thời gian liền trước, cùng số ngày với kỳ báo cáo.</p>
          </Section>

          <Section
            no="II"
            title={`Diễn biến theo ${unit}`}
            action={(
              <div className="flex flex-wrap print:hidden" role="group" aria-label="Chỉ tiêu trên biểu đồ">
                {METRICS.map(m => (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={metric === m.key}
                    onClick={() => setMetric(m.key)}
                    className={`-ml-px border px-3 py-1 text-xs font-medium first:ml-0 ${metric === m.key ? 'relative border-brand-600 bg-brand-600 text-on-brand' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          >
            <p className="mb-3 hidden text-sm font-semibold print:block">{METRICS.find(m => m.key === metric)!.label} theo {unit}</p>
            <ColumnChart
              points={chartPoints}
              series={metric === 'users'
                ? [{ name: 'Sinh viên', color: '--viz-1' }, { name: 'Nhà tuyển dụng', color: '--viz-2' }]
                : metric === 'revenue'
                  ? [{ name: 'Phí đăng tin', color: '--viz-1' }, { name: 'Mở khóa xem hồ sơ', color: '--viz-2' }]
                  : [{ name: METRICS.find(m => m.key === metric)!.label, color: '--viz-1' }]}
              format={metric === 'revenue' ? money : num}
            />
          </Section>

          <Section no="III" title="Cơ cấu theo ngành nghề và địa điểm">
            <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Ngành nghề</th>
                    <th className={THR}>Tin đăng</th>
                    <th className={THR}>Ứng tuyển</th>
                    <th className={THR}>Tỉ trọng</th>
                  </tr>
                </thead>
                <tbody>
                  {s.byCategory.filter(c => c.jobs || c.applications).map(c => (
                    <tr key={c.name}>
                      <td className={TD}>{c.name}</td>
                      <td className={TDR}>{c.jobs}</td>
                      <td className={TDR}>{c.applications}</td>
                      <td className={`${TDR} text-slate-500`}>{pct(c.applications, s.totals.applications)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <table className="w-full self-start text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Địa điểm</th>
                    <th className={THR}>Tin đăng</th>
                    <th className={THR}>Tỉ trọng</th>
                  </tr>
                </thead>
                <tbody>
                  {s.jobsByCity.length ? s.jobsByCity.map(c => (
                    <tr key={c.name}>
                      <td className={TD}>{c.name}</td>
                      <td className={TDR}>{c.count}</td>
                      <td className={`${TDR} text-slate-500`}>{pct(c.count, s.totals.jobs)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan={3} className={`${TD} text-slate-500`}>Không có tin nào trong kỳ.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>

          <Section no="IV" title="Kết quả tuyển dụng và doanh thu">
            <div className="grid gap-6 lg:grid-cols-2">
              <table className="w-full self-start text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Kết quả ứng tuyển</th>
                    <th className={THR}>Số lượt</th>
                    <th className={THR}>Tỉ lệ</th>
                  </tr>
                </thead>
                <tbody>
                  {s.applicationsByStatus.map(a => (
                    <tr key={a.name}>
                      <td className={TD}>{APPLICATION_STATUS[a.name as ApplicationStatus]?.label ?? a.name}</td>
                      <td className={TDR}>{a.count}</td>
                      <td className={`${TDR} text-slate-500`}>{pct(a.count, s.totals.applications)}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold">
                    <td className={TD}>Tỉ lệ được nhận</td>
                    <td className={TDR} colSpan={2}>{pct(accepted, s.totals.applications)}</td>
                  </tr>
                </tbody>
              </table>
              <table className="w-full self-start text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Loại tin</th>
                    <th className={THR}>Số tin</th>
                    <th className={THR}>Tỉ lệ</th>
                  </tr>
                </thead>
                <tbody>
                  {s.jobsByTier.map(t => (
                    <tr key={t.name}>
                      <td className={TD}>{JOB_TIER[t.name as JobTier]?.label ?? t.name}</td>
                      <td className={TDR}>{t.count}</td>
                      <td className={`${TDR} text-slate-500`}>{pct(t.count, s.totals.jobs)}</td>
                    </tr>
                  ))}
                  <tr className="font-semibold">
                    <td className={TD}>Doanh thu bình quân mỗi giao dịch</td>
                    <td className={TDR} colSpan={2}>{s.totals.payments ? money(Math.round(s.totals.revenue / s.totals.payments)) : '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Section>

          <Section no="V" title="Nhà tuyển dụng tiêu biểu">
            {s.topCompanies.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr>
                      <th className={`${TH} w-10`}>STT</th>
                      <th className={TH}>Nhà tuyển dụng</th>
                      <th className={THR}>Tin đăng</th>
                      <th className={THR}>Ứng tuyển</th>
                      <th className={THR}>Đã nhận</th>
                      <th className={THR}>Tỉ lệ nhận</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.topCompanies.map((c, i) => (
                      <tr key={c.id}>
                        <td className={`${TD} text-slate-500`}>{i + 1}</td>
                        <td className={`${TD} font-medium text-slate-900`}>{c.name}</td>
                        <td className={TDR}>{c.jobs}</td>
                        <td className={TDR}>{c.applications}</td>
                        <td className={TDR}>{c.accepted}</td>
                        <td className={`${TDR} text-slate-500`}>{pct(c.accepted, c.applications)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Không có hoạt động nào trong kỳ.</p>
            )}
            {reco && (
              <p className="mt-3 text-sm text-slate-600">
                Gợi ý việc làm (từ khi hoạt động): {num(reco.shown)} lượt gợi ý cho {num(reco.students)} sinh viên,
                tỉ lệ bấm vào {pct(reco.clicked, reco.shown)}, tỉ lệ ứng tuyển {pct(reco.applied, reco.shown)}.
              </p>
            )}
          </Section>

          <Section
            no="Phụ lục"
            title={`Số liệu chi tiết theo ${unit}`}
            action={(
              <button type="button" onClick={() => setShowDetail(v => !v)} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline print:hidden" aria-expanded={showDetail}>
                {showDetail ? 'Thu gọn' : `Xem ${s.points.length} dòng`}
                <ChevronDown className={`h-4 w-4 transition-transform ${showDetail ? 'rotate-180' : ''}`} />
              </button>
            )}
          >
            <div className={`overflow-x-auto ${showDetail ? '' : 'hidden print:block'}`}>
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr>
                    <th className={TH}>Kỳ</th>
                    <th className={THR}>Tin đăng</th>
                    <th className={THR}>Ứng tuyển</th>
                    <th className={THR}>Sinh viên mới</th>
                    <th className={THR}>NTD mới</th>
                    <th className={THR}>Giao dịch</th>
                    <th className={THR}>Phí đăng tin</th>
                    <th className={THR}>Mở khóa hồ sơ</th>
                    <th className={THR}>Doanh thu</th>
                  </tr>
                </thead>
                <tbody>
                  {s.points.map(p => (
                    <tr key={p.date}>
                      <td className={TD}>{bucketLabel(p.date, s.bucket, true)}</td>
                      <td className={TDR}>{p.jobs}</td>
                      <td className={TDR}>{p.applications}</td>
                      <td className={TDR}>{p.students}</td>
                      <td className={TDR}>{p.employers}</td>
                      <td className={TDR}>{p.payments}</td>
                      <td className={TDR}>{money(jobFee(p))}</td>
                      <td className={TDR}>{money(p.passRevenue)}</td>
                      <td className={TDR}>{money(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="font-semibold text-slate-900">
                  <tr>
                    <td className={TD}>Tổng</td>
                    <td className={TDR}>{s.totals.jobs}</td>
                    <td className={TDR}>{s.totals.applications}</td>
                    <td className={TDR}>{s.totals.students}</td>
                    <td className={TDR}>{s.totals.employers}</td>
                    <td className={TDR}>{s.totals.payments}</td>
                    <td className={TDR}>{money(jobFee(s.totals))}</td>
                    <td className={TDR}>{money(s.totals.passRevenue)}</td>
                    <td className={TDR}>{money(s.totals.revenue)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Section>

          {/* Chỗ ký: chỉ in ra giấy */}
          <div className="mt-12 hidden grid-cols-2 text-center text-sm print:grid">
            <div />
            <div>
              <p className="italic">Ngày {today.slice(8, 10)} tháng {today.slice(5, 7)} năm {today.slice(0, 4)}</p>
              <p className="mt-1 font-semibold">Người lập báo cáo</p>
              <p className="text-xs italic text-slate-500">(Ký, ghi rõ họ tên)</p>
              <p className="mt-16 font-semibold">{author}</p>
            </div>
          </div>
        </article>
      )}
    </>
  )
}
