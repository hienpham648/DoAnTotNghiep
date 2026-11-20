import { ArrowDown, ArrowUp, Download, Plus, Save, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { openPdf } from '../../lib/openPdf'
import { useApi } from '../../lib/useApi'
import type { CvContent, CvItem, CvTemplate } from '../../types'

const TEMPLATES: { value: CvTemplate; label: string; note: string }[] = [
  { value: 'classic', label: 'Cổ điển', note: 'Một cột, trắng đen' },
  { value: 'modern', label: 'Hiện đại', note: 'Cột màu bên trái' },
  { value: 'photo', label: 'Có ảnh', note: 'Kèm ảnh đại diện' },
]

/** Các mục nhiều dòng: tên mục và nhãn từng ô. */
type ListKey = 'education' | 'experience' | 'activities' | 'certificates'
const LISTS: { key: ListKey; label: string; title: string; subtitle: string; time: string; description?: string; add: string }[] = [
  { key: 'education', label: 'Học vấn', title: 'Trường', subtitle: 'Ngành học', time: 'Thời gian', description: 'Thành tích (không bắt buộc)', add: 'Thêm học vấn' },
  { key: 'experience', label: 'Kinh nghiệm làm việc', title: 'Vị trí', subtitle: 'Nơi làm việc', time: 'Thời gian', description: 'Công việc đã làm', add: 'Thêm kinh nghiệm' },
  { key: 'activities', label: 'Hoạt động', title: 'Tên hoạt động', subtitle: 'Đơn vị tổ chức', time: 'Thời gian', description: 'Vai trò, việc đã làm', add: 'Thêm hoạt động' },
  { key: 'certificates', label: 'Chứng chỉ', title: 'Tên chứng chỉ', subtitle: 'Nơi cấp / điểm', time: 'Năm', add: 'Thêm chứng chỉ' },
]

const EMPTY_ITEM: CvItem = { title: null, subtitle: null, time: null, description: null }
/** Khổ A4 ở 96 dpi: rộng 210 mm ≈ 794 px. */
const A4_WIDTH = 794
const A4_HEIGHT = 1123

function Field({ label, value, onChange, placeholder, multiline = false }: {
  label: string; value: string | null; onChange: (v: string) => void; placeholder?: string; multiline?: boolean
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {multiline
        ? <textarea className="input" rows={3} value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input className="input" value={value ?? ''} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
    </label>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {children}
    </section>
  )
}

/** Sửa một mục nhiều dòng: thêm, xóa, đổi thứ tự từng dòng. */
function ListEditor({ spec, items, onChange }: {
  spec: (typeof LISTS)[number]; items: CvItem[]; onChange: (items: CvItem[]) => void
}) {
  const set = (i: number, patch: Partial<CvItem>) => onChange(items.map((it, k) => (k === i ? { ...it, ...patch } : it)))
  const move = (i: number, d: number) => {
    const next = [...items]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    onChange(next)
  }
  return (
    <Section title={spec.label}>
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-slate-200 p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label={spec.title} value={it.title} onChange={v => set(i, { title: v })} />
            <Field label={spec.subtitle} value={it.subtitle} onChange={v => set(i, { subtitle: v })} />
            <Field label={spec.time} value={it.time} onChange={v => set(i, { time: v })} placeholder="Ví dụ: 09/2023 - nay" />
          </div>
          {spec.description && <Field label={spec.description} value={it.description} onChange={v => set(i, { description: v })} multiline />}
          <div className="flex gap-1">
            <button type="button" className="btn btn-outline btn-sm" disabled={i === 0} onClick={() => move(i, -1)} title="Đưa lên"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" className="btn btn-outline btn-sm" disabled={i === items.length - 1} onClick={() => move(i, 1)} title="Đưa xuống"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" className="btn btn-outline btn-sm text-red-600" onClick={() => onChange(items.filter((_, k) => k !== i))}>
              <Trash2 className="h-4 w-4" />Xóa
            </button>
          </div>
        </div>
      ))}
      {items.length < 12 && (
        <button type="button" className="btn btn-outline btn-sm" onClick={() => onChange([...items, { ...EMPTY_ITEM }])}>
          <Plus className="h-4 w-4" />{spec.add}
        </button>
      )}
    </Section>
  )
}

