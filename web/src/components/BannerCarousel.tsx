import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'

export interface Banner {
  src: string
  alt: string
  /** Trang mở ra khi bấm vào hình */
  to: string
}

const INTERVAL_MS = 5000
/** Kéo quá chừng này (px) thì tính là vuốt sang hình khác */
const SWIPE_PX = 50

/**
 * Hình bìa trượt ở trang chủ: tự chuyển sau 5 giây (dừng khi rê chuột vào hoặc đang chọn bằng bàn phím), vuốt trên điện
 * thoại hoặc kéo chuột để chuyển, có chấm chỉ vị trí và nút mũi tên. Người dùng bật "giảm chuyển động" của hệ điều hành
 * thì không tự chuyển và không có hiệu ứng trượt.
 */
export default function BannerCarousel({ banners }: { banners: Banner[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dragX, setDragX] = useState(0)
  const drag = useRef<{ startX: number; moved: boolean } | null>(null)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const count = banners.length
  const go = (i: number) => setIndex((i + count) % count)

  useEffect(() => {
    if (paused || reduced || count < 2) return
    const timer = setTimeout(() => setIndex(i => (i + 1) % count), INTERVAL_MS)
    return () => clearTimeout(timer)
  }, [index, paused, reduced, count])

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    drag.current = { startX: e.clientX, moved: false }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    const dx = e.clientX - drag.current.startX
    if (Math.abs(dx) > 5) drag.current.moved = true
    setDragX(dx)
  }

  function onPointerUp() {
    if (!drag.current) return
    if (dragX <= -SWIPE_PX) go(index + 1)
    else if (dragX >= SWIPE_PX) go(index - 1)
    setDragX(0)
    // Giữ cờ "đã kéo" tới sau sự kiện click, để kéo xong không bị mở trang của hình
    setTimeout(() => { drag.current = null }, 0)
  }

  const arrow = 'absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-[#fff] opacity-0 transition-opacity hover:bg-black/40 group-hover:opacity-100 focus-visible:opacity-100 md:flex'

  return (
    <div
      className="group relative w-full touch-pan-y select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="overflow-hidden" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp} onPointerLeave={() => drag.current && onPointerUp()}>
        <div
          className={`flex ${dragX || reduced ? '' : 'transition-transform duration-500 ease-out'}`}
          style={{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }}
        >
          {banners.map((b, i) => (
            <Link
              key={b.src}
              to={b.to}
              draggable={false}
              tabIndex={i === index ? 0 : -1}
              aria-hidden={i !== index}
              className="w-full shrink-0"
              onClick={e => { if (drag.current?.moved) e.preventDefault() }}
            >
              <img src={b.src} alt={b.alt} width={1888} height={793} draggable={false}
                loading={i === 0 ? 'eager' : 'lazy'} className="h-auto w-full" />
            </Link>
          ))}
        </div>
      </div>

      {count > 1 && (
        <>
          <button type="button" aria-label="Hình trước" className={`${arrow} left-3`} onClick={() => go(index - 1)}>
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button type="button" aria-label="Hình sau" className={`${arrow} right-3`} onClick={() => go(index + 1)}>
            <ChevronRight className="h-6 w-6" />
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
            {banners.map((b, i) => (
              <button key={b.src} type="button" aria-label={`Hình ${i + 1}`} aria-current={i === index}
                onClick={() => go(i)}
                className={`h-2.5 rounded-full shadow transition-all ${i === index ? 'w-7 bg-[#fff]' : 'w-2.5 bg-[#fff]/50 hover:bg-[#fff]/80'}`} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
