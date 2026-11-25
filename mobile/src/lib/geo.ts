import * as Location from 'expo-location'

export interface LatLng {
  lat: number
  lng: number
}

/** Lấy vị trí hiện tại (hỏi quyền nếu chưa có). Lỗi trả thông báo tiếng Việt, kèm gợi ý chọn trên bản đồ. */
export async function getCurrentPosition(): Promise<LatLng> {
  const perm = await Location.requestForegroundPermissionsAsync()
  if (!perm.granted) {
    throw new Error('Bạn chưa cho phép dùng vị trí. Hãy cấp quyền trong cài đặt điện thoại, hoặc chọn vị trí trên bản đồ.')
  }
  try {
    const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
    return { lat: p.coords.latitude, lng: p.coords.longitude }
  } catch {
    throw new Error('Không lấy được vị trí hiện tại. Hãy bật định vị (GPS) hoặc chọn vị trí trên bản đồ.')
  }
}

/** Đã được cấp quyền vị trí từ trước chưa (để tự lấy vị trí, không hỏi lại). */
export async function hasLocationPermission() {
  return (await Location.getForegroundPermissionsAsync()).granted
}

/** Làm tròn tọa độ (5 chữ số, khoảng 1 mét). */
export function roundCoord(n: number) {
  return Math.round(n * 1e5) / 1e5
}

export interface Place {
  name: string
  position: LatLng
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] }
  properties: { name?: string; housenumber?: string; street?: string; locality?: string; district?: string; city?: string; state?: string }
}

// Khung bao lãnh thổ Việt Nam (kinh độ, vĩ độ) để chỉ tìm địa chỉ trong nước
const VIETNAM_BBOX = '102.1,8.4,109.5,23.4'

/**
 * Tìm địa chỉ trong Việt Nam bằng Photon (dữ liệu OpenStreetMap, miễn phí, không cần key), giống bản web.
 * Chỉ gọi khi người dùng bấm "Tìm", không gọi theo từng phím gõ.
 */
export async function searchPlaces(query: string): Promise<Place[]> {
  const params = `q=${encodeURIComponent(query)}&limit=5&bbox=${VIETNAM_BBOX}`
  let res: Response
  try {
    res = await fetch(`https://photon.komoot.io/api/?${params}`)
  } catch {
    throw new Error('Không kết nối được dịch vụ tìm địa chỉ. Hãy chạm trực tiếp lên bản đồ để chọn vị trí.')
  }
  if (!res.ok) throw new Error('Không tìm được địa chỉ lúc này, thử lại sau ít giây.')
  const data = (await res.json()) as { features: PhotonFeature[] }
  return data.features.map(f => {
    const p = f.properties
    const street = [p.housenumber, p.street].filter(Boolean).join(' ')
    const name = [p.name, street, p.locality, p.district, p.city ?? p.state].filter(Boolean)
      .filter((v, i, all) => all.indexOf(v) === i)
      .join(', ')
    return { name, position: { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] } }
  })
}
