# Đồ án tốt nghiệp: Hệ thống quản lý việc làm bán thời gian dành cho sinh viên

Làm theo nhóm. Trả lời bằng tiếng Việt.

Mọi ghi chú của đồ án nằm ngoài dự án, trong thư mục `Z:\DoAnTotNghiepData\docs\` (chuyển ra ngày 20/11/2026 cho gọn dự án; thư mục này không nằm trong Git). Khi chốt thêm quyết định hoặc cập nhật tiến độ, ghi vào `docs/00-tong-quan.md`. Tài liệu mới đặt trong `Z:\DoAnTotNghiepData\docs\`, đánh số theo thứ tự (`02-...`, `03-...`).

- [docs/00-tong-quan.md](Z:/DoAnTotNghiepData/docs/00-tong-quan.md): đề tài, chuẩn đầu ra, kiến trúc, công nghệ, xác thực, tiến độ
- [docs/01-use-case.md](Z:/DoAnTotNghiepData/docs/01-use-case.md): phân tích use case (bản nháp)
- [docs/01-use-case-tong-quat.html](Z:/DoAnTotNghiepData/docs/01-use-case-tong-quat.html): sơ đồ use case tổng quát các chức năng chính theo mô tả đề tài (3 tác nhân, 18 use case), ảnh `01-use-case-tong-quat.png`, vẽ lại 20/11/2026 theo các góp ý của giảng viên
- [docs/02-database.md](Z:/DoAnTotNghiepData/docs/02-database.md): thiết kế cơ sở dữ liệu (PostgreSQL, mỗi dịch vụ một database riêng), script và cách dựng database trong `backend/init-scripts/`
- [docs/02-co-so-du-lieu-tong-quat.html](Z:/DoAnTotNghiepData/docs/02-co-so-du-lieu-tong-quat.html): sơ đồ tổng quát cơ sở dữ liệu (7 database, 50 bảng, đủ PK, FK, UK và tham chiếu giữa dịch vụ), ảnh `02-co-so-du-lieu-tong-quat.png`
- [docs/04-microservice.md](Z:/DoAnTotNghiepData/docs/04-microservice.md): kiến trúc Microservices + Event-Driven hiện tại (mã trong `backend/`), cách chạy, kết quả kiểm thử, hạn chế
- [docs/03-kien-truc-hien-trang.html](Z:/DoAnTotNghiepData/docs/03-kien-truc-hien-trang.html): **sơ đồ kiến trúc đúng hiện trạng đang chạy thật (20/11/2026)**: web Vercel, backend AWS Sydney, WebSocket, lưu file S3, sao lưu ra S3; chỉ GitHub Actions còn là "sẽ làm"; ảnh `03-kien-truc-hien-trang.png`. Dùng bản này cho báo cáo

@Z:/DoAnTotNghiepData/docs/00-tong-quan.md
