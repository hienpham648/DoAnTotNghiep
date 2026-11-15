### Schema recruitment

Schema `recruitment` thuộc recruitment-service, lưu tin tuyển dụng, đơn ứng tuyển, việc đã lưu, danh mục ngành nghề và thành phố, dữ liệu gợi ý việc làm (tùy chỉnh, tương tác, vector embedding) và dữ liệu tìm ứng viên (lượt xem hồ sơ, lời mời ứng tuyển, gói mở khóa). Schema còn chứa các bảng bản sao chỉ đọc `companies`, `student_profiles`, `skills`, `student_skills` lấy từ identity-service qua Kafka. Các cột tham chiếu tới dữ liệu của dịch vụ khác (`jobs.reviewed_by`, `companies.verified_by`, `candidate_passes.payment_id`) chỉ lưu mã và không có khóa ngoại. Thanh toán, đánh giá, báo xấu và góp ý do payment-service, review-service, moderation-service quản lý ở schema riêng. Các bảng dữ liệu cũ của chức năng đã bỏ vẫn còn trong database nhưng không còn được sử dụng và không đưa vào sơ đồ.

Để dễ đọc, nhóm chia thành ba sơ đồ.

#### Tin tuyển dụng và danh mục

![Sơ đồ cơ sở dữ liệu schema recruitment về tin tuyển dụng và danh mục](hinh/erd-recruitment-tin)

Ghi chú: các bảng bản sao (companies, student_profiles) chỉ vẽ một số cột chính. Cột `city` của companies và student_profiles cũng có khóa ngoại tới cities(name), không vẽ đường nối để sơ đồ gọn.

| Bảng | Mô tả |
|---|---|
| categories | Danh mục ngành nghề do quản trị viên quản lý |
| cities | Danh mục thành phố do quản trị viên quản lý |
| jobs | Tin tuyển dụng |
| job_shifts | Ca làm việc của tin (sáng, chiều, tối, đêm), quan hệ nhiều - nhiều |
| saved_jobs | Việc làm sinh viên đã lưu |
| companies | Bản sao hồ sơ nhà tuyển dụng |
| student_profiles | Bản sao hồ sơ sinh viên |

Bảng: Các bảng của sơ đồ tin tuyển dụng và danh mục

Ràng buộc và chỉ mục quan trọng:

- jobs: CHECK salary_min > 0 và salary_max >= salary_min (chk_jobs_salary), CHECK slots từ 1 đến 500 (chk_jobs_slots), CHECK tin bị từ chối phải có lý do (chk_jobs_rejected), CHECK vĩ độ và kinh độ cùng có hoặc cùng trống (chk_jobs_location). Chỉ mục duy nhất từng phần uq_jobs_one_free_post (company_id) khi free_post là true, mỗi nhà tuyển dụng tối đa một tin miễn phí.
- jobs: cột image_keys (tối đa 5 ảnh đính kèm), target_majors (ngành học phù hợp, cách nhau bằng dấu phẩy), hours_per_shift, days_min, days_max (dùng ước tính thu nhập mỗi tuần). Tin đã tính phí (paid_at hoặc dùng lượt miễn phí) bị khóa sửa ở tầng dịch vụ, tin bị gỡ vì vi phạm có status closed.
- jobs: khóa ngoại company_id ON DELETE CASCADE, category_id (không xóa ngành đang có tin), city tới cities(name) ON UPDATE CASCADE. Chỉ mục idx_jobs_status_created (status, created_at DESC), idx_jobs_company, idx_jobs_category, idx_jobs_city, idx_jobs_location (latitude, longitude) khi có tọa độ.
- jobs dùng các kiểu ENUM job_status (pending, approved, rejected, closed, awaiting_payment), job_tier (standard, featured, urgent), salary_unit (hour, shift, month), employment_type (part_time, seasonal).
- categories: chỉ mục duy nhất uq_categories_name trên lower(name). cities: UNIQUE (name).
- job_shifts: khóa chính (job_id, shift), ON DELETE CASCADE, chỉ mục idx_job_shifts_shift.
- saved_jobs: khóa chính (student_id, job_id), cả hai khóa ngoại đều ON DELETE CASCADE.
- companies: UNIQUE (tax_code), chỉ mục idx_companies_verification, idx_companies_city. Bản sao đã bỏ hai ràng buộc kiểm tra chéo cột (chk_company_verified, chk_company_rejected), bản gốc ở identity-service vẫn giữ.

<!-- NGUON: backend/init-scripts/microservice/schema.sql, 08_job_location.sql, 14_cities.sql, 01_schema.sql; backend/init-scripts/microservice/schema.sql, 03_hinh_thuc_lam_viec.sql, 05_thanh_toan.sql, 08_yeu_cau_cv.sql, 13_luot_xem.sql, 14_sua_tin.sql; entity trong backend/recruitment-service/.../job, user -->

#### Ứng tuyển và hồ sơ sinh viên

![Sơ đồ cơ sở dữ liệu schema recruitment về ứng tuyển và hồ sơ sinh viên](hinh/erd-recruitment-ungtuyen)

Ghi chú: bảng applications chỉ vẽ một số cột chính, danh sách đầy đủ ở phần đặc tả thực thể Application.

