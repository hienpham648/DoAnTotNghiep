import type { StudentProfile } from '../types'

/**
 * Thông tin hồ sơ sinh viên còn thiếu để ứng tuyển (rỗng = đã đủ).
 * Giống hệt StudentProfile.missingForApplying() ở backend (backend là nơi chặn thật).
 * Ngành học và năm học chỉ bắt buộc với tài khoản đăng ký bằng email trường (schoolStudent).
 */
export function missingProfileFields(p: Pick<StudentProfile, 'phone' | 'school' | 'major' | 'studyYear' | 'city' | 'profileKind' | 'graduationYear' | 'dateOfBirth' | 'bio' | 'skills'>, schoolStudent: boolean) {
  const missing: string[] = []
  if (!p.phone?.trim()) missing.push('số điện thoại')
  if (schoolStudent) {
    if (!p.school?.trim()) missing.push('trường')
    if (!p.major?.trim()) missing.push('ngành học')
    if (p.studyYear == null) missing.push('năm học')
  } else if (p.profileKind !== 'graduate' && p.profileKind !== 'free') {
    missing.push('loại tài khoản (đã tốt nghiệp hoặc tự do)')
  } else if (p.profileKind === 'graduate') {
    if (!p.school?.trim()) missing.push('trường')
    if (!p.major?.trim()) missing.push('ngành học')
    if (p.graduationYear == null) missing.push('năm tốt nghiệp')
  }
  if (!p.dateOfBirth) missing.push('ngày sinh')
  if (!p.city?.trim()) missing.push('thành phố đang ở')
  if (!p.bio?.trim()) missing.push('giới thiệu bản thân')
  if (!p.skills?.length) missing.push('kỹ năng')
  return missing
}
