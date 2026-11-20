import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

/**
 * Hộp hỏi lại ngay trên trang, thay cho hộp thoại window.confirm của trình duyệt.
 * Esc hoặc bấm ra ngoài là hủy; focus đặt sẵn vào nút Hủy để không lỡ tay xác nhận việc nguy hiểm.
 */
export default function ConfirmDialog({
  title, message, confirmLabel = 'Đồng ý', cancelLabel = 'Hủy', danger = false, busy = false, onConfirm, onCancel,
}: {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  /** Việc không hoàn tác được hoặc làm mất dữ liệu: nút xác nhận màu đỏ */
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onCancel])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" className="card w-full max-w-md space-y-4 p-6 shadow-xl">
        <div>
          <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
          <p id="confirm-message" className="mt-2 text-sm text-slate-600">{message}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} type="button" className="btn btn-outline" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
