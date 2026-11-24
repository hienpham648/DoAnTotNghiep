import { LocateFixed, Map as MapIcon, MapPin, SlidersHorizontal, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import { MatchScore } from '../../components/Match'
import { ServiceRatingButton } from '../../components/ServiceRating'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { formatDistance, getCurrentPosition, roundCoord, type LatLng } from '../../lib/geo'
import { SHIFT_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { JobPrefs, Recommendation, Shift } from '../../types'

// Bản đồ chỉ tải khi cần (thư viện bản đồ khá nặng)
const JobsMap = lazy(() => import('../../components/map/JobsMap'))
const LocationPicker = lazy(() => import('../../components/map/LocationPicker'))

const SHIFTS: Shift[] = ['morning', 'afternoon', 'evening', 'night']
const RADII = [0.5, 1, 2, 5, 10, 20]

function radiusLabel(r: number) {
  return r < 1 ? `${r * 1000} m` : `${r} km`
}

/** Tùy chỉnh gợi ý: ca muốn làm (không bắt buộc). */
function PrefsForm({ prefs, onSaved, onClose }: { prefs: JobPrefs; onSaved: () => void; onClose: () => void }) {
  const [shifts, setShifts] = useState<Shift[]>(prefs.shifts)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await studentApi.saveJobPrefs({ shifts })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="card mb-4 space-y-4 p-4">
      <div>
        <span className="label">Ca muốn làm</span>
        <div className="flex flex-wrap gap-2">
          {SHIFTS.map(s => {
            const on = shifts.includes(s)
            return (
              <button key={s} type="button" aria-pressed={on}
                onClick={() => setShifts(list => (on ? list.filter(x => x !== s) : [...list, s]))}
                className={`btn btn-sm ${on ? 'btn-primary' : 'btn-outline'}`}>
                Ca {SHIFT_LABEL[s].toLowerCase()}
              </button>
            )
          })}
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu và gợi ý lại'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Đóng</button>
      </div>
    </form>
  )
}

/**
 * Việc làm phù hợp quanh bạn: gộp gợi ý việc làm thông minh với tìm việc theo vị trí trên bản đồ OpenStreetMap.
 * Chọn vị trí và bán kính thì chỉ lấy việc trong vùng đó, điểm phù hợp = ngành (50) + khoảng cách (30) + ca làm (20).
 * Bản đồ tô màu ghim theo điểm, danh sách bên dưới có % phù hợp, khoảng cách, lý do, và nút "Không quan tâm".
 * Chưa chọn vị trí thì gợi ý theo thành phố trong hồ sơ như trước.
 */
export default function RecommendedPage() {
  const [params, setParams] = useSearchParams()
  const lat = params.get('lat')
  const lng = params.get('lng')
  const near: LatLng | null = lat && lng && Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
    ? { lat: Number(lat), lng: Number(lng) } : null
  const radius = RADII.includes(Number(params.get('radius'))) ? Number(params.get('radius')) : 5
  const sort = params.get('sort') === 'near' ? 'near' : 'fit'

  const data = useApi(
    () => studentApi.recommendations(near ? 100 : 30, near ? { ...near, radiusKm: radius } : undefined),
    [near?.lat, near?.lng, radius],
  )
  const [editing, setEditing] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [picking, setPicking] = useState(false)
  const [pickValue, setPickValue] = useState<LatLng | null>(near)
  // Tin vừa bấm "Không quan tâm": ẩn ngay, cho hoàn tác
  const [hidden, setHidden] = useState<number[]>([])
  const [undo, setUndo] = useState<number | null>(null)
  // Tin đang được chọn (bấm ghim trên bản đồ) và điểm bản đồ cần đưa tới (bấm "Xem trên bản đồ")
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [focus, setFocus] = useState<LatLng | null>(null)
  const mapTop = useRef<HTMLDivElement>(null)

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function setNear(p: LatLng | null) {
    setFocus(null)
    setSelectedId(null)
    update(p ? { lat: String(roundCoord(p.lat)), lng: String(roundCoord(p.lng)), radius: String(radius) } : { lat: '', lng: '', radius: '' })
  }

  async function locateMe() {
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

  // Trình duyệt đã cho phép vị trí từ trước thì tự lấy luôn, không bắt bấm. Chưa cho phép thì chờ người dùng bấm nút.
  const auto = useRef(false)
  useEffect(() => {
    if (near || auto.current) return
    auto.current = true
    navigator.permissions?.query({ name: 'geolocation' }).then(s => { if (s.state === 'granted') void locateMe() }).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const all = useMemo(() => (data.data?.items ?? []).filter(r => !hidden.includes(r.job.id)), [data.data, hidden])
  // Có vị trí: việc đã ghim vị trí xếp trước (theo cách xếp đang chọn), việc chưa ghim vị trí xếp cuối
  const { located, unlocated } = useMemo(() => {
    const withPin = all.filter(r => r.job.distanceKm != null)
    const sorted = [...withPin].sort(sort === 'near'
      ? (a, b) => a.job.distanceKm! - b.job.distanceKm! || b.score - a.score
      : (a, b) => b.score - a.score || a.job.distanceKm! - b.job.distanceKm!)
    return { located: sorted, unlocated: all.filter(r => r.job.distanceKm == null) }
  }, [all, sort])
  const items: Recommendation[] = near ? [...located, ...unlocated] : all
  const paged = usePaged(items, 10, `${sort}|${near?.lat}|${near?.lng}|${radius}`)
  const scores = useMemo(() => Object.fromEntries(located.map(r => [r.job.id, r.score])), [located])

  async function dismiss(jobId: number) {
    setHidden(h => [...h, jobId])
    setUndo(jobId)
    await studentApi.dismiss(jobId).catch(() => setHidden(h => h.filter(x => x !== jobId)))
  }

  async function undoDismiss() {
    if (undo == null) return
    const id = undo
    setUndo(null)
    await studentApi.undoDismiss(id)
    setHidden(h => h.filter(x => x !== id))
  }

  /** Bấm vào tên tin trong danh sách gợi ý: ghi lại để đo tỉ lệ bấm (không chờ kết quả). */
  function onCardClick(e: MouseEvent, jobId: number) {
    if ((e.target as HTMLElement).closest(`a[href="/jobs/${jobId}"]`)) void studentApi.recommendationClick(jobId).catch(() => {})
  }

  /** Bấm ghim trên bản đồ: nhảy tới tin trong danh sách. Tin nằm ở trang khác thì chỉ tô sáng ghim. */
  function selectFromMap(jobId: number) {
    setSelectedId(jobId)
    document.getElementById(`job-${jobId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function showOnMap(r: Recommendation) {
    setSelectedId(r.job.id)
    if (r.job.latitude != null && r.job.longitude != null) setFocus({ lat: r.job.latitude, lng: r.job.longitude })
    mapTop.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const missing = data.data?.missing ?? []
  const profileMissing = (!near && missing.includes('city')) || missing.includes('major')

  function renderCard(r: Recommendation) {
    const d = r.job.distanceKm
    return (
      <div key={r.job.id} id={`job-${r.job.id}`} onClickCapture={e => onCardClick(e, r.job.id)}
        className={`scroll-mt-24 rounded-xl ${selectedId === r.job.id ? 'ring-2 ring-brand-500' : ''}`}>
        <JobCard
          job={r.job}
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <MatchScore score={r.score} />
                {d != null && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" />Cách {formatDistance(d)}
                  </span>
                )}
                {r.reasons.length > 0 && <span className="text-xs text-slate-600">{r.reasons.join(' · ')}</span>}
              </div>
              <div className="flex items-center gap-3">
                {near && d != null && (
                  <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => showOnMap(r)}>
                    Xem trên bản đồ
                  </button>
                )}
                <button type="button" className="text-xs font-medium text-slate-500 hover:text-red-600 hover:underline"
                  onClick={() => void dismiss(r.job.id)}>
                  Không quan tâm
                </button>
              </div>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Việc làm phù hợp quanh bạn"
        action={!editing && data.data && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
            <SlidersHorizontal className="h-4 w-4" />Tùy chỉnh gợi ý
          </button>
        )}
      />
      {editing && data.data && (
        <PrefsForm prefs={data.data.prefs} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); data.reload() }} />
      )}

      {/* ------------------------------------------------ vị trí, bán kính, bản đồ */}
      <section className="card mb-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {near
              ? <>Đang tìm trong bán kính <b className="text-slate-900">{radiusLabel(radius)}</b> quanh vị trí đã chọn{!data.loading && !data.error && <>, có <b className="text-slate-900">{items.length}</b> việc làm</>}.</>
              : 'Chọn vị trí để xem việc phù hợp với bạn trong bán kính gần đó.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Bán kính" className="input w-auto" value={radius} onChange={e => update({ radius: e.target.value })}>
              {RADII.map(r => <option key={r} value={r}>Trong {radiusLabel(r)}</option>)}
            </select>
            <button type="button" className="btn btn-primary" disabled={locating} onClick={() => void locateMe()}>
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
            <button type="button" className="btn btn-primary" disabled={!pickValue}
              onClick={() => { if (pickValue) { setNear(pickValue); setPicking(false) } }}>
              Tìm việc quanh điểm này
            </button>
          </div>
        )}

        {near && !picking && (
          <div ref={mapTop} className="mt-4 scroll-mt-20">
            <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
              <JobsMap center={near} radiusKm={radius} jobs={located.map(r => r.job)} height={420}
                scores={scores} selectedId={selectedId} onSelect={selectFromMap} focus={focus} />
            </Suspense>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-green-600" />Từ 70%</span>
              <span className="inline-flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" />Từ 50%</span>
              <span className="inline-flex items-center gap-1"><i className="inline-block h-2.5 w-2.5 rounded-full bg-slate-500" />Dưới 50%</span>
            </div>
          </div>
        )}
      </section>

      {data.data && (data.data.cold || profileMissing || (!editing && missing.includes('shifts'))) && (
        <p className="mb-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
          {data.data.cold
            ? 'Chưa đủ thông tin về bạn nên đang gợi ý các việc được nhiều sinh viên xem. '
            : 'Gợi ý sẽ chính xác hơn nếu bạn '}
          {profileMissing && <><Link to="/student/profile" className="font-medium underline">{near ? 'điền ngành học, kỹ năng trong Hồ sơ' : 'điền thành phố, ngành học, kỹ năng trong Hồ sơ'}</Link>{' '}</>}
          {missing.includes('shifts') && (
            <>{profileMissing ? 'và ' : ''}<button type="button" className="font-medium underline" onClick={() => setEditing(true)}>chọn ca muốn làm</button>.</>
          )}
        </p>
      )}

      {undo != null && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
          Đã ẩn tin này, việc cùng ngành sẽ được gợi ý ít hơn.
          <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => void undoDismiss()}>Hoàn tác</button>
        </p>
      )}

      {/* ------------------------------------------------ danh sách bên dưới bản đồ */}
      {near && items.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600">{located.length} việc trong bán kính{unlocated.length > 0 && <>, {unlocated.length} việc chưa ghim vị trí</>}</p>
          <select aria-label="Cách xếp" className="input w-auto" value={sort} onChange={e => update({ sort: e.target.value === 'fit' ? '' : e.target.value })}>
            <option value="fit">Phù hợp nhất</option>
            <option value="near">Gần nhất</option>
          </select>
        </div>
      )}

      {data.loading && !data.data ? (
        <Loading />
      ) : data.error ? (
        <ErrorBox message={data.error} onRetry={data.reload} />
      ) : items.length ? (
        <div className={`grid gap-4 ${data.loading ? 'opacity-60' : ''}`}>
          {paged.shown.map((r, i) => {
            const first = near && r.job.distanceKm == null && (i === 0 || paged.shown[i - 1].job.distanceKm != null)
            return (
              <div key={r.job.id} className="contents">
                {first && <h2 className="mt-2 text-sm font-semibold text-slate-700">Tin chưa ghim vị trí, cùng thành phố với bạn</h2>}
                {renderCard(r)}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title={near ? `Chưa có việc phù hợp trong ${radiusLabel(radius)}` : 'Chưa có việc làm phù hợp'}
          description={near ? 'Thử mở rộng bán kính, đổi vị trí, hoặc xem tất cả việc làm.' : 'Thử chọn vị trí, bổ sung hồ sơ, đổi tùy chỉnh gợi ý, hoặc xem tất cả việc làm.'}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {near && radius < 10 && <button type="button" className="btn btn-outline" onClick={() => update({ radius: '10' })}>Thử mở rộng ra 10 km</button>}
              <Link to="/jobs" className="btn btn-primary">Xem tất cả việc làm</Link>
            </div>
          }
        />
      )}
      {paged.pager}
      {items.length > 0 && (
        <div className="mt-6">
          <ServiceRatingButton service="recommendation" label="Đánh giá gợi ý việc làm" title="Gợi ý việc làm có phù hợp với bạn không?" />
        </div>
      )}
    </>
  )
}
