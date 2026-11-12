import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { publicApi } from '../lib/endpoints'
import { Lightbox } from './ReportEvidence'

/**
 * Ảnh đính kèm một tin tuyển dụng. Tải bằng API (kèm token nếu đã đăng nhập) để chủ tin và quản trị viên
 * xem được cả ảnh của tin chưa duyệt. Bấm ảnh nhỏ để phóng to ngay trên trang.
 * onRemove: có thì mỗi ảnh có nút bỏ (dùng ở form sửa tin). hidden: các thứ tự ảnh đã đánh dấu bỏ, không hiện.
 */
export function JobImages({ jobId, count, size = 'md', onRemove, hidden = [] }: {
  jobId: number
  count: number
  size?: 'sm' | 'md'
  onRemove?: (index: number) => void
  hidden?: number[]
}) {
  const [urls, setUrls] = useState<(string | null)[]>([])
  const [open, setOpen] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    const made: string[] = []
    setUrls(Array.from({ length: count }, () => null))
    for (let i = 0; i < count; i++) {
      publicApi.jobImage(jobId, i)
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
  }, [jobId, count])

  const shown = urls.map((url, i) => ({ url, i })).filter(x => !hidden.includes(x.i))
  if (shown.length === 0) return null
  const loaded = shown.map(x => x.url).filter((u): u is string => u != null)
  const box = size === 'sm' ? 'h-20 w-20' : 'h-28 w-40'
  return (
    <div className="flex flex-wrap gap-2">
      {shown.map(({ url, i }) => (
        <div key={i} className={`relative overflow-hidden border border-slate-200 bg-white ${box}`}>
          {url ? (
            <button type="button" onClick={() => setOpen(loaded.indexOf(url))} className="block h-full w-full hover:opacity-90" title="Bấm để phóng to">
              <img src={url} alt={`Ảnh ${i + 1} của tin`} className="h-full w-full object-cover" />
            </button>
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">Đang tải…</div>
          )}
          {onRemove && (
            <button type="button" onClick={() => onRemove(i)} className="absolute top-1 right-1 bg-slate-900/70 p-0.5 text-[#fff] hover:bg-slate-900">
              <X className="h-3.5 w-3.5" /><span className="sr-only">Bỏ ảnh {i + 1}</span>
            </button>
          )}
        </div>
      ))}
      {open != null && loaded.length > 0 && (
        <Lightbox urls={loaded} index={Math.min(open, loaded.length - 1)} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </div>
  )
}
