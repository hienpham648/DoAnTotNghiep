import { useState } from 'react'
import { Link } from 'react-router-dom'
import PaymentDialog from '../../components/PaymentDialog'
import PaymentTable from '../../components/PaymentTable'
import { EmptyState, ErrorBox, Loading, PageHeader, StatCard } from '../../components/ui'
import { employerApi } from '../../lib/endpoints'
import { formatMoney } from '../../lib/format'
import { useApi } from '../../lib/useApi'
import { usePaged } from '../../lib/usePaged'

/**
 * Lịch sử thanh toán phí đăng tin của nhà tuyển dụng: mọi giao dịch đã tạo, kể cả giao dịch chưa trả,
 * đã hủy hoặc hết hạn. Giao dịch còn đang chờ thì mở lại được mã QR để thanh toán tiếp.
 */
export default function EmployerPaymentsPage() {
  const list = useApi(() => employerApi.payments(), [])
  const paged = usePaged(list.data, 15)
  const [openId, setOpenId] = useState<number | null>(null)
  if (list.loading && !list.data) return <Loading />
  if (list.error || !list.data) return <ErrorBox message={list.error} onRetry={list.reload} />
  const paid = list.data.filter(p => p.status === 'paid')

  return (
    <>
      <PageHeader title="Lịch sử thanh toán" description="Các khoản phí đăng tin bạn đã trả và các giao dịch chưa hoàn tất." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Tổng đã thanh toán" value={`${formatMoney(paid.reduce((sum, p) => sum + p.amount, 0))} đ`} />
        <StatCard label="Giao dịch thành công" value={paid.length} />
        <StatCard label="Giao dịch đang chờ" value={list.data.filter(p => p.status === 'pending').length} hint="Mã thanh toán có hiệu lực 15 phút" />
      </div>

      <div className="mt-6">
        {list.data.length ? (
          <PaymentTable
            rows={paged.shown}
            action={p => p.status === 'pending' && (
              <button type="button" className="btn btn-primary btn-sm whitespace-nowrap" onClick={() => setOpenId(p.id)}>Thanh toán tiếp</button>
            )}
          />
        ) : (
          <EmptyState
            title="Bạn chưa có giao dịch nào"
            description="Giao dịch được tạo khi bạn bấm Thanh toán ở một tin đã được duyệt. Tin thường đầu tiên của tài khoản được đăng miễn phí nên không có giao dịch."
            action={<Link to="/employer/jobs" className="btn btn-primary">Xem tin tuyển dụng</Link>}
          />
        )}
      </div>

      {openId != null && (
        <PaymentDialog paymentId={openId} onClose={() => { setOpenId(null); list.reload() }} onPaid={list.reload} />
      )}
      {paged.pager}
    </>
  )
}
