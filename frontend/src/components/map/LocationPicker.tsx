import { LocateFixed, Search, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { MapContainer, Marker, useMapEvents } from 'react-leaflet'
import { findAddress, getCurrentPosition, roundCoord, searchPlaces, VIETNAM_CENTER, type LatLng, type Place } from '../../lib/geo'
import { OsmTiles, Recenter, selectedIcon } from './MapParts'
import { errorMessage } from '../../lib/api'

function ClickToPick({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: e => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

interface Props {
  value: LatLng | null
  onChange: (value: LatLng | null) => void
  /** Gợi ý sẵn trong ô tìm địa chỉ (ví dụ địa chỉ nhà tuyển dụng đã nhập) */
  suggestedQuery?: string
  /** Địa chỉ đang nhập ở form: có thì bản đồ tự ghim theo địa chỉ này, trừ khi người dùng đã tự chọn vị trí */
  auto?: { address: string; city: string }
  height?: number
}

/**
 * Chọn một vị trí: bấm lên bản đồ, kéo ghim, tìm theo địa chỉ, hoặc lấy vị trí hiện tại.
 */
export default function LocationPicker({ value, onChange, suggestedQuery = '', auto, height = 320 }: Props) {
  const [query, setQuery] = useState('')
  const [places, setPlaces] = useState<Place[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [flyTo, setFlyTo] = useState<LatLng | null>(value)

  const address = auto?.address.trim() ?? ''
  const city = auto?.city ?? ''
  const [note, setNote] = useState('')
  // manual: người dùng đã tự chọn vị trí thì không tự ghim đè. autoPinned: ghim hiện tại do tự tìm
  const manual = useRef(false)
  const autoPinned = useRef(false)
  const seq = useRef(0)
  // Đang sửa tin đã có ghim mà chưa đổi địa chỉ thì giữ nguyên ghim cũ
  const initial = useRef(value ? `${address}|${city}` : '')

  async function locate() {
    const n = ++seq.current
    setError('')
    setNote('Đang tìm vị trí theo địa chỉ…')
    try {
      const found = await findAddress(address, city)
      if (n !== seq.current || manual.current) return
      if (found.best) {
        place(found.best.position, true)
        autoPinned.current = true
        setNote(found.exact ? 'Đã ghim theo địa chỉ.' : 'Đã ghim gần địa chỉ, kéo ghim đỏ nếu chưa đúng chỗ.')
      } else {
        if (autoPinned.current) onChange(null)
        autoPinned.current = false
        // Không ghim được thì vẫn đưa bản đồ về đúng khu vực để người dùng bấm chọn
        if (found.around) setFlyTo(found.around)
        setNote('Chưa tìm thấy địa chỉ này. Chọn một gợi ý bên dưới hoặc bấm lên bản đồ.')
      }
      setPlaces(found.others)
    } catch (e) {
      if (n === seq.current) { setNote(''); setError(errorMessage(e)) }
    }
  }

  // Ngừng gõ địa chỉ khoảng một giây thì tự tìm và ghim
  useEffect(() => {
    if (!auto || `${address}|${city}` === initial.current) return
    // Địa chỉ vừa đổi: gợi ý của địa chỉ cũ không còn đúng
    seq.current++
    setPlaces([])
    setNote('')
    if (address.length < 4 || !city) {
      if (autoPinned.current) { autoPinned.current = false; onChange(null) }
      return
    }
    if (manual.current) return
    const t = setTimeout(() => { initial.current = ''; void locate() }, 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, city])

  function place(p: LatLng, fly: boolean) {
    const rounded = { lat: roundCoord(p.lat), lng: roundCoord(p.lng) }
    onChange(rounded)
    if (fly) setFlyTo(rounded)
  }

  /** Người dùng tự chọn vị trí (bấm, kéo ghim, chọn gợi ý, vị trí của tôi). */
  function pick(p: LatLng, fly = false) {
    manual.current = true
    autoPinned.current = false
    setNote('')
    place(p, fly)
  }

  async function search() {
    // Không gõ gì ở ô tìm: tìm lại theo địa chỉ làm việc
    if (!query.trim() && auto && address) {
      if (!city) return setError('Hãy chọn thành phố trước.')
      manual.current = false
      return void locate()
    }
    const q = (query || suggestedQuery).trim()
    if (!q) return setError('Nhập địa chỉ cần tìm.')
    setError('')
    setBusy(true)
    try {
      const found = await searchPlaces(q)
      setPlaces(found)
      if (found.length === 0) setError('Không tìm thấy địa chỉ. Thử ghi rõ hơn (số nhà, đường, quận, thành phố), hoặc bấm lên bản đồ.')
      if (found.length === 1) pick(found[0].position, true)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  async function locateMe() {
    setError('')
    setBusy(true)
    try {
      pick(await getCurrentPosition(), true)
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input
          id="lp-query"
          aria-label="Tìm địa chỉ"
          className="input min-w-0 flex-1"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void search() } }}
          placeholder={suggestedQuery || 'Nhập địa chỉ, ví dụ: 45 Lê Lợi, Đà Nẵng'}
        />
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void search()}>
          <Search className="h-4 w-4" />Tìm
        </button>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void locateMe()}>
          <LocateFixed className="h-4 w-4" />Vị trí của tôi
        </button>
      </div>

      {note && <p className="text-sm text-slate-600">{note}</p>}
      {places.length > (auto ? 0 : 1) && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white text-sm">
          {places.map(p => (
            <li key={`${p.position.lat},${p.position.lng}`}>
              <button type="button" className="w-full px-3 py-2 text-left hover:bg-slate-50" onClick={() => { pick(p.position, true); setPlaces([]) }}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* isolate: giữ lớp bản đồ nằm dưới thanh đầu trang khi cuộn */}
      <div className="isolate overflow-hidden rounded-lg border border-slate-200" style={{ height }}>
        <MapContainer
          center={[(value ?? VIETNAM_CENTER).lat, (value ?? VIETNAM_CENTER).lng]}
          zoom={value ? 15 : 12}
          style={{ height: '100%', width: '100%' }}
        >
          <OsmTiles />
          <ClickToPick onPick={p => pick(p)} />
          <Recenter to={flyTo} zoom={16} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={selectedIcon}
              draggable
              eventHandlers={{ dragend: e => pick(e.target.getLatLng()) }}
            />
          )}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Bấm lên bản đồ hoặc kéo ghim đỏ để chỉnh vị trí cho chính xác.</span>
        {value && (
          <button type="button" className="inline-flex items-center gap-1 text-slate-600 hover:text-red-600" onClick={() => { manual.current = true; setNote(''); onChange(null) }}>
            <X className="h-3.5 w-3.5" />Bỏ vị trí
          </button>
        )}
      </div>
    </div>
  )
}
