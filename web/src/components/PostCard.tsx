import { FileText, GraduationCap, MapPin, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatDate, formatMoney } from '../lib/format'
import { SALARY_UNIT_LABEL, SHIFT_LABEL } from '../lib/labels'
import type { TalentPost } from '../types'
import { Avatar, Chip } from './ui'

export function expectedSalaryText(p: Pick<TalentPost, 'expectedSalary' | 'salaryUnit'>) {
  return p.expectedSalary && p.salaryUnit
    ? `Mong muốn ${formatMoney(p.expectedSalary)} đ/${SALARY_UNIT_LABEL[p.salaryUnit]}`
    : 'Lương thỏa thuận'
}

/** Thẻ tin tìm việc của sinh viên (trang "Danh sách ứng viên", trang chủ). */
export default function PostCard({ post, footer }: { post: TalentPost; footer?: ReactNode }) {
  const study = [post.major, post.studyYear && `năm ${post.studyYear}`, post.school].filter(Boolean).join(' · ')
  return (
    <article className="card flex min-w-0 gap-4 p-4 transition-shadow hover:shadow-md sm:p-5">
      <Avatar role="student" userId={post.studentId} name={post.studentName} />
      <div className="min-w-0 flex-1">
        {/* Chỉ tin đã duyệt mới có trang chi tiết công khai */}
        {post.status === 'approved'
          ? <Link to={`/candidates/${post.id}`} className="font-semibold text-slate-900 hover:text-brand-700">{post.title}</Link>
          : <span className="font-semibold text-slate-900">{post.title}</span>}
        <p className="truncate text-sm text-slate-500">{post.studentName}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5 font-medium text-brand-700"><Wallet className="h-4 w-4" />{expectedSalaryText(post)}</span>
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-400" />{post.city}</span>
          {study && <span className="inline-flex min-w-0 items-center gap-1.5"><GraduationCap className="h-4 w-4 shrink-0 text-slate-400" /><span className="truncate">{study}</span></span>}
          {post.hasCv && <span className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-red-500" />Có CV</span>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Chip>{post.category}</Chip>
          {post.shifts.map(s => <Chip key={s}>Ca {SHIFT_LABEL[s].toLowerCase()}</Chip>)}
          <span className="ml-auto text-xs text-slate-400">Đăng {formatDate(post.postedAt)}</span>
        </div>
        {footer && <div className="mt-3 border-t border-slate-100 pt-3">{footer}</div>}
      </div>
    </article>
  )
}
