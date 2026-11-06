import { Eye, FileText, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../../lib/api'
import { studentApi } from '../../lib/endpoints'
import { formatDate } from '../../lib/format'
import { openPdf } from '../../lib/openPdf'
import type { StudentProfile } from '../../types'

const MAX_BYTES = 5 * 1024 * 1024

/**
 * Quản lý CV (PDF) trong hồ sơ sinh viên: tải lên, xem, thay file khác, xóa.
 * CV lưu ngay khi chọn file, không cần bấm "Lưu hồ sơ".
 */
export default function CvManager({ profile, onChange }: {
  profile: StudentProfile
  onChange: (updated: StudentProfile) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function run(action: () => Promise<void>) {
    setError('')
    setInfo('')
    setBusy(true)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error && !('isAxiosError' in err) ? err.message : errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // cho phép chọn lại cùng một file
    if (!file) return
    // Kiểm tra nhanh ở trình duyệt; backend vẫn kiểm tra lại (dung lượng và nội dung đúng là PDF)
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Chỉ nhận file PDF. Hãy xuất CV ra định dạng PDF rồi tải lên.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('File quá lớn. CV tối đa 5 MB.')
      return
    }
    void run(async () => {
      onChange(await studentApi.uploadCv(file))
      setInfo('Đã tải CV lên. Các lần ứng tuyển từ giờ sẽ gửi kèm file này.')
    })
  }

  return (
    <div className="space-y-3">
      {profile.cvFileName ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <FileText className="h-8 w-8 shrink-0 text-red-500" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-slate-900">{profile.cvFileName}</p>
            {profile.cvUploadedAt && <p className="text-xs text-slate-500">Tải lên ngày {formatDate(profile.cvUploadedAt)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => void run(() => openPdf(studentApi.cvBlob))}>
              <Eye className="h-4 w-4" />Xem
            </button>
            <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => input.current?.click()}>
              <Upload className="h-4 w-4" />Thay file khác
            </button>
            {confirmDelete ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() => void run(async () => { onChange(await studentApi.deleteCv()); setConfirmDelete(false); setInfo('Đã xóa CV khỏi hồ sơ.') })}
                >
                  Xác nhận xóa
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirmDelete(false)}>Hủy</button>
              </>
            ) : (
              <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => setConfirmDelete(true)}>
                <Trash2 className="h-4 w-4" />Xóa
              </button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-lg border-2 border-dashed border-slate-300 px-4 py-8 text-center text-slate-600 hover:border-brand-500 hover:bg-brand-50"
        >
          <Upload className="h-6 w-6 text-brand-600" />
          <span className="font-medium">{busy ? 'Đang tải lên…' : 'Chọn file CV để tải lên'}</span>
          <span className="text-xs text-slate-500">File PDF, tối đa 5 MB</span>
        </button>
      )}

      <input ref={input} id="cv-file" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={onPick} />

      <p className="text-sm text-slate-600">
        {profile.cvFileName ? 'Muốn làm CV mới trên web? ' : 'Chưa có CV? '}
        <Link to="/student/cv-builder" className="font-medium text-brand-700 hover:underline">Tạo CV trực tuyến</Link> với 3 mẫu có sẵn,
        điền sẵn từ hồ sơ của bạn.
      </p>
      <p className="text-xs text-slate-500">
        Khi ứng tuyển, CV hiện tại được gửi kèm. Đổi hoặc xóa CV sau đó không ảnh hưởng các hồ sơ đã nộp:
        nhà tuyển dụng vẫn xem đúng bản bạn đã gửi.
      </p>
      {busy && profile.cvFileName && <p className="text-sm text-slate-500">Đang xử lý…</p>}
      {info && <p className="text-sm text-emerald-700">{info}</p>}
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
