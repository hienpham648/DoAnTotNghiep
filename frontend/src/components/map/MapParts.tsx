import L from 'leaflet'
import { useEffect, useRef, useState } from 'react'
import { TileLayer, useMap } from 'react-leaflet'
import type { LatLng } from '../../lib/geo'

// Ảnh nền bản đồ, miễn phí, không cần key: OpenStreetMap Đức (tên đường tiếng Việt có dấu), dự phòng Esri khi máy chủ
// chính ngừng phản hồi. Không dùng CARTO vì đã yêu cầu API key. Đổi nguồn thì thêm tên miền vào img-src trong
// vercel.json và sửa giống ở app (MapWebView.tsx). Bắt buộc ghi nguồn theo điều khoản sử dụng.
const TILE_SOURCES = [
  {
    url: 'https://tile.openstreetmap.de/{z}/{x}/{y}.png',
    credit: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    credit: 'Tiles &copy; <a href="https://www.esri.com">Esri</a>',
  },
]
/** Chờ chừng này mà chưa có ô ảnh nào thì gọi thêm nguồn kế tiếp. */
const TILE_WAIT_MS = 1000
/** Nguồn đang dùng đòi ảnh mới mà quá chừng này không được ô nào thì chọn lại. */
const TILE_STALL_MS = 3000
// Nguồn trả ảnh gần nhất, bản đồ mở sau hỏi nguồn đó trước
let workingSource = 0

const after = (i: number) => (i + 1) % TILE_SOURCES.length
const addSource = (list: number[], i: number) => (list.includes(i) ? list : [...list, i])

export function OsmTiles() {
  // Các nguồn đang hỏi. Nguồn trước chậm thì vẫn để tải tiếp, nguồn nào trả ảnh trước thì dùng nguồn đó
  const [asking, setAsking] = useState([workingSource])
  const winner = useRef<number | null>(null)
  const [chosen, setChosen] = useState<number | null>(null)
  const got = useRef<Record<number, number>>({})
  const errors = useRef<Record<number, number>>({})
  const watch = useRef<number | undefined>(undefined)

  const askMore = () => setAsking(list => addSource(list, after(list[list.length - 1])))

  useEffect(() => {
    if (chosen != null || asking.length >= TILE_SOURCES.length) return
    const t = setTimeout(askMore, TILE_WAIT_MS)
    return () => clearTimeout(t)
  }, [asking, chosen])

  useEffect(() => () => window.clearTimeout(watch.current), [])

  return (
    <>
      {asking.map(i => (
        <TileLayer
          key={i}
          attribution={TILE_SOURCES[i].credit}
          url={TILE_SOURCES[i].url}
          maxZoom={19}
          eventHandlers={{
            // Ảnh còn lưu trong trình duyệt hiện ra ngay dù máy chủ đã ngừng, nên nguồn đang dùng vẫn phải được theo dõi
            loading: () => {
              if (winner.current !== i) return
              const before = got.current[i]
              window.clearTimeout(watch.current)
              watch.current = window.setTimeout(() => {
                if (winner.current !== i || got.current[i] !== before) return
                winner.current = null
                setChosen(null)
                setAsking(list => addSource(list, after(i)))
              }, TILE_STALL_MS)
            },
            tileload: () => {
              got.current[i] = (got.current[i] ?? 0) + 1
              if (winner.current != null) return
              winner.current = i
              workingSource = i
              setChosen(i)
              setAsking([i])
            },
            // Nguồn báo lỗi liên tiếp thì không cần chờ hết giờ
            tileerror: () => {
              errors.current[i] = (errors.current[i] ?? 0) + 1
              if (errors.current[i] === 4 && winner.current == null) askMore()
            },
          }}
        />
      ))}
    </>
  )
}

// Ghim vẽ bằng HTML thay vì ảnh, để không bị lỗi mất ảnh ghim khi đóng gói bằng Vite
function pin(color: string, size = 28) {
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}" stroke="white" stroke-width="1.5">
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6" fill="white" stroke="none"/></svg>`,
  })
}

// Ghim việc làm màu đỏ, để nổi trên nền bản đồ và không lẫn với chấm xanh "vị trí của tôi"
const JOB_COLOR = '#dc2626'
export const jobIcon = pin(JOB_COLOR)

/**
 * Ghim cho một địa điểm có nhiều việc làm (cùng tọa độ): to hơn và có số việc ở giữa,
 * để người xem biết ở đó có mấy việc thay vì chỉ thấy một ghim che các ghim khác.
 */
export function jobCountIcon(count: number) {
  const size = 36
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${JOB_COLOR}" stroke="white" stroke-width="1.2">
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/>
      <text x="12" y="13.2" text-anchor="middle" font-size="${count > 9 ? 6.5 : 8}" font-weight="700" font-family="Arial, sans-serif" fill="white" stroke="none">${count > 99 ? '99+' : count}</text></svg>`,
  })
}
export const selectedIcon = pin('#dc2626', 34)

/** Màu ghim theo điểm phù hợp: từ 70 xanh lá, từ 50 vàng, thấp hơn xám. */
export function scoreColor(score: number) {
  return score >= 70 ? '#16a34a' : score >= 50 ? '#d97706' : '#64748b'
}

const scoreIcons = new Map<string, L.DivIcon>()
/** Ghim tô màu theo điểm; địa điểm có nhiều việc thì ghim to hơn, ghi số việc. */
export function scorePinIcon(score: number, count = 1, selected = false) {
  const key = `${scoreColor(score)}|${count}|${selected}`
  let icon = scoreIcons.get(key)
  if (!icon) {
    const size = selected ? 42 : count > 1 ? 36 : 30
    icon = L.divIcon({
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size],
      popupAnchor: [0, -size],
      html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${scoreColor(score)}" stroke="white" stroke-width="1.2">
      <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/>${count > 1
        ? `<text x="12" y="13.2" text-anchor="middle" font-size="${count > 9 ? 6.5 : 8}" font-weight="700" font-family="Arial, sans-serif" fill="white" stroke="none">${count > 99 ? '99+' : count}</text>`
        : '<circle cx="12" cy="10" r="2.6" fill="white" stroke="none"/>'}</svg>`,
    })
    scoreIcons.set(key, icon)
  }
  return icon
}

// Chấm xanh dương cho "vị trí của tôi"
export const meIcon = L.divIcon({
  className: '',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  html: '<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid white;box-shadow:0 0 0 2px rgba(37,99,235,.35)"></div>',
})

/** Di chuyển bản đồ tới điểm mới khi giá trị thay đổi từ bên ngoài. */
export function Recenter({ to, zoom }: { to: LatLng | null; zoom?: number }) {
  const map = useMap()
  useEffect(() => {
    if (to) map.setView([to.lat, to.lng], zoom ?? Math.max(map.getZoom(), 14))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to?.lat, to?.lng])
  return null
}

/** Thu phóng để thấy hết các điểm. */
export function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap()
  const key = points.map(p => `${p.lat},${p.lng}`).join('|')
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14)
    else map.fitBounds(L.latLngBounds(points.map(p => [p.lat, p.lng])), { padding: [32, 32], maxZoom: 15 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return null
}
