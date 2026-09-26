import axios from 'axios'

/**
 * Mở file PDF cần đăng nhập mới xem được (CV) trong tab mới.
 * Không dùng đường dẫn thẳng được vì phải gửi kèm token, nên tải file về dạng blob rồi mở.
 * Mở tab trống ngay khi bấm (trước khi tải xong), để trình duyệt không chặn cửa sổ bật lên.
 */
export async function openPdf(load: () => Promise<Blob>) {
  const win = window.open('', '_blank')
  try {
    const blob = await load()
    const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
    if (win) win.location.href = url
    else window.location.href = url
    // Giải phóng bộ nhớ sau khi tab đã mở file
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    win?.close()
    // Lỗi trả về dạng blob: đọc lại thành JSON để lấy thông báo tiếng Việt
    if (axios.isAxiosError(err) && err.response?.data instanceof Blob) {
      try {
        const data = JSON.parse(await err.response.data.text()) as { message?: string }
        throw new Error(data.message ?? 'Không mở được file CV.')
      } catch (e) {
        if (e instanceof Error && e.message) throw e
      }
    }
    throw new Error('Không mở được file CV.')
  }
}
