import L from 'leaflet'
import { useEffect } from 'react'
import { TileLayer, useMap } from 'react-leaflet'
import type { LatLng } from '../../lib/geo'

// Nền bản đồ của cộng đồng OpenStreetMap Pháp: miễn phí, không cần key, tên đường hiển thị tiếng Việt có dấu.
// Không dùng máy chủ tile.openstreetmap.org (một số mạng ở Việt Nam chặn tên miền này)
// và CARTO (đã yêu cầu API key khi tải từ trang web). Bắt buộc ghi nguồn theo điều khoản sử dụng.
export function OsmTiles() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://www.openstreetmap.fr">OSM France</a>'
      url="https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png"
      subdomains="abc"
      maxZoom={19}
    />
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
