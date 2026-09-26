import { PageHeader } from '../../components/ui'
import SupportChat from './SupportChat'

/** Mục "Liên hệ quản trị viên" của sinh viên và nhà tuyển dụng (dùng được mọi lúc). */
export default function SupportPage() {
  return (
    <>
      <PageHeader
        title="Liên hệ quản trị viên"
        description="Hỏi đáp về tài khoản, tin đăng, báo cáo vi phạm hoặc khiếu nại. Chỉ bạn và quản trị viên xem được cuộc trò chuyện này."
      />
      <div className="card h-[calc(100dvh-13rem)] min-h-[420px] overflow-hidden">
        <SupportChat emptyText="Chưa có tin nhắn. Hãy mô tả vấn đề bạn cần hỗ trợ." />
      </div>
    </>
  )
}
