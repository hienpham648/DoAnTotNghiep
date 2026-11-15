import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { adminApi, reviewApi } from '../lib/endpoints'

export const MAX_EVIDENCE = 3
const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Ô chọn ảnh minh chứng khi báo cáo một đánh giá: tối đa 3 ảnh JPG / PNG / WebP, mỗi ảnh 5 MB
 * (backend kiểm tra lại). Có hình xem trước và nút bỏ từng ảnh.
 */
export function EvidencePicker({ files, onChange, note }: { files: File[]; onChange: (files: File[]) => void; note?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const previews = useMemo(() => files.map(f => URL.createObjectURL(f)), [files])
  useEffect(() => () => previews.forEach(u => URL.revokeObjectURL(u)), [previews])

  function add(list: FileList | null) {
    if (!list) return
    setError('')
    const next = [...files]
    for (const f of Array.from(list)) {
      if (!ACCEPT.includes(f.type)) { setError('Chỉ nhận ảnh JPG, PNG hoặc WebP.'); continue }
      if (f.size > MAX_BYTES) { setError(`Ảnh "${f.name}" lớn hơn 5 MB.`); continue }
      if (next.length >= MAX_EVIDENCE) { setError(`Chỉ gửi kèm tối đa ${MAX_EVIDENCE} ảnh.`); break }
      next.push(f)
    }
    onChange(next)
    // Cho phép chọn lại đúng file vừa bỏ
    if (input.current) input.current.value = ''
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {previews.map((url, i) => (
          <div key={url} className="relative h-20 w-20 overflow-hidden rounded-lg border border-slate-200">
            <img src={url} alt={`Ảnh minh chứng ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => onChange(files.filter((_, k) => k !== i))}
              className="absolute top-1 right-1 bg-black/60 p-0.5 text-white hover:bg-black/80"
              title="Bỏ ảnh này"
            >
              <X className="h-3.5 w-3.5" />
              <span className="sr-only">Bỏ ảnh {i + 1}</span>
            </button>
          </div>
        ))}
        {files.length < MAX_EVIDENCE && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 text-xs text-slate-500 hover:border-brand-500 hover:text-brand-700"
          >
            <ImagePlus className="h-5 w-5" />
            Thêm ảnh
          </button>
        )}
      </div>
      <input ref={input} type="file" accept={ACCEPT.join(',')} multiple hidden onChange={e => add(e.target.files)} />
      <p className="mt-1.5 text-xs text-slate-500">
        {note ?? `Ảnh minh chứng (không bắt buộc): tối đa ${MAX_EVIDENCE} ảnh, ví dụ ảnh chụp tin nhắn, bảng chấm công. Chỉ quản trị viên xem được.`}
      </p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

/** Xem ảnh cỡ lớn ngay trên trang: nút ‹ › (hoặc phím mũi tên) để chuyển ảnh, Esc / bấm ra ngoài để đóng. */
export function Lightbox({ urls, index, onIndex, onClose }: {
  urls: string[]; index: number; onIndex: (i: number) => void; onClose: () => void
}) {
  const many = urls.length > 1
  const go = (step: number) => onIndex((index + step + urls.length) % urls.length)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowRight' && many) go(1)
      else if (e.key === 'ArrowLeft' && many) go(-1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // Màu cố định (không theo chế độ sáng / tối) để nút luôn nổi trên lớp nền đen
  const btn = 'bg-[#ffffff2e] p-2 text-[#fff] hover:bg-[#ffffff4d]'
  const nav = `absolute top-1/2 -translate-y-1/2 ${btn}`
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ảnh minh chứng"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000000d9] p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <img src={urls[index]} alt={`Ảnh minh chứng ${index + 1}`} className="max-h-[85vh] max-w-full rounded-lg object-contain shadow-2xl" />
      <button type="button" onClick={onClose} className={`absolute top-4 right-4 ${btn}`}>
        <X className="h-5 w-5" /><span className="sr-only">Đóng</span>
      </button>
      {many && (
        <>
          <button type="button" onClick={() => go(-1)} className={`${nav} left-4`}>
            <ChevronLeft className="h-6 w-6" /><span className="sr-only">Ảnh trước</span>
          </button>
          <button type="button" onClick={() => go(1)} className={`${nav} right-4`}>
            <ChevronRight className="h-6 w-6" /><span className="sr-only">Ảnh sau</span>
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#ffffff2e] px-3 py-1 text-sm text-[#fff] tabular-nums">
            {index + 1} / {urls.length}
          </p>
        </>
      )}
    </div>
  )
}

/**
 * Các ảnh minh chứng đã gửi kèm một báo cáo (kind = report) hoặc kèm đánh giá thấp (kind = review).
 * Ảnh báo cáo cần đăng nhập mới tải được (ảnh kèm đánh giá thì công khai cùng đánh giá), nên tải bằng API rồi mới hiện; bấm vào ảnh nhỏ để phóng to ngay trên trang.
 */
export function EvidenceImages({ reviewId, count, kind = 'report' }: { reviewId: number; count: number; kind?: 'report' | 'review' | 'job-report' }) {
  const [urls, setUrls] = useState<(string | null)[]>([])
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    const made: string[] = []
    setUrls(Array.from({ length: count }, () => null))
    for (let i = 0; i < count; i++) {
      (kind === 'review' ? reviewApi.evidenceImage : kind === 'job-report' ? adminApi.reportImage : reviewApi.reportImage)(reviewId, i)
        .then(blob => {
          const url = URL.createObjectURL(blob)
          made.push(url)
          if (alive) setUrls(u => u.map((old, k) => (k === i ? url : old)))
        })
        .catch(() => undefined)
    }
    return () => {
      alive = false
      made.forEach(u => URL.revokeObjectURL(u))
    }
  }, [reviewId, count, kind])

  if (count === 0) return null
  const loaded = urls.filter((u): u is string => u != null)
  return (
    <div className="mt-2">
      <p className="text-xs font-semibold">Ảnh minh chứng ({count})</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {urls.map((url, i) => url ? (
          <button
            key={i}
            type="button"
            onClick={() => setOpen(loaded.indexOf(url))}
            className="block h-20 w-20 overflow-hidden rounded-lg border border-slate-200 bg-white hover:ring-2 hover:ring-brand-500"
            title="Bấm để phóng to"
          >
            <img src={url} alt={`Ảnh minh chứng ${i + 1}`} className="h-full w-full object-cover" />
          </button>
        ) : (
          <div key={i} className="flex h-20 w-20 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs text-slate-400">Đang tải…</div>
        ))}
      </div>
      {open != null && loaded.length > 0 && (
        <Lightbox urls={loaded} index={Math.min(open, loaded.length - 1)} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
