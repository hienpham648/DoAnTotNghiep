import axios from 'axios'
import { Download, Eye, FileText, Lock, Plus, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ErrorBox, Loading } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import type { Dossier, DossierDoc, DossierFormat, DossierInfo, DossierKind, DossierPart } from '../../types'

const MAX_BYTES = 5 * 1024 * 1024
const MAX_DEGREES = 10

/** Kiểm tra nhanh ở trình duyệt; backend vẫn kiểm tra lại (dung lượng và nội dung thật của file). */
function checkFile(file: File, allowPdf: boolean): string {
  const pdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  const image = file.type === 'image/jpeg' || file.type === 'image/png'
  if (!image && !(allowPdf && pdf)) return allowPdf ? 'Chỉ nhận ảnh JPG, PNG hoặc file PDF.' : 'Chỉ nhận ảnh JPG hoặc PNG.'
  if (file.size > MAX_BYTES) return 'File quá lớn, tối đa 5 MB. Hãy chụp lại với chất lượng thấp hơn.'
  return ''
}

function size(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Lỗi trả về dạng blob (khi tải file): đọc lại thành JSON để lấy thông báo tiếng Việt. */
async function blobError(err: unknown, fallback: string): Promise<string> {
  if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
    try {
      const data = JSON.parse(await err.response.data.text()) as { message?: string }
      if (data.message) return data.message
    } catch {
      // Không đọc được thì dùng thông báo chung
    }
  }
  return fallback
}

const KIND_LABEL: Record<DossierKind, string> = {
  degree: 'Văn bằng, chứng chỉ',
  id_front: 'CCCD, mặt trước',
  id_back: 'CCCD, mặt sau',
  health: 'Giấy khám sức khỏe',
}

/** Ảnh nhỏ của giấy tờ (tải về dạng blob vì cần gửi kèm token); PDF thì hiện biểu tượng. */
function Thumb({ doc }: { doc: DossierDoc }) {
  const pdf = doc.contentType === 'application/pdf'
  const [url, setUrl] = useState('')
  useEffect(() => {
    if (pdf) return
    let alive = true
    let made = ''
    studentApi.dossierFile(doc.id).then(blob => {
      if (!alive) return
      made = URL.createObjectURL(blob)
      setUrl(made)
    }).catch(() => {})
    return () => {
      alive = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [doc.id, pdf])

  if (pdf) return <FileText className="h-12 w-12 shrink-0 text-red-500" />
  return url ? (
    <a href={url} target="_blank" rel="noreferrer" title="Xem ảnh lớn" className="shrink-0">
      <img src={url} alt={KIND_LABEL[doc.kind]} className="h-16 w-24 rounded border border-slate-200 object-cover" />
    </a>
  ) : <div className="h-16 w-24 shrink-0 animate-pulse rounded bg-slate-100" />
}

/** Một giấy tờ đã tải lên: ảnh nhỏ, tên, dung lượng, nút xem và xóa. */
function DocRow({ doc, onDelete, busy }: { doc: DossierDoc; onDelete: (id: number) => void; busy: boolean }) {
  const [confirm, setConfirm] = useState(false)
  const pdf = doc.contentType === 'application/pdf'
  const [error, setError] = useState('')
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
      <Thumb doc={doc} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-900">{doc.title ?? KIND_LABEL[doc.kind]}</p>
        <p className="truncate text-xs text-slate-500">
          {[doc.issuer, doc.issuedYear ? `năm ${doc.issuedYear}` : null, doc.fileName, size(doc.sizeBytes)].filter(Boolean).join(' · ')}
        </p>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <div className="flex gap-2">
        {pdf && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => {
            setError('')
            openPdf(() => studentApi.dossierFile(doc.id)).catch(e => setError((e as Error).message))
          }}>
            <Eye className="h-4 w-4" />Xem
          </button>
        )}
        {confirm ? (
          <>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => onDelete(doc.id)}>Xác nhận xóa</button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirm(false)}>Hủy</button>
          </>
        ) : (
          <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => setConfirm(true)}>
            <Trash2 className="h-4 w-4" />Xóa
          </button>
        )}
      </div>
    </div>
  )
}

