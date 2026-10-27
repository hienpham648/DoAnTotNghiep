import { Briefcase, FileX, Flame, MapPinned, Search, Star, Target, TrendingUp } from 'lucide-react'
import banner from '../../assets/banner.webp'
import banner2 from '../../assets/banner-2.webp'
import banner3 from '../../assets/banner-3.webp'
import banner4 from '../../assets/banner-4.webp'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CompactJobCard } from '../../components/JobCard'
import { MatchScore } from '../../components/Match'
import { EmptyState, ErrorBox, Loading } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import CitySelect, { useCities } from '../../components/CitySelect'
import BannerCarousel from '../../components/BannerCarousel'
import LottieAnimation from '../../components/LottieAnimation'
import { publicApi, studentApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'
import type { JobTier } from '../../types'

/** Màn hình đủ rộng để hai bên dải tìm kiếm còn chỗ cho hoạt ảnh (trùng mốc 2xl của Tailwind) */
const WIDE = '(min-width: 1536px)'

/**
 * "Việc làm phù hợp" ở trang chủ, chỉ cho sinh viên đã đăng nhập: 6 việc phù hợp nhất (xem RecommendedPage).
 * Không có gợi ý nào thì ẩn cả mục.
 */
function ForYouSection() {
  const recs = useApi(() => studentApi.recommendations(6), [])
  const items = recs.data?.items ?? []
  if (!items.length) return null
  return (
    <section className="mx-auto max-w-7xl px-4 pt-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold md:text-2xl"><Target className="h-6 w-6 text-brand-600" />Việc làm phù hợp</h2>
        <Link to="/student/recommended" className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">Xem thêm</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(r => (
          <div key={r.job.id} className="flex flex-col gap-1.5"
            onClickCapture={e => { if ((e.target as HTMLElement).closest('a')) void studentApi.recommendationClick(r.job.id).catch(() => {}) }}>
            <div className="flex-1"><CompactJobCard job={r.job} /></div>
            <div className="flex min-w-0 items-center gap-2 px-1">
              <MatchScore score={r.score} />
              <span className="truncate text-xs text-slate-500">{r.reasons.join(' · ')}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/**
 * Một mục tin trả phí ở trang chủ: tiêu đề, dải chọn thành phố và tối đa 9 thẻ việc làm của loại tin đó.
 * Tin tuyển gấp xếp tin sắp hết hạn trước; tin nổi bật xếp tin mới trước.
 */
function TierSection({ tier, title, icon, cities }: { tier: JobTier; title: string; icon: ReactNode; cities: string[] }) {
  const [city, setCity] = useState('')
  const jobs = useApi(
    () => publicApi.jobs({ tier, sort: tier === 'urgent' ? 'deadline' : 'new', city, limit: 9 }),
    [tier, city],
  )
  const name = title.toLowerCase()
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold md:text-2xl">{icon}{title}</h2>
        <Link to={`/jobs?tier=${tier}`} className="shrink-0 text-sm font-semibold text-brand-700 hover:underline">Xem thêm</Link>
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Lọc theo địa điểm">
        {['', ...cities].map(c => (
          <button
            key={c}
            type="button"
            aria-pressed={city === c}
            onClick={() => setCity(c)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              city === c
                ? 'border-brand-600 bg-brand-600 text-on-brand'
                : 'border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:bg-brand-50'
            }`}
          >
            {c || 'Tất cả'}
          </button>
        ))}
      </div>

      {jobs.loading && !jobs.data ? (
        <Loading />
      ) : jobs.error ? (
        <ErrorBox message={jobs.error} onRetry={jobs.reload} />
      ) : jobs.data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.data.map(job => <CompactJobCard key={job.id} job={job} />)}
        </div>
      ) : (
        <EmptyState title={city ? `Chưa có ${name} nào ở ${city}` : `Chưa có ${name} nào`} />
      )}
    </section>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const cities = useCities()
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('')
  const categories = useApi(() => publicApi.categories(), [])
  // Trang chủ đưa ngành đang có nhiều việc lên trước (bằng nhau thì theo tên); ô chọn ngành nghề vẫn xếp theo tên
  const popular = [...(categories.data ?? [])].sort((a, b) => b.openJobs - a.openJobs || a.name.localeCompare(b.name, 'vi'))

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (category) params.set('category', category)
    if (city) params.set('city', city)
    navigate(`/jobs?${params}`)
  }

  const quickLink = 'flex flex-1 items-center justify-center gap-2 rounded-full bg-white/10 px-5 py-3 text-sm font-semibold text-on-brand hover:bg-white/20'

  return (
    <>
      {/* Dải tìm kiếm */}
      <section className="bg-brand-deep">
        {/* Hai hoạt ảnh hai bên chỉ hiện (và chỉ tải) ở màn hình rộng từ 1536 px, khi hai bên dải còn chỗ trống */}
        <div className="mx-auto flex max-w-[1760px] items-center justify-center">
        {/* Chân hình chạm đáy dải tím (hạ 18 px bù khoảng trống có sẵn dưới hình vẽ trong file) */}
        <LottieAnimation load={() => import('../../assets/lottie/checking-projects.json')} media={WIDE} align="xMidYMax"
          className="mr-10 hidden h-40 w-64 shrink-0 translate-y-[18px] self-end 2xl:block" />
        <div className="grid min-w-0 max-w-7xl flex-1 gap-x-4 gap-y-3 px-4 py-8 lg:grid-cols-[1fr_260px]">
          <form onSubmit={onSearch} className="flex flex-col gap-1 rounded-3xl bg-white p-2 sm:flex-row sm:items-center sm:rounded-full">
            <label className="flex min-w-0 flex-[1.4] items-center gap-2 px-3">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                id="home-q"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Nhập vị trí muốn ứng tuyển"
                className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-slate-400"
              />
            </label>
            <select
              id="home-category"
              aria-label="Ngành nghề"
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="min-w-0 flex-1 border-slate-200 bg-transparent px-3 py-2.5 text-sm outline-none sm:border-l"
            >
              <option value="">Ngành nghề</option>
              {categories.data?.map(c => <option key={c.id}>{c.name}</option>)}
            </select>
            <CitySelect
              id="home-city"
              aria-label="Địa điểm"
              value={city}
              onChange={e => setCity(e.target.value)}
              className="min-w-0 flex-1 border-slate-200 bg-transparent px-3 py-2.5 text-sm outline-none sm:border-l"
              placeholder="Địa điểm"
            />
            <button className="btn btn-primary rounded-full px-6"><Search className="h-4 w-4" />Tìm việc</button>
          </form>

          <div className="flex gap-3 lg:row-span-2 lg:flex-col">
            <Link to="/jobs/near" className={quickLink}><MapPinned className="h-5 w-5" />Việc gần tôi</Link>
            <Link to="/jobs?cv=none" className={quickLink}><FileX className="h-5 w-5" />Việc không cần CV</Link>
          </div>

          {/* Chỉ hiện những nút vừa một hàng: nút không đủ chỗ rớt xuống hàng dưới và bị ẩn (cao đúng một hàng) */}
          <div className="flex h-8 flex-wrap gap-2 overflow-hidden">
            {popular.map(c => (
              <Link
                key={c.id}
                to={`/jobs?category=${encodeURIComponent(c.name)}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm text-on-brand hover:bg-white/20"
              >
                <TrendingUp className="h-4 w-4" />Việc làm {c.name}
              </Link>
            ))}
          </div>
        </div>
        <LottieAnimation load={() => import('../../assets/lottie/wumpus.json')} media={WIDE}
          className="ml-10 hidden h-40 w-40 shrink-0 2xl:block" />
        </div>
      </section>

      {/* Danh mục ngành nghề + lời giới thiệu */}
      <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-6 md:grid-cols-[320px_1fr]">
        <nav aria-label="Ngành nghề" className="card order-2 flex flex-col p-2 md:order-1">
          {popular.slice(0, 8).map(c => (
            <Link
              key={c.id}
              to={`/jobs?category=${encodeURIComponent(c.name)}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
            >
              <Briefcase className="h-5 w-5 shrink-0 text-brand-600" />
              <span className="truncate">{c.name}</span>
            </Link>
          ))}
          <Link to="/jobs" className="mt-auto border-t border-dashed border-slate-200 px-3 pt-3 pb-1.5 text-center text-sm font-semibold text-brand-700 hover:underline">
            Tất cả các ngành
          </Link>
        </nav>

        {/* Hình bìa (4 tấm trượt, xem BannerCarousel): chữ giới thiệu nằm sẵn trong hình, nên có thêm tiêu đề ẩn cho trình đọc màn hình và công cụ tìm kiếm */}
        {/* Ô này cao theo cột ngành nghề bên cạnh. Hình luôn hiện trọn (không cắt chữ, không cắt nhân vật);
            chỗ dư phía trên và dưới tô đúng màu nền của hình nên không thấy viền. */}
        <div className="order-1 flex items-center overflow-hidden rounded-xl bg-[#5436d8] md:order-2">
          <h1 className="sr-only">Việc làm bán thời gian vừa với lịch học của bạn</h1>
          <BannerCarousel banners={[
            { src: banner, to: '/jobs',
              alt: 'Dành cho sinh viên: việc làm bán thời gian vừa với lịch học của bạn. Tìm việc phục vụ, gia sư, bán hàng, trợ giảng gần trường, đúng ca bạn rảnh.' },
            { src: banner2, to: '/jobs/near',
              alt: 'Việc gần tôi: việc làm gần trường, chỉ vài phút đi xe. Xem việc trên bản đồ quanh bạn, chỉ đường bằng một chạm.' },
            { src: banner3, to: user?.role === 'employer' ? '/employer/jobs/new' : '/register?role=employer',
              alt: 'Dành cho nhà tuyển dụng: tuyển sinh viên nhanh, đăng tin từ 10.000 đ. Duyệt hồ sơ, mời phỏng vấn, tìm ứng viên hợp với tin.' },
            { src: banner4, to: '/student/cv-builder',
              alt: 'Tạo CV trực tuyến: CV đẹp trong 5 phút, ứng tuyển một chạm. 3 mẫu có sẵn, điền từ hồ sơ, tải PDF miễn phí.' },
          ]} />
        </div>
      </section>

      {user?.role === 'student' && <ForYouSection />}

      {/* Hai mục tin trả phí: tuyển gấp (tin sắp hết hạn xếp trước) và nổi bật (tin mới xếp trước) */}
      <TierSection tier="urgent" title="Việc làm tuyển gấp" icon={<Flame className="h-6 w-6 text-amber-700" />} cities={cities} />
      <TierSection tier="featured" title="Việc làm nổi bật" icon={<Star className="h-6 w-6 text-amber-700" />} cities={cities} />

      {/* Lời mời đăng ký nhà tuyển dụng: chỉ hiện cho người chưa đăng nhập */}
      {!user && (
        <section className="mx-auto max-w-7xl px-4 pt-8">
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
