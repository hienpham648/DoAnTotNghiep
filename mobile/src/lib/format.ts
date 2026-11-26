import { SALARY_UNIT_LABEL } from './labels'
import type { Job } from './types'

export function formatMoney(value: number) {
  return value.toLocaleString('vi-VN')
}

export function formatSalary(job: Pick<Job, 'salaryMin' | 'salaryMax' | 'salaryUnit'>) {
  const range = job.salaryMin === job.salaryMax
    ? formatMoney(job.salaryMin)
    : `${formatMoney(job.salaryMin)} - ${formatMoney(job.salaryMax)}`
  return `${range} đ/${SALARY_UNIT_LABEL[job.salaryUnit]}`
}

/** Thu nhập mỗi tuần dạng "300.000 - 600.000 đ/tuần" (null khi không có ước tính). */
export function formatWeekly(min: number | null | undefined, max: number | null | undefined) {
  if (min == null || max == null) return null
  return min === max ? `${formatMoney(min)} đ/tuần` : `${formatMoney(min)} - ${formatMoney(max)} đ/tuần`
}

/** Hạn nộp dạng "2026-10-15" hiển thị dd/mm/yyyy. */
export function formatDate(value: string) {
  const [y, m, d] = value.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

/** Tài khoản đã xóa mang địa chỉ giả đuôi @viecsv.invalid: không hiện địa chỉ này cho người dùng. */
export const isDeletedEmail = (email: string | null | undefined) => !!email?.endsWith('@viecsv.invalid')

export function deadlineText(date: string) {
  const end = new Date(date + 'T23:59:59')
  const left = Math.ceil((end.getTime() - Date.now()) / 86_400_000)
  if (left < 0) return 'Đã hết hạn'
  if (left === 0) return 'Hết hạn hôm nay'
  return `Còn ${left} ngày`
}

export function formatDistance(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km`
}

/** "2001-05-20" thành "20/05/2001" (rỗng nếu không có). */
export function isoToVn(value: string | null | undefined) {
  if (!value) return ''
  const [y, m, d] = value.slice(0, 10).split('-')
  return `${d}/${m}/${y}`
}

/** "20/05/2001" thành "2001-05-20"; trả null nếu không đúng định dạng hoặc ngày không có thật. */
export function vnToIso(value: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim())
  if (!m) return null
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(y, mo - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

/** Thời điểm tin nhắn: hôm nay chỉ giờ, ngày khác thì kèm ngày. */
export function formatTime(value: string) {
  const d = new Date(value)
  const hm = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? hm : `${hm} ${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}`
}

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/** Số ngày còn lại tới hết hạn nộp (âm là đã hết hạn). */
export function daysLeft(date: string) {
  const end = new Date(date + 'T23:59:59')
  return Math.ceil((end.getTime() - Date.now()) / 86_400_000)
}

/** Ước tính thu nhập mỗi tuần, null khi trả theo tháng hoặc thiếu số liệu. */
export function estimateWeekly(salaryMin: number, salaryMax: number, unit: string, hours: number | null, daysMin: number, daysMax: number) {
  if (unit === 'month' || !salaryMin || !salaryMax || !daysMin || !daysMax) return null
  if (unit === 'hour' && !hours) return null
  const k = (v: number) => Math.round(v / 1000) * 1000
  const h = unit === 'hour' ? hours! : 1
  return { min: k(salaryMin * h * daysMin), max: k(salaryMax * h * daysMax) }
}

/** "vừa xong", "3 giờ trước", "2 ngày trước"; quá 7 ngày thì ghi ngày. */
export function ago(iso: string) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return minutes < 1 ? 'vừa xong' : `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  return days <= 7 ? `${days} ngày trước` : formatDate(iso)
}
