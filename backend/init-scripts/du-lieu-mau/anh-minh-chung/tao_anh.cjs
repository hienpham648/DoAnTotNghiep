// Tạo ảnh minh chứng mẫu (tin nhắn, bảng chấm công, biên lai) cho dữ liệu demo. Chạy: node make.cjs <thư mục ra>
const puppeteer = require('puppeteer-core')
const fs = require('fs')
const path = require('path')
const out = process.argv[2]

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const base = `<meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0} body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;color:#1f2328}
</style>`

function chat(title, sub, msgs) {
  const rows = msgs.map(m => m.day
    ? `<div style="text-align:center;margin:14px 0 8px;font-size:12px;color:#8a8f98">${esc(m.day)}</div>`
    : `<div style="display:flex;justify-content:${m.me ? 'flex-end' : 'flex-start'};margin:6px 12px">
        <div style="max-width:78%;padding:9px 12px;border-radius:14px;font-size:14px;line-height:1.4;
          background:${m.me ? '#dbeafe' : '#f1f3f5'}">${esc(m.text)}
          <div style="font-size:11px;color:#8a8f98;margin-top:3px;text-align:right">${esc(m.time)}${m.seen ? ' · Đã xem' : ''}</div></div></div>`).join('')
  return `${base}<div style="width:420px;min-height:640px;background:#fff;border:1px solid #e5e7eb">
    <div style="padding:12px 14px;border-bottom:1px solid #e5e7eb;display:flex;gap:10px;align-items:center">
      <div style="width:36px;height:36px;border-radius:50%;background:#c7d2fe;display:flex;align-items:center;justify-content:center;font-weight:700;color:#3730a3">${esc(title[0])}</div>
      <div><div style="font-weight:600">${esc(title)}</div><div style="font-size:12px;color:#8a8f98">${esc(sub)}</div></div></div>
    <div style="padding-bottom:16px">${rows}</div></div>`
}

function timesheet(title, name, period, rows) {
  const tr = rows.map(r => `<tr style="${r.bad ? 'background:#fef2f2' : ''}">
    <td>${esc(r.d)}</td><td>${esc(r.shift)}</td><td>${esc(r.in)}</td><td>${esc(r.out)}</td>
    <td style="color:${r.bad ? '#b91c1c' : '#374151'};font-weight:${r.bad ? 600 : 400}">${esc(r.note)}</td></tr>`).join('')
  return `${base}<style>td,th{border:1px solid #d1d5db;padding:7px 9px;font-size:13px;text-align:left}th{background:#f3f4f6}</style>
  <div style="width:720px;padding:20px;background:#fff">
    <div style="font-size:18px;font-weight:700">${esc(title)}</div>
    <div style="font-size:13px;color:#4b5563;margin:4px 0 12px">Nhân viên: <b>${esc(name)}</b> · ${esc(period)}</div>
    <table style="border-collapse:collapse;width:100%"><tr><th>Ngày</th><th>Ca</th><th>Giờ vào</th><th>Giờ ra</th><th>Ghi chú</th></tr>${tr}</table>
    <div style="font-size:12px;color:#6b7280;margin-top:10px">Bảng chấm công nội bộ, xuất từ sổ chấm công của cửa hàng.</div></div>`
}

function receipt(fields) {
  const rows = fields.map(([k, v]) => `<div style="display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px dashed #e5e7eb;font-size:14px">
    <span style="color:#6b7280">${esc(k)}</span><span style="font-weight:600;text-align:right">${esc(v)}</span></div>`).join('')
  return `${base}<div style="width:420px;padding:22px;background:#fff;border:1px solid #e5e7eb">
    <div style="text-align:center;color:#059669;font-size:40px;line-height:1">✓</div>
    <div style="text-align:center;font-size:18px;font-weight:700;margin:6px 0 2px">Chuyển khoản thành công</div>
    <div style="text-align:center;font-size:12px;color:#6b7280;margin-bottom:12px">Biên lai giao dịch (ảnh chụp từ ứng dụng ngân hàng)</div>${rows}</div>`
}

