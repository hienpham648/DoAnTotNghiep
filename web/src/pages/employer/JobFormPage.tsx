import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { employerApi, publicApi } from '../../lib/endpoints'
import type { LatLng } from '../../lib/geo'
import { formatMoney } from '../../lib/format'
import { JOB_STATUS, JOB_TIER, SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmploymentType, JobEdit, JobTier, SalaryUnit, Shift } from '../../types'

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
  // Có mã tin trên đường dẫn (/employer/jobs/:id/edit) là sửa tin, không có là đăng tin mới
  const { id: editId } = useParams()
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
  return editId ? <EditJob id={editId} /> : <JobForm />
}

/** Sửa tin: tải dữ liệu tin rồi mở form đã điền sẵn. */
function EditJob({ id }: { id: string }) {
  const job = useApi(() => employerApi.job(id), [id])
  if (job.loading) return <Loading />
  if (job.error || !job.data) return <ErrorBox message={job.error} onRetry={job.reload} />
  if (job.data.job.status === 'closed') {
    return (
      <>
        <PageHeader title="Sửa tin tuyển dụng" />
        <Notice tone="amber">Tin đã đóng không sửa được. Bạn có thể đăng tin mới.</Notice>
      </>
    )
  }
  return <JobForm key={id} initial={job.data} />
}

