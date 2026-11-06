import { Circle, MapContainer, Marker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { formatDistance, type LatLng } from '../../lib/geo'
import { formatSalary } from '../../lib/format'
import type { Job } from '../../types'
import { FitBounds, jobCountIcon, jobIcon, meIcon, OsmTiles } from './MapParts'

/**
 * Bản đồ "Việc gần tôi": vị trí người tìm (chấm xanh dương), vòng bán kính và ghim đỏ cho từng địa điểm có việc
 * (địa điểm có nhiều việc thì ghim ghi số việc, bấm vào thấy cả danh sách).
 */
export default function JobsMap({ center, radiusKm, jobs, height = 360 }: {
  center: LatLng
  radiusKm: number
  jobs: Job[]
  height?: number | string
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
        <Circle
          center={[center.lat, center.lng]}
          radius={radiusKm * 1000}
          pathOptions={{ color: '#1a66cc', weight: 1, fillOpacity: 0.06 }}
        />
        <Marker position={[center.lat, center.lng]} icon={meIcon}>
          <Popup>Vị trí của bạn</Popup>
        </Marker>
        {places.map(place => (
          <Marker
            key={place.key}
            position={[place.lat, place.lng]}
            icon={place.jobs.length > 1 ? jobCountIcon(place.jobs.length) : jobIcon}
          >
            <Popup>
              {place.jobs.length > 1 && <div className="mb-1.5 font-semibold">{place.jobs.length} việc làm tại địa điểm này</div>}
              <div className="max-h-56 space-y-2 overflow-y-auto">
                {place.jobs.map(j => (
                  <div key={j.id} className="space-y-0.5">
                    <Link to={`/jobs/${j.id}`} className="font-semibold">{j.title}</Link>
                    <div>{j.companyName}</div>
                    <div>{formatSalary(j)}</div>
                  </div>
                ))}
              </div>
              {place.jobs[0].distanceKm != null && <div className="mt-1.5">Cách bạn {formatDistance(place.jobs[0].distanceKm)}</div>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
