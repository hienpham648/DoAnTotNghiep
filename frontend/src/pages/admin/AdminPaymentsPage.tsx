import { useState } from 'react'
import PaymentTable from '../../components/PaymentTable'
import { EmptyState, ErrorBox, Loading, PageHeader, StatStrip } from '../../components/ui'
import { adminApi } from '../../lib/endpoints'
import { formatMoney } from '../../lib/format'
import { PAYMENT_STATUS } from '../../lib/labels'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'
import type { PaymentStatus } from '../../types'

const TABS: ('all' | PaymentStatus)[] = ['all', 'paid', 'pending', 'expired', 'cancelled']

/**
 * Quản trị viên xem từng giao dịch thanh toán phí đăng tin của mọi nhà tuyển dụng, lọc theo trạng thái.
 * Tổng doanh thu và số giao dịch ở đầu trang tính trên mọi giao dịch đã thanh toán, không phụ thuộc tab đang chọn.
 */
export default function AdminPaymentsPage() {
  const [tab, setTab] = useState<'all' | PaymentStatus>('all')
  const data = useApi(() => adminApi.payments(tab === 'all' ? undefined : tab), [tab])
  const paged = usePaged(data.data?.items, 15, tab)

  return (
    <>
      <PageHeader title="Giao dịch" />
      {data.data && (
        <div className="mb-6">
          <StatStrip items={[
            { label: 'Doanh thu phí đăng tin', value: `${formatMoney(data.data.revenue)} đ` },
            { label: 'Giao dịch đã thanh toán', value: data.data.paidCount },
            { label: 'Tổng số giao dịch', value: data.data.totalCount },
          ]} />
        </div>
      )}
      <div className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200">
        {TABS.map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t === 'all' ? 'Tất cả' : PAYMENT_STATUS[t].label}
            {tab === t && data.data && <span className="tabular-nums text-slate-400"> ({data.data.items.length})</span>}
          </button>
        ))}
      </div>
      {data.loading && !data.data ? (
        <Loading />
      ) : data.error || !data.data ? (
        <ErrorBox message={data.error} onRetry={data.reload} />
      ) : data.data.items.length ? (
        <PaymentTable rows={paged.shown} showCompany />
      ) : (
        <EmptyState title="Không có giao dịch nào" />
      )}
      {paged.pager}
    </>
  )
}
