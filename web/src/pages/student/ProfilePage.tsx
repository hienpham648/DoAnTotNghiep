import { X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { missingProfileFields } from '../../lib/profile'
import { session } from '../../lib/session'
import { useApi } from '../../lib/useApi'
import type { StudentProfile } from '../../types'
import CvManager from './CvManager'

type DayShift = 'morning' | 'afternoon' | 'evening' | 'night'
const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] // 1 = Thứ Hai ... 7 = Chủ nhật
const DAY_SHIFTS: { value: DayShift; label: string }[] = [
  { value: 'morning', label: 'Sáng' },
  { value: 'afternoon', label: 'Chiều' },
  { value: 'evening', label: 'Tối' },
  { value: 'night', label: 'Đêm' },
]

type Form = Omit<StudentProfile, 'email' | 'cvFileName' | 'cvUploadedAt'>

export default function ProfilePage() {
  const navigate = useNavigate()
  // Trang đã dẫn tới đây (ví dụ trang chi tiết tin, khi sinh viên bấm "Tải CV lên trong trang Hồ sơ")
  const from = (useLocation().state as { from?: string } | null)?.from
  const loaded = useApi(() => studentApi.profile(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Nạp form một lần khi tải xong hồ sơ; về sau dữ liệu đổi (ví dụ tải CV) thì không ghi đè phần đang sửa dở
  useEffect(() => {
    if (!loaded.data || form) return
    const { email: _email, cvFileName: _cv, cvUploadedAt: _at, ...rest } = loaded.data
    setForm(rest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded.data])

  if (loaded.loading || (!form && !loaded.error)) return <Loading />
  if (loaded.error || !form) return <ErrorBox message={loaded.error} onRetry={loaded.reload} />

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm(f => (f ? { ...f, [key]: value } : f))
  }

  // Tính theo nội dung đang nhập, nên điền đủ là thông báo biến mất ngay
  const missing = missingProfileFields(form)

  const isFree = (day: number, shift: DayShift) => form.availability.some(a => a.day === day && a.shift === shift)

  function toggleFree(day: number, shift: DayShift) {
    set('availability', isFree(day, shift)
      ? form!.availability.filter(a => !(a.day === day && a.shift === shift))
      : [...form!.availability, { day, shift }])
  }

  function addSkill(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const s = skillInput.trim()
    if (s && !form!.skills.some(x => x.toLowerCase() === s.toLowerCase())) set('skills', [...form!.skills, s])
    setSkillInput('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const updated = await studentApi.updateProfile(form!)
      loaded.setData(() => updated)
      session.updateUser({ name: updated.fullName }) // tên trên thanh đầu trang đổi theo
      // Lưu xong thì chuyển trang: quay lại tin đang xem nếu vào từ trang ứng tuyển, ngược lại sang Tìm việc
      // (quay lại tin thì thay trang hồ sơ trong lịch sử, để nút "Quay lại" của trình duyệt không mở lại form)
      if (from) navigate(from, { replace: true, state: { notice: 'Đã lưu hồ sơ. Bạn có thể ứng tuyển ngay.' } })
      else navigate('/student/recommended', { state: { notice: 'Đã lưu hồ sơ. Đây là các việc phù hợp với lịch rảnh, thành phố và ngành học của bạn.' } })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader title="Hồ sơ của tôi" description="Nhà tuyển dụng sẽ xem thông tin này khi bạn ứng tuyển." />
      {missing.length > 0 && (
        <div className="mb-6">
          <Notice tone="amber">
            Hoàn thành hồ sơ để ứng tuyển và đăng tin tìm việc. Còn thiếu: <b>{missing.join(', ')}</b>.
          </Notice>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Thông tin cá nhân</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className="label">Họ và tên</label>
              <input id="p-name" required maxLength={100} className="input" value={form.fullName} onChange={e => set('fullName', e.target.value)} />
            </div>
            <div>
              <label htmlFor="p-email" className="label">Email</label>
              <input id="p-email" className="input bg-slate-50 text-slate-500" value={loaded.data?.email ?? ''} readOnly />
            </div>
            <div>
              <label htmlFor="p-phone" className="label">Số điện thoại <span className="text-red-500">*</span></label>
              <input id="p-phone" className="input" value={form.phone ?? ''} onChange={e => set('phone', e.target.value)} placeholder="0905 123 456" />
            </div>
            <div>
              <label htmlFor="p-dob" className="label">Ngày sinh</label>
              <input id="p-dob" type="date" className="input" value={form.dateOfBirth ?? ''} onChange={e => set('dateOfBirth', e.target.value || null)} />
            </div>
            <div>
              <label htmlFor="p-school" className="label">Trường <span className="text-red-500">*</span></label>
              <input id="p-school" className="input" value={form.school ?? ''} onChange={e => set('school', e.target.value)} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label htmlFor="p-major" className="label">Ngành học <span className="text-red-500">*</span></label>
                <input id="p-major" className="input" value={form.major ?? ''} onChange={e => set('major', e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-year" className="label">Năm <span className="text-red-500">*</span></label>
                <select id="p-year" className="input" value={form.studyYear ?? ''} onChange={e => set('studyYear', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">–</option>
                  {[1, 2, 3, 4, 5, 6, 7].map(y => <option key={y} value={y}>Năm {y}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="p-city" className="label">Thành phố đang ở <span className="text-red-500">*</span></label>
              <CitySelect id="p-city" className="input" value={form.city ?? ''} onChange={e => set('city', e.target.value || null)} placeholder="Chưa chọn" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="p-bio" className="label">Giới thiệu bản thân</label>
              <textarea id="p-bio" rows={3} maxLength={1000} className="input" value={form.bio ?? ''} onChange={e => set('bio', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Kỹ năng</h2>
          <div className="flex flex-wrap gap-2">
            {form.skills.map(s => (
              <span key={s} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pr-1.5 pl-3 text-sm text-brand-800">
                {s}
                <button type="button" onClick={() => set('skills', form.skills.filter(x => x !== s))} className="rounded-full p-0.5 hover:bg-brand-100" title={`Xóa ${s}`}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            {form.skills.length === 0 && <span className="text-sm text-slate-500">Chưa có kỹ năng nào.</span>}
          </div>
          <input
            id="p-skill"
            className="input mt-3"
            value={skillInput}
            maxLength={100}
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={addSkill}
            placeholder="Nhập kỹ năng rồi nhấn Enter"
          />
        </section>

        <section className="card p-6">
          <h2 className="font-semibold">Lịch rảnh trong tuần <span className="text-red-500">*</span></h2>
          <p className="mb-4 text-sm text-slate-500">Chọn các ca bạn có thể đi làm. Nhà tuyển dụng thấy lịch này khi xem hồ sơ của bạn.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-separate border-spacing-1 text-sm">
              <thead>
                <tr>
                  <th />
                  {DAYS.map(d => <th key={d} className="font-medium text-slate-500">{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {DAY_SHIFTS.map(({ value, label }) => (
                  <tr key={value}>
                    <th className="pr-2 text-left font-medium whitespace-nowrap text-slate-600">{label}</th>
                    {DAYS.map((dayLabel, i) => {
                      const on = isFree(i + 1, value)
                      return (
                        <td key={dayLabel}>
                          <button
                            type="button"
                            aria-pressed={on}
                            aria-label={`${label} ${dayLabel}`}
                            onClick={() => toggleFree(i + 1, value)}
                            className={`h-9 w-full rounded-md border text-xs font-medium ${
                              on ? 'border-brand-500 bg-brand-500 text-on-brand' : 'border-slate-200 bg-white text-transparent hover:bg-slate-50'
                            }`}
                          >
                            ✓
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">CV</h2>
          {loaded.data && (
            <CvManager
              profile={loaded.data}
              // Chỉ cập nhật phần CV, không ghi đè các ô đang sửa dở trong form
              onChange={updated => loaded.setData(prev => (prev ? { ...prev, cvFileName: updated.cvFileName, cvUploadedAt: updated.cvUploadedAt } : updated))}
            />
          )}
        </section>

        {error && <ErrorBox message={error} />}
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
        </div>
      </form>
    </>
  )
}
