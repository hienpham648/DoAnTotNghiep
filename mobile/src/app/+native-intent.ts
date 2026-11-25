import { appPathFor } from '../lib/links'

/**
 * Bấm liên kết https://viecsv.vercel.app/... (trong email, tin nhắn...) trên điện thoại đã cài app thì Android mở thẳng app
 * (App Links). Hàm này đổi đường dẫn của web thành màn hình tương ứng trong app, không khớp thì về trang chính.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    const pathname = new URL(path, 'https://viecsv.vercel.app').pathname
    return appPathFor(pathname) ?? '/'
  } catch {
    return '/'
  }
}
