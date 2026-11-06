import { Navigation } from 'lucide-react'
import { MapContainer, Marker } from 'react-leaflet'
import { directionsUrl, type LatLng } from '../../lib/geo'
import { jobIcon, OsmTiles } from './MapParts'

/** Bản đồ nhỏ trên trang chi tiết tin, kèm nút chỉ đường bằng Google Maps. */
export default function JobLocationMap({ position, address }: { position: LatLng; address: string }) {
  return (
    <div className="space-y-3">
      <div className="isolate h-64 overflow-hidden rounded-lg border border-slate-200">
        {/* Lăn chuột trong khung: phóng to / thu nhỏ bản đồ; ngoài khung: cuộn trang như bình thường */}
        <MapContainer center={[position.lat, position.lng]} zoom={16} style={{ height: '100%', width: '100%' }}>
          <OsmTiles />
          <Marker position={[position.lat, position.lng]} icon={jobIcon} />
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">{address}</p>
        <a href={directionsUrl(position)} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
          <Navigation className="h-4 w-4" />Chỉ đường (Google Maps)
        </a>
      </div>
    </div>
  )
}
