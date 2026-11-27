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
export async function searchPlaces(query: string, limit = 5, near?: LatLng): Promise<Place[]> {
  const url = new URL('https://photon.komoot.io/api/')
  url.search = new URLSearchParams({ q: query, limit: String(limit), bbox: VIETNAM_BBOX,
    // near: ưu tiên kết quả quanh điểm này
    ...(near ? { lat: String(near.lat), lon: String(near.lng) } : {}) }).toString()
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
const plain = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/đ/g, 'd')
  .replace(/[^a-z0-9/]+/g, ' ').trim()

/** Tên đường để so: "Đường Số 46", "đường 46" đều thành "46". */
const streetKey = (s?: string) => plain(s).replace(/^(duong|pho)\s+/, '').replace(/^so\s+(?=\d)/, '')

/** Phường, quận bỏ chữ đứng trước ("Phường Hiệp Bình" thành "hiep binh", riêng "Quận 1" giữ nguyên). */
const areaKey = (s?: string) => plain(s).replace(/^(phuong|quan|xa|huyen)\s+(?=\D)/, '')

/**
 * Đọc địa chỉ người dùng gõ theo nhiều kiểu: có hay không dấu phẩy sau số nhà ("15/24, đường 46"), viết tắt
 * ("đ.", "p.", "q."), "số 24 hẻm 15 đường 46", chỉ ghi hẻm, hoặc ghi lại cả tên thành phố.
 */
function readAddress(address: string, cityKey: string) {
  const text = address.normalize('NFC')
    .replace(/(^|[\s,])(?:đ|d)\.\s*/gi, '$1đường ').replace(/(^|[\s,])p\.\s*/gi, '$1phường ').replace(/(^|[\s,])q\.\s*/gi, '$1quận ')
  const isCity = (part: string) => {
    const k = plain(part).replace(/^(tp|thanh pho)\s*/, '')
    return k === cityKey || (cityKey === 'ho chi minh' && /^(hcm|tphcm|sai gon)$/.test(k))
  }
  const parts = text.split(/[,;\n]|\s-\s/).map(p => p.trim()).filter(p => p && !isCity(p))
  if (parts.length) parts[0] = parts[0].replace(/^(?:địa chỉ\s*:?\s*)?(?:nhà\s+)?(?:số\s+)?(?=\d)/i, '')
  // Phần đầu mới chỉ có số nhà hoặc số hẻm thì ghép với phần sau cho tới khi có tên đường
  const onlyNumber = /^(?:\d+[a-z]?(?:\/\d+[a-z]?)*(?:\s+(?:hẻm|ngõ|kiệt)\s+\d+)?|(?:hẻm|ngõ|kiệt)\s+\d+)$/i
  while (parts.length > 1 && onlyNumber.test(parts[0])) parts.splice(0, 2, `${parts[0]} ${parts[1]}`)

  // "24 hẻm 15 đường 46" là "15/24 đường 46"
  const first = (parts[0] ?? '').replace(/^(\d+[a-z]?)\s+(?:hẻm|ngõ|kiệt)\s+(\d+)\s+/i, '$2/$1 ')
  const lane = /^(?:hẻm|ngõ|kiệt)\s+(\d+)\s+(.+)$/i.exec(first)
  const m = lane ? null : /^(\d+[a-z]?(?:\/\d+[a-z]?)*)\s+(.+)$/i.exec(first)
  const number = m?.[1].toLowerCase()
  // "15/24" là nhà số 24 trong hẻm 15
  const alley = lane?.[1] ?? (number?.includes('/') ? number.split('/')[0] : undefined)
  // Đường đặt tên bằng số trên bản đồ ghi là "Đường số 46"
  const streetName = (lane?.[2] ?? m?.[2] ?? first).replace(/^(đường|duong)\s*(?:(?:số|so)\s*)?(?=\d)/i, 'Đường số ')
  return { first, number, alley, streetName, rest: parts.slice(1) }
}

