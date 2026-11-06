import type { Job } from '../types'
import { SALARY_UNIT_LABEL } from './labels'

export function formatMoney(value: number) {
  return value.toLocaleString('vi-VN')
}

export function formatSalary(job: Pick<Job, 'salaryMin' | 'salaryMax' | 'salaryUnit'>) {
  const range = job.salaryMin === job.salaryMax
    ? formatMoney(job.salaryMin)
    : `${formatMoney(job.salaryMin)} – ${formatMoney(job.salaryMax)}`
  return `${range} đ/${SALARY_UNIT_LABEL[job.salaryUnit]}`
}

/** Nhận ngày dạng "2026-10-15" hoặc thời điểm ISO "2026-09-20T02:00:00Z", hiển thị dd/mm/yyyy theo giờ máy. */
export function formatDate(value: string) {
  if (!value.includes('T')) {
    const [y, m, d] = value.split('-')
    return `${d}/${m}/${y}`
  }
  return new Date(value).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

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
