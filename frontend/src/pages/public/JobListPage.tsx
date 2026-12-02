import { MapPinned } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import FlashNotice from '../../components/FlashNotice'
import JobCard from '../../components/JobCard'
import { EmptyState, ErrorBox, Loading, Pagination } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { publicApi, type JobQuery } from '../../lib/endpoints'
import { EMPLOYMENT_TYPE_LABEL, EMPLOYMENT_TYPES, SHIFT_LABEL, SHIFTS, JOB_TIER, JOB_TIERS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmploymentType, JobPage, Shift } from '../../types'

// Mức lương tối thiểu tính theo giờ (chỉ so với tin trả lương theo giờ)
const MIN_HOURLY = [
  { value: '', label: 'Không yêu cầu' },
  { value: '25000', label: 'Từ 25.000 đ/giờ' },
  { value: '30000', label: 'Từ 30.000 đ/giờ' },
]
// Số việc làm trên mỗi trang của danh sách
const PAGE_SIZE = 10

export default function JobListPage() {
  const [params, setParams] = useSearchParams()
  const categories = useApi(() => publicApi.categories(), [])

  const q = params.get('q') ?? ''
  const city = params.get('city') ?? ''
  const category = params.get('category') ?? ''
  const min = params.get('min') ?? ''
  const unit = (['hour', 'shift', 'month'] as const).find(u => u === params.get('unit'))
  const type = EMPLOYMENT_TYPES.find(t => t === params.get('type'))
  const tier = JOB_TIERS.find(t => t === params.get('tier'))
  // Lọc theo yêu cầu CV: 'none' = việc không cần CV, 'required' = tin yêu cầu CV
  const cv = params.get('cv') === 'none' ? 'none' : params.get('cv') === 'required' ? 'required' : ''
  const cvRequired = cv === 'none' ? false : cv === 'required' ? true : undefined
  const shifts = (params.get('shifts')?.split(',').filter(Boolean) ?? []) as Shift[]
  const sort = params.get('sort') === 'deadline' ? 'deadline' : 'new'
  const [qInput, setQInput] = useState(q)

  // Ô từ khóa: chờ người dùng ngừng gõ 300ms rồi mới tìm, tránh gọi API mỗi lần bấm phím
  useEffect(() => setQInput(q), [q])
  useEffect(() => {
    if (qInput === q) return
    const t = setTimeout(() => update({ q: qInput.trim() }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput])

  const page = Math.max(1, Number(params.get('page')) || 1)
  const filters: JobQuery = { q, city, category, minHourly: min ? Number(min) : undefined, unit, employmentType: type, tier, cvRequired, shifts, sort }

  const results = useApi<JobPage>(() => publicApi.jobsPage({ ...filters, page, size: PAGE_SIZE }), [params.toString()], { live: true })
  const pageJobs = results.data?.items ?? []
  const total = results.data?.total ?? 0
  const totalPages = results.data?.totalPages ?? 0
  const current = Math.min(page, Math.max(totalPages, 1))
  const listTop = useRef<HTMLDivElement>(null)

  function goToPage(p: number) {
    update({ page: p > 1 ? String(p) : '' })
    listTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    // Đổi bộ lọc hay cách sắp xếp thì quay về trang 1
    if (!('page' in changes)) next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function toggleShift(s: Shift) {
    const next = shifts.includes(s) ? shifts.filter(x => x !== s) : [...shifts, s]
    update({ shifts: next.join(',') })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <FlashNotice />
      <h1 className="text-2xl font-bold">Danh sách việc làm</h1>

      <Link to="/jobs/near" className="card mt-6 flex items-center gap-3 p-4 hover:border-brand-300">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"><MapPinned className="h-5 w-5" /></span>
        <span className="min-w-0">
          <span className="block font-semibold">Việc gần tôi</span>
          <span className="block text-sm text-slate-500">Xem việc phù hợp với bạn trong bán kính quanh vị trí hiện tại trên bản đồ.</span>
        </span>
      </Link>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <aside className="card h-fit space-y-5 p-5 lg:w-72 lg:shrink-0">
          <div>
            <label htmlFor="f-q" className="label">Từ khóa</label>
            <input id="f-q" className="input" value={qInput} onChange={e => setQInput(e.target.value)} placeholder="Phục vụ, gia sư…" />
          </div>
          <div>
            <label htmlFor="f-city" className="label">Khu vực</label>
            <CitySelect id="f-city" className="input" value={city} onChange={e => update({ city: e.target.value })} placeholder="Tất cả" />
          </div>
          <div>
            <label htmlFor="f-cat" className="label">Ngành nghề</label>
            <select id="f-cat" className="input" value={category} onChange={e => update({ category: e.target.value })}>
              <option value="">Tất cả</option>
              {categories.data?.map(c => <option key={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-type" className="label">Hình thức làm việc</label>
            <select id="f-type" className="input" value={type ?? ''} onChange={e => update({ type: e.target.value })}>
              <option value="">Tất cả</option>
              {EMPLOYMENT_TYPES.map((t: EmploymentType) => <option key={t} value={t}>{EMPLOYMENT_TYPE_LABEL[t]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="f-cv" className="label">Yêu cầu CV</label>
            <select id="f-cv" className="input" value={cv} onChange={e => update({ cv: e.target.value })}>
              <option value="">Tất cả</option>
              <option value="none">Không cần CV</option>
              <option value="required">Yêu cầu CV</option>
            </select>
          </div>
          <div>
            <label htmlFor="f-tier" className="label">Loại tin</label>
            <select id="f-tier" className="input" value={tier ?? ''} onChange={e => update({ tier: e.target.value })}>
              <option value="">Tất cả</option>
              <option value="urgent">{JOB_TIER.urgent.short}</option>
              <option value="featured">{JOB_TIER.featured.short}</option>
            </select>
          </div>
          <div>
            <label htmlFor="f-unit" className="label">Trả lương theo</label>
            <select id="f-unit" className="input" value={unit ?? ''} onChange={e => update({ unit: e.target.value })}>
              <option value="">Tất cả</option>
              <option value="hour">Theo giờ</option>
              <option value="shift">Theo ca</option>
              <option value="month">Theo tháng</option>
            </select>
          </div>
          <div>
            <label htmlFor="f-min" className="label">Mức lương</label>
            <select id="f-min" className="input" value={min} onChange={e => update({ min: e.target.value })}>
              {MIN_HOURLY.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="label">Ca làm việc</legend>
            <div className="grid grid-cols-2 gap-2">
              {SHIFTS.map(s => (
                <label key={s} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    id={`f-shift-${s}`}
                    type="checkbox"
                    checked={shifts.includes(s)}
                    onChange={() => toggleShift(s)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  {SHIFT_LABEL[s]}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="button" className="btn btn-outline w-full" onClick={() => { setQInput(''); setParams({}, { replace: true }) }}>
            Xóa bộ lọc
          </button>
        </aside>

        <section className="min-w-0 flex-1">
          <div ref={listTop} className="mb-4 flex scroll-mt-20 flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              {results.loading ? 'Đang tìm…' : <><b className="text-slate-900">{total}</b> việc làm phù hợp{totalPages > 1 && <>, trang {current}/{totalPages}</>}</>}
            </p>
            <select id="f-sort" className="input w-auto" value={sort} onChange={e => update({ sort: e.target.value === 'new' ? '' : e.target.value })}>
              <option value="new">Mới đăng nhất</option>
              <option value="deadline">Sắp hết hạn</option>
            </select>
          </div>
          {results.error ? (
            <ErrorBox message={results.error} onRetry={results.reload} />
          ) : results.loading && !results.data ? (
            <Loading />
          ) : pageJobs.length ? (
            <>
              <div className={`grid gap-4 ${results.loading ? 'opacity-60' : ''}`}>
                {pageJobs.map(job => <JobCard key={job.id} job={job} />)}
              </div>
              <Pagination page={current} totalPages={totalPages} onChange={goToPage} />
            </>
          ) : (
            <EmptyState
              title="Không có việc làm phù hợp"
              description={'Thử bỏ bớt bộ lọc hoặc đổi từ khóa khác.'}
            />
          )}
        </section>
      </div>
    </div>
  )
}
