import { CircleAlert, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { studentApi } from '../lib/endpoints'
import { useApi } from '../lib/useApi'

/** Màu theo mức phù hợp: từ 75% xanh lá, từ 50% tím, thấp hơn xám. */
function tone(score: number) {
  return score >= 75 ? 'bg-emerald-50 text-emerald-700' : score >= 50 ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'
}

/** Nhãn "Phù hợp 82%". */
export function MatchScore({ score }: { score: number }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${tone(score)}`}>
      <Target className="h-3.5 w-3.5" />Phù hợp {score}%
    </span>
  )
}

/**
 * Độ phù hợp của sinh viên đang đăng nhập với một tin (trang chi tiết tin), giống "mức độ phù hợp" của TopCV:
 * điểm, các điểm cộng và điều còn thiếu. Chỉ hiện cho sinh viên.
 */
export function MatchBox({ jobId }: { jobId: number }) {
  const { user } = useAuth()
  const student = user?.role === 'student'
  const match = useApi(() => (student ? studentApi.match(jobId) : Promise.resolve(null)), [jobId, student])
  const m = match.data
  if (!student || !m) return null
  return (
    <section className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Mức độ phù hợp với bạn</h2>
        <MatchScore score={m.score} />
      </div>
      {m.reasons.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-slate-700">
          {m.reasons.map(r => <li key={r} className="flex gap-1.5"><span className="text-emerald-600">✓</span>{r}</li>)}
        </ul>
      )}
      {m.gaps.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-amber-700">
          {m.gaps.map(g => <li key={g} className="flex gap-1.5"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{g}</li>)}
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-500">
        <Link to="/student/recommended" className="text-brand-700 hover:underline">Tùy chỉnh gợi ý</Link>
      </p>
    </section>
  )
}
