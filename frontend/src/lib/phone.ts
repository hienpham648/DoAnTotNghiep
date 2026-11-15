/**
 * Kiểm tra số điện thoại, giống hệt PhoneNumbers.isValid ở common-lib (backend là nơi chặn thật).
 * Số Việt Nam: di động 10 số đầu 03, 05, 07, 08, 09, cố định 11 số đầu 02. Số nước ngoài: dạng +mã nước, 8 đến 15 chữ số.
 * Cho phép khoảng trắng, dấu chấm, gạch ngang, ngoặc để dễ đọc.
 */
export const PHONE_HINT = 'Số Việt Nam gồm 10 số bắt đầu bằng 0, số nước ngoài ghi dạng +mã nước, ví dụ +65 9123 4567.'

const domestic = (s: string) => /^0[35789][0-9]{8}$/.test(s) || /^02[0-9]{9}$/.test(s)

export function isValidPhone(phone: string) {
  const s = phone.trim().replace(/[\s.()-]/g, '')
  if (s.startsWith('+')) {
    const digits = s.slice(1)
    if (!/^[1-9][0-9]{7,14}$/.test(digits)) return false
    return digits.startsWith('84') ? domestic('0' + digits.slice(2)) : true
  }
  return domestic(s)
}
