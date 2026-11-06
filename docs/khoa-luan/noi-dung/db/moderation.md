### Schema moderation

Schema `moderation` thuộc moderation-service, gồm hai bảng sở hữu (job_reports, feedbacks) và hai bảng bản sao chỉ đọc (students, companies) lấy từ identity-service qua Kafka. Thông tin tin tuyển dụng thuộc recruitment-service nên job_reports.job_id chỉ lưu mã, không có khóa ngoại.

![Sơ đồ cơ sở dữ liệu schema moderation](hinh/erd-moderation)

| Bảng | Mô tả |
|---|---|
| job_reports | Báo xấu tin tuyển dụng của sinh viên |
| feedbacks | Góp ý của nhà tuyển dụng (đề xuất ngành nghề, địa điểm, góp ý khác) |
| students | Bản sao tên và email sinh viên |
| companies | Bản sao tên doanh nghiệp |

Bảng: Các bảng của schema moderation

Ràng buộc và chỉ mục quan trọng:

- job_reports: UNIQUE (job_id, reporter_id) (uq_job_reports_job_reporter), CHECK status thuộc pending, resolved, dismissed, chỉ mục idx_job_reports_status.
- feedbacks: CHECK kind thuộc category, city, other, CHECK status thuộc pending, accepted, declined, CHECK chk_feedbacks_suggested_name, chỉ mục idx_feedbacks_status, idx_feedbacks_company.
- Khóa ngoại: job_reports.reporter_id tới students, feedbacks.company_id tới companies, đều ON DELETE CASCADE.

<!-- NGUON: backend/init-scripts/microservice/04_bao_xau.sql, 06_gop_y.sql, 24_tach_kiem_duyet.sql; entity trong backend/moderation-service -->
