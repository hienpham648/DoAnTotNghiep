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

const kindOf = (p: PaymentRow) => (p.tier ? JOB_TIER[p.tier].label : 'Tìm ứng viên')

function Status({ p }: { p: PaymentRow }) {
  const s = PAYMENT_STATUS[p.status]
  return (
    <>
      <Badge tone={s.tone}>{s.label}</Badge>
      {p.paidAt && <div className="mt-1 text-xs whitespace-nowrap tabular-nums text-slate-500">{formatDateTime(p.paidAt)}</div>}
    </>
  )
}

/** Nội dung chuyển khoản (chọn một lần là bôi đen cả chuỗi) và mã đơn, để đối chiếu sao kê. */
function Reference({ p }: { p: PaymentRow }) {
  return (
    <>
      <div className="select-all font-medium text-slate-700">{p.description}</div>
      <div className="truncate text-xs text-slate-400" title={`Mã đơn ${p.orderCode}`}>Mã đơn {p.orderCode}</div>
    </>
  )
}

/**
 * Danh sách giao dịch thanh toán, dùng cho cả "Lịch sử thanh toán" của nhà tuyển dụng
 * và trang "Giao dịch" của quản trị viên (showCompany: thêm tên nhà tuyển dụng).
 * Màn hình lớn là bảng, màn hình hẹp hơn thì mỗi giao dịch một thẻ.
 * action: nội dung ở cuối mỗi giao dịch, ví dụ nút thanh toán tiếp.
 */
export default function PaymentTable({ rows, showCompany = false, action }: {
  rows: PaymentRow[]
  showCompany?: boolean
  action?: (row: PaymentRow) => ReactNode
}) {
  return (
    <div className="card overflow-hidden">
      <table className="hidden w-full table-fixed text-sm xl:table">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
          <tr>
            <th className="px-5 py-2.5 font-medium">Nội dung</th>
            {showCompany && <th className="w-40 px-3 py-2.5 font-medium">Nhà tuyển dụng</th>}
            <th className="w-28 px-3 py-2.5 text-right font-medium">Số tiền</th>
            <th className="w-36 px-3 py-2.5 font-medium">Trạng thái</th>
            <th className="w-44 px-3 py-2.5 font-medium">Chuyển khoản</th>
            <th className="w-40 px-5 py-2.5 font-medium">Ngày tạo</th>
            {action && <th className="w-36 px-5 py-2.5" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map(p => (
            <tr key={p.id} className="align-top">
              <td className="px-5 py-3">
                <div className="truncate font-medium text-slate-900">{p.jobTitle}</div>
                <div className="text-xs text-slate-500">{kindOf(p)}</div>
              </td>
              {showCompany && <td className="truncate px-3 py-3 text-slate-700">{p.companyName}</td>}
              <td className="px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums text-slate-900">{formatMoney(p.amount)} đ</td>
              <td className="px-3 py-3"><Status p={p} /></td>
              <td className="px-3 py-3"><Reference p={p} /></td>
              <td className="px-5 py-3 whitespace-nowrap tabular-nums text-slate-500">{formatDateTime(p.createdAt)}</td>
              {action && <td className="px-5 py-3 text-right">{action(p)}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-slate-100 xl:hidden">
        {rows.map(p => (
          <li key={p.id} className="px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{p.jobTitle}</p>
                <p className="text-xs text-slate-500">
                  {kindOf(p)}{showCompany && ` · ${p.companyName}`} · {formatDateTime(p.createdAt)}
                </p>
              </div>
              <p className="shrink-0 font-semibold tabular-nums text-slate-900">{formatMoney(p.amount)} đ</p>
            </div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3 text-sm">
              <div><Status p={p} /></div>
              <div className="text-right"><Reference p={p} /></div>
            </div>
            {action && <div className="mt-3 empty:hidden">{action(p)}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}
