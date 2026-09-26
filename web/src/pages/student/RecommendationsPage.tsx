import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import FlashNotice from '../../components/FlashNotice'
import JobCard from '../../components/JobCard'
import { EmptyState, ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { studentApi } from '../../lib/endpoints'
import { useApi } from '../../lib/useApi'
import type { Recommendations } from '../../types'

const MISSING_LABEL: Record<Recommendations['missing'][number], string> = {
  availability: 'lịch rảnh trong tuần',
  city: 'thành phố đang ở',
  major: 'ngành học',
}

// Màu thanh điểm theo mức phù hợp
function scoreColor(score: number) {
  if (score >= 80) return 'bg-emerald-500'
  if (score >= 60) return 'bg-brand-500'
  return 'bg-amber-500'
}

export default function RecommendationsPage() {
  const rec = useApi(() => studentApi.recommendations(), [])

  return (
    <>
      <FlashNotice />
      <PageHeader
        title="Gợi ý cho bạn"
        description="Việc đang tuyển phù hợp với lịch rảnh, thành phố và ngành học, kỹ năng trong hồ sơ của bạn."
      />

      {rec.loading ? (
        <Loading />
      ) : rec.error || !rec.data ? (
        <ErrorBox message={rec.error} onRetry={rec.reload} />
      ) : (
        <>
          {rec.data.missing.length > 0 && (
            <div className="mb-4">
              <Notice tone="amber">
                Bạn chưa điền {rec.data.missing.map(m => MISSING_LABEL[m]).join(', ')}, nên gợi ý chưa chính xác.{' '}
                <Link to="/student/profile" className="font-semibold underline">Cập nhật hồ sơ</Link>
              </Notice>
            </div>
          )}

          <p className="mb-4 text-xs text-slate-500">
            Cách tính điểm: 50% hợp lịch rảnh, 25% cùng thành phố, 25% hợp ngành học hoặc kỹ năng.
            Không gợi ý việc không trùng ca rảnh nào, việc ở thành phố khác và việc bạn đã ứng tuyển.
          </p>

          {rec.data.items.length === 0 ? (
            <EmptyState
              title="Chưa có việc nào phù hợp"
              description="Thử thêm ca rảnh trong tuần hoặc xem tất cả việc làm đang tuyển."
              action={<Link to="/jobs" className="btn btn-primary">Xem tất cả việc làm</Link>}
            />
          ) : (
            <div className="grid gap-4">
              {rec.data.items.map(({ job, score, reasons }) => (
                <JobCard
                  key={job.id}
                  job={job}
                  footer={
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <Sparkles className="h-4 w-4 shrink-0 text-brand-600" />
                        <div className="h-2 flex-1 rounded-full bg-slate-100">
                          <div className={`h-2 rounded-full ${scoreColor(score)}`} style={{ width: `${score}%` }} />
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-slate-900">Phù hợp {score}%</span>
                      </div>
                      {reasons.length > 0 && (
                        <p className="text-xs text-slate-600">{reasons.join(' · ')}</p>
                      )}
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
