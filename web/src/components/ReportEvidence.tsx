import { ImagePlus, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { reviewApi } from '../lib/endpoints'

export const MAX_EVIDENCE = 3
const MAX_BYTES = 5 * 1024 * 1024
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']

/**
 * Ô chọn ảnh minh chứng khi báo cáo một đánh giá: tối đa 3 ảnh JPG / PNG / WebP, mỗi ảnh 5 MB
 * (backend kiểm tra lại). Có hình xem trước và nút bỏ từng ảnh.
 */
export function EvidencePicker({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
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
              className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80"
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
        Ảnh minh chứng (không bắt buộc): tối đa {MAX_EVIDENCE} ảnh, ví dụ ảnh chụp tin nhắn, bảng chấm công. Chỉ quản trị viên xem được.
      </p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}

/**
 * Các ảnh minh chứng đã gửi kèm một báo cáo. Ảnh cần đăng nhập mới tải được (chỉ quản trị viên và người báo cáo),
 * nên tải bằng API rồi mới hiện; bấm vào ảnh để mở cỡ lớn ở thẻ mới.
 */
export function EvidenceImages({ reviewId, count }: { reviewId: number; count: number }) {
  const [urls, setUrls] = useState<(string | null)[]>([])

  useEffect(() => {
    let alive = true
    const made: string[] = []
    setUrls(Array.from({ length: count }, () => null))
    for (let i = 0; i < count; i++) {
      reviewApi.reportImage(reviewId, i)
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
  }, [reviewId, count])

  if (count === 0) return null
  return (
    <div className="mt-2">
      <p className="text-xs font-semibold">Ảnh minh chứng ({count})</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {urls.map((url, i) => url ? (
          <a key={i} href={url} target="_blank" rel="noreferrer" className="block h-24 w-24 overflow-hidden rounded-lg border border-slate-200 bg-white" title="Bấm để xem ảnh lớn">
            <img src={url} alt={`Ảnh minh chứng ${i + 1}`} className="h-full w-full object-cover" />
          </a>
        ) : (
          <div key={i} className="flex h-24 w-24 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs text-slate-400">Đang tải…</div>
        ))}
      </div>
    </div>
  )
}
