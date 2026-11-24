import { UserCheck, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader, KindBadge } from '../../components/ui'
import AvatarUploader from '../../components/AvatarUploader'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { missingProfileFields } from '../../lib/profile'
import { session } from '../../lib/session'
import { useApi } from '../../lib/useApi'
import type { StudentProfile } from '../../types'
import CvManager from './CvManager'
import DossierSection from './DossierSection'
import { isValidPhone, PHONE_HINT } from '../../lib/phone'

/** Bật / tắt cho nhà tuyển dụng tìm thấy hồ sơ ở mục Tìm ứng viên; có hiệu lực ngay, không cần bấm Lưu. */
function SearchableToggle({ value, complete, onChange }: { value: boolean; complete: boolean; onChange: (p: StudentProfile) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function toggle() {
    setError('')
    setBusy(true)
    try {
      onChange(await studentApi.setSearchable(!value))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card mb-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-semibold" id="searchable-label">Cho phép nhà tuyển dụng tìm thấy hồ sơ</h2>
          <p className="mt-1 text-sm text-slate-600">
            Nhà tuyển dụng đã xác minh xem được hồ sơ, CV, số điện thoại, email và mời bạn ứng tuyển.
            {value && !complete && ' Cần điền đủ các ô bắt buộc.'}
          </p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-labelledby="searchable-label"
          disabled={busy}
          onClick={() => void toggle()}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${value ? 'bg-brand-600' : 'bg-slate-300'}`}
        >
          <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </div>
    </section>
  )
}

/**
 * Báo ngay khi hồ sơ lần đầu đủ thông tin (và đang bật cho nhà tuyển dụng tìm thấy): hồ sơ sẽ hiện ở mục Tìm ứng viên,
 * kèm nút tắt luôn tại chỗ. Bấm nút nào cũng đi tiếp tới trang sau khi lưu.
 */
function DiscoverableDialog({ onKeep, onTurnOff }: { onKeep: () => void; onTurnOff: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function turnOff() {
    setError('')
    setBusy(true)
    try {
      await onTurnOff()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="discover-title" className="card w-full max-w-lg space-y-4 p-6 shadow-xl">
        <h2 id="discover-title" className="flex items-center gap-2 text-lg font-semibold">
          <UserCheck className="h-5 w-5 text-brand-600" />Hồ sơ của bạn sẽ hiện cho nhà tuyển dụng
        </h2>
        <p className="text-sm text-slate-700">
          Hồ sơ đã đủ thông tin nên các nhà tuyển dụng đã xác minh tìm thấy được bạn ở mục <b>Tìm ứng viên</b>:
          họ xem được hồ sơ, CV, <b>số điện thoại, email</b> và có thể mời bạn ứng tuyển.
        </p>
        <p className="text-sm text-slate-700">
          Không muốn thì tắt ngay bên dưới, hoặc tắt lúc nào cũng được ở ô <b>Cho phép nhà tuyển dụng tìm thấy hồ sơ</b> đầu trang Hồ sơ.
        </p>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">ViệcSV không bao giờ yêu cầu bạn đóng phí để được nhận việc.</p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <button type="button" className="btn btn-primary sm:flex-1" disabled={busy} onClick={onKeep}>Đồng ý hiển thị</button>
          <button type="button" className="btn btn-outline sm:flex-1" disabled={busy} onClick={() => void turnOff()}>
            {busy ? 'Đang tắt…' : 'Tắt hiển thị hồ sơ'}
          </button>
        </div>
      </div>
    </div>
  )
}

type Form = Omit<StudentProfile, 'email' | 'cvFileName' | 'cvUploadedAt' | 'searchable' | 'schoolVerified'>

export default function ProfilePage() {
  const navigate = useNavigate()
  // Trang đã dẫn tới đây (ví dụ trang chi tiết tin, khi sinh viên bấm "Tải CV lên trong trang Hồ sơ")
  const from = (useLocation().state as { from?: string } | null)?.from
  const loaded = useApi(() => studentApi.profile(), [])
  const [form, setForm] = useState<Form | null>(null)
  const [skillInput, setSkillInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  // Hồ sơ vừa đủ thông tin lần đầu: hỏi trước khi chuyển trang
  const [discoverable, setDiscoverable] = useState(false)

  // Nạp form một lần khi tải xong hồ sơ; về sau dữ liệu đổi (ví dụ tải CV) thì không ghi đè phần đang sửa dở
  useEffect(() => {
    if (!loaded.data || form) return
    const { email: _email, cvFileName: _cv, cvUploadedAt: _at, searchable: _s, schoolVerified: _v, ...rest } = loaded.data
    setForm(rest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded.data])

  if (loaded.loading || (!form && !loaded.error)) return <Loading />
  if (loaded.error || !form) return <ErrorBox message={loaded.error} onRetry={loaded.reload} />

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm(f => (f ? { ...f, [key]: value } : f))
  }

  // Tính theo nội dung đang nhập, nên điền đủ là thông báo biến mất ngay
  // Ngành học và năm học chỉ có với tài khoản đăng ký bằng email trường (.edu.vn)
  const schoolStudent = loaded.data?.schoolVerified ?? false
  const missing = missingProfileFields(form, schoolStudent)
  const kind = form.profileKind

  function addSkill(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const s = skillInput.trim()
    if (s && !form!.skills.some(x => x.toLowerCase() === s.toLowerCase())) set('skills', [...form!.skills, s])
    setSkillInput('')
  }

  // Lưu xong thì chuyển trang: quay lại tin đang xem nếu vào từ trang ứng tuyển, ngược lại sang Tìm việc
  // (quay lại tin thì thay trang hồ sơ trong lịch sử, để nút "Quay lại" của trình duyệt không mở lại form)
  function leave() {
    if (from) navigate(from, { replace: true, state: { notice: 'Đã lưu hồ sơ. Bạn có thể ứng tuyển ngay.' } })
    else navigate('/jobs', { state: { notice: 'Đã lưu hồ sơ.' } })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (form!.phone && !isValidPhone(form!.phone)) return setError('Số điện thoại không hợp lệ. ' + PHONE_HINT)
    setSaving(true)
    const wasComplete = loaded.data ? missingProfileFields(loaded.data, loaded.data.schoolVerified).length === 0 : true
    try {
      const updated = await studentApi.updateProfile(schoolStudent
        ? { ...form!, profileKind: null, graduationYear: null }
        : { ...form!, major: kind === 'graduate' ? form!.major : null, studyYear: null, school: kind === 'graduate' ? form!.school : null, graduationYear: kind === 'graduate' ? form!.graduationYear : null })
      loaded.setData(() => updated)
      session.updateUser({ name: updated.fullName }) // tên trên thanh đầu trang đổi theo
      if (!wasComplete && missingProfileFields(updated, updated.schoolVerified).length === 0 && updated.searchable) setDiscoverable(true)
      else leave()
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
            Hoàn thành hồ sơ để ứng tuyển. Còn thiếu: <b>{missing.join(', ')}</b>.
          </Notice>
        </div>
      )}

      {discoverable && (
        <DiscoverableDialog
          onKeep={leave}
          onTurnOff={async () => {
            await studentApi.setSearchable(false)
            leave()
          }}
        />
      )}
      <AvatarUploader />
      {loaded.data && (
        <div className="card flex items-start gap-3 p-4 text-sm">
          {loaded.data.schoolVerified ? (
            <>
              <KindBadge kind="student" />
              <p className="text-slate-600">Tài khoản của bạn đăng ký bằng email trường nên có huy hiệu Sinh viên. Nhà tuyển dụng sẽ ưu tiên xem hồ sơ của bạn trước.</p>
            </>
          ) : (
            <p className="text-slate-600">
              Huy hiệu <b>Sinh viên</b> chỉ dành cho tài khoản đăng ký bằng email trường (đuôi .edu.vn hoặc .udn.vn). Tài khoản của bạn dùng email cá nhân nên hãy chọn bên dưới là <b>Đã tốt nghiệp</b> hoặc <b>Tự do</b>.
            </p>
          )}
        </div>
      )}
      {loaded.data && (
        <SearchableToggle
          value={loaded.data.searchable}
          complete={missingProfileFields(loaded.data, loaded.data.schoolVerified).length === 0}
          onChange={updated => loaded.setData(prev => (prev ? { ...prev, searchable: updated.searchable } : updated))}
        />
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Thông tin cá nhân</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className="label">Họ và tên <span className="text-red-500">*</span></label>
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
              <label htmlFor="p-dob" className="label">Ngày sinh <span className="text-red-500">*</span></label>
              <input id="p-dob" type="date" className="input" value={form.dateOfBirth ?? ''} onChange={e => set('dateOfBirth', e.target.value || null)} />
            </div>
            {!schoolStudent && (
              <div className="sm:col-span-2">
                <span className="label">Bạn là <span className="text-red-500">*</span></span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Loại tài khoản">
                  {([['graduate', 'Đã tốt nghiệp'], ['free', 'Tự do']] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={kind === value}
                      onClick={() => set('profileKind', value)}
                      className={`border px-4 py-2 text-sm font-medium ${kind === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {(schoolStudent || kind === 'graduate') && (
              <div>
                <label htmlFor="p-school" className="label">Trường <span className="text-red-500">*</span></label>
                <input id="p-school" className="input" value={form.school ?? ''} onChange={e => set('school', e.target.value)} />
              </div>
            )}
            {kind === 'graduate' && !schoolStudent && (
              <div>
                <label htmlFor="p-gmajor" className="label">Ngành đã học <span className="text-red-500">*</span></label>
                <input id="p-gmajor" className="input" value={form.major ?? ''} onChange={e => set('major', e.target.value)} />
              </div>
            )}
            {kind === 'graduate' && !schoolStudent && (
              <div>
                <label htmlFor="p-grad" className="label">Năm tốt nghiệp <span className="text-red-500">*</span></label>
                <input id="p-grad" type="number" min={1980} max={2100} className="input" value={form.graduationYear ?? ''} onChange={e => set('graduationYear', e.target.value ? Number(e.target.value) : null)} placeholder="2024" />
              </div>
            )}
            {schoolStudent && <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label htmlFor="p-major" className="label">Ngành học <span className="text-red-500">*</span></label>
                <input id="p-major" className="input" value={form.major ?? ''} onChange={e => set('major', e.target.value)} />
              </div>
              <div>
                <label htmlFor="p-year" className="label">Năm <span className="text-red-500">*</span></label>
                <select id="p-year" className="input" value={form.studyYear ?? ''} onChange={e => set('studyYear', e.target.value ? Number(e.target.value) : null)}>
                  <option value="">-</option>
                  {[1, 2, 3, 4, 5, 6, 7].map(y => <option key={y} value={y}>Năm {y}</option>)}
                </select>
              </div>
            </div>}
            <div>
              <label htmlFor="p-city" className="label">Thành phố đang ở <span className="text-red-500">*</span></label>
              <CitySelect id="p-city" className="input" value={form.city ?? ''} onChange={e => set('city', e.target.value || null)} placeholder="Chưa chọn" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="p-bio" className="label">Giới thiệu bản thân <span className="text-red-500">*</span></label>
              <textarea id="p-bio" rows={3} maxLength={1000} className="input" value={form.bio ?? ''} onChange={e => set('bio', e.target.value)} />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Kỹ năng <span className="text-red-500">*</span></h2>
          <div className="flex flex-wrap gap-2">
            {form.skills.map(s => (
              <span key={s} className="inline-flex items-center gap-1 bg-brand-50 py-1 pr-1.5 pl-3 text-sm text-brand-800">
                {s}
                <button type="button" onClick={() => set('skills', form.skills.filter(x => x !== s))} className="p-0.5 hover:bg-brand-100" title={`Xóa ${s}`}>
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

      {/* Hồ sơ giấy tờ có nút lưu riêng, nằm ngoài form trên để "Lưu hồ sơ" không chuyển trang khi đang nhập giấy tờ */}
      <DossierSection hasCv={!!loaded.data?.cvFileName} />
    </>
  )
}