/** CCCD hai mặt, giấy khám sức khỏe: mỗi loại một file, tải lại là thay file cũ. */
function SingleDoc({ kind, allowPdf, doc, onChanged, onDelete, busy, setBusy, setError }: {
  kind: DossierKind
  allowPdf: boolean
  doc: DossierDoc | undefined
  onChanged: () => void
  onDelete: (id: number) => void
  busy: boolean
  setBusy: (b: boolean) => void
  setError: (m: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const problem = checkFile(file, allowPdf)
    if (problem) return setError(problem)
    setError('')
    setBusy(true)
    try {
      await studentApi.uploadDossierDoc(kind, file)
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <p className="label">{KIND_LABEL[kind]}</p>
      {doc ? (
        <div className="space-y-2">
          <DocRow doc={doc} onDelete={onDelete} busy={busy} />
          <button type="button" className="text-sm font-medium text-brand-700 hover:underline" disabled={busy} onClick={() => input.current?.click()}>
            Thay file khác
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" />Tải lên
        </button>
      )}
      <input ref={input} type="file" hidden accept={allowPdf ? 'image/jpeg,image/png,application/pdf' : 'image/jpeg,image/png'} onChange={e => void onPick(e)} />
    </div>
  )
}

/** Thêm một văn bằng hoặc chứng chỉ: tên, nơi cấp, năm cấp và ảnh (hoặc PDF). */
function DegreeForm({ onAdded, setError }: { onAdded: () => void; setError: (m: string) => void }) {
  const [title, setTitle] = useState('')
  const [issuer, setIssuer] = useState('')
  const [year, setYear] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const problem = checkFile(f, true)
    if (problem) return setError(problem)
    setError('')
    setFile(f)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!file) return setError('Hãy chọn ảnh hoặc file PDF của văn bằng.')
    setError('')
    setBusy(true)
    try {
      await studentApi.uploadDossierDoc('degree', file, { title: title.trim(), issuer: issuer.trim(), issuedYear: year ? Number(year) : undefined })
      setTitle('')
      setIssuer('')
      setYear('')
      setFile(null)
      onAdded()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-lg border border-dashed border-slate-300 p-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="dg-title" className="label">Tên văn bằng, chứng chỉ <span className="text-red-500">*</span></label>
          <input id="dg-title" required maxLength={150} className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Bằng Cử nhân Công nghệ thông tin, IELTS 6.5…" />
        </div>
        <div>
          <label htmlFor="dg-year" className="label">Năm cấp</label>
          <input id="dg-year" type="number" min={1950} max={2100} className="input" value={year} onChange={e => setYear(e.target.value)} />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="dg-issuer" className="label">Nơi cấp</label>
          <input id="dg-issuer" maxLength={150} className="input" value={issuer} onChange={e => setIssuer(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => input.current?.click()}>
          <Upload className="h-4 w-4" />{file ? 'Chọn file khác' : 'Chọn ảnh hoặc PDF'}
        </button>
        {file && <span className="truncate text-sm text-slate-600">{file.name} ({size(file.size)})</span>}
        <button className="btn btn-primary btn-sm ml-auto" disabled={busy}><Plus className="h-4 w-4" />{busy ? 'Đang thêm…' : 'Thêm văn bằng'}</button>
      </div>
      <input ref={input} type="file" hidden accept="image/jpeg,image/png,application/pdf" onChange={onPick} />
    </form>
  )
}

/** Lý lịch bổ sung: lưu bằng nút riêng, không đụng tới nút "Lưu hồ sơ" ở trên. */
function InfoForm({ initial, onSaved }: { initial: DossierInfo; onSaved: (d: Dossier) => void }) {
  const [info, setInfo] = useState<DossierInfo>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  function set<K extends keyof DossierInfo>(key: K, value: DossierInfo[K]) {
    setSaved(false)
    setInfo(i => ({ ...i, [key]: value }))
  }
  const text = (key: Exclude<keyof DossierInfo, 'gender' | 'healthExamDate'>) => info[key] ?? ''

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      onSaved(await studentApi.saveDossier({ ...info, healthExamDate: info.healthExamDate || null }))
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ds-gender" className="label">Giới tính</label>
          <select id="ds-gender" className="input" value={info.gender ?? ''} onChange={e => set('gender', (e.target.value || null) as DossierInfo['gender'])}>
            <option value="">Chưa chọn</option>
            <option value="male">Nam</option>
            <option value="female">Nữ</option>
            <option value="other">Khác</option>
          </select>
        </div>
        <div>
          <label htmlFor="ds-eth" className="label">Dân tộc</label>
          <input id="ds-eth" maxLength={50} className="input" value={text('ethnicity')} onChange={e => set('ethnicity', e.target.value)} />
        </div>
        <div>
          <label htmlFor="ds-id" className="label">Số CCCD</label>
          <input id="ds-id" inputMode="numeric" maxLength={12} className="input" value={text('idNumber')} onChange={e => set('idNumber', e.target.value.replace(/\D/g, ''))} placeholder="12 chữ số" />
        </div>
        <div>
          <label htmlFor="ds-health" className="label">Ngày khám sức khỏe</label>
          <input id="ds-health" type="date" className="input" value={info.healthExamDate ?? ''} onChange={e => set('healthExamDate', e.target.value || null)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ds-home" className="label">Quê quán</label>
          <input id="ds-home" maxLength={200} className="input" value={text('hometown')} onChange={e => set('hometown', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ds-perm" className="label">Nơi thường trú</label>
          <input id="ds-perm" maxLength={250} className="input" value={text('permanentAddress')} onChange={e => set('permanentAddress', e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="ds-cur" className="label">Nơi ở hiện tại</label>
          <input id="ds-cur" maxLength={250} className="input" value={text('currentAddress')} onChange={e => set('currentAddress', e.target.value)} placeholder="Số nhà, đường, phường" />
        </div>
        <div>
          <label htmlFor="ds-em-name" className="label">Người liên hệ khi cần</label>
          <input id="ds-em-name" maxLength={100} className="input" value={text('emergencyName')} onChange={e => set('emergencyName', e.target.value)} placeholder="Họ tên" />
        </div>
        <div>
          <label htmlFor="ds-em-phone" className="label">Số điện thoại người liên hệ</label>
          <input id="ds-em-phone" maxLength={20} className="input" value={text('emergencyPhone')} onChange={e => set('emergencyPhone', e.target.value)} />
        </div>
      </div>
      {error && <ErrorBox message={error} />}
      <div className="flex items-center gap-3">
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu lý lịch'}</button>
        {saved && <span className="text-sm text-emerald-700">Đã lưu.</span>}
      </div>
    </form>
  )
}

const FORMATS: { value: DossierFormat; label: string; hint: string }[] = [
  { value: 'pdf', label: 'Một file PDF gộp', hint: 'Lý lịch ở trang đầu, các giấy tờ ở những trang sau' },
  { value: 'zip', label: 'Nhiều file riêng', hint: 'File nén, mỗi giấy tờ một file' },
  { value: 'docx', label: 'Word (chỉ sơ yếu lý lịch)', hint: 'Để tự sửa nội dung' },
]

/** Xuất hồ sơ: chọn phần đưa vào và cách xuất, rồi tải file về. */
function ExportBox({ dossier, hasCv }: { dossier: Dossier; hasCv: boolean }) {
  const docs = dossier.documents
  const has = {
    cv: hasCv,
    degrees: docs.some(d => d.kind === 'degree'),
    id: docs.some(d => d.kind === 'id_front' || d.kind === 'id_back') || !!dossier.info.idNumber,
    health: docs.some(d => d.kind === 'health') || !!dossier.info.healthExamDate,
  }
  const [parts, setParts] = useState<DossierPart[]>(['resume'])
  const [format, setFormat] = useState<DossierFormat>('pdf')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const options: { part: DossierPart; label: string; enabled: boolean; note?: string }[] = [
    { part: 'resume', label: 'Sơ yếu lý lịch', enabled: true },
    { part: 'cv', label: 'CV của tôi', enabled: has.cv, note: has.cv ? undefined : 'chưa có CV' },
    { part: 'degrees', label: 'Văn bằng, chứng chỉ', enabled: has.degrees, note: has.degrees ? undefined : 'chưa thêm' },
    { part: 'id', label: 'CCCD', enabled: has.id, note: has.id ? undefined : 'chưa thêm' },
    { part: 'health', label: 'Giấy khám sức khỏe', enabled: has.health, note: has.health ? undefined : 'chưa thêm' },
  ]
  const chosen = parts.filter(p => options.find(o => o.part === p)?.enabled)
  const word = format === 'docx'
  const noResume = word && !chosen.includes('resume')

  function toggle(p: DossierPart) {
    setParts(list => (list.includes(p) ? list.filter(x => x !== p) : [...list, p]))
  }

  async function run() {
    setError('')
    setBusy(true)
    try {
      const blob = await studentApi.exportDossier(chosen, format)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = format === 'docx' ? 'so-yeu-ly-lich.docx' : format === 'zip' ? 'ho-so.zip' : 'ho-so.pdf'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (err) {
      setError(await blobError(err, 'Không xuất được hồ sơ, vui lòng thử lại.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="label">Đưa vào hồ sơ</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {options.map(o => (
            <label key={o.part} className={`flex items-center gap-2 text-sm ${o.enabled ? 'text-slate-700' : 'text-slate-400'}`}>
              <input type="checkbox" className="h-4 w-4 accent-brand-600" disabled={!o.enabled} checked={o.enabled && parts.includes(o.part)} onChange={() => toggle(o.part)} />
              {o.label}{o.note && <span className="text-xs">({o.note})</span>}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Cách xuất</legend>
        <div className="space-y-2">
          {FORMATS.map(f => (
            <label key={f.value} className="flex items-start gap-2 text-sm text-slate-700">
              <input type="radio" name="dossier-format" className="mt-1 h-4 w-4 accent-brand-600" checked={format === f.value} onChange={() => setFormat(f.value)} />
              <span><b>{f.label}</b><span className="block text-xs text-slate-500">{f.hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      {noResume && <p className="text-sm text-amber-700">Word chỉ xuất được sơ yếu lý lịch, hãy tick &quot;Sơ yếu lý lịch&quot;.</p>}
      {error && <ErrorBox message={error} />}
      <button type="button" className="btn btn-primary" disabled={busy || chosen.length === 0 || noResume} onClick={() => void run()}>
        <Download className="h-4 w-4" />{busy ? 'Đang tạo file…' : 'Xuất hồ sơ'}
      </button>
    </div>
  )
}

/**
 * Hồ sơ giấy tờ trong trang Hồ sơ của tôi: lý lịch bổ sung, văn bằng, CCCD, giấy khám sức khỏe, và xuất ra PDF, Word,
 * file nén để nộp khi nơi tuyển yêu cầu hồ sơ giấy. Tất cả không bắt buộc, chỉ chính sinh viên xem được.
 */
export default function DossierSection({ hasCv }: { hasCv: boolean }) {
  const data = useApi(() => studentApi.dossier(), [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function remove(id: number) {
    setError('')
    setBusy(true)
    try {
      await studentApi.deleteDossierDoc(id)
      data.reload()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (data.loading && !data.data) return <Loading />
  if (data.error || !data.data) return <ErrorBox message={data.error} onRetry={data.reload} />
  const d = data.data
  const degrees = d.documents.filter(x => x.kind === 'degree')
  const single = (kind: DossierKind) => d.documents.find(x => x.kind === kind)

  return (
    <div className="mt-6 space-y-6">
      <section className="card p-6">
        <h2 className="flex items-center gap-2 font-semibold"><Lock className="h-4 w-4 text-brand-600" />Hồ sơ giấy tờ</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lưu lý lịch, văn bằng, CCCD, giấy khám sức khỏe để xuất thành hồ sơ giấy khi nơi tuyển yêu cầu. Tất cả đều không bắt buộc.
          <b> Chỉ mình bạn xem được, nhà tuyển dụng không thấy phần này.</b> Hãy cân nhắc trước khi gửi CCCD cho người khác.
        </p>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-semibold">Lý lịch bổ sung</h2>
        <p className="mb-4 text-sm text-slate-500">Họ tên, ngày sinh, số điện thoại, ngành học, kỹ năng lấy sẵn từ hồ sơ ở trên.</p>
        <InfoForm initial={d.info} onSaved={updated => data.setData(() => updated)} />
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-semibold">Văn bằng, chứng chỉ</h2>
        {degrees.length > 0 && <div className="space-y-2">{degrees.map(x => <DocRow key={x.id} doc={x} onDelete={id => void remove(id)} busy={busy} />)}</div>}
        {degrees.length < MAX_DEGREES
          ? <DegreeForm onAdded={data.reload} setError={setError} />
          : <p className="text-sm text-slate-500">Đã đủ {MAX_DEGREES} văn bằng, chứng chỉ. Hãy xóa bớt trước khi thêm.</p>}
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-semibold">Giấy tờ tùy thân và sức khỏe</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <SingleDoc kind="id_front" allowPdf={false} doc={single('id_front')} onChanged={data.reload} onDelete={id => void remove(id)} busy={busy} setBusy={setBusy} setError={setError} />
          <SingleDoc kind="id_back" allowPdf={false} doc={single('id_back')} onChanged={data.reload} onDelete={id => void remove(id)} busy={busy} setBusy={setBusy} setError={setError} />
        </div>
        <SingleDoc kind="health" allowPdf doc={single('health')} onChanged={data.reload} onDelete={id => void remove(id)} busy={busy} setBusy={setBusy} setError={setError} />
        <p className="text-xs text-slate-500">Ảnh JPG, PNG (văn bằng và giấy khám sức khỏe nhận thêm PDF), mỗi file tối đa 5 MB.</p>
      </section>

      {error && <ErrorBox message={error} />}

      <section className="card p-6">
        <h2 className="mb-4 font-semibold">Xuất hồ sơ</h2>
        <ExportBox dossier={d} hasCv={hasCv} />
      </section>
    </div>
  )
}
