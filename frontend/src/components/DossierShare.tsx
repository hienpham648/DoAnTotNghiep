import { Eye, FileText, FolderLock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../lib/api'
import { chatApi, dossierShareApi } from '../lib/endpoints'
import { formatDate } from '../lib/format'
import { openPdf } from '../lib/openPdf'
import { useApi } from '../lib/useApi'
import type { DossierSharePart, SharedDoc, SharedDossier, ShareView } from '../types'
import { ErrorBox, Loading } from './ui'

const PART_LABEL: Record<DossierSharePart, string> = {
  resume: 'Sơ yếu lý lịch',
  degrees: 'Văn bằng, chứng chỉ',
  id: 'CCCD',
  health: 'Giấy khám sức khỏe',
}
const PARTS = Object.keys(PART_LABEL) as DossierSharePart[]

const names = (parts: DossierSharePart[]) => parts.map(p => PART_LABEL[p]).join(', ')

function dateTime(iso: string) {
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Ô chọn các phần giấy tờ; phần trong disabled thì không chọn được và ghi "chưa có". */
function Choices({ parts, value, onChange, disabled = [] }: {
  parts: DossierSharePart[]
  value: DossierSharePart[]
  onChange: (v: DossierSharePart[]) => void
  disabled?: DossierSharePart[]
}) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1.5">
      {parts.map(p => {
        const off = disabled.includes(p)
        return (
          <label key={p} className={`flex items-center gap-2 text-sm ${off ? 'text-slate-400' : 'text-slate-700'}`}>
            <input type="checkbox" className="h-4 w-4 accent-brand-600" disabled={off} checked={!off && value.includes(p)}
              onChange={() => onChange(value.includes(p) ? value.filter(x => x !== p) : [...value, p])} />
            {PART_LABEL[p]}{off && ' (chưa có)'}
          </label>
        )
      })}
    </div>
  )
}

/** Một giấy tờ nhà tuyển dụng được xem: ảnh hiện ngay trong hộp, PDF mở ở tab mới. */
function SharedFile({ studentId, doc }: { studentId: number; doc: SharedDoc }) {
  const pdf = doc.contentType === 'application/pdf'
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (pdf) return
    let alive = true
    let made = ''
    dossierShareApi.file(studentId, doc.id).then(blob => {
      if (!alive) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    }).catch(() => { if (alive) setError('Không tải được ảnh.') })
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [studentId, doc.id, pdf])

  const title = doc.title ?? (doc.kind === 'id_front' ? 'CCCD, mặt trước' : doc.kind === 'id_back' ? 'CCCD, mặt sau' : doc.kind === 'health' ? 'Giấy khám sức khỏe' : 'Văn bằng')
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-slate-900">
        {title}
        {(doc.issuer || doc.issuedYear) && <span className="font-normal text-slate-500"> · {[doc.issuer, doc.issuedYear].filter(Boolean).join(', ')}</span>}
      </p>
      {pdf ? (
        <button type="button" className="btn btn-outline btn-sm" onClick={() => {
          setError('')
          openPdf(() => dossierShareApi.file(studentId, doc.id)).catch(() => setError('Không mở được file.'))
        }}>
          <FileText className="h-4 w-4" />Mở file PDF
        </button>
      ) : url ? (
        <img src={url} alt={title} className="max-h-80 w-auto max-w-full border border-slate-200" />
      ) : !error && <div className="h-32 w-48 animate-pulse bg-slate-100" />}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

/** Hộp xem giấy tờ sinh viên đã cho phép. Mỗi lần mở là tải lại, quyền đã thu hồi hoặc hết hạn thì báo lỗi. */
function Viewer({ studentId, onClose }: { studentId: number; onClose: () => void }) {
  const data = useApi<SharedDossier>(() => dossierShareApi.content(studentId), [studentId])
  const d = data.data
  const rows: [string, string | null | undefined][] = d ? [
    ['Ngày sinh', d.info.dateOfBirth && formatDate(d.info.dateOfBirth)],
    ['Giới tính', d.info.gender === 'male' ? 'Nam' : d.info.gender === 'female' ? 'Nữ' : null],
    ['Số điện thoại', d.info.phone],
    ['Email', d.info.email],
    ['Dân tộc', d.info.ethnicity],
    ['Quê quán', d.info.hometown],
    ['Nơi thường trú', d.info.permanentAddress],
    ['Nơi ở hiện tại', d.info.currentAddress],
    ['Người liên hệ khi cần', [d.info.emergencyName, d.info.emergencyPhone].filter(Boolean).join(', ')],
    ['Số CCCD', d.info.idNumber],
    ['Ngày khám sức khỏe', d.info.healthExamDate && formatDate(d.info.healthExamDate)],
  ] : []
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="share-title" className="card flex max-h-full w-full max-w-2xl flex-col shadow-xl">
        <h2 id="share-title" className="border-b border-slate-200 px-6 py-4 text-lg font-semibold">
          Hồ sơ giấy tờ{d && ` của ${d.studentName}`}
        </h2>
        <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-4">
          {data.loading && !d ? <Loading /> : !d || data.error ? <ErrorBox message={data.error} /> : (
            <>
              <p className="text-sm text-slate-600">
                Được xem tới <b>{dateTime(d.expiresAt)}</b>. Chỉ dùng cho việc tuyển dụng, không sao chép hay chuyển cho người khác.
              </p>
              <dl className="divide-y divide-slate-100 text-sm">
                {rows.filter(r => r[1]).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-1.5">
                    <dt className="shrink-0 text-slate-500">{label}</dt>
                    <dd className="min-w-0 text-right font-medium break-words text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              {d.documents.map(doc => <SharedFile key={doc.id} studentId={studentId} doc={doc} />)}
            </>
          )}
        </div>
        <div className="flex justify-end border-t border-slate-200 px-6 py-3">
          <button type="button" className="btn btn-outline" onClick={onClose}>Đóng</button>
        </div>
      </div>
    </div>
  )
}

