import type { StudentProfile } from '../types'

/**
 * Thông tin hồ sơ sinh viên còn thiếu để ứng tuyển / đăng tin tìm việc (rỗng = đã đủ).
 * Giống hệt StudentProfile.missingForApplying() ở backend (backend là nơi chặn thật).
 */
export function missingProfileFields(p: Pick<StudentProfile, 'phone' | 'school' | 'major' | 'studyYear' | 'city' | 'availability'>) {
  const missing: string[] = []
  if (!p.phone?.trim()) missing.push('số điện thoại')
  if (!p.school?.trim()) missing.push('trường')
  if (!p.major?.trim()) missing.push('ngành học')
  if (p.studyYear == null) missing.push('năm học')
  if (!p.city?.trim()) missing.push('thành phố đang ở')
  if (p.availability.length === 0) missing.push('lịch rảnh trong tuần')
  return missing
}
