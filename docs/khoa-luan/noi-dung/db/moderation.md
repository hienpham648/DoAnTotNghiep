### Schema moderation

Schema `moderation` thuộc moderation-service, gồm ba bảng sở hữu (job_reports, feedbacks, service_ratings) và hai bảng bản sao chỉ đọc (students, companies) lấy từ identity-service qua Kafka. Thông tin tin tuyển dụng thuộc recruitment-service nên job_reports.job_id chỉ lưu mã, không có khóa ngoại.

![Sơ đồ cơ sở dữ liệu schema moderation](hinh/erd-moderation)

| Bảng | Mô tả |
|---|---|
| job_reports | Báo xấu tin tuyển dụng của sinh viên, kèm ảnh minh chứng nếu có |
| feedbacks | Góp ý của nhà tuyển dụng (đề xuất ngành nghề, địa điểm, góp ý khác) |
| service_ratings | Đánh giá dịch vụ dùng chung (đăng tin trả phí, mở khóa xem hồ sơ, trợ lý AI, gợi ý việc làm) |
| students | Bản sao tên và email sinh viên |
| companies | Bản sao tên doanh nghiệp |

Bảng: Các bảng của schema moderation

Ràng buộc và chỉ mục quan trọng:

- job_reports: UNIQUE (job_id, reporter_id) (uq_job_reports_job_reporter), CHECK status thuộc pending, resolved, dismissed, chỉ mục idx_job_reports_status.
- feedbacks: CHECK kind thuộc category, city, other, CHECK status thuộc pending, accepted, declined, CHECK chk_feedbacks_suggested_name, chỉ mục idx_feedbacks_status, idx_feedbacks_company.
- service_ratings: CHECK rating từ 1 đến 5, CHECK user_role thuộc student hoặc employer, CHECK chấm 1 đến 2 sao phải có nhận xét từ 10 ký tự (chk_service_rating_comment). Cột service nhận job_fee, candidate_pass, assistant, recommendation, ref_key xác định lần dùng (mã giao dịch hoặc ngày), không có khóa ngoại.
- Khóa ngoại: job_reports.reporter_id tới students, feedbacks.company_id tới companies, đều ON DELETE CASCADE.

<!-- NGUON: backend/init-scripts/microservice/04_bao_xau.sql, 06_gop_y.sql, 24_tach_kiem_duyet.sql, 35_danh_gia_dich_vu.sql; entity trong backend/moderation-service -->
