import { useState, type FormEvent } from 'react'
import { Badge, EmptyState, ErrorBox, Loading, Notice, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { employerApi, publicApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { FEEDBACK_KIND_LABEL, FEEDBACK_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { useCities } from '../../components/CitySelect'
import type { Feedback, FeedbackKind } from '../../types'

const KINDS: FeedbackKind[] = ['category', 'city', 'other']

/** Chữ riêng của từng loại đề xuất trong form. */
const SUGGEST = {
  category: { noun: 'ngành nghề', example: 'Ví dụ: Chăm sóc thú cưng', why: 'Ví dụ: cửa hàng tôi cần tuyển người trông và tắm cho thú cưng, không ngành nghề nào hiện có phù hợp.' },
  city: { noun: 'địa điểm', example: 'Ví dụ: Cần Thơ', why: 'Ví dụ: công ty tôi có chi nhánh ở Cần Thơ và cần tuyển sinh viên làm tại đó.' },
}

/** Tiêu đề một góp ý trong danh sách. */
export function feedbackTitle(f: Feedback) {
  return f.kind === 'other' ? FEEDBACK_KIND_LABEL.other : `Đề xuất ${SUGGEST[f.kind].noun}: ${f.suggestedName}`
}

/**
 * Góp ý gửi quản trị viên: đề xuất thêm ngành nghề hoặc địa điểm mới vào danh mục, hoặc góp ý khác về hệ thống.
 * Bên dưới là các góp ý đã gửi kèm kết quả và phản hồi của quản trị viên.
 */
export default function FeedbackPage() {
  const list = useApi(() => employerApi.feedback(), [])
  const categories = useApi(() => publicApi.categories(), [])
  const cities = useCities()
  const [kind, setKind] = useState<FeedbackKind>('category')
  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSent(false)
    setSaving(true)
    try {
      const created = await employerApi.sendFeedback({
        kind,
        suggestedName: kind === 'other' ? null : name.trim(),
        content: content.trim(),
      })
      list.setData(old => [created, ...(old ?? [])])
      setName('')
      setContent('')
      setSent(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Góp ý"
        description="Đề xuất thêm ngành nghề, địa điểm mới hoặc góp ý về hệ thống. Quản trị viên xem xét và phản hồi qua thông báo."
      />

      <form onSubmit={onSubmit} className="card space-y-4 p-6">
        <fieldset>
          <legend className="label">Bạn muốn góp ý về</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map(k => (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={`rounded-full border px-4 py-1.5 text-sm ${kind === k ? 'border-brand-500 bg-brand-50 text-brand-800' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
              >
                {FEEDBACK_KIND_LABEL[k]}
              </button>
            ))}
          </div>
        </fieldset>

        {kind !== 'other' && (
          <div>
            <label htmlFor="fb-name" className="label">Tên {SUGGEST[kind].noun} đề xuất</label>
            <input
              id="fb-name"
              className="input"
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={SUGGEST[kind].example}
            />
            {kind === 'category' && categories.data && (
              <p className="mt-1 text-sm text-slate-500">
                Danh mục hiện có: {categories.data.map(c => c.name).join(', ')}.
              </p>
            )}
            {kind === 'city' && cities.length > 0 && (
              <p className="mt-1 text-sm text-slate-500">Danh mục hiện có: {cities.join(', ')}.</p>
            )}
          </div>
        )}

        <div>
          <label htmlFor="fb-content" className="label">
            {kind === 'other' ? 'Nội dung góp ý' : `Vì sao nên thêm ${SUGGEST[kind].noun} này`}
          </label>
          <textarea
            id="fb-content"
            className="input"
            rows={4}
            required
            minLength={10}
            maxLength={1000}
            value={content}
            onChange={e => setContent(e.target.value)}
            placeholder={kind === 'other' ? 'Điều bạn thấy chưa tiện, hoặc chức năng bạn mong có thêm.' : SUGGEST[kind].why}
          />
        </div>

        {error && <ErrorBox message={error} />}
        {sent && <Notice>Đã gửi góp ý. Bạn sẽ nhận thông báo khi quản trị viên phản hồi.</Notice>}
        <button className="btn btn-primary" disabled={saving}>{saving ? 'Đang gửi…' : 'Gửi góp ý'}</button>
      </form>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Góp ý đã gửi</h2>
      {list.loading ? (
        <Loading />
      ) : list.error ? (
        <ErrorBox message={list.error} onRetry={list.reload} />
      ) : !list.data?.length ? (
        <EmptyState title="Bạn chưa gửi góp ý nào" />
      ) : (
        <ul className="space-y-3">
          {list.data.map(f => {
            const s = FEEDBACK_STATUS[f.status]
            return (
              <li key={f.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{feedbackTitle(f)}</p>
                    <p className="text-xs text-slate-500">Gửi ngày {formatDate(f.createdAt)}</p>
                  </div>
                  <Badge tone={s.tone}>{s.label}</Badge>
                </div>
                <p className="mt-2 text-sm whitespace-pre-line text-slate-700">{f.content}</p>
                {f.adminNote && (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                    <span className="text-slate-500">Phản hồi của quản trị viên: </span>{f.adminNote}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
