import type { Job } from '../types'
import { SALARY_UNIT_LABEL } from './labels'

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

/**
 * Ước tính thu nhập mỗi tuần, giống Job.weeklyIncome() ở backend. Theo giờ: lương × giờ mỗi ca × số buổi.
 * Theo ca: lương × số buổi. Theo tháng: không tính.
 */
export function estimateWeekly(salaryMin: number, salaryMax: number, unit: string, hours: number | null, daysMin: number, daysMax: number) {
  if (unit === 'month' || !salaryMin || !salaryMax || !daysMin || !daysMax) return null
  if (unit === 'hour' && !hours) return null
  const k = (v: number) => Math.round(v / 1000) * 1000
  const h = unit === 'hour' ? hours! : 1
  return { min: k(salaryMin * h * daysMin), max: k(salaryMax * h * daysMax) }
}

/** Nhận ngày dạng "2026-10-15" hoặc thời điểm ISO "2026-09-20T02:00:00Z", hiển thị dd/mm/yyyy theo giờ máy. */
export function formatDate(value: string) {
  if (!value.includes('T')) {
    const [y, m, d] = value.split('-')
    return `${d}/${m}/${y}`
  }
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

/** Tài khoản đã xóa mang địa chỉ giả đuôi @viecsv.invalid: không hiện địa chỉ này cho người dùng. */
export const isDeletedEmail = (email: string | null | undefined) => !!email?.endsWith('@viecsv.invalid')

export function daysLeft(date: string) {
  const end = new Date(date + 'T23:59:59')
  return Math.ceil((end.getTime() - Date.now()) / 86_400_000)
}

export function deadlineText(date: string) {
  const left = daysLeft(date)
  if (left < 0) return 'Đã hết hạn'
  if (left === 0) return 'Hết hạn hôm nay'
  return `Còn ${left} ngày`
}
