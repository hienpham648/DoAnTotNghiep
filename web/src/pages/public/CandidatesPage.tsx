import { Megaphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PostCard from '../../components/PostCard'
import { EmptyState, ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import CitySelect from '../../components/CitySelect'
import { publicApi, talentApi } from '../../lib/endpoints'
import { SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePagedApi } from '../../lib/usePaged'
import type { Shift } from '../../types'

/** Danh sách tin tìm việc của sinh viên, bộ lọc giống trang tìm việc. */
export default function CandidatesPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const categories = useApi(() => publicApi.categories(), [])

  const q = params.get('q') ?? ''
  const city = params.get('city') ?? ''
  const category = params.get('category') ?? ''
  const shifts = (params.get('shifts')?.split(',').filter(Boolean) ?? []) as Shift[]

  // Ô từ khóa: chờ ngừng gõ 300ms rồi mới tìm
  const [qInput, setQInput] = useState(q)
  useEffect(() => setQInput(q), [q])
  useEffect(() => {
    if (qInput === q) return
    const t = setTimeout(() => update({ q: qInput.trim() }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput])

  const results = usePagedApi((page, size) => talentApi.searchPage({ q, city, category, shifts }, page, size), [params.toString()])

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Danh sách ứng viên</h1>
        </div>
        {user?.role === 'student' && (
          <Link to="/student/posts/new" className="btn btn-primary"><Megaphone className="h-4 w-4" />Đăng tin tìm việc</Link>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <aside className="card h-fit space-y-5 p-5 lg:w-72 lg:shrink-0">
          <div>
            <label htmlFor="c-q" className="label">Từ khóa</label>
            <input id="c-q" className="input" value={qInput} onChange={e => setQInput(e.target.value)} placeholder="Gia sư, pha chế, ngành học…" />
          </div>
          <div>
            <label htmlFor="c-city" className="label">Khu vực</label>
            <CitySelect id="c-city" className="input" value={city} onChange={e => update({ city: e.target.value })} placeholder="Tất cả" />
          </div>
          <div>
            <label htmlFor="c-cat" className="label">Ngành nghề muốn làm</label>
            <select id="c-cat" className="input" value={category} onChange={e => update({ category: e.target.value })}>
              <option value="">Tất cả</option>
              {categories.data?.map(c => <option key={c.id}>{c.name}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="label">Ca có thể làm</legend>
            <div className="grid grid-cols-2 gap-2">
              {SHIFTS.map(s => (
                <label key={s} className="flex items-center gap-2 text-sm text-slate-700">
                  <input id={`c-shift-${s}`} type="checkbox" checked={shifts.includes(s)} onChange={() => toggleShift(s)} className="h-4 w-4 accent-brand-600" />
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
          <p className="mb-4 text-sm text-slate-600">
            {results.loading ? 'Đang tìm…' : <><b className="text-slate-900">{results.total}</b> ứng viên đang tìm việc</>}
          </p>
          {results.error ? (
            <ErrorBox message={results.error} onRetry={results.reload} />
          ) : results.loading && !results.data ? (
            <Loading />
          ) : results.data?.length ? (
            <div className={`grid gap-4 ${results.loading ? 'opacity-60' : ''}`}>
              {results.data.map(p => <PostCard key={p.id} post={p} />)}
            </div>
          ) : (
            <EmptyState title="Chưa có tin tìm việc phù hợp" description="Thử bỏ bớt bộ lọc hoặc đổi từ khóa khác." />
          )}
          {results.pager}
        </section>
      </div>
    </div>
  )
}
