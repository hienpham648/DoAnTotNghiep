// Vị trí, tìm địa chỉ trên bản đồ (OpenStreetMap / Nominatim, miễn phí, không cần key)

export interface LatLng {
  lat: number
  lng: number
}

// Trung tâm Việt Nam, dùng khi chưa có vị trí nào
export const VIETNAM_CENTER: LatLng = { lat: 16.0544, lng: 108.2022 }

/** Lấy vị trí hiện tại từ trình duyệt (trình duyệt sẽ hỏi quyền người dùng). */
export function getCurrentPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Trình duyệt không hỗ trợ lấy vị trí. Hãy chọn vị trí trên bản đồ.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      pos => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      err => reject(new Error(
        err.code === err.PERMISSION_DENIED
          ? 'Bạn đã chặn quyền vị trí. Hãy cho phép trong cài đặt trình duyệt, hoặc chọn vị trí trên bản đồ.'
          : err.code === err.TIMEOUT
            ? 'Lấy vị trí quá lâu. Hãy thử lại hoặc chọn vị trí trên bản đồ.'
            : 'Không lấy được vị trí hiện tại. Hãy chọn vị trí trên bản đồ.',
      )),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  })
}

export interface Place {
  name: string
  position: LatLng
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: Record<string, string | undefined>
}

// Khung bao lãnh thổ Việt Nam (kinh độ, vĩ độ) để chỉ tìm địa chỉ trong nước
const VIETNAM_BBOX = '102.1,8.4,109.5,23.4'

/**
 * Tìm địa chỉ trong Việt Nam bằng Photon (komoot, dữ liệu OpenStreetMap, miễn phí, không cần key).
 * Dùng Photon thay cho Nominatim vì một số mạng ở Việt Nam chặn tên miền openstreetmap.org.
 * Dịch vụ miễn phí nên chỉ gọi khi người dùng bấm "Tìm", không gọi theo từng phím gõ.
 */
export async function searchPlaces(query: string): Promise<Place[]> {
  const url = new URL('https://photon.komoot.io/api/')
  url.search = new URLSearchParams({ q: query, limit: '5', bbox: VIETNAM_BBOX }).toString()
  let res: Response
  try {
    res = await fetch(url)
  } catch {
    throw new Error('Không kết nối được dịch vụ tìm địa chỉ. Hãy bấm trực tiếp lên bản đồ để chọn vị trí.')
  }
  if (!res.ok) throw new Error('Không tìm được địa chỉ lúc này, thử lại sau ít giây.')
  const data = (await res.json()) as { features: PhotonFeature[] }
  return data.features.map(f => {
    const p = f.properties
    const street = [p.housenumber, p.street].filter(Boolean).join(' ')
    const name = [p.name, street, p.locality, p.district, p.city ?? p.state].filter(Boolean)
      .filter((v, i, all) => all.indexOf(v) === i) // bỏ phần trùng lặp
      .join(', ')
    return { name, position: { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] } }
  })
}

/** Đường dẫn chỉ đường trên Google Maps (mở trang web / app Google Maps, không cần API key). */
export function directionsUrl(to: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`
}

export function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km`
}

/** Làm tròn tọa độ (5 chữ số ≈ 1 m) để đưa lên đường dẫn cho gọn. */
export function roundCoord(n: number) {
  return Math.round(n * 1e5) / 1e5
}
