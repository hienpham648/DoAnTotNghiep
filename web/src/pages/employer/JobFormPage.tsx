import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { employerApi, publicApi } from '../../lib/endpoints'
import type { LatLng } from '../../lib/geo'
import { SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { SalaryUnit, Shift } from '../../types'

// Bản đồ chỉ tải khi mở trang này (thư viện bản đồ khá nặng)
const LocationPicker = lazy(() => import('../../components/map/LocationPicker'))

// Ngày mai theo giờ máy, dạng yyyy-mm-dd (hạn nộp phải sau hôm nay)
function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Doanh nghiệp đã được xác minh mới hiện form đăng tin; chưa thì báo và dẫn sang hồ sơ doanh nghiệp. */
export default function JobFormPage() {
  const profile = useApi(() => employerApi.profile(), [])
  if (profile.loading) return <Loading />
  if (profile.error || !profile.data) return <ErrorBox message={profile.error} onRetry={profile.reload} />
  if (profile.data.verificationStatus !== 'verified') {
    const rejected = profile.data.verificationStatus === 'rejected'
    return (
      <>
        <PageHeader title="Đăng tin tuyển dụng" />
        <div className="card space-y-4 p-6">
          <Notice tone="amber">
            {rejected
              ? <>Hồ sơ doanh nghiệp chưa được xác minh (lý do: {profile.data.rejectReason ?? 'không rõ'}). </>
              : <>Doanh nghiệp đang chờ quản trị viên xác minh. </>}
            Doanh nghiệp cần được xác minh trước khi đăng tin tuyển dụng.
          </Notice>
          <p className="text-sm text-slate-600">
            Hãy điền đầy đủ thông tin trong Hồ sơ doanh nghiệp (mã số thuế, địa chỉ, người phụ trách, số điện thoại)
            {rejected ? ' rồi lưu lại để gửi xét lại.' : ' để được xác minh nhanh hơn.'} Bạn có thể nhắn cho quản trị viên nếu cần hỗ trợ.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/employer/profile" className="btn btn-primary">Cập nhật hồ sơ doanh nghiệp</Link>
            <Link to="/employer/support" className="btn btn-outline">Liên hệ quản trị viên</Link>
          </div>
        </div>
      </>
    )
  }
  return <JobForm />
}

function JobForm() {
  const navigate = useNavigate()
  const categories = useApi(() => publicApi.categories(), [])
  const [shifts, setShifts] = useState<Shift[]>([])
  const [city, setCity] = useState('')
  const [address, setAddress] = useState('')
  const [position, setPosition] = useState<LatLng | null>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const salaryMin = Number(f.get('salaryMin'))
    const salaryMax = Number(f.get('salaryMax'))
    if (shifts.length === 0) return setError('Chọn ít nhất một ca làm việc.')
    if (salaryMax < salaryMin) return setError('Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.')
    setError('')
    setSaving(true)
    try {
      await employerApi.createJob({
        title: String(f.get('title')),
        categoryId: Number(f.get('categoryId')),
        city,
        address,
        latitude: position?.lat ?? null,
        longitude: position?.lng ?? null,
        salaryMin,
        salaryMax,
        salaryUnit: f.get('salaryUnit') as SalaryUnit,
        shifts,
        slots: Number(f.get('slots')),
        deadline: String(f.get('deadline')),
        description: String(f.get('description')),
        requirements: String(f.get('requirements')),
        benefits: String(f.get('benefits')),
      })
      navigate('/employer/jobs', { state: { created: true } })
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Đăng tin tuyển dụng" description="Tin sẽ được quản trị viên kiểm duyệt trước khi hiển thị." />
      <form onSubmit={onSubmit} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="jf-title" className="label">Vị trí tuyển dụng</label>
            <input id="jf-title" name="title" required maxLength={200} className="input" placeholder="Ví dụ: Nhân viên phục vụ ca tối" />
          </div>
          <div>
            <label htmlFor="jf-cat" className="label">Ngành nghề</label>
            <select id="jf-cat" name="categoryId" required className="input">
              {categories.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="jf-slots" className="label">Số lượng cần tuyển</label>
            <input id="jf-slots" name="slots" type="number" min={1} max={500} defaultValue={1} required className="input" />
          </div>
          <div>
            <label htmlFor="jf-city" className="label">Thành phố</label>
            <CitySelect id="jf-city" name="city" required className="input" value={city} onChange={e => setCity(e.target.value)} placeholder="Chọn thành phố" />
          </div>
          <div>
            <label htmlFor="jf-address" className="label">Địa chỉ làm việc</label>
            <input id="jf-address" name="address" required maxLength={255} className="input" value={address} onChange={e => setAddress(e.target.value)} placeholder="Số nhà, đường, quận" />
          </div>
        </div>

        <fieldset>
          <legend className="label">Vị trí trên bản đồ <span className="font-normal text-slate-500">(khuyến khích)</span></legend>
          <p className="mb-2 text-sm text-slate-500">
            Ghim chỗ làm để sinh viên ở gần tìm thấy tin qua mục "Việc gần tôi". Bấm "Tìm" để tìm theo địa chỉ đã nhập ở trên.
          </p>
          <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
            <LocationPicker value={position} onChange={setPosition} suggestedQuery={address ? `${address}, ${city}` : ''} />
          </Suspense>
        </fieldset>

        <fieldset>
          <legend className="label">Mức lương</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <input id="jf-min" name="salaryMin" type="number" min={1000} step={1000} required className="input" placeholder="Tối thiểu" aria-label="Lương tối thiểu" />
            <input id="jf-max" name="salaryMax" type="number" min={1000} step={1000} required className="input" placeholder="Tối đa" aria-label="Lương tối đa" />
            <select id="jf-unit" name="salaryUnit" className="input" aria-label="Đơn vị">
              <option value="hour">đ / giờ</option>
              <option value="shift">đ / ca</option>
              <option value="month">đ / tháng</option>
            </select>
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Ca làm việc</legend>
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

        <div>
          <label htmlFor="jf-deadline" className="label">Hạn nộp hồ sơ</label>
          <input id="jf-deadline" name="deadline" type="date" min={tomorrow()} required className="input sm:w-60" />
        </div>
        <div>
          <label htmlFor="jf-desc" className="label">Mô tả công việc</label>
          <textarea id="jf-desc" name="description" rows={4} maxLength={5000} required className="input" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="jf-req" className="label">Yêu cầu (mỗi dòng một ý)</label>
            <textarea id="jf-req" name="requirements" rows={4} maxLength={3000} className="input" />
          </div>
          <div>
            <label htmlFor="jf-ben" className="label">Quyền lợi (mỗi dòng một ý)</label>
            <textarea id="jf-ben" name="benefits" rows={4} maxLength={3000} className="input" />
          </div>
        </div>

        {error && <ErrorBox message={error} />}
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi duyệt'}</button>
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>Hủy</button>
        </div>
      </form>
    </>
  )
}
