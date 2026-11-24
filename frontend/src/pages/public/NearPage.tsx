import { LogIn, MapPinned } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

/**
 * "Việc gần tôi" (/jobs/near): chức năng gộp với gợi ý việc làm nên cần biết ngành học, kỹ năng, ca làm của sinh viên.
 * Sinh viên đã đăng nhập: chuyển tới trang "Việc làm phù hợp quanh bạn". Khách: mời đăng nhập.
 */
export default function NearPage() {
  const { user } = useAuth()
  const { search } = useLocation()
  if (user?.role === 'student') return <Navigate to={`/student/recommended${search}`} replace />

  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700"><MapPinned className="h-7 w-7" /></span>
        <h1 className="mt-4 text-xl font-bold">Việc gần tôi</h1>
        {user ? (
          <p className="mt-2 text-slate-600">Chức năng này dành cho tài khoản sinh viên.</p>
        ) : (
          <>
            <p className="mt-2 text-slate-600">Hãy đăng nhập để sử dụng chức năng này.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/login" state={{ from: '/student/recommended' }} className="btn btn-primary"><LogIn className="h-4 w-4" />Đăng nhập</Link>
              <Link to="/register" className="btn btn-outline">Tạo tài khoản</Link>
            </div>
          </>
        )}
        <p className="mt-6 text-sm"><Link to="/jobs" className="font-medium text-brand-700 hover:underline">Xem tất cả việc làm</Link></p>
      </div>
    </div>
  )
}
