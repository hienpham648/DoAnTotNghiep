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

export const jobIcon = pin('#0e7a68')
export const selectedIcon = pin('#dc2626', 34)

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
