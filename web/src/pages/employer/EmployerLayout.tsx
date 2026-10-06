import { BadgeAlert, Clock, Lock, XCircle } from 'lucide-react'
import { createContext, useContext, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DashboardLayout, type NavItem } from '../../components/Layouts'
import { missingCompanyFields } from '../../lib/company'
import { employerApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'

/** Các trang vẫn dùng được khi doanh nghiệp chưa được xác minh. */
const ALWAYS_OPEN = ['/employer', '/employer/profile', '/employer/support', '/employer/feedback', '/employer/password']

const CompanyStatusContext = createContext<{ reload: () => void } | null>(null)

/** Trang Hồ sơ doanh nghiệp gọi reload() sau khi lưu, để dải thông báo và menu cập nhật theo. */
export function useCompanyStatus() {
  return useContext(CompanyStatusContext)
}

function Banner({ tone, icon, children }: { tone: 'amber' | 'red'; icon: ReactNode; children: ReactNode }) {
  const cls = tone === 'red' ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-900'
  return (
    <div className={`mb-6 flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${cls}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>{children}</div>
    </div>
  )
}

const profileLink = <Link to="/employer/profile" className="font-semibold underline">Cập nhật hồ sơ doanh nghiệp</Link>

/**
 * Khung các trang của nhà tuyển dụng. Tài khoản chưa được quản trị viên xác minh thì:
 * - mọi trang đều có dải thông báo cho biết đang ở bước nào (thiếu thông tin / chờ duyệt / bị từ chối);
 * - các chức năng tuyển dụng (tin tuyển dụng, ứng viên đã chốt, tin nhắn) bị khóa, chỉ còn Tổng quan,
 *   Hồ sơ doanh nghiệp, Liên hệ quản trị viên, Đổi mật khẩu.
 * Backend chặn thật ở các API đăng tin và chốt ứng viên; ở đây chỉ để người dùng biết phải làm gì.
 */
export default function EmployerLayout({ items }: { items: NavItem[] }) {
  const profile = useApi(() => employerApi.profile(), [])
  const { pathname } = useLocation()
  const p = profile.data
  const verified = !p || p.verificationStatus === 'verified'
  const missing = p ? missingCompanyFields(p) : []
  const blocked = !verified && !ALWAYS_OPEN.includes(pathname)

  let banner: ReactNode = null
  if (p && !verified) {
    banner = p.verificationStatus === 'rejected' ? (
      <Banner tone="red" icon={<XCircle className="h-5 w-5" />}>
        <b>Hồ sơ doanh nghiệp chưa được xác minh.</b> Lý do: {p.rejectReason ?? 'không rõ'}. Hãy sửa lại thông tin rồi lưu
        để gửi lại cho quản trị viên. {profileLink}
      </Banner>
    ) : missing.length > 0 ? (
      <Banner tone="amber" icon={<BadgeAlert className="h-5 w-5" />}>
        <b>Tài khoản chưa được xác minh.</b> Hồ sơ doanh nghiệp còn thiếu: {missing.join(', ')}. Điền đủ thì hồ sơ mới
        được gửi cho quản trị viên xét duyệt. {profileLink}
      </Banner>
    ) : (
      <Banner tone="amber" icon={<Clock className="h-5 w-5" />}>
        <b>Tài khoản đang chờ xác minh.</b> Hồ sơ doanh nghiệp đã đủ thông tin và đang chờ quản trị viên duyệt.
        Bạn sẽ nhận thông báo khi có kết quả; trong lúc chờ chưa dùng được các chức năng tuyển dụng.
      </Banner>
    )
  }

  return (
    <CompanyStatusContext.Provider value={{ reload: profile.reload }}>
      <DashboardLayout
        items={items}
        banner={banner}
        lockedPaths={verified ? [] : items.map(i => i.to).filter(to => !ALWAYS_OPEN.includes(to))}
        replaceContent={blocked ? (
          <div className="card flex flex-col items-center px-6 py-12 text-center">
            <Lock className="h-8 w-8 text-slate-400" />
            <p className="mt-3 font-semibold text-slate-900">Chức năng này dùng được sau khi tài khoản được xác minh</p>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Hoàn thiện hồ sơ doanh nghiệp và chờ quản trị viên duyệt để đăng tin tuyển dụng, chốt ứng viên và nhắn tin.
            </p>
            <Link to="/employer/profile" className="btn btn-primary mt-4">Tới hồ sơ doanh nghiệp</Link>
          </div>
        ) : undefined}
      />
    </CompanyStatusContext.Provider>
  )
}
