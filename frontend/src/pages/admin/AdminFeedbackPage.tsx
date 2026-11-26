import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { FEEDBACK_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import { feedbackTitle } from '../employer/FeedbackPage'
import type { Feedback, FeedbackStatus } from '../../types'

function FeedbackCard({ feedback, onDone }: { feedback: Feedback; onDone: () => void }) {
  // Hành động đang chờ xác nhận: tiếp nhận hoặc không tiếp nhận
  const [action, setAction] = useState<'accept' | 'decline' | null>(null)
  const [name, setName] = useState(feedback.suggestedName ?? '')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Đề xuất thêm vào danh mục (ngành nghề hoặc địa điểm): tiếp nhận thì mục đó được thêm ngay
  const suggestion = feedback.kind !== 'other'
  const noun = feedback.kind === 'city' ? 'địa điểm' : 'ngành nghề'
  const status = FEEDBACK_STATUS[feedback.status]

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      if (action === 'accept') {
        await adminApi.acceptFeedback(feedback.id, {
          name: suggestion ? name.trim() : undefined,
          note: note.trim() || undefined,
        })
      } else {
        await adminApi.declineFeedback(feedback.id, note.trim() || undefined)
      }
      onDone()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-slate-900">{feedbackTitle(feedback)}</p>
          <p className="text-sm text-slate-500">
            <Link to={`/companies/${feedback.companyId}`} className="hover:text-brand-700">{feedback.companyName}</Link>
            {' · '}gửi ngày {formatDate(feedback.createdAt)}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm whitespace-pre-line text-slate-800">{feedback.content}</p>

      {feedback.status !== 'pending' && (
        <p className="mt-2 text-sm text-slate-600">
          Xử lý ngày {feedback.handledAt ? formatDate(feedback.handledAt) : '-'}
          {feedback.adminNote && <>. Phản hồi: {feedback.adminNote}</>}
        </p>
      )}

      {feedback.status === 'pending' && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {action ? (
            <div className="space-y-3">
              {action === 'accept' && suggestion && (
                <div>
                  <label htmlFor={`cat-${feedback.id}`} className="label">Tên {noun} sẽ thêm vào danh mục (sửa được)</label>
                  <input id={`cat-${feedback.id}`} className="input" minLength={2} maxLength={100} value={name} onChange={e => setName(e.target.value)} />
                </div>
              )}
              <div>
                <label htmlFor={`note-${feedback.id}`} className="label">Phản hồi cho nhà tuyển dụng (không bắt buộc)</label>
                <input
                  id={`note-${feedback.id}`}
                  className="input"
                  maxLength={500}
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder={action === 'accept' ? 'Ví dụ: cảm ơn bạn đã góp ý' : 'Ví dụ: đề xuất này đã có trong một mục hiện có'}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy || (action === 'accept' && suggestion && name.trim().length < 2)}
                  onClick={() => void confirm()}
                >
                  {action === 'accept' ? (suggestion ? `Thêm ${noun}` : 'Xác nhận tiếp nhận') : 'Xác nhận không tiếp nhận'}
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setAction(null); setNote('') }}>Hủy</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setAction('accept')}>
                {suggestion ? `Thêm ${noun} này` : 'Tiếp nhận'}
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAction('decline')}>Không tiếp nhận</button>
            </div>
          )}
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  )
}

const TABS: FeedbackStatus[] = ['pending', 'accepted', 'declined']

export default function AdminFeedbackPage() {
  const [tab, setTab] = useState<FeedbackStatus>('pending')
  const list = useApi(() => adminApi.feedback(tab), [tab])
  const paged = usePaged(list.data, 10, tab)

  return (
    <>
      <PageHeader
        title="Góp ý của nhà tuyển dụng"
        description="Đề xuất ngành nghề, địa điểm mới và góp ý về hệ thống. Tiếp nhận một đề xuất thì ngành nghề hoặc địa điểm đó được thêm vào danh mục ngay."
      />
      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {FEEDBACK_STATUS[t].label}
            {tab === t && list.data && <span className="tabular-nums text-slate-400"> ({list.data.length})</span>}
          </button>
        ))}
      </div>
      {list.loading && !list.data ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : list.data?.length ? (
        <ul className="space-y-3">
          {paged.shown.map(f => <FeedbackCard key={f.id} feedback={f} onDone={list.reload} />)}
        </ul>
      ) : (
        <EmptyState title="Không có góp ý nào" />
      )}
      {paged.pager}
    </>
  )
}
