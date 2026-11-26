import { lazy, Suspense, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { JobImages } from '../../components/JobImages'
import { shrinkImage } from '../../lib/images'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { employerApi, publicApi } from '../../lib/endpoints'
import type { LatLng } from '../../lib/geo'
import { estimateWeekly, formatMoney, formatWeekly } from '../../lib/format'
import { JOB_STATUS, JOB_TIER, SHIFT_LABEL, SHIFTS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import type { EmploymentType, FeeRules, JobEdit, JobTier, SalaryUnit, Shift } from '../../types'

// Bản đồ chỉ tải khi mở trang này (thư viện bản đồ khá nặng)
const LocationPicker = lazy(() => import('../../components/map/LocationPicker'))

// Ngày mai theo giờ máy, dạng yyyy-mm-dd (hạn nộp phải sau hôm nay)
function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Số ngày tin hiển thị nếu thanh toán hôm nay: hôm nay tới hết hạn nộp (tính cả hai ngày), từ 1 tới maxDays. */
function displayDays(deadline: string, maxDays: number) {
  if (!deadline) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const end = new Date(`${deadline}T00:00:00`)
  const days = Math.round((end.getTime() - today.getTime()) / 86_400_000) + 1
  return Math.max(1, Math.min(maxDays, days))
}

/** Phí ảnh, giống JobFees.imageFee ở backend: cộng từng ảnh, mỗi ảnh số đơn vị 100 KB làm tròn lên (ít nhất 1). Không có ảnh thì 0. */
function imageFee(sizes: number[], rules: FeeRules) {
  return sizes.reduce((sum, b) => sum + Math.max(1, Math.ceil(b / rules.imageUnitBytes)), 0) * rules.imagePrice
}

/** Dung lượng dễ đọc: dưới 1 MB ghi bằng KB, từ 1 MB ghi bằng MB. */
const size = (bytes: number) => bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`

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
            {rejected ? ' rồi lưu lại để gửi xét lại.' : ' để được xác minh nhanh hơn.'} Cần hỏi thêm thì gửi ở mục Góp ý.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/employer/profile" className="btn btn-primary">Cập nhật hồ sơ doanh nghiệp</Link>
            <Link to="/employer/feedback" className="btn btn-outline">Gửi góp ý</Link>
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
  // Chỉ sửa được tin chưa đăng: tin đã đóng, đang hiển thị hoặc đã tính phí thì máy chủ không cho lưu
  const { status } = job.data.job
  if (status === 'closed' || status === 'approved' || job.data.feeLocked) {
    return (
      <>
        <PageHeader title="Sửa tin tuyển dụng" />
        <Notice tone="amber">
          {status === 'closed' ? 'Tin đã đóng không sửa được. Bạn có thể đăng tin mới.'
            : 'Tin đã đăng nên không sửa được nữa. Muốn đổi nội dung, hãy đóng tin và đăng tin mới.'}
        </Notice>
        <Link to="/employer/jobs" className="btn btn-outline mt-4">Về danh sách tin</Link>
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
  const [deadline, setDeadline] = useState(old?.deadline ?? '')
  const [salaryMin, setSalaryMin] = useState(old ? String(old.salaryMin) : '')
  const [salaryMax, setSalaryMax] = useState(old ? String(old.salaryMax) : '')
  const [unit, setUnit] = useState<SalaryUnit>(old?.salaryUnit ?? 'hour')
  const [hours, setHours] = useState(old?.hoursPerShift != null ? String(old.hoursPerShift) : '')
  const [daysMin, setDaysMin] = useState(old?.daysMin ?? 3)
  const [daysMax, setDaysMax] = useState(old?.daysMax ?? 5)
  const weekly = estimateWeekly(Number(salaryMin), Number(salaryMax), unit, hours ? Number(hours) : null, daysMin, daysMax)
  // Ảnh đã có trên tin (đánh dấu bỏ thì xóa lúc lưu), và ảnh mới chọn (đã thu nhỏ, tải lên lúc lưu)
  const [removed, setRemoved] = useState<number[]>([])
  const [newImages, setNewImages] = useState<File[]>([])
  const [imageError, setImageError] = useState('')
  const imageInput = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const existingSizes = initial?.imageSizes ?? []
  const keptExisting = existingSizes.filter((_, i) => !removed.includes(i))
  const imageSizes = [...keptExisting, ...newImages.map(f => f.size)]
  const imageBytes = imageSizes.reduce((a, b) => a + b, 0)
  const imageCount = keptExisting.length + newImages.length
  const newPreviews = useMemo(() => newImages.map(f => URL.createObjectURL(f)), [newImages])

  async function addImages(list: FileList | null) {
    if (!list || !pricing.data) return
    const rules = pricing.data.rules
    setImageError('')
    const next = [...newImages]
    for (const f of Array.from(list)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { setImageError('Chỉ nhận ảnh JPG, PNG hoặc WebP.'); continue }
      if (keptExisting.length + next.length >= rules.maxImages) { setImageError(`Mỗi tin có tối đa ${rules.maxImages} ảnh.`); break }
      const small = await shrinkImage(f)
      if (small.size > rules.maxImageBytes) { setImageError(`Ảnh "${f.name}" lớn hơn ${rules.maxImageBytes / 1024 / 1024} MB.`); continue }
      next.push(small)
    }
    setNewImages(next)
    if (imageInput.current) imageInput.current.value = ''
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const sMin = Number(salaryMin)
    const sMax = Number(salaryMax)
    if (shifts.length === 0) return setError('Chọn ít nhất một ca làm việc.')
    if (sMax < sMin) return setError('Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.')
    if (daysMin > daysMax) return setError('Số buổi mỗi tuần: số đầu không được lớn hơn số sau.')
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
        salaryMin: sMin,
        salaryMax: sMax,
        salaryUnit: unit,
        hoursPerShift: unit === 'hour' && hours ? Number(hours) : null,
        daysMin,
        daysMax,
        employmentType: f.get('employmentType') as EmploymentType,
        tier,
        cvRequired: f.get('cvRequired') === 'true',
        shifts,
        slots: Number(f.get('slots')),
        deadline: String(f.get('deadline')),
        description: String(f.get('description')),
        requirements: String(f.get('requirements')),
        benefits: String(f.get('benefits')),
        targetMajors: String(f.get('targetMajors') ?? '').trim() || null,
      }
      const saved = old ? await employerApi.updateJob(old.id, body) : await employerApi.createJob(body)
      // Ảnh đổi sau khi lưu tin (lúc này tin đang chờ duyệt): bỏ ảnh đánh dấu xóa từ sau ra trước, rồi tải ảnh mới
      if (!feeLocked) {
        for (const i of [...removed].sort((a, b) => b - a)) await employerApi.removeJobImage(saved.id, i)
        if (newImages.length > 0) await employerApi.addJobImages(saved.id, newImages)
      }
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
          ? `Tin đang ở trạng thái "${JOB_STATUS[old.status].label.toLowerCase()}". Sửa xong tin được quản trị viên duyệt lại. Sau khi thanh toán, tin không sửa được nữa.`
          : 'Tin được quản trị viên kiểm duyệt, sau đó bạn thanh toán phí đăng tin để tin hiển thị.'}
      />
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
            Bản đồ tự ghim theo thành phố và địa chỉ đã nhập ở trên, để sinh viên ở gần tìm thấy tin qua mục "Việc gần tôi". Chưa đúng chỗ thì kéo ghim đỏ.
          </p>
          <Suspense fallback={<Loading text="Đang tải bản đồ…" />}>
            <LocationPicker value={position} onChange={setPosition} suggestedQuery={address ? `${address}, ${city}` : ''} auto={{ address, city }} />
          </Suspense>
        </fieldset>

        <fieldset>
          <legend className="label">Mức lương</legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <input id="jf-min" name="salaryMin" type="number" min={1000} step={1000} required className="input" value={salaryMin} onChange={e => setSalaryMin(e.target.value)} placeholder="Tối thiểu" aria-label="Lương tối thiểu" />
            <input id="jf-max" name="salaryMax" type="number" min={1000} step={1000} required className="input" value={salaryMax} onChange={e => setSalaryMax(e.target.value)} placeholder="Tối đa" aria-label="Lương tối đa" />
            <select id="jf-unit" name="salaryUnit" className="input" aria-label="Đơn vị" value={unit} onChange={e => setUnit(e.target.value as SalaryUnit)}>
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
                  className={`border px-4 py-1.5 text-sm ${on ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                >
                  {SHIFT_LABEL[s]}
                </button>
              )
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="label">Thời gian làm</legend>
          <div className="flex flex-wrap items-end gap-3">
            {unit === 'hour' && (
              <div>
                <label htmlFor="jf-hours" className="mb-1 block text-xs text-slate-500">Số giờ mỗi ca</label>
                <input id="jf-hours" type="number" min={0.5} max={12} step={0.5} required className="input w-28" value={hours} onChange={e => setHours(e.target.value)} placeholder="4" />
              </div>
            )}
            <div>
              <label htmlFor="jf-dmin" className="mb-1 block text-xs text-slate-500">Số buổi mỗi tuần</label>
              <div className="flex items-center gap-2">
                <select id="jf-dmin" className="input w-20" value={daysMin} onChange={e => { const d = Number(e.target.value); setDaysMin(d); if (daysMax < d) setDaysMax(d) }} aria-label="Số buổi ít nhất">
                  {[1, 2, 3, 4, 5, 6, 7].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <span className="text-sm text-slate-500">đến</span>
                <select id="jf-dmax" className="input w-20" value={daysMax} onChange={e => setDaysMax(Number(e.target.value))} aria-label="Số buổi nhiều nhất">
                  {/* Nhiều nhất không được nhỏ hơn ít nhất */}
                  {[1, 2, 3, 4, 5, 6, 7].map(d => <option key={d} value={d} disabled={d < daysMin}>{d}</option>)}
                </select>
                <span className="text-sm text-slate-500">buổi</span>
              </div>
            </div>
          </div>
          {weekly && (
            <p className="mt-2 text-sm text-slate-600">Ước tính thu nhập: <b className="text-brand-700">{formatWeekly(weekly.min, weekly.max)}</b></p>
          )}
        </fieldset>

        <div>
          <label htmlFor="jf-deadline" className="label">Hạn nộp hồ sơ</label>
          {/* Tin đã tính phí: hạn nộp chỉ xem (readOnly vẫn gửi giá trị đi cùng form, khác với disabled) */}
          <input id="jf-deadline" name="deadline" type="date" min={feeLocked ? undefined : tomorrow()} required readOnly={feeLocked} value={deadline} onChange={e => setDeadline(e.target.value)} className="input sm:w-60" />
          {feeLocked && <p className="mt-1 text-xs text-slate-500">Tin đã tính phí theo hạn nộp nên không đổi được hạn nộp.</p>}
        </div>
        <div>
          <label htmlFor="jf-majors" className="label">Ngành học phù hợp (không bắt buộc)</label>
          <input id="jf-majors" name="targetMajors" maxLength={300} className="input" defaultValue={initial?.targetMajors ?? ''}
            placeholder="Ví dụ: Marketing, Quản trị kinh doanh, Truyền thông" />
          <p className="mt-1 text-xs text-slate-500">Cách nhau bằng dấu phẩy. Sinh viên đang học đúng ngành này được gợi ý tin của bạn trước, và bạn thấy họ ở đầu mục Tìm ứng viên.</p>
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
          <legend className="label">Ảnh đính kèm (không bắt buộc)</legend>
          {feeLocked ? (
            initial && initial.imageSizes.length > 0
              ? <JobImages jobId={initial.job.id} count={initial.imageSizes.length} size="sm" />
              : <p className="text-sm text-slate-500">Tin chưa có ảnh. Tin đã tính phí nên không đổi được ảnh.</p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {initial && initial.imageSizes.length > 0 && (
                  <JobImages jobId={initial.job.id} count={initial.imageSizes.length} size="sm" hidden={removed}
                    onRemove={i => setRemoved(r => [...r, i])} />
                )}
                {newPreviews.map((url, i) => (
                  <div key={url} className="relative h-20 w-20 overflow-hidden border border-slate-200">
                    <img src={url} alt={`Ảnh mới ${i + 1}`} className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setNewImages(list => list.filter((_, k) => k !== i))}
                      className="absolute top-1 right-1 bg-slate-900/70 px-1 text-xs text-[#fff] hover:bg-slate-900">×</button>
                  </div>
                ))}
              </div>
              <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden"
                onChange={e => void addImages(e.target.files)} />
              <button type="button" className="btn btn-outline btn-sm" disabled={!pricing.data || imageCount >= (pricing.data?.rules.maxImages ?? 5)}
                onClick={() => imageInput.current?.click()}>
                Thêm ảnh
              </button>
              {pricing.data && (
                <p className="text-xs text-slate-500">
                  Tối đa {pricing.data.rules.maxImages} ảnh JPG, PNG, WebP. Ảnh tự thu nhỏ trước khi tải lên.
                  Mỗi ảnh {formatMoney(pricing.data.rules.imagePrice)} đ cho mỗi {Math.round(pricing.data.rules.imageUnitBytes / 1024)} KB, làm tròn lên (ảnh dưới {Math.round(pricing.data.rules.imageUnitBytes / 1024)} KB tính {formatMoney(pricing.data.rules.imagePrice)} đ).
                  Đang chọn {imageCount} ảnh, {size(imageBytes)}{imageCount > 0 && `, phí ảnh ${formatMoney(imageFee(imageSizes, pricing.data.rules))} đ`}.
                </p>
              )}
              {imageError && <p className="text-sm text-red-600">{imageError}</p>}
            </div>
          )}
        </fieldset>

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
              {(() => {
                const rules = pricing.data.rules
                const days = displayDays(deadline, rules.maxDays)
                const fee = (perDay: number) => Math.max(rules.minFee, perDay * days + imageFee(imageSizes, rules))
                const freeOk = (t: JobTier) => t === 'standard' && pricing.data!.freePostAvailable
                  && days > 0 && days <= rules.freePostMaxDays && imageCount === 0
                const chosen = pricing.data.tiers.find(t => t.tier === tier)
                return (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {pricing.data.tiers.map(t => {
                        const on = tier === t.tier
                        const free = freeOk(t.tier)
                        return (
                          <label
                            key={t.tier}
                            className={`flex cursor-pointer flex-col rounded-lg border p-4 ${on ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:bg-slate-50'}`}
                          >
                            <span className="flex items-center gap-2">
                              <input type="radio" name="tier" value={t.tier} checked={on} onChange={() => setTier(t.tier)} />
                              <span className="font-semibold text-slate-900">{JOB_TIER[t.tier].label}</span>
                            </span>
                            <span className="mt-2 text-lg font-bold tabular-nums text-brand-700">{formatMoney(t.perDay)} đ<span className="text-sm font-normal text-slate-500"> / ngày</span></span>
                            <span className="mt-1 text-sm text-slate-600">{JOB_TIER[t.tier].description}</span>
                            {days > 0 && (
                              <span className="mt-2 text-sm text-slate-700">
                                Khoảng <b className="tabular-nums">{free ? 'Miễn phí' : `${formatMoney(fee(t.perDay))} đ`}</b> cho {days} ngày
                              </span>
                            )}
                          </label>
                        )
                      })}
                    </div>
                    <div className="mt-3 border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      {days === 0 || !chosen ? (
                        <p className="text-slate-600">Chọn hạn nộp hồ sơ để xem phí dự kiến.</p>
                      ) : freeOk(tier) ? (
                        <p className="text-slate-700">
                          <b className="text-emerald-700">Miễn phí</b>: đây là tin thường đầu tiên của tài khoản, hiển thị {days} ngày và không đăng ảnh.
                        </p>
                      ) : (
                        <p className="text-slate-700">
                          Phí dự kiến <b className="tabular-nums text-slate-900">{formatMoney(fee(chosen.perDay))} đ</b>
                          {' = '}{days} ngày × {formatMoney(chosen.perDay)} đ
                          {imageCount > 0 && <> + {imageCount} ảnh {formatMoney(imageFee(imageSizes, rules))} đ</>}
                          {fee(chosen.perDay) === rules.minFee && chosen.perDay * days + imageFee(imageSizes, rules) < rules.minFee && ` (phí thấp nhất ${formatMoney(rules.minFee)} đ)`}.
                          {pricing.data.freePostAvailable && tier === 'standard' && (days > rules.freePostMaxDays || imageCount > 0) &&
                            ` Tin thường đầu tiên chỉ miễn phí khi hiển thị tối đa ${rules.freePostMaxDays} ngày và không đăng ảnh.`}
                        </p>
                      )}
                    </div>
                  </>
                )
              })()}
              <p className="mt-2 text-sm text-slate-500">
                Phí tính theo số ngày tin hiển thị (từ lúc thanh toán tới hết hạn nộp, tối đa {pricing.data.rules.maxDays} ngày) và dung lượng ảnh, thu sau khi quản trị viên duyệt tin,
                thanh toán bằng chuyển khoản qua mã QR. Tin bị từ chối không mất phí.
                {pricing.data.freePostAvailable && ` Mỗi tài khoản được đăng miễn phí một tin thường hiển thị tối đa ${pricing.data.rules.freePostMaxDays} ngày.`}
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
