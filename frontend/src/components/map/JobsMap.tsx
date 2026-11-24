import { Circle, MapContainer, Marker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { formatDistance, type LatLng } from '../../lib/geo'
import { formatSalary } from '../../lib/format'
import type { Job } from '../../types'
import { FitBounds, jobCountIcon, jobIcon, meIcon, OsmTiles, Recenter, scorePinIcon } from './MapParts'

/**
 * Bản đồ "Việc làm quanh bạn": vị trí người tìm (chấm xanh dương), vòng bán kính và ghim cho từng địa điểm có việc
 * (địa điểm có nhiều việc thì ghim ghi số việc, bấm vào thấy cả danh sách).
 *
 * scores: điểm phù hợp theo mã tin. Có thì ghim tô màu theo điểm cao nhất tại địa điểm đó (xanh, vàng, xám),
 * không có thì ghim đỏ như trước.
 * onSelect: gọi khi bấm một ghim (để danh sách bên dưới nhảy tới tin đó).
 * focus: đưa bản đồ tới điểm này (khi bấm "Xem trên bản đồ" ở danh sách).
 */
export default function JobsMap({ center, radiusKm, jobs, height = 360, scores, selectedId, onSelect, focus }: {
  center: LatLng
  radiusKm: number
  jobs: Job[]
  height?: number | string
  scores?: Record<number, number>
  selectedId?: number | null
  onSelect?: (jobId: number) => void
  focus?: LatLng | null
}) {
  const located = jobs.filter(j => j.latitude != null && j.longitude != null)
  const points = [center, ...located.map(j => ({ lat: j.latitude!, lng: j.longitude! }))]
  // Nhiều việc cùng một chỗ (ví dụ một cửa hàng đăng nhiều tin) sẽ có ghim đè lên nhau, chỉ thấy được một cái.
  // Gom các việc cùng tọa độ (làm tròn tới khoảng 1 mét) thành một ghim có ghi số việc.
  const byPlace = new Map<string, { key: string; lat: number; lng: number; jobs: Job[] }>()
  for (const j of located) {
    const key = `${j.latitude!.toFixed(5)},${j.longitude!.toFixed(5)}`
    const place = byPlace.get(key) ?? { key, lat: j.latitude!, lng: j.longitude!, jobs: [] }
    place.jobs.push(j)
    byPlace.set(key, place)
  }
  const places = [...byPlace.values()]

  return (
    <div className="isolate overflow-hidden rounded-xl border border-slate-200" style={{ height }}>
      <MapContainer center={[center.lat, center.lng]} zoom={13} style={{ height: '100%', width: '100%' }}>
        <OsmTiles />
        <FitBounds points={points} />
        <Recenter to={focus ?? null} zoom={16} />
        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: '#1a66cc', weight: 1, fillOpacity: 0.06 }}
        />
        <Marker position={[center.lat, center.lng]} icon={meIcon}>
          <Popup>Vị trí của bạn</Popup>
        </Marker>
        {places.map(place => {
          const best = scores ? Math.max(...place.jobs.map(j => scores[j.id] ?? 0)) : null
          const selected = selectedId != null && place.jobs.some(j => j.id === selectedId)
          const icon = best != null
            ? scorePinIcon(best, place.jobs.length, selected)
            : place.jobs.length > 1 ? jobCountIcon(place.jobs.length) : jobIcon
          return (
            <Marker
              key={place.key}
              position={[place.lat, place.lng]}
              icon={icon}
              zIndexOffset={selected ? 1000 : 0}
              eventHandlers={onSelect ? { click: () => onSelect(place.jobs[0].id) } : undefined}
            >
              <Popup>
                {place.jobs.length > 1 && <div className="mb-1.5 font-semibold">{place.jobs.length} việc làm tại địa điểm này</div>}
                <div className="max-h-56 space-y-2 overflow-y-auto">
                  {place.jobs.map(j => (
                    <div key={j.id} className="space-y-0.5">
                      <Link to={`/jobs/${j.id}`} className="font-semibold">{j.title}</Link>
                      <div>{j.companyName}</div>
                      <div>{formatSalary(j)}</div>
                      {scores && scores[j.id] != null && <div>Phù hợp {scores[j.id]}%</div>}
                    </div>
                  ))}
                </div>
                {place.jobs[0].distanceKm != null && <div className="mt-1.5">Cách bạn {formatDistance(place.jobs[0].distanceKm)}</div>}
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
