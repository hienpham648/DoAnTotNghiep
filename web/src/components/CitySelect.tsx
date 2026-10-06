import { useEffect, useState, type SelectHTMLAttributes } from 'react'
import { publicApi } from '../lib/endpoints'

// Danh mục thành phố lấy từ database (bảng cities), tải một lần rồi dùng chung cho mọi ô chọn
let cache: Promise<string[]> | null = null

function loadCities() {
  cache ??= publicApi.cities().catch(err => {
    cache = null // lỗi mạng thì lần sau tải lại
    throw err
  })
  return cache
}

/** Bỏ danh sách đã tải, để lần dùng sau lấy lại từ server (gọi sau khi quản trị viên sửa danh mục). */
export function resetCities() {
  cache = null
}

export function useCities() {
  const [cities, setCities] = useState<string[]>([])
  useEffect(() => {
    let alive = true
    loadCities().then(list => { if (alive) setCities(list) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return cities
}

/**
 * Ô chọn thành phố. Ô <select> và các lựa chọn nằm chung một component: danh sách tải xong thì cả ô
 * vẽ lại, nên giá trị đã lưu (ví dụ "Đà Nẵng" trong hồ sơ) được chọn đúng dù có trước khi danh sách về.
 */
export default function CitySelect({ placeholder, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { placeholder: string }) {
  const cities = useCities()
  return (
    <select {...props}>
      <option value="">{placeholder}</option>
      {cities.map(c => <option key={c}>{c}</option>)}
    </select>
  )
}
