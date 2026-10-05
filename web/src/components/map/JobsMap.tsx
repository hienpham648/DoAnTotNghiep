import { Circle, MapContainer, Marker, Popup } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { formatDistance, type LatLng } from '../../lib/geo'
import { formatSalary } from '../../lib/format'
import type { Job } from '../../types'
import { FitBounds, jobIcon, meIcon, OsmTiles } from './MapParts'

/**
 * Bản đồ "Việc gần tôi": vị trí người tìm (chấm xanh dương), vòng bán kính và ghim từng việc.
 */
export default function JobsMap({ center, radiusKm, jobs, height = 360 }: {
  center: LatLng
  radiusKm: number
  jobs: Job[]
  height?: number | string
}) {
  const located = jobs.filter(j => j.latitude != null && j.longitude != null)
  const points = [center, ...located.map(j => ({ lat: j.latitude!, lng: j.longitude! }))]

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
        {located.map(j => (
          <Marker key={j.id} position={[j.latitude!, j.longitude!]} icon={jobIcon}>
            <Popup>
              <div className="space-y-0.5">
                <Link to={`/jobs/${j.id}`} className="font-semibold">{j.title}</Link>
                <div>{j.companyName}</div>
                <div>{formatSalary(j)}</div>
                {j.distanceKm != null && <div>Cách bạn {formatDistance(j.distanceKm)}</div>}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
