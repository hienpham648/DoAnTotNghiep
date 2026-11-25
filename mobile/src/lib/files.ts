import { File, Paths } from 'expo-file-system'
import { getContentUriAsync } from 'expo-file-system/legacy'
import * as IntentLauncher from 'expo-intent-launcher'
import * as Sharing from 'expo-sharing'
import { API_BASE, ApiError, freshAccessToken } from './api'

const MIME: Record<string, string> = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  png: 'image/png',
}

/**
 * Tải một file cần đăng nhập (CV, giấy tờ, hồ sơ xuất ra) về bộ nhớ tạm của điện thoại rồi mở bảng chia sẻ,
 * để người dùng xem bằng ứng dụng khác, lưu vào máy hoặc gửi cho người khác (Zalo, Gmail, Drive...).
 */
export async function downloadAndShare(path: string, fileName: string) {
  // Bảng chia sẻ đang mở hoặc đang tải thì bỏ qua lần bấm thêm (bấm hai lần gây lỗi "Another share request")
  if (busy) return
  busy = true
  try {
    await downloadAndShareOnce(path, fileName)
  } finally {
    busy = false
  }
}

let busy = false

async function downloadAndShareOnce(path: string, fileName: string) {
  const token = await freshAccessToken()
  if (!token) throw new ApiError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 401)
  const dest = new File(Paths.cache, fileName)
  try {
    await File.downloadFileAsync(`${API_BASE}${path}`, dest, { headers: { Authorization: `Bearer ${token}` }, idempotent: true })
  } catch {
    throw new ApiError('Không tải được file, vui lòng thử lại.', 0)
  }
  await openOrShare(dest, fileName)
}

/** Gửi một yêu cầu POST (JSON) và nhận về file (ví dụ PDF của Tạo CV), rồi mở bảng chia sẻ. */
export async function postAndShare(path: string, body: unknown, fileName: string) {
  if (busy) return
  busy = true
  try {
    await postAndShareOnce(path, body, fileName)
  } finally {
    busy = false
  }
}

async function postAndShareOnce(path: string, body: unknown, fileName: string) {
  const token = await freshAccessToken()
  if (!token) throw new ApiError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 401)
  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Không kết nối được hệ thống. Vui lòng thử lại sau ít phút.', 0)
  }
  if (!res.ok) {
    let message = 'Không tạo được file, vui lòng thử lại.'
    try {
      message = ((await res.json()) as { message?: string }).message ?? message
    } catch {
      // Giữ thông báo chung
    }
    throw new ApiError(message, res.status)
  }
  const dest = new File(Paths.cache, fileName)
  if (dest.exists) dest.delete()
  dest.create()
  dest.write(new Uint8Array(await res.arrayBuffer()))
  await openOrShare(dest, fileName)
}

/**
 * File PDF thì mở thẳng bằng phần mềm đọc PDF của điện thoại. Máy chưa có phần mềm đọc PDF, hoặc file không phải PDF
 * (zip, Word), thì mở bảng chia sẻ để lưu hoặc gửi đi.
 */
async function openOrShare(dest: File, fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') {
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: await getContentUriAsync(dest.uri),
        flags: 1, // FLAG_GRANT_READ_URI_PERMISSION: cho phần mềm đọc PDF quyền đọc file này
        type: 'application/pdf',
      })
      return
    } catch {
      // Không có phần mềm đọc PDF: chuyển sang bảng chia sẻ bên dưới
    }
  }
  if (!(await Sharing.isAvailableAsync())) throw new ApiError('Điện thoại không hỗ trợ mở file này.', 0)
  await Sharing.shareAsync(dest.uri, { mimeType: MIME[ext], dialogTitle: fileName })
}
