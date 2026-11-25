import { router } from 'expo-router'

/** Mở đúng màn hình trong app từ đường dẫn của web (thông báo gửi kèm link kiểu /student/applications). */
export function openLink(link: string | null) {
  if (!link) return
  // Liên kết của nhà tuyển dụng (trang web /employer/...)
  if (link.startsWith('/employer')) {
    const emp = /^\/employer\/jobs\/(\d+)\/applicants/.exec(link)
    if (emp) return router.push(`/employer/applicants/${emp[1]}`)
    const cand = /^\/employer\/candidates\/(\d+)/.exec(link)
    if (cand) return router.push({ pathname: '/employer/candidate/[id]', params: { id: cand[1] } })
    if (/\/messages\/(\d+)/.test(link)) return router.push(`/chat/${/\/messages\/(\d+)/.exec(link)![1]}`)
    if (/\/messages/.test(link)) return router.push('/messages')
    if (/\/reviews/.test(link)) return router.push('/reviews')
    if (/\/payments/.test(link)) return router.push('/employer/payments')
    if (/\/profile/.test(link)) return router.push('/employer/company')
    if (/\/stats/.test(link)) return router.push('/employer/stats')
    if (/\/feedback/.test(link)) return router.push('/employer/feedback')
    if (/\/candidates/.test(link)) return router.push('/mine')
    if (/\/jobs/.test(link)) return router.push('/near')
    return router.push('/')
  }
  let m = /^\/jobs\/(\d+)/.exec(link)
  if (m) return router.push(`/jobs/${m[1]}`)
  m = /^\/companies\/(\d+)/.exec(link)
  if (m) return router.push(`/companies/${m[1]}`)
  m = /\/messages\/(\d+)/.exec(link)
  if (m) return router.push(`/chat/${m[1]}`)
  if (/\/messages/.test(link)) return router.push('/messages')
  if (/applications|saved/.test(link)) return router.push('/mine')
  if (/reviews/.test(link)) return router.push('/reviews')
  if (/viewers|invites/.test(link)) return router.push('/viewers')
  if (/student\/profile/.test(link)) return router.push('/profile')
  if (/recommended/.test(link)) return router.push('/near')
}
