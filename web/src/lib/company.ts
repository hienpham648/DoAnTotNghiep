import type { CompanyProfile } from '../types'

/**
 * Thông tin hồ sơ doanh nghiệp còn thiếu để quản trị viên xét xác minh (rỗng = đã đủ).
 * Giống hệt Company.missingForVerification() ở identity-service (backend là nơi chặn thật).
 */
export function missingCompanyFields(p: Pick<CompanyProfile, 'taxCode' | 'address' | 'city' | 'contactName' | 'phone'>) {
  const missing: string[] = []
  if (!p.taxCode?.trim()) missing.push('mã số thuế hoặc CCCD')
  if (!p.address?.trim()) missing.push('địa chỉ')
  if (!p.city?.trim()) missing.push('thành phố')
  if (!p.contactName?.trim()) missing.push('người phụ trách')
  if (!p.phone?.trim()) missing.push('số điện thoại')
  return missing
}