const IMG = {
  // 9: Vua Sự Kiện đánh giá Đăng Đăng 2 sao (đi trễ), Đăng Đăng báo cáo (đã báo nghỉ trước)
  'ev9-1': timesheet('Bảng chấm công tháng 9/2026', 'Đăng Đăng', 'Hoạt náo viên khu vui chơi trẻ em', [
    { d: '06/09', shift: 'Chiều 14:00', in: '14:02', out: '18:00', note: 'Đúng giờ' },
    { d: '07/09', shift: 'Chiều 14:00', in: '14:25', out: '18:00', note: 'Trễ 25 phút', bad: 1 },
    { d: '13/09', shift: 'Chiều 14:00', in: '14:31', out: '18:00', note: 'Trễ 31 phút', bad: 1 },
    { d: '14/09', shift: 'Chiều 14:00', in: '-', out: '-', note: 'Báo nghỉ lúc 12:40, sát giờ làm', bad: 1 },
    { d: '20/09', shift: 'Chiều 14:00', in: '14:18', out: '18:00', note: 'Trễ 18 phút', bad: 1 },
    { d: '21/09', shift: 'Chiều 14:00', in: '13:58', out: '18:00', note: 'Đúng giờ' }]),
  'rp9-1': chat('Chị Hà - Quản lý Vua Sự Kiện', 'Đang hoạt động', [
    { day: 'Thứ Bảy, 13/09/2026' },
    { me: 1, text: 'Chị ơi em bị sốt từ chiều nay, mai em xin nghỉ ca chiều được không ạ? Em gửi chị ảnh giấy khám nhé.', time: '20:14', seen: 1 },
    { text: 'Ừ em nghỉ đi, chị xếp bạn khác. Nhớ uống thuốc nha.', time: '20:31' },
    { me: 1, text: 'Dạ em cảm ơn chị ạ.', time: '20:32', seen: 1 }]),
  // 11: Thanh Thanh đánh giá Kho Shoppe 1 sao (trả lương chậm), Kho Shoppe báo cáo (có sao kê)
  'ev11-1': chat('Anh Tùng - Quản lý kho', 'Truy cập 2 giờ trước', [
    { day: 'Ngày 05/09/2026' },
    { me: 1, text: 'Anh ơi hôm nay mùng 5 rồi mà em chưa nhận được lương tháng 8 ạ.', time: '18:02', seen: 1 },
    { text: 'Kế toán đang làm, vài hôm nữa nhé.', time: '21:40' },
    { day: 'Ngày 20/09/2026' },
    { me: 1, text: 'Anh ơi lương tháng 8 của em sao vẫn chưa có ạ?', time: '09:15', seen: 1 },
    { text: 'Tuần sau. Đừng hỏi nhiều.', time: '11:02' },
    { day: 'Ngày 02/10/2026' },
    { me: 1, text: 'Em vẫn chưa nhận được lương anh ạ, gần một tháng rồi.', time: '08:47', seen: 1 }]),
  'rp11-1': receipt([['Số tiền', '3.150.000 đ'], ['Người nhận', 'PHAM NGOC THANH THANH'], ['Nội dung', 'KHO SHOPPE TRA LUONG T8'],
    ['Thời gian', '05/09/2026 10:12'], ['Mã giao dịch', 'FT26248391027']]),
  // 12: Kho Shoppe đánh giá Hiền 1 sao (bỏ việc), Hiền báo cáo (đã bàn giao ca)
  'ev12-1': chat('Phạm Quang Hiền', 'Truy cập 3 ngày trước', [
    { day: 'Ngày 24/09/2026' },
    { me: 1, text: 'Hiền ơi hôm nay em có ca 7h sao chưa thấy em tới kho?', time: '07:20' },
    { me: 1, text: 'Em gọi lại cho anh nhé, đơn đang dồn.', time: '07:45' },
    { day: 'Ngày 25/09/2026' },
    { me: 1, text: 'Em không đi làm nữa thì báo anh một tiếng để anh xếp người.', time: '08:10' }]),
  'rp12-1': chat('Anh Khang - Trưởng ca kho', 'Đang hoạt động', [
    { day: 'Ngày 27/09/2026' },
    { me: 1, text: 'Anh ơi em hết ba tuần theo thỏa thuận rồi, em bàn giao túi giao hàng với 2 đơn còn lại cho anh nhé.', time: '17:05', seen: 1 },
    { text: 'Ok em, anh nhận đủ rồi. Cảm ơn em ba tuần qua.', time: '17:20' }]),
  // 1002: Sóng Mới đánh giá Tuấn 1 sao (thái độ), Tuấn báo cáo (quản lý tự đổi ca)
  'ev1002-1': chat('Nhóm Phát tờ rơi khai trương', '6 thành viên', [
    { day: 'Ngày 06/09/2026' },
    { text: 'Trưởng nhóm Vy: Tuấn ơi em đứng điểm cổng chợ thay bạn Nam nhé.', time: '07:32' },
    { text: 'Tuấn: Sao giờ mới báo, em không đi đâu, ai hứa thì người đó đi.', time: '07:40' },
    { text: 'Trưởng nhóm Vy: Khách ở quầy cũng than em nói chuyện cộc với họ, mình góp ý nhẹ thôi nhé.', time: '11:05' }]),
  'rp1002-1': chat('Chị Vy - Trưởng nhóm', 'Truy cập 1 giờ trước', [
    { day: 'Ngày 05/09/2026' },
    { text: 'Mai em làm ca sáng ở cổng trường nhé, 8h có mặt.', time: '21:10' },
    { me: 1, text: 'Dạ em nhớ rồi chị.', time: '21:12', seen: 1 },
    { day: 'Ngày 06/09/2026' },
    { text: 'Đổi rồi, em qua cổng chợ đi, đứng tới chiều luôn.', time: '07:32' },
    { me: 1, text: 'Chị ơi đổi gấp quá em không kịp, chiều em có lịch học. Em vẫn làm đủ ca sáng như đã hẹn ạ.', time: '07:38', seen: 1 }]),
  // 1006: Xanh Mart đánh giá Phương 2 sao (nghỉ 2 buổi không báo)
  'ev1006-1': timesheet('Bảng chấm công ca đêm tháng 9/2026', 'Huỳnh Mai Phương', 'Nhân viên bán hàng ca đêm', [
    { d: '10/09', shift: 'Đêm 22:00', in: '21:55', out: '06:00', note: 'Đúng giờ' },
    { d: '12/09', shift: 'Đêm 22:00', in: '-', out: '-', note: 'Vắng, không báo trước', bad: 1 },
    { d: '15/09', shift: 'Đêm 22:00', in: '21:58', out: '06:00', note: 'Đúng giờ' },
    { d: '19/09', shift: 'Đêm 22:00', in: '-', out: '-', note: 'Vắng, không báo trước', bad: 1 },
    { d: '22/09', shift: 'Đêm 22:00', in: '22:01', out: '06:00', note: 'Đúng giờ' }]),
  // 1011, 1036: sinh viên đánh giá nhà tuyển dụng 2 sao (trả lương trễ)
  'ev1011-1': chat('Cô Lan - Trung tâm Anh ngữ Bình Minh', 'Truy cập 5 giờ trước', [
    { day: 'Ngày 30/09/2026' },
    { me: 1, text: 'Cô ơi hôm nay cuối tháng, em hỏi lương tháng 9 ạ.', time: '17:30', seen: 1 },
    { text: 'Trung tâm đang chờ thu học phí, em đợi thêm ít hôm nhé.', time: '20:05' },
    { day: 'Ngày 10/10/2026' },
    { me: 1, text: 'Dạ cô ơi đã 10 ngày rồi mà em vẫn chưa nhận được ạ.', time: '09:12', seen: 1 }]),
  'ev1036-1': chat('Anh Minh - Studio ảnh Mây Trắng', 'Truy cập hôm qua', [
    { day: 'Ngày 31/10/2026' },
    { me: 1, text: 'Anh ơi em gửi đủ 120 ảnh sản phẩm tháng này rồi, anh thanh toán giúp em nhé.', time: '16:00', seen: 1 },
    { text: 'Để đầu tháng anh chuyển.', time: '19:42' },
    { day: 'Ngày 12/11/2026' },
    { me: 1, text: 'Anh ơi gần 2 tuần rồi ạ, em chưa nhận được tiền.', time: '10:20', seen: 1 }]),
  // Báo xấu tin "Nhân viên giao hàng xe máy nội thành" (Giao nhận Nhanh Việt), tin ghi 18.000 - 22.000 đ/giờ
  'jr21-1': chat('Chị Trang - Tuyển dụng Nhanh Việt', 'Đang hoạt động', [
    { day: 'Ngày 25/10/2026' },
    { text: 'Em qua phỏng vấn rồi nhé. Trước khi đi làm em chuyển khoản giúp chị 500.000 đ tiền cọc đồng phục với túi giao hàng.', time: '15:20' },
    { me: 1, text: 'Dạ tin tuyển dụng không ghi phải đặt cọc ạ?', time: '15:24', seen: 1 },
    { text: 'Ai vào cũng phải cọc, không cọc thì không nhận em nhé. Chuyển trước 8h tối nay.', time: '15:26' }]),
  'jr22-1': chat('Anh Phát - Quản lý Nhanh Việt', 'Truy cập 1 giờ trước', [
    { day: 'Ngày 24/10/2026' },
    { me: 1, text: 'Anh ơi tin ghi lương 18.000 đến 22.000 đ một giờ, sao bảng lương tuần này em chỉ được 15.000 ạ?', time: '19:02', seen: 1 },
    { text: 'Người mới thì 15k thôi em, làm đủ 3 tháng mới lên.', time: '19:30' },
    { me: 1, text: 'Lúc phỏng vấn anh không nói vậy ạ.', time: '19:31', seen: 1 }]),
}

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' })
  const p = await b.newPage()
  await p.setViewport({ width: 800, height: 900, deviceScaleFactor: 1.5 })
  for (const [name, html] of Object.entries(IMG)) {
    await p.setContent(html, { waitUntil: 'load' })
    const el = await p.$('body > div')
    await el.screenshot({ path: path.join(out, name + '.png') })
    console.log('ok', name)
  }
  await b.close()
})()