/**
 * Thanh "Hồ sơ giấy tờ" trong cuộc trò chuyện giữa sinh viên và nhà tuyển dụng.
 * Nhà tuyển dụng: yêu cầu xem (khi đang nhận sinh viên), xem phần được cho phép, yêu cầu thêm phần chưa xin.
 * Sinh viên: đồng ý (chọn phần), cho xem thêm, từ chối, thu hồi. Mỗi thao tác gửi kèm một tin nhắn để bên kia biết ngay
 * và còn lại trong lịch sử trò chuyện.
 * version đổi (có tin nhắn mới) thì tải lại trạng thái.
 */
export default function DossierSharePanel({ employer, partnerId, conversationId, version }: {
  employer: boolean
  partnerId: number
  conversationId: number
  version: number
}) {
  const state = useApi<ShareView>(
    () => (employer ? dossierShareApi.forStudent(partnerId) : dossierShareApi.forCompany(partnerId)),
    [employer, partnerId, version],
  )
  const [open, setOpen] = useState(false)
  const [viewing, setViewing] = useState(false)
  const [chosen, setChosen] = useState<DossierSharePart[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const s = state.data
  // Vừa thêm giấy tờ ở tab khác rồi quay lại thì tải lại để chọn được ngay
  const { reload } = state
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') void reload() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])
  if (!s) return null
  // Đang cho xem mà còn phần đã xin chưa được cho
  const waiting = s.requested.filter(p => !s.granted.includes(p))

  async function act(action: () => Promise<ShareView>, message: string) {
    setError('')
    setBusy(true)
    try {
      const next = await action()
      state.setData(() => next)
      setOpen(false)
      setChosen(null)
      // Tin nhắn chỉ để báo cho bên kia: không gửi được (bị khóa nhắn tin) thì thao tác vẫn đã xong
      await chatApi.send(conversationId, message).catch(() => undefined)
    } catch (err) {
      setError(errorMessage(err))
      void state.reload()
    } finally {
      setBusy(false)
    }
  }

  const title = (
    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
      <FolderLock className="h-4 w-4 text-brand-600" />Hồ sơ giấy tờ
    </span>
  )
  let body = null

  if (employer) {
    const note = s.status === 'declined' ? 'Sinh viên chưa đồng ý chia sẻ.'
      : s.status === 'revoked' ? 'Sinh viên đã thu hồi quyền xem.'
        : s.status === 'expired' ? 'Quyền xem đã hết hạn.' : ''
    if (s.status === 'granted') {
      const extra = PARTS.filter(p => !s.requested.includes(p))
      const picked = (chosen ?? extra).filter(p => extra.includes(p))
      body = (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {title}
            <span className="min-w-0 text-slate-600">Được xem {names(s.granted)} tới {s.expiresAt && dateTime(s.expiresAt)}</span>
            <span className="ml-auto flex gap-2">
              {s.canRequest && !open && <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>Yêu cầu thêm</button>}
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setViewing(true)}>
                <Eye className="h-4 w-4" />Xem giấy tờ
              </button>
            </span>
          </div>
          {waiting.length > 0 && <p className="text-slate-600">Đang chờ sinh viên cho xem thêm: {names(waiting)}.</p>}
          {open && s.canRequest && (
            <>
              <Choices parts={extra} value={picked} onChange={setChosen} />
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || picked.length === 0}
                  onClick={() => void act(() => dossierShareApi.request(partnerId, picked),
                    `Mình muốn xem thêm: ${names(picked)}. Bạn trả lời ở mục Hồ sơ giấy tờ nhé.`)}>
                  Gửi yêu cầu
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Hủy</button>
              </div>
            </>
          )}
        </div>
      )
    } else if (s.status === 'requested') {
      body = <div className="flex flex-wrap items-center gap-x-3">{title}<span className="text-slate-600">Đã gửi yêu cầu, đang chờ sinh viên trả lời.</span></div>
    } else if (s.canRequest) {
      const picked = chosen ?? ['resume']
      body = (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {title}
            {note && <span className="text-slate-600">{note}</span>}
            {!open && <button type="button" className="btn btn-outline btn-sm ml-auto" onClick={() => setOpen(true)}>Yêu cầu giấy tờ</button>}
          </div>
          {open && (
            <>
              <Choices parts={PARTS} value={picked} onChange={setChosen} />
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" disabled={busy || picked.length === 0}
                  onClick={() => void act(() => dossierShareApi.request(partnerId, picked),
                    `Mình gửi yêu cầu xem hồ sơ giấy tờ: ${names(picked)}. Bạn trả lời ở mục Hồ sơ giấy tờ trong cuộc trò chuyện này nhé.`)}>
                  Gửi yêu cầu
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Hủy</button>
              </div>
            </>
          )}
        </div>
      )
    } else if (note) {
      body = <div className="flex flex-wrap items-center gap-x-3">{title}<span className="text-slate-600">{note}</span></div>
    }
  } else if (s.status === 'requested') {
    const unavailable = s.requested.filter(p => !s.available.includes(p))
    const picked = (chosen ?? s.requested).filter(p => s.available.includes(p))
    body = (
      <div className="space-y-2">
        {title}
        <p className="text-slate-600">Nhà tuyển dụng muốn xem giấy tờ của bạn. Chỉ đồng ý khi bạn thật sự đã được nhận làm.</p>
        <Choices parts={s.requested} value={picked} onChange={setChosen} disabled={unavailable} />
        {unavailable.length > 0 && (
          <Link to="/student/profile" className="inline-block text-sm font-medium text-brand-700 hover:underline">Thêm giấy tờ còn thiếu ở trang Hồ sơ</Link>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || picked.length === 0}
            onClick={() => void act(() => dossierShareApi.grant(partnerId, picked),
              `Mình đồng ý cho xem trong 7 ngày: ${names(picked)}.`)}>
            Cho xem trong 7 ngày
          </button>
          <button type="button" className="btn btn-outline btn-sm" disabled={busy}
            onClick={() => void act(() => dossierShareApi.decline(partnerId), 'Mình chưa chia sẻ giấy tờ được.')}>
            Từ chối
          </button>
        </div>
      </div>
    )
  } else if (s.status === 'granted') {
    const unavailable = waiting.filter(p => !s.available.includes(p))
    const picked = (chosen ?? waiting).filter(p => waiting.includes(p) && s.available.includes(p))
    body = (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {title}
          <span className="min-w-0 text-slate-600">
            Đang cho xem {names(s.granted)} tới {s.expiresAt && dateTime(s.expiresAt)}.{' '}
            {s.viewedAt ? `Đã xem lúc ${dateTime(s.viewedAt)}.` : 'Chưa xem.'}
          </span>
          <button type="button" className="btn btn-danger btn-sm ml-auto" disabled={busy}
            onClick={() => void act(() => dossierShareApi.revoke(partnerId), 'Mình đã thu hồi quyền xem giấy tờ.')}>
            Thu hồi
          </button>
        </div>
        {waiting.length > 0 && (
          <>
            <p className="text-slate-600">Nhà tuyển dụng còn muốn xem thêm. Đồng ý thêm thì thời hạn 7 ngày tính lại từ bây giờ.</p>
            <Choices parts={waiting} value={picked} onChange={setChosen} disabled={unavailable} />
            {unavailable.length > 0 && (
              <Link to="/student/profile" className="inline-block text-sm font-medium text-brand-700 hover:underline">Thêm giấy tờ còn thiếu ở trang Hồ sơ</Link>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy || picked.length === 0}
                onClick={() => void act(() => dossierShareApi.grant(partnerId, picked), `Mình cho xem thêm: ${names(picked)}.`)}>
                Cho xem thêm
              </button>
              <button type="button" className="btn btn-outline btn-sm" disabled={busy}
                onClick={() => void act(() => dossierShareApi.decline(partnerId), 'Mình chỉ chia sẻ được các phần đang cho xem.')}>
                Không chia sẻ thêm
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  if (!body) return null
  return (
    <div className="mt-3 max-h-56 overflow-y-auto border-t border-slate-200 pt-3 text-sm">
      {body}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {viewing && <Viewer studentId={partnerId} onClose={() => { setViewing(false); void state.reload() }} />}
    </div>
  )
}
