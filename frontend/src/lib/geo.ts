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
  /** Thông tin gốc của kết quả, dùng để so với địa chỉ người dùng gõ */
  props: Record<string, string | undefined>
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
 * Dịch vụ miễn phí nên chỉ gọi khi người dùng bấm "Tìm" hoặc đã ngừng gõ địa chỉ, không gọi theo từng phím gõ.
 */
export async function searchPlaces(query: string, limit = 5): Promise<Place[]> {
  const url = new URL('https://photon.komoot.io/api/')
  url.search = new URLSearchParams({ q: query, limit: String(limit), bbox: VIETNAM_BBOX }).toString()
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
    return { name, position: { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }, props: p }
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

// ---------------------------------------------------------------- tìm đúng chỗ theo địa chỉ làm việc

/** Chữ thường, bỏ dấu tiếng Việt, bỏ ký tự ngăn cách, để so địa chỉ người gõ với kết quả của bản đồ. */
const plain = (s = '') => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd')
  .replace(/[^a-z0-9/]+/g, ' ').trim()

const streetKey = (s?: string) => plain(s).replace(/^(duong|pho)\s+/, '')

/**
 * Tìm chỗ ứng với địa chỉ "số nhà đường, phường, quận" ở một thành phố. Dữ liệu bản đồ miễn phí hiếm khi có đúng số
 * nhà, nên chỉ nhận kết quả nằm trên đúng con đường đó, ưu tiên đúng phường / quận rồi đúng (hoặc gần) số nhà.
 * best: chỗ nên ghim (null nếu không thấy con đường); exact: khớp đúng số nhà; others: các chỗ khác để chọn.
 */
export async function findAddress(address: string, city: string): Promise<{ best: Place | null; exact: boolean; others: Place[] }> {
  const parts = address.split(',').map(p => p.trim()).filter(Boolean)
  if (!parts.length) return { best: null, exact: false, others: [] }
  const m = /^(?:số\s+)?(\d+[a-z]?(?:\/\d+[a-z]?)*)\s+(.+)$/i.exec(parts[0])
  const number = m?.[1].toLowerCase()
  const streetName = m ? m[2] : parts[0]
  const street = streetKey(streetName)
  const areas = parts.slice(1).map(a => plain(a).replace(/^(phuong|quan|xa|huyen)\s+(?=\D)/, ''))
  const cityName = city.replace(/^(TP\.?|Thành phố)\s*/i, '')
  const cityKey = plain(cityName)
  const inCity = (p: Place) => plain([p.props.city, p.props.county, p.props.state].join(' ')).includes(cityKey)
  const onStreet = (p: Place) => streetKey(p.props.street) === street || (p.props.type === 'street' && streetKey(p.props.name) === street)

  // Hỏi lần lượt từ cụ thể tới rộng, thấy con đường thì dừng
  const queries = [[...parts, cityName], [streetName, ...parts.slice(1), cityName], [streetName, cityName]]
    .map(q => q.filter(Boolean).join(', '))
  const found = new Map<string, Place>()
  for (const q of new Set(queries)) {
    // Dịch vụ miễn phí đôi khi từ chối: đã có kết quả từ lần hỏi trước thì dùng tiếp, chưa có gì mới báo lỗi
    const results = await searchPlaces(q, 10).catch(e => { if (found.size) return []; throw e })
    for (const p of results) if (inCity(p)) found.set(`${p.position.lat},${p.position.lng}`, p)
    if ([...found.values()].some(onStreet)) break
  }

  const score = (p: Place) => {
    const text = ` ${plain([p.props.name, p.props.locality, p.props.district, p.props.city, p.props.county].join(' '))} `
    const area = areas.filter(a => a && text.includes(` ${a} `)).length * 2000
    const house = p.props.housenumber?.toLowerCase()
    if (number && house === number) return area + 1000
    const gap = number && house ? Math.abs(parseInt(house, 10) - parseInt(number, 10)) : NaN
    if (gap <= 20) return area + 200 - gap
    return area + (p.props.type === 'street' ? 100 : 0)
  }
  const matches = [...found.values()].filter(onStreet).sort((a, b) => score(b) - score(a))
  const best = matches[0] ?? null
  const pool = best ? matches.slice(1) : [...found.values()]
  const others = pool.filter((p, i) => p.name !== best?.name && pool.findIndex(o => o.name === p.name) === i).slice(0, 4)
  return { best, exact: !!best && !!number && best.props.housenumber?.toLowerCase() === number, others }
}
