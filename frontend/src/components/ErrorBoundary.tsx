import { Component, type ReactNode } from 'react'

/**
 * Trang bị lỗi khi hiển thị (hoặc không tải được vì web vừa cập nhật bản mới): hiện lời báo dễ hiểu kèm nút tải lại,
 * thay cho màn hình trắng hay chữ lỗi của trình duyệt.
 */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-bold text-slate-900">Trang đang gặp trục trặc</h1>
        <p className="mt-2 text-sm text-slate-600">Bạn tải lại trang giúp mình nhé.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Tải lại trang</button>
          <button type="button" className="btn btn-outline" onClick={() => window.location.assign('/')}>Về trang chủ</button>
        </div>
      </div>
    )
  }
}
