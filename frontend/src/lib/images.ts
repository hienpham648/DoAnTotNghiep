/**
 * Thu nhỏ ảnh trước khi tải lên: cạnh dài tối đa 1600 px, lưu lại dạng JPEG chất lượng 0,82.
 * Ảnh chụp điện thoại thường 3 đến 6 MB, thu nhỏ còn khoảng 200 đến 500 KB nên ít khi vượt mức ảnh miễn phí của phí đăng tin.
 * Ảnh đã nhỏ sẵn (dưới 300 KB) thì giữ nguyên. Không thu nhỏ được (trình duyệt không đọc được ảnh) thì trả lại ảnh gốc.
 */
export async function shrinkImage(file: File, maxSide = 1600, quality = 0.82): Promise<File> {
  if (file.size < 300 * 1024 || !file.type.startsWith('image/')) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    // Nền trắng để ảnh PNG trong suốt không bị đen khi đổi sang JPEG
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file
  }
}
