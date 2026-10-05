import { LocateFixed, Map as MapIcon, MapPinned, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import FlashNotice from '../../components/FlashNotice'
import JobCard from '../../components/JobCard'
import { EmptyState, ErrorBox, Loading } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { publicApi } from '../../lib/endpoints'
import { getCurrentPosition, roundCoord, type LatLng } from '../../lib/geo'
import { EMPLOYMENT_TYPE_LABEL, EMPLOYMENT_TYPES, SHIFT_LABEL, SHIFTS, JOB_TIER, JOB_TIERS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmploymentType, Shift } from '../../types'

// Bản đồ chỉ tải khi cần (thư viện bản đồ khá nặng)
const JobsMap = lazy(() => import('../../components/map/JobsMap'))
const LocationPicker = lazy(() => import('../../components/map/LocationPicker'))

// Mức lương tối thiểu tính theo giờ (chỉ so với tin trả lương theo giờ)
const MIN_HOURLY = [
  { value: '', label: 'Không yêu cầu' },
  { value: '25000', label: 'Từ 25.000 đ/giờ' },
  { value: '30000', label: 'Từ 30.000 đ/giờ' },
]
const RADII = [1, 3, 5, 10, 20]

/** mapOnly: trang "Việc gần tôi" riêng (/jobs/near), chỉ có khung bản đồ, không có bộ lọc và danh sách bên dưới. */
export default function JobListPage({ mapOnly = false }: { mapOnly?: boolean }) {
  const [params, setParams] = useSearchParams()
  const categories = useApi(() => publicApi.categories(), [])

  const q = params.get('q') ?? ''
  const city = params.get('city') ?? ''
  const category = params.get('category') ?? ''
  const min = params.get('min') ?? ''
  const type = EMPLOYMENT_TYPES.find(t => t === params.get('type'))
  const tier = JOB_TIERS.find(t => t === params.get('tier'))
  const shifts = (params.get('shifts')?.split(',').filter(Boolean) ?? []) as Shift[]
  const sort = params.get('sort') === 'deadline' ? 'deadline' : 'new'
  // Việc gần tôi: vị trí lưu trên đường dẫn để tải lại trang vẫn giữ
  const lat = params.get('lat')
  const lng = params.get('lng')
  const near: LatLng | null = lat && lng ? { lat: Number(lat), lng: Number(lng) } : null
  const radius = Number(params.get('radius') ?? 5)

  const [qInput, setQInput] = useState(q)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [picking, setPicking] = useState(false)
  const [pickValue, setPickValue] = useState<LatLng | null>(near)
  const [showMap, setShowMap] = useState(true)

  // Ô từ khóa: chờ người dùng ngừng gõ 300ms rồi mới tìm, tránh gọi API mỗi lần bấm phím
  useEffect(() => setQInput(q), [q])
  useEffect(() => {
    if (qInput === q) return
    const t = setTimeout(() => update({ q: qInput.trim() }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput])

  const results = useApi(
    () => publicApi.jobs({
      q, city, category, minHourly: min ? Number(min) : undefined, employmentType: type, tier, shifts, sort,
      ...(near ? { lat: near.lat, lng: near.lng, radiusKm: radius } : {}),
    }),
    [params.toString()],
  )

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function setNear(p: LatLng | null) {
    update(p
      ? { lat: String(roundCoord(p.lat)), lng: String(roundCoord(p.lng)), radius: String(radius) }
      : { lat: '', lng: '', radius: '' })
  }

  async function useMyLocation() {
    setLocError('')
    setLocating(true)
    try {
      const p = await getCurrentPosition()
      setPickValue(p)
      setNear(p)
      setPicking(false)
    } catch (e) {
      setLocError((e as Error).message)
    } finally {
      setLocating(false)
    }
  }

  // Trang "Việc gần tôi" riêng: chưa có vị trí trên đường dẫn thì tự lấy vị trí hiện tại và mở bản đồ
  const autoLocated = useRef(false)
  useEffect(() => {
    if (!mapOnly || near || autoLocated.current) return
    autoLocated.current = true
    void useMyLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function toggleShift(s: Shift) {
    const next = shifts.includes(s) ? shifts.filter(x => x !== s) : [...shifts, s]
    update({ shifts: next.join(',') })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <FlashNotice />
      <h1 className={mapOnly ? 'sr-only' : 'text-2xl font-bold'}>{mapOnly ? 'Việc gần tôi' : 'Danh sách việc làm'}</h1>

      {/* ------------------------------------------------ Việc gần tôi */}
      <section className={`card p-5 ${mapOnly ? '' : 'mt-6'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700"><MapPinned className="h-5 w-5" /></span>
            <div>
              <h2 className="font-semibold">Việc gần tôi</h2>
              <p className="text-sm text-slate-500">
                {near ? `Đang tìm trong bán kính ${radius} km quanh vị trí đã chọn.` : 'Tìm việc quanh vị trí hiện tại hoặc một địa điểm bạn chọn.'}
                {mapOnly && near && !results.loading && !results.error && ` Có ${results.data?.length ?? 0} việc làm.`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {near && (
              <select
                id="f-radius"
                aria-label="Bán kính"
                className="input w-auto"
                value={radius}
                onChange={e => update({ radius: e.target.value })}
              >
                {RADII.map(r => <option key={r} value={r}>Trong {r} km</option>)}
              </select>
            )}
            <button type="button" className="btn btn-primary" disabled={locating} onClick={() => void useMyLocation()}>
              <LocateFixed className="h-4 w-4" />{locating ? 'Đang lấy vị trí…' : 'Dùng vị trí hiện tại'}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setPicking(p => !p)}>
              <MapIcon className="h-4 w-4" />{picking ? 'Đóng bản đồ' : 'Chọn trên bản đồ'}
            </button>
            {near && (
              <button type="button" className="btn btn-outline" onClick={() => { setNear(null); setPickValue(null) }}>
                <X className="h-4 w-4" />Bỏ
              </button>
            )}
          </div>
        </div>
        {locError && <p className="mt-3 text-sm text-red-600">{locError}</p>}

        {picking && (
          <div className="mt-4 space-y-3">
            <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
              <LocationPicker value={pickValue} onChange={setPickValue} height={300} />
            </Suspense>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!pickValue}
              onClick={() => { if (pickValue) { setNear(pickValue); setPicking(false) } }}
            >
              Tìm việc quanh điểm này
            </button>
          </div>
        )}

        {near && !picking && (
          <div className="mt-4">
            {!mapOnly && (
              <button type="button" className="mb-2 text-sm font-medium text-brand-700 hover:underline" onClick={() => setShowMap(s => !s)}>
                {showMap ? 'Ẩn bản đồ' : 'Hiện bản đồ'}
              </button>
            )}
            {results.error && mapOnly && <div className="mb-3"><ErrorBox message={results.error} onRetry={results.reload} /></div>}
            {(showMap || mapOnly) && (
              <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
                <JobsMap center={near} radiusKm={radius} jobs={results.data ?? []} height={mapOnly ? 'max(420px, calc(100vh - 240px))' : 360} />
              </Suspense>
            )}
          </div>
        )}
      </section>

      {!mapOnly && (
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
            <label htmlFor="f-tier" className="label">Loại tin</label>
            <select id="f-tier" className="input" value={tier ?? ''} onChange={e => update({ tier: e.target.value })}>
              <option value="">Tất cả</option>
              <option value="urgent">{JOB_TIER.urgent.short}</option>
              <option value="featured">{JOB_TIER.featured.short}</option>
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
          <button type="button" className="btn btn-outline w-full" onClick={() => { setQInput(''); setPickValue(null); setParams({}, { replace: true }) }}>
            Xóa bộ lọc
          </button>
        </aside>

        <section className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              {results.loading ? 'Đang tìm…' : <><b className="text-slate-900">{results.data?.length ?? 0}</b> việc làm phù hợp</>}
            </p>
            <select id="f-sort" className="input w-auto" value={sort} onChange={e => update({ sort: e.target.value === 'new' ? '' : e.target.value })}>
              <option value="new">{near ? 'Gần nhất' : 'Mới đăng nhất'}</option>
              <option value="deadline">Sắp hết hạn</option>
            </select>
          </div>
          {results.error ? (
            <ErrorBox message={results.error} onRetry={results.reload} />
          ) : results.loading && !results.data ? (
            <Loading />
          ) : results.data?.length ? (
            <div className={`grid gap-4 ${results.loading ? 'opacity-60' : ''}`}>
              {results.data.map(job => <JobCard key={job.id} job={job} />)}
            </div>
          ) : (
            <EmptyState
              title="Không có việc làm phù hợp"
              description={near ? 'Thử tăng bán kính tìm kiếm hoặc bỏ bớt bộ lọc.' : 'Thử bỏ bớt bộ lọc hoặc đổi từ khóa khác.'}
            />
          )}
        </section>
      </div>
      )}
    </div>
  )
}
