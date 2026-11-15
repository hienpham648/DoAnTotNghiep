import { BadgeCheck, Clock, XCircle } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import AvatarUploader from '../../components/AvatarUploader'
import CitySelect from '../../components/CitySelect'
import { errorMessage } from '../../lib/api'
import { COMPANY_SIZES } from '../../lib/labels'
import { useCompanyStatus } from './EmployerLayout'
import { employerApi, publicApi } from '../../lib/endpoints'
import { session } from '../../lib/session'
import { useApi } from '../../lib/useApi'
import type { CompanyProfile, CompanySize } from '../../types'
import { isValidPhone, PHONE_HINT } from '../../lib/phone'

type Form = Omit<CompanyProfile, 'accountEmail' | 'verificationStatus' | 'rejectReason'>


function VerificationBanner({ profile }: { profile: CompanyProfile }) {
  if (profile.verificationStatus === 'verified') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <b>Đã xác minh.</b> Nếu đổi tên doanh nghiệp hoặc mã số thuế, hồ sơ sẽ cần quản trị viên xác minh lại.
        </div>
      </div>
    )
  }
  if (profile.verificationStatus === 'rejected') {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <b>Chưa được xác minh.</b> Lý do: {profile.rejectReason ?? 'không rõ'}. Hãy bổ sung thông tin rồi bấm Lưu để gửi lại cho quản trị viên.
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Clock className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <b>Đang chờ xác minh.</b> Điền đủ các ô có dấu * (mã số thuế hoặc CCCD, địa chỉ, thành phố, người phụ trách,
        số điện thoại) rồi bấm Lưu, hồ sơ sẽ được gửi cho quản trị viên xét duyệt.
      </div>
    </div>
  )
}

export default function CompanyProfilePage() {
  const loaded = useApi(() => employerApi.profile(), [])
  const categories = useApi(() => publicApi.categories(), [])
  const [form, setForm] = useState<Form | null>(null)
  const companyStatus = useCompanyStatus()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loaded.data) return
    const { accountEmail: _a, verificationStatus: _v, rejectReason: _r, ...rest } = loaded.data
    setForm(rest)
  }, [loaded.data])

  if (loaded.loading || (!form && !loaded.error)) return <Loading />
  if (loaded.error || !form || !loaded.data) return <ErrorBox message={loaded.error} onRetry={loaded.reload} />
  const profile = loaded.data

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setSaved(false)
    setForm(f => (f ? { ...f, [key]: value } : f))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (form!.phone && !isValidPhone(form!.phone)) return setError('Số điện thoại không hợp lệ. ' + PHONE_HINT)
    setSaving(true)
    try {
      const updated = await employerApi.updateProfile(form!)
      loaded.setData(() => updated)
      companyStatus?.reload() // dải thông báo và menu bị khóa cập nhật theo
      session.updateUser({ name: updated.companyName }) // tên trên thanh đầu trang đổi theo
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  // Ô nhập chung: giá trị null hiển thị là chuỗi rỗng
  const text = (key: keyof Form) => ({
    value: (form[key] as string | null) ?? '',
    onChange: (e: { target: { value: string } }) => set(key, e.target.value as never),
  })

  return (
    <>
      <PageHeader
        title="Hồ sơ doanh nghiệp"
        description="Thông tin hiển thị cho sinh viên trên trang doanh nghiệp và các tin tuyển dụng."
        action={<Link to={`/companies/${session.get()?.user.id}`} className="btn btn-outline">Xem trang công khai</Link>}
      />

      <AvatarUploader hint="Logo hoặc ảnh của doanh nghiệp, hiện trên tin tuyển dụng, trang công ty và tin nhắn." />

      <form onSubmit={onSubmit} className="space-y-6">
        <VerificationBanner profile={profile} />

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Thông tin doanh nghiệp</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="cp-name" className="label">Tên cửa hàng / doanh nghiệp <span className="text-red-500">*</span></label>
              <input id="cp-name" required maxLength={200} className="input" {...text('companyName')} />
            </div>
            <div>
              <label htmlFor="cp-tax" className="label">Mã số thuế <span className="text-red-500">*</span></label>
              <input
                id="cp-tax"
                required
                maxLength={14}
                inputMode="numeric"
                pattern="\d{10}(-\d{3})?|\d{12}"
                title="Mã số thuế 10 số (hoặc 10 số kèm -3 số của chi nhánh), hoặc số CCCD 12 số"
                className="input"
                placeholder="Nhập MST công ty hoặc CCCD"
                {...text('taxCode')}
              />
            </div>
            <div>
              <label htmlFor="cp-industry" className="label">Lĩnh vực</label>
              <select id="cp-industry" className="input" value={form.industry ?? ''} onChange={e => set('industry', e.target.value || null)}>
                <option value="">Chưa chọn</option>
                {categories.data?.map(c => <option key={c.id}>{c.name}</option>)}
                {/* Lĩnh vực nhập tay trước đây, không có trong danh mục: vẫn giữ để không mất */}
                {form.industry && categories.data && !categories.data.some(c => c.name === form.industry) && (
                  <option>{form.industry}</option>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="cp-size" className="label">Quy mô</label>
              <select id="cp-size" className="input" value={form.companySize ?? ''} onChange={e => set('companySize', (e.target.value || null) as CompanySize | null)}>
                <option value="">Chưa chọn</option>
                {COMPANY_SIZES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cp-website" className="label">Website / Fanpage</label>
              <input id="cp-website" maxLength={255} className="input" placeholder="viecsv@gmail.com" {...text('website')} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cp-desc" className="label">Giới thiệu</label>
              <textarea id="cp-desc" rows={4} maxLength={2000} className="input" placeholder="Giới thiệu ngắn về cửa hàng, môi trường làm việc, chế độ cho sinh viên…" {...text('description')} />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Địa chỉ</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="cp-address" className="label">Địa chỉ <span className="text-red-500">*</span></label>
              <input id="cp-address" required maxLength={255} className="input" placeholder="Số nhà, đường, quận" {...text('address')} />
            </div>
            <div>
              <label htmlFor="cp-city" className="label">Thành phố <span className="text-red-500">*</span></label>
              <CitySelect id="cp-city" required className="input" value={form.city ?? ''} onChange={e => set('city', e.target.value || null)} placeholder="Chưa chọn" />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Liên hệ tuyển dụng</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cp-contact" className="label">Người phụ trách <span className="text-red-500">*</span></label>
              <input id="cp-contact" required maxLength={100} className="input" {...text('contactName')} />
            </div>
            <div>
              <label htmlFor="cp-phone" className="label">Số điện thoại <span className="text-red-500">*</span></label>
              <input id="cp-phone" required inputMode="tel" maxLength={20} className="input" placeholder="0236 3 812 345" {...text('phone')} />
            </div>
            <div>
              <label htmlFor="cp-email" className="label">Email liên hệ</label>
              <input id="cp-email" type="email" maxLength={255} className="input" placeholder="tuyendung@cuahang.vn" {...text('contactEmail')} />
            </div>
            <div>
              <label htmlFor="cp-account" className="label">Email đăng nhập</label>
              <input id="cp-account" className="input bg-slate-50 text-slate-500" value={profile.accountEmail} readOnly />
              <p className="mt-1 text-xs text-slate-500">Dùng để đăng nhập, không hiển thị công khai.</p>
            </div>
          </div>
        </section>

        {error && <ErrorBox message={error} />}
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
          {saved && <Notice>Đã lưu hồ sơ doanh nghiệp.</Notice>}
        </div>
      </form>
    </>
  )
}