// Quận, huyện cũ của TP. Hồ Chí Minh: sau sáp nhập bản đồ không còn các tên này nên nhớ sẵn điểm giữa [vĩ độ, kinh độ,
// bán kính chấp nhận tính bằng km] để chọn đúng đoạn đường người dùng muốn nói
const OLD_DISTRICTS: Record<string, [number, number, number]> = {
  'quan 1': [10.7757, 106.7004, 4], 'quan 2': [10.7873, 106.7498, 7], 'quan 3': [10.7843, 106.6844, 4],
  'quan 4': [10.7578, 106.7013, 3], 'quan 5': [10.754, 106.6634, 4], 'quan 6': [10.748, 106.6352, 4],
  'quan 7': [10.734, 106.7216, 6], 'quan 8': [10.7241, 106.6286, 7], 'quan 9': [10.8428, 106.8287, 10],
  'quan 10': [10.7746, 106.6679, 4], 'quan 11': [10.7629, 106.6501, 4], 'quan 12': [10.8671, 106.6413, 7],
  'binh thanh': [10.8106, 106.7091, 5], 'go vap': [10.8387, 106.6653, 5], 'phu nhuan': [10.7992, 106.6803, 3],
  'tan binh': [10.8015, 106.6526, 5], 'tan phu': [10.7901, 106.6282, 5], 'binh tan': [10.7653, 106.6039, 7],
  'thu duc': [10.8494, 106.7537, 11], 'binh chanh': [10.6874, 106.5939, 15], 'hoc mon': [10.8864, 106.5923, 10],
  'cu chi': [10.9734, 106.4933, 18], 'nha be': [10.695, 106.735, 10], 'can gio': [10.4111, 106.9547, 25],
}

const kmBetween = (a: LatLng, b: LatLng) => {
  const dLat = (a.lat - b.lat) * 111
  const dLng = (a.lng - b.lng) * 111 * Math.cos((a.lat * Math.PI) / 180)
  return Math.sqrt(dLat * dLat + dLng * dLng)
}

/**
 * Điểm mốc của khu vực người dùng ghi: tên quận cũ, hoặc một con đường lớn ghi kèm ("đường số 20, Dương Quảng Hàm").
 * Trả về cả bán kính quanh mốc được coi là đúng khu vực.
 */
async function findAnchor(rest: string[], cityKey: string, cityName: string, inCity: (p: Place) => boolean) {
  const district = cityKey === 'ho chi minh' ? rest.map(a => OLD_DISTRICTS[areaKey(a)]).find(Boolean) : undefined
  const center = district ? { lat: district[0], lng: district[1] } : null
  for (const part of rest) {
    const key = streetKey(areaKey(part))
    if (!key || OLD_DISTRICTS[key]) continue
    const results = await searchPlaces(`${part}, ${cityName}`, 10, center ?? undefined).catch(() => [])
    const hit = results.find(p => inCity(p) && plain([p.props.name, p.props.street, p.props.district].join(' ')).includes(key)
      && (!district || kmBetween(p.position, center!) <= district[2]))
    if (hit) return { at: hit.position, km: 3 }
  }
  return district ? { at: center!, km: district[2] } : null
}

/**
 * Tìm chỗ ứng với địa chỉ "số nhà đường, phường, quận" ở một thành phố. Dữ liệu bản đồ miễn phí hiếm khi có đúng số
 * nhà, nên chỉ nhận kết quả nằm trên đúng con đường đó (hoặc đúng con hẻm), ưu tiên đúng phường / quận rồi tới hẻm,
 * đúng hoặc gần số nhà. Người gõ liền không dấu phẩy ("đường 46 hiệp bình") thì phần sau tên đường phải là phường,
 * quận của kết quả.
 * best: chỗ nên ghim (null nếu không thấy con đường); exact: khớp đúng số nhà; others: các chỗ khác để chọn;
 * around: khi không ghim được thì đưa bản đồ về khu vực này.
 */