/** Bản xem trước: HTML do máy chủ dựng (giống hệt file PDF), thu nhỏ cho vừa khung. */
function Preview({ html }: { html: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.6)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / (A4_WIDTH + 24))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    // Khung iframe đặt tuyệt đối để kích thước A4 thật của nó không đẩy trang rộng ra (thu nhỏ bằng transform không làm giảm chỗ chiếm)
    <div ref={box} className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-200" style={{ height: (A4_HEIGHT + 24) * scale }}>
      <iframe
        title="Xem trước CV"
        srcDoc={html}
        sandbox=""
        className="absolute top-0 left-0"
        style={{ width: A4_WIDTH + 24, height: A4_HEIGHT + 24, transform: `scale(${scale})`, transformOrigin: 'top left', border: 0 }}
      />
    </div>
  )
}

/**
 * Tạo CV trực tuyến: điền nội dung (điền sẵn từ hồ sơ), chọn một trong ba mẫu, xem trước, rồi tải PDF hoặc đặt làm
 * CV của mình (ứng tuyển tự gửi kèm). Nội dung lưu thành bản nháp để vào sửa tiếp.
 */
export default function CvBuilderPage() {
  const draft = useApi(() => studentApi.cvDraft(), [])
  const profile = useApi(() => studentApi.profile(), [])
  const [cv, setCv] = useState<CvContent | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [html, setHtml] = useState('')
  const [skillsText, setSkillsText] = useState('')
  const [busy, setBusy] = useState<'' | 'save' | 'pdf' | 'use'>('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)

  // Nhận bản nháp lần đầu
  useEffect(() => {
    if (draft.data && !cv) {
      setCv(draft.data.content)
      setSavedAt(draft.data.savedAt)
      setSkillsText(draft.data.content.skills.join(', '))
    }
  }, [draft.data, cv])

  // Xem trước: gửi nội dung lên máy chủ dựng HTML, chờ ngừng gõ 0,5 giây
  useEffect(() => {
    if (!cv) return
    const t = setTimeout(() => {
      studentApi.cvPreview(cv).then(setHtml).catch(() => {})
    }, 500)
    return () => clearTimeout(t)
  }, [cv])

  if (draft.loading && !draft.data) return <Loading />
  if (draft.error) return <ErrorBox message={draft.error} onRetry={draft.reload} />
  if (!cv) return <Loading />

  const set = (patch: Partial<CvContent>) => setCv(c => (c ? { ...c, ...patch } : c))
  const setSkills = (text: string) => {
    setSkillsText(text)
    set({ skills: text.split(',').map(s => s.trim()).filter(Boolean) })
  }

  async function run(kind: 'save' | 'pdf' | 'use', replaceConfirmed = false) {
    if (!cv) return
    // Đang có CV: hỏi lại trước khi thay (hộp xác nhận hiện ở cuối trang, bấm đồng ý thì gọi lại với replaceConfirmed)
    if (kind === 'use' && profile.data?.cvFileName && !replaceConfirmed) {
      setConfirmReplace(true)
      return
    }
    setError('')
    setInfo('')
    setBusy(kind)
    try {
      if (kind === 'save') {
        const d = await studentApi.saveCvDraft(cv)
        setSavedAt(d.savedAt)
        setInfo('Đã lưu bản nháp.')
      } else if (kind === 'pdf') {
        await openPdf(() => studentApi.cvPdf(cv))
        setSavedAt(new Date().toISOString())
      } else {
        const p = await studentApi.useBuiltCv(cv)
        setSavedAt(new Date().toISOString())
        profile.setData(() => p)
        setInfo('Đã đặt làm CV của bạn. Từ giờ ứng tuyển sẽ gửi kèm CV này.')
      }
    } catch (err) {
      setError(err instanceof Error && !('isAxiosError' in err) ? err.message : errorMessage(err))
    } finally {
      setBusy('')
    }
  }

  return (
    <>
      {confirmReplace && (
        <ConfirmDialog
          title="Thay CV hiện tại"
          message={`CV hiện tại (${profile.data?.cvFileName ?? ''}) sẽ được thay bằng CV này. Tiếp tục?`}
          confirmLabel="Thay CV"
          cancelLabel="Giữ CV cũ"
          onConfirm={() => { setConfirmReplace(false); void run('use', true) }}
          onCancel={() => setConfirmReplace(false)}
        />
      )}
      <PageHeader
        title="Tạo CV"
        description="Điền nội dung, chọn mẫu, xem trước bên cạnh rồi tải PDF hoặc dùng làm CV để ứng tuyển. Mục để trống sẽ không hiện trên CV."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Section title="Mẫu CV">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Mẫu CV">
              {TEMPLATES.map(t => (
                <button key={t.value} type="button" role="radio" aria-checked={cv.template === t.value}
                  onClick={() => set({ template: t.value })}
                  className={`rounded-lg border p-2 text-left ${cv.template === t.value ? 'border-brand-600 ring-2 ring-brand-200' : 'border-slate-200 hover:border-slate-300'}`}>
                  <TemplateThumb template={t.value} />
                  <p className="mt-1.5 text-sm font-medium text-slate-900">{t.label}</p>
                  <p className="text-xs text-slate-500">{t.note}</p>
                </button>
              ))}
            </div>
            {cv.template === 'photo' && (
              <p className="text-xs text-slate-500">Mẫu này dùng ảnh đại diện trong <Link to="/student/profile" className="text-brand-700 hover:underline">Hồ sơ</Link> (ảnh JPG hoặc PNG).</p>
            )}
          </Section>

          <Section title="Thông tin cá nhân">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Họ và tên" value={cv.fullName} onChange={v => set({ fullName: v })} />
              <Field label="Vị trí mong muốn" value={cv.position} onChange={v => set({ position: v })} placeholder="Ví dụ: Nhân viên bán hàng bán thời gian" />
              <Field label="Số điện thoại" value={cv.phone} onChange={v => set({ phone: v })} />
              <Field label="Email" value={cv.email} onChange={v => set({ email: v })} />
              <Field label="Địa chỉ" value={cv.address} onChange={v => set({ address: v })} />
              <Field label="Ngày sinh" value={cv.dateOfBirth} onChange={v => set({ dateOfBirth: v })} placeholder="dd/mm/yyyy" />
            </div>
          </Section>

          <Section title="Mục tiêu nghề nghiệp">
            <Field label="Mục tiêu" value={cv.objective} onChange={v => set({ objective: v })} multiline
              placeholder="Ví dụ: Tìm việc bán thời gian buổi tối để rèn kỹ năng giao tiếp, sẵn sàng học hỏi và làm việc lâu dài." />
          </Section>

          {LISTS.map(spec => <ListEditor key={spec.key} spec={spec} items={cv[spec.key]} onChange={items => set({ [spec.key]: items })} />)}

          <Section title="Kỹ năng">
            <Field label="Các kỹ năng, cách nhau bằng dấu phẩy" value={skillsText} onChange={setSkills} placeholder="Ví dụ: Giao tiếp, Tin học văn phòng, Tiếng Anh" />
          </Section>
        </div>

        <div className="min-w-0 space-y-3 xl:sticky xl:top-20 xl:self-start">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => void run('use')}>
              <Upload className="h-4 w-4" />{busy === 'use' ? 'Đang tạo…' : 'Dùng làm CV của tôi'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => void run('pdf')}>
              <Download className="h-4 w-4" />{busy === 'pdf' ? 'Đang tạo…' : 'Xem, tải PDF'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={!!busy} onClick={() => void run('save')}>
              <Save className="h-4 w-4" />Lưu nháp
            </button>
          </div>
          <p className="text-xs text-slate-500">
            {savedAt ? `Đã lưu lúc ${new Date(savedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ngày ${formatDate(savedAt)}.` : 'Chưa lưu: nội dung đang điền sẵn từ hồ sơ của bạn.'}
            {profile.data?.cvFileName && ` CV hiện tại: ${profile.data.cvFileName}.`}
          </p>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}
          {html ? <Preview html={html} /> : <Loading />}
        </div>
      </div>
    </>
  )
}

/** Hình thu nhỏ minh họa bố cục từng mẫu (chỉ để chọn, không phải bản xem trước). */
function TemplateThumb({ template }: { template: CvTemplate }) {
  const line = (w: string, cls = 'bg-slate-300') => <div className={`h-1 rounded ${cls}`} style={{ width: w }} />
  return (
    <div className="flex h-16 overflow-hidden rounded border border-slate-200 bg-white">
      {template === 'modern' && <div className="w-1/3 space-y-1 p-1" style={{ background: '#5b3fd1' }}>{line('80%', 'bg-white/70')}{line('60%', 'bg-white/50')}{line('70%', 'bg-white/50')}</div>}
      <div className="flex-1 space-y-1 p-1.5">
        {template === 'photo'
          ? <div className="flex items-center gap-1"><div className="h-4 w-4 shrink-0 rounded-sm bg-teal-200" />{line('60%', 'bg-teal-600')}</div>
          : <div className={template === 'classic' ? 'flex justify-center' : ''}>{line('55%', template === 'modern' ? 'bg-violet-600' : 'bg-slate-700')}</div>}
        {line('90%')}{line('75%')}{line('85%')}{line('60%')}
      </div>
    </div>
  )
}
