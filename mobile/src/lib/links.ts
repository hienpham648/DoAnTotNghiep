import { router } from 'expo-router'

/**
 * Đổi đường dẫn của web (thông báo, email gửi kèm link kiểu /student/applications) thành màn hình tương ứng trong app.
 * Trả null nếu không có màn hình nào khớp.
 */
export function appPathFor(link: string | null | undefined): string | null {
  if (!link) return null
  // Liên kết của nhà tuyển dụng (trang web /employer/...)
  if (link.startsWith('/employer')) {
    const emp = /^\/employer\/jobs\/(\d+)\/applicants/.exec(link)
    if (emp) return `/employer/applicants/${emp[1]}`
    const cand = /^\/employer\/candidates\/(\d+)/.exec(link)
    if (cand) return `/employer/candidate/${cand[1]}`
    const chat = /\/messages\/(\d+)/.exec(link)
    if (chat) return `/chat/${chat[1]}`
    if (/\/messages/.test(link)) return '/messages'
    if (/\/reviews/.test(link)) return '/reviews'
    if (/\/payments/.test(link)) return '/employer/payments'
    if (/\/profile/.test(link)) return '/employer/company'
    if (/\/stats/.test(link)) return '/employer/stats'
    if (/\/feedback/.test(link)) return '/employer/feedback'
    if (/\/candidates/.test(link)) return '/mine'
    if (/\/jobs/.test(link)) return '/near'
    return '/'
  }
  let m = /^\/jobs\/(\d+)/.exec(link)
  if (m) return `/jobs/${m[1]}`
  m = /^\/companies\/(\d+)/.exec(link)
  if (m) return `/companies/${m[1]}`
  m = /\/messages\/(\d+)/.exec(link)
  if (m) return `/chat/${m[1]}`
  if (/\/messages/.test(link)) return '/messages'
  if (/applications|saved/.test(link)) return '/mine'
  if (/reviews/.test(link)) return '/reviews'
  if (/viewers|invites/.test(link)) return '/viewers'
  if (/student\/profile/.test(link)) return '/profile'
  if (/recommended/.test(link)) return '/near'
  // Trang chính của vai trò, hoặc gốc của web
  if (link === '/' || /^\/student\/?$/.test(link)) return '/'
  return null
}

/** Mở đúng màn hình trong app từ đường dẫn của web. */
export function openLink(link: string | null) {
  const path = appPathFor(link)
  if (path) router.push(path as never)
}