export async function findAddress(address: string, city: string): Promise<{ best: Place | null; exact: boolean; others: Place[]; around: LatLng | null }> {
  const cityName = city.replace(/^(TP\.?|Thành phố)\s*/i, '')
  const cityKey = plain(cityName)
  const { first, number, alley, streetName, rest } = readAddress(address, cityKey)
  if (!first) return { best: null, exact: false, others: [], around: null }
  const typed = streetKey(streetName)
  const areas = rest.map(areaKey).filter(Boolean)
  const inCity = (p: Place) => plain([p.props.city, p.props.county, p.props.state].join(' ')).includes(cityKey)
  const areaText = (p: Place) => ` ${plain([p.props.name, p.props.locality, p.props.district, p.props.city, p.props.county].join(' '))} `
  const areaHits = (p: Place) => areas.filter(a => areaText(p).includes(` ${a} `)).length

  const sameStreet = (name: string | undefined, p: Place) => {
    const key = streetKey(name)
    if (!key) return false
    if (typed === key) return true
    if (!typed.startsWith(`${key} `)) return false
    const tail = typed.slice(key.length + 1)
    return [p.props.locality, p.props.district, p.props.county].map(areaKey).some(a => a && tail.includes(a))
  }
  const onStreet = (p: Place) => sameStreet(p.props.street, p) || (p.props.type === 'street' && sameStreet(p.props.name, p))
  const inAlley = (p: Place) => {
    const a = /^(?:hem|ngo|kiet) (\S+) (.+)$/.exec(plain(p.props.name))
    return !!alley && a?.[1] === alley && sameStreet(a[2], p)
  }
  const matching = (p: Place) => onStreet(p) || inAlley(p)

  // Hỏi lần lượt từ cụ thể tới rộng, thấy con đường đúng khu vực thì dừng
  const queries = [
    ...(alley ? [[`Hẻm ${alley} ${streetName}`, rest[0], cityName]] : []),
    [streetName, ...rest, cityName], [first, ...rest, cityName], [streetName, rest[0], cityName], [streetName, cityName],
  ].map(q => q.filter(Boolean).join(', '))
  const found = new Map<string, Place>()
  for (const q of new Set(queries)) {
    // Dịch vụ miễn phí đôi khi từ chối: đã có kết quả từ lần hỏi trước thì dùng tiếp, chưa có gì mới báo lỗi
    const results = await searchPlaces(q, 10).catch(e => { if (found.size) return []; throw e })
    for (const p of results) if (inCity(p)) found.set(`${p.position.lat},${p.position.lng}`, p)
    if ([...found.values()].some(p => (alley ? inAlley(p) : matching(p)) && (!areas.length || areaHits(p) > 0))) break
  }

  const score = (p: Place) => {
    const area = areaHits(p) * 2000
    if (inAlley(p)) return area + 1500
    const house = p.props.housenumber?.toLowerCase()
    if (number && house === number) return area + 1000
    const gap = number && house && !alley ? Math.abs(parseInt(house, 10) - parseInt(number, 10)) : NaN
    if (gap <= 20) return area + 200 - gap
    return area + (p.props.type === 'street' ? 100 : 0)
  }
  let matches = [...found.values()].filter(matching).sort((a, b) => score(b) - score(a))
  // Không kết quả nào xác nhận được khu vực đã ghi: lấy mốc khu vực rồi chỉ nhận đoạn đường gần mốc đó
  let anchor: { at: LatLng; km: number } | null = null
  if (areas.length && (!matches.length || areaHits(matches[0]) === 0)) {
    anchor = await findAnchor(rest, cityKey, cityName, inCity)
    if (anchor) {
      const nearby = await searchPlaces(`${streetName}, ${cityName}`, 10, anchor.at).catch(() => [])
      for (const p of nearby) if (inCity(p)) found.set(`${p.position.lat},${p.position.lng}`, p)
      // Quanh mốc thì nhận cả nhà trong hẻm của con đường đó ("Hẻm 193/6 Đường số 20")
      const laneOf = (p: Place) => sameStreet(p.props.street?.normalize('NFC').replace(/^(?:hẻm|ngõ|kiệt)\s+[\d/]+\s+/i, ''), p)
      const { at, km } = anchor
      const precise = (p: Place) => (score(p) % 2000 > 150 ? score(p) % 2000 : 0)
      matches = [...found.values()].filter(p => (matching(p) || laneOf(p)) && kmBetween(p.position, at) <= km)
        // Đúng hẻm, đúng hoặc gần số nhà xếp trước, còn lại chỗ gần mốc hơn xếp trước
        .sort((a, b) => precise(b) - precise(a) || kmBetween(a.position, at) - kmBetween(b.position, at))
    }
  }
  const best = matches[0] ?? null
  const pool = best ? matches.slice(1) : [...found.values()].sort((a, b) => anchor
    ? kmBetween(a.position, anchor.at) - kmBetween(b.position, anchor.at) : areaHits(b) - areaHits(a))
  const others = pool.filter((p, i) => p.name !== best?.name && pool.findIndex(o => o.name === p.name) === i).slice(0, 4)
  let around: LatLng | null = null
  if (!best) {
    const q = [rest[0], cityName].filter(Boolean).join(', ')
    around = anchor?.at ?? (await searchPlaces(q, 5).catch(() => [])).find(inCity)?.position ?? null
  }
  return { best, exact: !!best && !!number && best.props.housenumber?.toLowerCase() === number, others, around }
}