/** initial: tin đang sửa (bỏ trống khi đăng tin mới). */
function JobForm({ initial }: { initial?: JobEdit }) {
  const navigate = useNavigate()
  const old = initial?.job
  // Tin đã tính phí: không đổi được loại tin và hạn nộp
  const feeLocked = initial?.feeLocked ?? false
  const categories = useApi(() => publicApi.categories(), [])
  const pricing = useApi(() => employerApi.pricing(), [])
  const [tier, setTier] = useState<JobTier>(old?.tier ?? 'standard')
  const [shifts, setShifts] = useState<Shift[]>(old?.shifts ?? [])
  const [city, setCity] = useState(old?.city ?? '')
  const [address, setAddress] = useState(old?.address ?? '')
  const [position, setPosition] = useState<LatLng | null>(
    old?.latitude != null && old.longitude != null ? { lat: old.latitude, lng: old.longitude } : null,
  )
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
      const body = {
        title: String(f.get('title')),
        categoryId: Number(f.get('categoryId')),
        city,
        address,
        latitude: position?.lat ?? null,
        longitude: position?.lng ?? null,
        salaryMin,
        salaryMax,
        salaryUnit: f.get('salaryUnit') as SalaryUnit,
        employmentType: f.get('employmentType') as EmploymentType,
        tier,
        cvRequired: f.get('cvRequired') === 'true',
        shifts,
        slots: Number(f.get('slots')),
        deadline: String(f.get('deadline')),
        description: String(f.get('description')),
        requirements: String(f.get('requirements')),
        benefits: String(f.get('benefits')),
      }
      if (old) await employerApi.updateJob(old.id, body)
      else await employerApi.createJob(body)
      navigate('/employer/jobs', { state: old ? { updated: true } : { created: true } })
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title={old ? 'Sửa tin tuyển dụng' : 'Đăng tin tuyển dụng'}
        description={old
          ? `Tin đang ở trạng thái "${JOB_STATUS[old.status].label.toLowerCase()}". Sửa xong tin được quản trị viên duyệt lại.`
          : 'Tin được quản trị viên kiểm duyệt, sau đó bạn thanh toán phí đăng tin để tin hiển thị.'}
      />
      {old?.status === 'approved' && (
        <div className="mb-4">
          <Notice tone="amber">
            Tin này đang hiển thị. Khi bạn lưu, tin sẽ <b>tạm ẩn</b> cho tới khi quản trị viên duyệt lại nội dung mới; duyệt lại không mất thêm phí.
            Hồ sơ ứng viên đã nộp vẫn giữ nguyên.
          </Notice>
        </div>
      )}
      {old?.status === 'rejected' && old.rejectReason && (
        <div className="mb-4"><Notice tone="amber">Tin bị từ chối với lý do: <b>{old.rejectReason}</b>. Sửa lại rồi gửi để được xét lại.</Notice></div>
      )}
      {old?.status === 'awaiting_payment' && (
        <div className="mb-4"><Notice tone="amber">Tin đang chờ thanh toán. Nếu bạn sửa, tin phải duyệt lại rồi mới thanh toán được, và mã thanh toán cũ không còn dùng được.</Notice></div>
      )}
      <form onSubmit={onSubmit} className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="jf-title" className="label">Vị trí tuyển dụng</label>
            <input id="jf-title" name="title" required maxLength={200} className="input" defaultValue={old?.title} placeholder="Ví dụ: Nhân viên phục vụ ca tối" />
          </div>
          <div>
            <label htmlFor="jf-cat" className="label">Ngành nghề</label>
            {/* key: vẽ lại ô chọn khi danh sách ngành nghề tải xong, để ngành của tin đang sửa được chọn đúng */}
            <select id="jf-cat" key={categories.data ? 'loaded' : 'loading'} name="categoryId" required className="input" defaultValue={old?.categoryId}>
              {categories.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="jf-type" className="label">Hình thức làm việc</label>
            <select id="jf-type" name="employmentType" required className="input" defaultValue={old?.employmentType ?? 'part_time'}>
              <option value="part_time">Bán thời gian (làm lâu dài theo ca)</option>
              <option value="seasonal">Thời vụ (làm ngắn hạn theo đợt)</option>
            </select>
          </div>
          <div>
            <label htmlFor="jf-cv" className="label">Hồ sơ ứng tuyển</label>
            <select id="jf-cv" name="cvRequired" required className="input" defaultValue={String(old?.cvRequired ?? false)}>
              <option value="false">Không cần CV (chỉ cần thông tin trong hồ sơ)</option>
              <option value="true">Yêu cầu CV (ứng viên phải có file CV)</option>
            </select>
          </div>
          <div>
            <label htmlFor="jf-slots" className="label">Số lượng cần tuyển</label>
            <input id="jf-slots" name="slots" type="number" min={Math.max(1, initial?.accepted ?? 0)} max={500} defaultValue={old?.slots ?? 1} required className="input" />
            {!!initial?.accepted && <p className="mt-1 text-xs text-slate-500">Đã nhận {initial.accepted} người, không giảm xuống thấp hơn được.</p>}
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
            <input id="jf-min" name="salaryMin" type="number" min={1000} step={1000} required className="input" defaultValue={old?.salaryMin} placeholder="Tối thiểu" aria-label="Lương tối thiểu" />
            <input id="jf-max" name="salaryMax" type="number" min={1000} step={1000} required className="input" defaultValue={old?.salaryMax} placeholder="Tối đa" aria-label="Lương tối đa" />
            <select id="jf-unit" name="salaryUnit" className="input" aria-label="Đơn vị" defaultValue={old?.salaryUnit ?? 'hour'}>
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
          {/* Tin đã tính phí: hạn nộp chỉ xem (readOnly vẫn gửi giá trị đi cùng form, khác với disabled) */}
          <input id="jf-deadline" name="deadline" type="date" min={feeLocked ? undefined : tomorrow()} required readOnly={feeLocked} defaultValue={old?.deadline} className="input sm:w-60" />
          {feeLocked && <p className="mt-1 text-xs text-slate-500">Tin đã tính phí theo hạn nộp nên không đổi được hạn nộp.</p>}
        </div>
        <div>
          <label htmlFor="jf-desc" className="label">Mô tả công việc</label>
          <textarea id="jf-desc" name="description" rows={4} maxLength={5000} required className="input" defaultValue={initial?.description} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="jf-req" className="label">Yêu cầu (mỗi dòng một ý)</label>
            <textarea id="jf-req" name="requirements" rows={4} maxLength={3000} className="input" defaultValue={initial?.requirements ?? ''} placeholder={"Rảnh ít nhất 3 buổi tối mỗi tuần\nGiao tiếp tốt, đúng giờ"} />
          </div>
          <div>
            <label htmlFor="jf-ben" className="label">Quyền lợi (mỗi dòng một ý)</label>
            <textarea id="jf-ben" name="benefits" rows={4} maxLength={3000} className="input" defaultValue={initial?.benefits ?? ''} />
          </div>
        </div>

        <fieldset>
          <legend className="label">Loại tin</legend>
          {feeLocked ? (
            <p className="text-sm text-slate-600">
              <b className="text-slate-900">{JOB_TIER[tier].label}</b>. Tin đã tính phí theo loại tin nên không đổi được loại tin.
            </p>
          ) : pricing.error ? (
            <ErrorBox message={pricing.error} onRetry={pricing.reload} />
          ) : !pricing.data ? (
            <Loading />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {pricing.data.tiers.map(t => {
                  const on = tier === t.tier
                  const free = t.tier === 'standard' && pricing.data!.freePostAvailable
                  return (
                    <label
                      key={t.tier}
                      className={`flex cursor-pointer flex-col rounded-lg border p-4 ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:bg-slate-50'}`}
                    >
                      <span className="flex items-center gap-2">
                        <input type="radio" name="tier" value={t.tier} checked={on} onChange={() => setTier(t.tier)} />
                        <span className="font-semibold text-slate-900">{JOB_TIER[t.tier].label}</span>
                      </span>
                      <span className="mt-2 text-lg font-bold tabular-nums text-brand-700">
                        {free ? 'Miễn phí' : `${formatMoney(t.price)} đ`}
                        {free && <span className="ml-2 text-sm font-normal text-slate-500 line-through">{formatMoney(t.price)} đ</span>}
                      </span>
                      <span className="mt-1 text-sm text-slate-600">{JOB_TIER[t.tier].description}</span>
                    </label>
                  )
                })}
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Phí chỉ thu sau khi quản trị viên duyệt tin, thanh toán bằng chuyển khoản qua mã QR; tin bị từ chối không mất phí.
                {pricing.data.freePostAvailable && ' Mỗi tài khoản được đăng miễn phí một tin thường.'}
              </p>
            </>
          )}
        </fieldset>

        {error && <ErrorBox message={error} />}
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang gửi…' : old ? 'Lưu và gửi duyệt lại' : 'Gửi duyệt'}</button>
          <button type="button" className="btn btn-outline" onClick={() => navigate(-1)}>Hủy</button>
        </div>
      </form>
    </>
  )
}
