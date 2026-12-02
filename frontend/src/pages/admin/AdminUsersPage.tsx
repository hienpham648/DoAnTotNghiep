import { MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, ErrorBox, Loading, PageHeader } from '../../components/ui'
import { errorMessage } from '../../lib/api'
import { adminApi, adminSupportApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { ROLE_LABEL, USER_STATUS } from '../../lib/labels'
import { usePagedApi } from '../../lib/usePaged'
import type { Role, UserRow } from '../../types'

// Lý do khóa tài khoản là bắt buộc (khớp với identity-service), người bị khóa thấy lý do này
const MIN_LOCK_REASON = 5

/** Nút khóa / mở khóa tài khoản (dùng ở trang Người dùng và hộp thư hỗ trợ). */
export function LockCell({ user, onDone }: { user: Pick<UserRow, 'id' | 'role' | 'status'>; onDone: () => void }) {
  const [locking, setLocking] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user.role === 'admin') return null

  async function run(action: () => Promise<unknown>) {
    setError('')
    setBusy(true)
    try {
      await action()
      setLocking(false)
      setReason('')
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {user.status === 'locked' ? (
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void run(() => adminApi.unlockUser(user.id))}>Mở khóa tài khoản</button>
      ) : locking ? (
        <div className="flex flex-wrap justify-end gap-2">
          <input
            id={`lock-${user.id}`}
            aria-label="Lý do khóa tài khoản"
            className="input w-48 py-1.5 text-xs"
            maxLength={500}
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder="Lý do khóa"
            autoFocus
          />
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={busy || reason.trim().length < MIN_LOCK_REASON}
            title={reason.trim().length < MIN_LOCK_REASON ? `Nhập lý do, tối thiểu ${MIN_LOCK_REASON} ký tự` : undefined}
            onClick={() => void run(() => adminApi.lockUser(user.id, reason.trim()))}
          >
            Xác nhận khóa
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setLocking(false)}>Hủy</button>
        </div>
      ) : (
        <button type="button" className="btn btn-danger btn-sm" onClick={() => setLocking(true)}>Khóa tài khoản</button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

/**
 * Khóa / hủy khóa tin nhắn (riêng với khóa tài khoản): người spam, quấy rối không nhắn cho quản trị viên được nữa.
 * Bấm một lần là khóa ngay, nút chuyển thành "Hủy khóa tin nhắn".
 */
export function ChatLockCell({ user, onDone }: { user: Pick<UserRow, 'id' | 'role' | 'chatLocked'>; onDone: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user.role === 'admin') return null

  async function toggle() {
    setError('')
    setBusy(true)
    try {
      await (user.chatLocked ? adminApi.unlockChat(user.id) : adminApi.lockChat(user.id))
      onDone()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {user.chatLocked ? (
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void toggle()}>
          Hủy khóa tin nhắn
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-outline btn-sm text-red-600"
          disabled={busy}
          title="Không cho người này nhắn tin cho quản trị viên (spam, quấy rối)"
          onClick={() => void toggle()}
        >
          Khóa tin nhắn
        </button>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

/** Quản trị viên chủ động nhắn cho một tài khoản đang bị khóa (mở cuộc trò chuyện giải trình của người đó). */
function MessageButton({ userId }: { userId: number }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function open() {
    setError('')
    setBusy(true)
    try {
      const t = await adminSupportApi.openForUser(userId)
      navigate(`/admin/support/${t.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void open()}>
        <MessageCircle className="h-4 w-4" />Nhắn tin
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </>
  )
}

export default function AdminUsersPage() {
  const [role, setRole] = useState<Role | ''>('')
  const [qInput, setQInput] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')

  // Chờ ngừng gõ 300ms rồi mới tìm
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 300)
    return () => clearTimeout(t)
  }, [qInput])

  const users = usePagedApi((page, size) => adminApi.usersPage(role || undefined, q, status, page, size), [role, q, status], undefined, true)

  return (
    <>
      <PageHeader title="Quản lý người dùng" description="Khóa tài khoản vi phạm hoặc đăng tin lừa đảo. Tài khoản bị khóa vẫn đăng nhập được nhưng chỉ nhắn tin được với quản trị viên để giải trình." />

      <div className="mb-4 flex flex-wrap gap-3">
        <input id="u-q" className="input max-w-xs" placeholder="Tìm theo tên hoặc email" value={qInput} onChange={e => setQInput(e.target.value)} />
        <select id="u-role" className="input w-auto" value={role} onChange={e => setRole(e.target.value as Role | '')}>
          <option value="">Tất cả vai trò</option>
          <option value="student">Sinh viên</option>
          <option value="employer">Nhà tuyển dụng</option>
          <option value="admin">Quản trị viên</option>
        </select>
        <select id="u-status" aria-label="Trạng thái" className="input w-auto" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>
          {(Object.keys(USER_STATUS) as (keyof typeof USER_STATUS)[]).map(s => <option key={s} value={s}>{USER_STATUS[s].label}</option>)}
          <option value="deleted">Đã xóa</option>
        </select>
      </div>

      {users.loading && !users.data ? (
        <Loading />
      ) : users.error ? (
        <ErrorBox message={users.error} onRetry={users.reload} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Người dùng</th>
                <th className="px-4 py-3 font-semibold">Vai trò</th>
                <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.data?.map(u => {
                const s = u.deleted ? { label: 'Đã xóa', tone: 'slate' as const } : USER_STATUS[u.status]
                return (
                  <tr key={u.id} className="align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email || 'Không còn lưu email'}</div>
                      {u.lockReason && <div className="mt-1 text-xs text-red-600">Lý do khóa: {u.lockReason}</div>}
                      {u.chatLockReason && <div className="mt-1 text-xs text-red-600">Lý do khóa tin nhắn: {u.chatLockReason}</div>}
                    </td>
                    <td className="px-4 py-3">{ROLE_LABEL[u.role]}</td>
                    <td className="px-4 py-3 tabular-nums">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <Badge tone={s.tone}>{s.label}</Badge>
                        {!u.deleted && u.status === 'locked' && u.chatLocked && <Badge tone="red">Khóa tin nhắn</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {/* Tài khoản đã xóa thì không còn gì để thao tác */}
                      {u.role !== 'admin' && !u.deleted && (
                        <div className="flex flex-wrap items-start justify-end gap-2">
                          {/* Người dùng chỉ nhắn được với quản trị viên khi tài khoản đang bị khóa (trang giải trình),
                              nên hai nút này chỉ hiện với tài khoản bị khóa; đang khóa tin nhắn thì vẫn hiện để mở lại */}
                          {u.status === 'locked' && <MessageButton userId={u.id} />}
                          {u.status === 'locked' && <ChatLockCell user={u} onDone={users.reload} />}
                          <LockCell user={u} onDone={users.reload} />
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
              {users.data?.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500">Không tìm thấy người dùng.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {users.pager}
    </>
  )
}
