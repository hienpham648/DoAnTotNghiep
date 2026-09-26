import { MapPin, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import PostCard from '../../components/PostCard'
import { EmptyState, ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import CitySelect from '../../components/CitySelect'
import { publicApi, talentApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [city, setCity] = useState('')
  const latest = useApi(() => publicApi.jobs({ sort: 'new', limit: 6 }), [])
  const categories = useApi(() => publicApi.categories(), [])
  const talents = useApi(() => talentApi.search({ limit: 4 }), [])

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (city) params.set('city', city)
    navigate(`/jobs?${params}`)
  }

  return (
    <>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
          <p className="text-sm font-semibold text-brand-600">Dành cho sinh viên</p>
          <h1 className="mt-2 max-w-2xl text-3xl font-bold leading-tight md:text-5xl">
            Việc làm bán thời gian vừa với lịch học của bạn
          </h1>
          <p className="mt-4 max-w-xl text-slate-600">
            Tìm việc phục vụ, gia sư, bán hàng, trợ giảng… gần trường, đúng ca bạn rảnh.
          </p>

          <form onSubmit={onSearch} className="mt-8 flex max-w-3xl flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row">
            <label className="flex flex-1 items-center gap-2 px-3">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                id="home-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Vị trí, ví dụ: phục vụ, gia sư"
                className="w-full py-2.5 text-sm outline-none"
              />
            </label>
            <label className="flex items-center gap-2 border-slate-200 px-3 sm:border-l">
              <MapPin className="h-5 w-5 shrink-0 text-slate-400" />
              <CitySelect id="home-city" value={city} onChange={e => setCity(e.target.value)} className="w-full bg-transparent py-2.5 text-sm outline-none" placeholder="Tất cả khu vực" />
            </label>
            <button className="btn btn-primary">Tìm việc</button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {categories.data?.map(c => (
              <Link
                key={c.id}
                to={`/jobs?category=${encodeURIComponent(c.name)}`}
                className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-xl font-bold">Danh sách công việc</h2>
          <Link to="/jobs" className="text-sm font-semibold text-brand-700 hover:underline">Xem tất cả</Link>
        </div>
        {latest.loading ? (
          <Loading />
        ) : latest.error ? (
          <ErrorBox message={latest.error} onRetry={latest.reload} />
        ) : latest.data?.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {latest.data.map(job => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <EmptyState title="Chưa có tin tuyển dụng nào" />
        )}
      </section>

      {/* Tin tìm việc sinh viên tự đăng (đã duyệt) */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Ứng viên đang tìm việc</h2>
          </div>
          <Link to="/candidates" className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">Xem tất cả</Link>
        </div>
        {talents.loading ? (
          <Loading />
        ) : talents.error ? (
          <ErrorBox message={talents.error} onRetry={talents.reload} />
        ) : talents.data?.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {talents.data.map(p => <PostCard key={p.id} post={p} />)}
          </div>
        ) : (
          <EmptyState
            title="Chưa có sinh viên nào đăng tin"
            action={user?.role === 'student' ? <Link to="/student/posts/new" className="btn btn-primary">Đăng tin tìm việc</Link> : undefined}
          />
        )}
      </section>

      {/* Lời mời đăng ký nhà tuyển dụng: chỉ hiện cho người chưa đăng nhập */}
      {!user && (
        <section className="mx-auto max-w-6xl px-4 pt-8">
          <div className="flex flex-col items-start justify-between gap-4 rounded-xl bg-brand-deep px-6 py-8 text-on-brand md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-bold text-on-brand">Bạn là cửa hàng, doanh nghiệp cần tuyển người?</h2>
              <p className="mt-1 text-on-brand/80">Đăng tin miễn phí, nhận hồ sơ sinh viên trong ngày.</p>
            </div>
            <Link to="/register?role=employer" className="btn bg-white text-brand-800 hover:bg-brand-50">Đăng ký nhà tuyển dụng</Link>
          </div>
        </section>
      )}
    </>
  )
}
