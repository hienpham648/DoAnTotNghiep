### Schema review

Schema `review` thuộc review-service, gồm hai bảng sở hữu (works, reviews) và hai bảng bản sao chỉ đọc (students, companies) lấy từ identity-service qua Kafka. Hiện đánh giá chỉ có một chiều (nhà tuyển dụng đánh giá sinh viên), dòng có direction là to_employer chỉ còn là dữ liệu cũ, không hiển thị. Các cột tranh chấp của bảng works, student_done_at, application_id, pick_id cũng là dữ liệu cũ. Mã đơn ứng tuyển (source_id, application_id) thuộc recruitment-service nên không có khóa ngoại.

![Sơ đồ cơ sở dữ liệu schema review](hinh/erd-review)

| Bảng | Mô tả |
|---|---|
| works | Lần làm việc (đơn ứng tuyển được nhận), kèm mốc nhà tuyển dụng xác nhận làm xong |
| reviews | Đánh giá của nhà tuyển dụng về sinh viên, kèm phản hồi, báo cáo và ảnh minh chứng |
| students | Bản sao tên sinh viên |
| companies | Bản sao tên doanh nghiệp |

Bảng: Các bảng của schema review

Ràng buộc và chỉ mục quan trọng:

- works: UNIQUE (kind, source_id) (uq_works_source), CHECK kind thuộc application hoặc pick, CHECK dispute_result thuộc worked hoặc not_worked, chỉ mục idx_works_company, idx_works_student, idx_works_disputed.
- reviews: UNIQUE (direction, work_id) (uq_reviews_work), CHECK rating từ 1 đến 5, CHECK hai tiêu chí từ 1 đến 5 (chk_reviews_criteria), CHECK đúng một trong application_id, pick_id khác NULL, CHECK direction thuộc to_student hoặc to_employer.
- Khóa ngoại: works.company_id, works.student_id, reviews.company_id, reviews.student_id, reviews.work_id, đều ON DELETE CASCADE.

<!-- NGUON: backend/init-scripts/microservice/23_tach_danh_gia.sql, 26_danh_gia_cong_bang.sql, 33_minh_chung_danh_gia_thap.sql; entity trong backend/review-service -->
