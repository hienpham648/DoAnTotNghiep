import { FileText } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FlashNotice from '../../components/FlashNotice'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { publicApi, studentApi, type PostCreateBody } from '../../lib/endpoints'
import { missingProfileFields } from '../../lib/profile'
import { formatDate } from '../../lib/format'
import { POST_STATUS, SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { SalaryUnit, Shift, TalentPost } from '../../types'

/** Có mã tin trên đường dẫn (/student/posts/:id/edit) là sửa tin, không có là đăng tin mới. */
export default function PostFormPage() {
  const { id } = useParams()
  return id ? <EditPost id={Number(id)} /> : <PostForm />
}

/** Sửa tin: lấy tin đó trong danh sách tin của mình rồi mở form đã điền sẵn. */
function EditPost({ id }: { id: number }) {
  const mine = useApi(() => studentApi.myPosts(), [])
  if (mine.loading) return <Loading />
  if (mine.error) return <ErrorBox message={mine.error} onRetry={mine.reload} />
  const post = mine.data?.find(p => p.id === id)
  if (!post || post.status === 'closed') {
    return (
      <>
        <PageHeader title="Sửa tin tìm việc" />
        <Notice tone="amber">{post ? 'Tin đã đóng không sửa được. Bạn có thể đăng tin mới.' : 'Không tìm thấy tin tìm việc.'}</Notice>
      </>
    )
  }
  return <PostForm key={id} initial={post} />
}

/** initial: tin đang sửa (bỏ trống khi đăng tin mới). */
function PostForm({ initial }: { initial?: TalentPost }) {
  const navigate = useNavigate()
  const categories = useApi(() => publicApi.categories(), [])
  const profile = useApi(() => studentApi.profile(), [])
  const [city, setCity] = useState(initial?.city ?? '')
  const [shifts, setShifts] = useState<Shift[]>(initial?.shifts ?? [])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  // Mặc định lấy thành phố trong hồ sơ
  useEffect(() => {
    if (!initial && profile.data?.city) setCity(profile.data.city)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.data?.city])

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const salary = String(f.get('expectedSalary') ?? '').trim()
    if (shifts.length === 0) return setError('Chọn ít nhất một ca có thể làm.')
    setError('')
    setSaving(true)
    try {
      const body: PostCreateBody = {
        title: String(f.get('title')),
        categoryId: Number(f.get('categoryId')),
        city,
        shifts,
        // Không nhập lương thì gửi cả hai là rỗng (lương thỏa thuận)
        expectedSalary: salary ? Number(salary) : null,
        salaryUnit: salary ? (f.get('salaryUnit') as SalaryUnit) : '',
        description: String(f.get('description')),
      }
      if (initial) await studentApi.updatePost(initial.id, body)
      else await studentApi.createPost(body)
      navigate('/student/posts', { state: { notice: initial
        ? 'Đã lưu thay đổi. Tin đang chờ quản trị viên duyệt lại.'
        : 'Đã gửi tin tìm việc. Tin sẽ hiển thị sau khi quản trị viên duyệt.' } })
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  if (profile.loading) return <Loading />
  if (profile.error) return <ErrorBox message={profile.error} onRetry={profile.reload} />
  const p = profile.data!
  const missing = missingProfileFields(p)
  if (missing.length > 0) {
    return (
      <>
        <PageHeader title="Đăng tin tìm việc" />
        <div className="card space-y-4 p-6">
          <Notice tone="amber">Hãy cập nhật hồ sơ trước khi đăng tin tìm việc. Còn thiếu: {missing.join(', ')}.</Notice>
          <Link to="/student/profile" state={{ from: '/student/posts/new' }} className="btn btn-primary">Cập nhật hồ sơ</Link>
        </div>
      </>
    )
  }

  return (
    <>
      <FlashNotice />
      <PageHeader
        title={initial ? 'Sửa tin tìm việc' : 'Đăng tin tìm việc'}
        description={initial
          ? `Tin đang ở trạng thái "${POST_STATUS[initial.status].label.toLowerCase()}". Sửa xong tin được quản trị viên duyệt lại.`
          : 'Tin sẽ được quản trị viên kiểm duyệt trước khi hiển thị trên trang chủ.'}
      />
      {initial?.status === 'approved' && (
        <div className="mb-4"><Notice tone="amber">Tin này đang hiển thị. Khi bạn lưu, tin sẽ <b>tạm ẩn</b> cho tới khi quản trị viên duyệt lại nội dung mới.</Notice></div>
      )}
      {initial?.status === 'rejected' && initial.rejectReason && (
        <div className="mb-4"><Notice tone="amber">Tin bị từ chối với lý do: <b>{initial.rejectReason}</b>. Sửa lại rồi gửi để được xét lại.</Notice></div>
      )}
      <form onSubmit={onSubmit} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="pf-title" className="label">Tiêu đề</label>
            <input id="pf-title" name="title" required maxLength={200} className="input" defaultValue={initial?.title} placeholder="Ví dụ: Sinh viên năm 2 tìm việc phục vụ ca tối" />
          </div>
          <div>
            <label htmlFor="pf-cat" className="label">Ngành nghề muốn làm</label>
            {/* key: vẽ lại ô chọn khi danh sách ngành nghề tải xong, để ngành của tin đang sửa được chọn đúng */}
            <select id="pf-cat" key={categories.data ? 'loaded' : 'loading'} name="categoryId" required className="input" defaultValue={initial?.categoryId}>
              {categories.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pf-city" className="label">Khu vực muốn làm</label>
            <CitySelect id="pf-city" required className="input" value={city} onChange={e => setCity(e.target.value)} placeholder="Chọn thành phố" />
          </div>
        </div>

        <fieldset>
          <legend className="label">Ca có thể làm</legend>
          <div className="flex flex-wrap gap-2">
            {SHIFTS.map(s => {
              const on = shifts.includes(s)
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setShifts(on ? shifts.filter(x => x !== s) : [...shifts, s])}
                  className={`rounded-full border px-4 py-1.5 text-sm ${on ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                >
                  {SHIFT_LABEL[s]}
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Mức lương mong muốn <span className="font-normal text-slate-500">(bỏ trống nếu thỏa thuận)</span></legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <input id="pf-salary" name="expectedSalary" type="number" min={1000} step={1000} className="input sm:col-span-2" defaultValue={initial?.expectedSalary ?? undefined} placeholder="Ví dụ: 25000" aria-label="Mức lương mong muốn" />
            <select id="pf-unit" name="salaryUnit" className="input" aria-label="Đơn vị" defaultValue={initial?.salaryUnit ?? 'hour'}>
              <option value="hour">đ / giờ</option>
              <option value="shift">đ / ca</option>
              <option value="month">đ / tháng</option>
            </select>
          </div>
        </fieldset>

        <div>
          <label htmlFor="pf-desc" className="label">Giới thiệu và kinh nghiệm</label>
          <textarea
            id="pf-desc"
            name="description"
            required
            maxLength={3000}
            rows={6}
            className="input"
            defaultValue={initial?.description}
            placeholder="Bạn là ai, đã từng làm gì, có thể làm gì, thời gian có thể bắt đầu…"
          />
        </div>

        <div>
          <p className="label">CV đính kèm</p>
          {p.cvFileName ? (
            <p className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <FileText className="h-4 w-4 text-red-500" />
              <span className="font-medium">{p.cvFileName}</span>
              {p.cvUploadedAt && <span className="text-slate-500">(tải lên {formatDate(p.cvUploadedAt)})</span>}
              <span className="text-slate-500">· tự động đính kèm vào tin này</span>
            </p>
          ) : (
            <Notice tone="amber">
              Bạn chưa có CV. Tin vẫn đăng được nhưng nhà tuyển dụng sẽ khó đánh giá hơn.{' '}
              <Link to="/student/profile" state={{ from: '/student/posts/new' }} className="font-medium underline">Tải CV lên trong trang Hồ sơ</Link>
            </Notice>
          )}
          <p className="mt-2 text-xs text-slate-500">
            Tên, trường, ngành, kỹ năng lấy từ hồ sơ của bạn. Số điện thoại, email và CV của bạn hiện công khai cho mọi người xem tin này.
          </p>
        </div>

        {error && <ErrorBox message={error} />}
        <div className="flex gap-3">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang gửi…' : initial ? 'Lưu và gửi duyệt lại' : 'Gửi tin'}</button>
          <Link to="/student/posts" className="btn btn-outline">Hủy</Link>
        </div>
      </form>
    </>
  )
}
