import type { ReactNode } from 'react'
import { formatMoney } from '../lib/format'
import { JOB_TIER, PAYMENT_STATUS } from '../lib/labels'
import type { PaymentRow } from '../types'
import { Badge } from './ui'

/** Ngày giờ dạng "06/10/2026 15:07", theo giờ máy người xem. */
export function formatDateTime(value: string) {
  const d = new Date(value)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`
}

/**
 * Bảng giao dịch thanh toán phí đăng tin, dùng cho cả "Lịch sử thanh toán" của nhà tuyển dụng
 * và trang "Giao dịch" của quản trị viên (showCompany: thêm cột nhà tuyển dụng).
 * action: nội dung ở cột cuối của từng dòng, ví dụ nút thanh toán tiếp.
 */
export default function PaymentTable({ rows, showCompany = false, action }: {
  rows: PaymentRow[]
  showCompany?: boolean
  action?: (row: PaymentRow) => ReactNode
}) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
          <tr>
            <th className="px-4 py-3 font-semibold">Thời gian tạo</th>
            {showCompany && <th className="px-4 py-3 font-semibold">Nhà tuyển dụng</th>}
            <th className="px-4 py-3 font-semibold">Tin tuyển dụng</th>
            <th className="px-4 py-3 text-right font-semibold">Số tiền</th>
            <th className="px-4 py-3 font-semibold">Nội dung chuyển khoản</th>
            <th className="px-4 py-3 font-semibold">Trạng thái</th>
            {action && <th className="px-4 py-3" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(p => {
            const s = PAYMENT_STATUS[p.status]
            return (
              <tr key={p.id} className="align-top">
                <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatDateTime(p.createdAt)}</td>
                {showCompany && <td className="px-4 py-3">{p.companyName}</td>}
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{p.jobTitle}</div>
                  <div className="text-xs text-slate-500">{p.tier ? JOB_TIER[p.tier].label : 'Tìm ứng viên'}</div>
                </td>
                <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums text-slate-900">{formatMoney(p.amount)} đ</td>
                <td className="px-4 py-3">
                  <div className="select-all">{p.description}</div>
                  <div className="text-xs text-slate-500">Mã đơn {p.orderCode}</div>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={s.tone}>{s.label}</Badge>
                  {p.paidAt && <div className="mt-1 text-xs whitespace-nowrap tabular-nums text-slate-500">{formatDateTime(p.paidAt)}</div>}
                </td>
                {action && <td className="px-4 py-3 text-right">{action(p)}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
