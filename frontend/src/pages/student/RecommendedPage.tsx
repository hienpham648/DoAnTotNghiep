import { SlidersHorizontal } from 'lucide-react'
import { useState, type FormEvent, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import { MatchScore } from '../../components/Match'
import { ServiceRatingButton } from '../../components/ServiceRating'
import { EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { SHIFT_LABEL } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { JobPrefs, Shift } from '../../types'

const SHIFTS: Shift[] = ['morning', 'afternoon', 'evening', 'night']

/** Tùy chỉnh gợi ý: ca muốn làm (không bắt buộc). */
function PrefsForm({ prefs, onSaved, onClose }: { prefs: JobPrefs; onSaved: () => void; onClose: () => void }) {
  const [shifts, setShifts] = useState<Shift[]>(prefs.shifts)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await studentApi.saveJobPrefs({ shifts })
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="card mb-4 space-y-4 p-4">
      <div>
        <span className="label">Ca muốn làm</span>
        <div className="flex flex-wrap gap-2">
          {SHIFTS.map(s => {
            const on = shifts.includes(s)
            return (
              <button key={s} type="button" aria-pressed={on}
                onClick={() => setShifts(list => (on ? list.filter(x => x !== s) : [...list, s]))}
                className={`btn btn-sm ${on ? 'btn-primary' : 'btn-outline'}`}>
                Ca {SHIFT_LABEL[s].toLowerCase()}
              </button>
            )
          })}
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu và gợi ý lại'}</button>
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>Đóng</button>
      </div>
    </form>
  )
}

/**
 * Việc làm phù hợp (gợi ý việc làm thông minh): chấm điểm theo hồ sơ, tùy chỉnh gợi ý và những việc sinh viên
 * đã xem, lưu, ứng tuyển. Mỗi tin có % phù hợp, lý do, và nút "Không quan tâm".
 */
export default function RecommendedPage() {
  const data = useApi(() => studentApi.recommendations(), [])
  const [editing, setEditing] = useState(false)
  // Tin vừa bấm "Không quan tâm": ẩn ngay, cho hoàn tác
  const [hidden, setHidden] = useState<number[]>([])
  const [undo, setUndo] = useState<number | null>(null)
  const items = (data.data?.items ?? []).filter(r => !hidden.includes(r.job.id))
  const paged = usePaged(items)

  async function dismiss(jobId: number) {
    setHidden(h => [...h, jobId])
    setUndo(jobId)
    await studentApi.dismiss(jobId).catch(() => setHidden(h => h.filter(x => x !== jobId)))
  }

  async function undoDismiss() {
    if (undo == null) return
    const id = undo
    setUndo(null)
    await studentApi.undoDismiss(id)
    setHidden(h => h.filter(x => x !== id))
  }

  /** Bấm vào tên tin trong danh sách gợi ý: ghi lại để đo tỉ lệ bấm (không chờ kết quả). */
  function onCardClick(e: MouseEvent, jobId: number) {
    if ((e.target as HTMLElement).closest(`a[href="/jobs/${jobId}"]`)) void studentApi.recommendationClick(jobId).catch(() => {})
  }

  const missing = data.data?.missing ?? []
  const profileMissing = missing.includes('city') || missing.includes('major')

  return (
    <>
      <PageHeader
        title="Việc làm phù hợp"
        action={!editing && data.data && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
            <SlidersHorizontal className="h-4 w-4" />Tùy chỉnh gợi ý
          </button>
        )}
      />
      {editing && data.data && (
        <PrefsForm prefs={data.data.prefs} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); data.reload() }} />
      )}

      {data.data && (data.data.cold || profileMissing || (!editing && missing.includes('shifts'))) && (
        <p className="mb-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">
          {data.data.cold
            ? 'Chưa đủ thông tin về bạn nên đang gợi ý các việc được nhiều sinh viên xem. '
            : 'Gợi ý sẽ chính xác hơn nếu bạn '}
          {profileMissing && <><Link to="/student/profile" className="font-medium underline">điền thành phố, ngành học, kỹ năng trong Hồ sơ</Link>{' '}</>}
          {missing.includes('shifts') && (
            <>{profileMissing ? 'và ' : ''}<button type="button" className="font-medium underline" onClick={() => setEditing(true)}>chọn ca muốn làm</button>.</>
          )}
        </p>
      )}

      {undo != null && (
        <p className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700">
          Đã ẩn tin này, việc cùng ngành sẽ được gợi ý ít hơn.
          <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => void undoDismiss()}>Hoàn tác</button>
        </p>
      )}

      {data.loading && !data.data ? (
        <Loading />
      ) : data.error ? (
        <ErrorBox message={data.error} onRetry={data.reload} />
      ) : items.length ? (
        <div className="grid gap-4">
          {paged.shown.map(r => (
            <div key={r.job.id} onClickCapture={e => onCardClick(e, r.job.id)}>
              <JobCard
                job={r.job}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <MatchScore score={r.score} />
                      {r.reasons.length > 0 && <span className="text-xs text-slate-600">{r.reasons.join(' · ')}</span>}
                    </div>
                    <button type="button" className="text-xs font-medium text-slate-500 hover:text-red-600 hover:underline"
                      onClick={() => void dismiss(r.job.id)}>
                      Không quan tâm
                    </button>
                  </div>
                }
              />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Chưa có việc làm phù hợp"
          description="Thử bổ sung hồ sơ, đổi tùy chỉnh gợi ý, hoặc xem tất cả việc làm."
          action={<Link to="/jobs" className="btn btn-primary">Xem tất cả việc làm</Link>}
        />
      )}
      {paged.pager}
      {items.length > 0 && (
        <div className="mt-6">
          <ServiceRatingButton service="recommendation" label="Đánh giá gợi ý việc làm" title="Gợi ý việc làm có phù hợp với bạn không?" />
        </div>
      )}
    </>
  )
}
