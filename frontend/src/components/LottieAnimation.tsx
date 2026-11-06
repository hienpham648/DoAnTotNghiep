import { useEffect, useRef } from 'react'

/**
 * Hoạt ảnh Lottie (file JSON trong assets/lottie). Dùng bản light của lottie-web: chỉ vẽ SVG và không chạy biểu thức
 * nhúng trong file, nên nhẹ và an toàn với file tải từ mạng. Thư viện và file hoạt ảnh chỉ được tải khi màn hình khớp
 * điều kiện `media` (mặc định luôn tải), nên trang không nặng thêm ở màn hình nhỏ. Người dùng bật "giảm chuyển động"
 * của hệ điều hành thì hình đứng yên.
 *
 * @param load hàm import file JSON, ví dụ () => import('../assets/lottie/wumpus.json')
 */
export default function LottieAnimation({ load, media, align = 'xMidYMid', className }: {
  load: () => Promise<{ default: unknown }>
  media?: string
  /** Căn hình trong khung (preserveAspectRatio của SVG), ví dụ xMidYMax để chân hình chạm đáy khung */
  align?: string
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (media && !window.matchMedia(media).matches) return
    let alive = true
    let destroy: (() => void) | undefined
    void Promise.all([import('lottie-web/build/player/lottie_light'), load()]).then(([lottie, data]) => {
      if (!alive || !box.current) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const anim = lottie.default.loadAnimation({
        container: box.current,
        renderer: 'svg',
        loop: true,
        autoplay: !still,
        animationData: data.default,
        rendererSettings: { preserveAspectRatio: `${align} meet` },
      })
      destroy = () => anim.destroy()
    }).catch(() => { /* không tải được thì để trống, không ảnh hưởng trang */ })
    return () => {
      alive = false
      destroy?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media, align])

  return <div ref={box} aria-hidden="true" className={className} />
}