| Bảng | Mô tả |
|---|---|
| applications | Đơn ứng tuyển của sinh viên vào một tin, kèm trạng thái, bản chụp CV, lần xem và lần mời phỏng vấn |
| student_profiles | Bản sao hồ sơ sinh viên |
| skills | Danh mục kỹ năng dùng chung |
| student_skills | Kỹ năng của sinh viên, quan hệ nhiều - nhiều |
| jobs | Tin tuyển dụng (xem sơ đồ trước) |

Bảng: Các bảng của sơ đồ ứng tuyển và hồ sơ sinh viên

Ràng buộc và chỉ mục quan trọng:

- applications: khóa ngoại job_id tới jobs(id) và student_id tới student_profiles(user_id), cả hai ON DELETE CASCADE. Chỉ mục duy nhất từng phần uq_applications_active (job_id, student_id) khi status khác cancelled, nên sinh viên không ứng tuyển một tin hai lần nhưng nộp lại được sau khi rút hồ sơ.
- applications: CHECK stage chỉ nhận reviewed hoặc interviewed (chk_applications_stage). Chỉ mục idx_applications_student (student_id, created_at DESC), idx_applications_job (job_id, status), idx_applications_viewed (student_id, viewed_at DESC) khi viewed_at khác trống. Kiểu ENUM application_status (pending, accepted, rejected, cancelled).
- applications: các cột cv_file_key, cv_file_name là bản chụp CV lúc nộp, cancelled_at và cancel_reason ghi lần rút hồ sơ (mỗi tin rút một lần). Cột employer_done_at còn lại từ trước khi tách review-service và không còn được sử dụng.
- student_profiles: CHECK study_year từ 1 đến 7 (chk_student_year), khóa ngoại city tới cities(name) ON UPDATE CASCADE, cột searchable do identity-service tính sẵn qua sự kiện.
- student_skills: khóa chính (student_id, skill_id), cả hai khóa ngoại ON DELETE CASCADE, chỉ mục idx_student_skills_skill. skills: chỉ mục duy nhất uq_skills_name trên lower(name).

<!-- NGUON: backend/init-scripts/microservice/schema.sql, 01_schema.sql, 09_cv_files.sql; backend/init-scripts/microservice/25_phong_van.sql, 32_rut_ho_so.sql, 30_tim_ung_vien.sql; entity Application, StudentProfile, Skill trong backend/recruitment-service -->

#### Gợi ý việc làm và tìm ứng viên

![Sơ đồ cơ sở dữ liệu schema recruitment về gợi ý việc làm và tìm ứng viên](hinh/erd-recruitment-goiy-timungvien)

Ghi chú: các bảng student_profiles, jobs, companies chỉ vẽ một số cột chính. Cột payment_id của candidate_passes là mã giao dịch ở payment-service, không có khóa ngoại.

| Bảng | Mô tả |
|---|---|
| job_preferences | Ca làm sinh viên muốn làm (tùy chỉnh gợi ý) |
| job_interactions | Hành vi của sinh viên với tin: xem, không quan tâm, được gợi ý, bấm từ gợi ý |
| job_embeddings | Vector Gemini của tin tuyển dụng |
| student_embeddings | Vector Gemini của hồ sơ sinh viên (ngành học và kỹ năng) |
| candidate_views | Hồ sơ ứng viên mà nhà tuyển dụng đã mở |
| candidate_invites | Lời mời ứng tuyển của nhà tuyển dụng gửi sinh viên |
| candidate_passes | Gói mở khóa xem hồ sơ 24 giờ đã mua |

Bảng: Các bảng của sơ đồ gợi ý việc làm và tìm ứng viên

Ràng buộc và chỉ mục quan trọng:

- job_preferences: khóa chính student_id (quan hệ 1 - 1 với student_profiles), ON DELETE CASCADE.
- job_interactions: khóa chính (student_id, job_id, kind), CHECK kind thuộc view, dismiss, rec_shown, rec_click, hai khóa ngoại ON DELETE CASCADE, chỉ mục idx_job_interactions_kind (kind, first_at).
- job_embeddings: khóa chính job_id, text_hash char(64) là SHA-256 nội dung đã gửi nên nội dung đổi thì tính lại. student_embeddings: khóa chính student_id, cùng cấu trúc. Vector kiểu real[] đã chuẩn hóa độ dài 1.
- candidate_views: khóa chính (company_id, student_id), chỉ mục idx_candidate_views_student (student_id, viewed_at DESC). Giới hạn 10 hồ sơ mới mỗi ngày đếm bằng Redis, không lưu ở bảng.
- candidate_invites: UNIQUE (job_id, student_id), mỗi sinh viên được mời vào một tin một lần, ba khóa ngoại ON DELETE CASCADE, chỉ mục idx_candidate_invites_student (student_id, created_at DESC).
- candidate_passes: UNIQUE (payment_id) để nhận trùng sự kiện thanh toán không tạo hai gói, chỉ mục idx_candidate_passes_company (company_id, expires_at DESC), expires_at bằng starts_at cộng 24 giờ.

<!-- NGUON: backend/init-scripts/microservice/27_goi_y_viec_lam.sql, 28_goi_y_ai.sql, 30_tim_ung_vien.sql, 31_mo_khoa_xem_ho_so.sql, 36_phi_theo_ngay_anh_nganh_hoc.sql, 37_loai_tai_khoan.sql, 38_uoc_tinh_thu_nhap.sql; backend/recruitment-service/.../student/JobPreferences.java, JobInteractions.java, JobEmbeddings.java, candidate/CandidateService.java, CandidatePasses.java -->
