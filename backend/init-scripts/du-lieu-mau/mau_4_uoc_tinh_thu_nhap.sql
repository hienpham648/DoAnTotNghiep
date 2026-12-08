-- Số giờ mỗi ca và số buổi mỗi tuần cho tin mẫu (của nhà tuyển dụng mẫu 1101-1110), để trang việc làm có dòng
-- "ước tính thu nhập mỗi tuần" khi demo. Giờ mỗi ca 3, 4, 5 hoặc 6 giờ, số buổi 2-4, 3-5 hoặc 4-6 tùy tin.
\connect viecsv_recruitment
UPDATE recruitment.jobs
SET hours_per_shift = CASE WHEN salary_unit = 'hour' THEN 3 + (id % 4) ELSE NULL END,
    days_min = 2 + (id % 3),
    days_max = 4 + (id % 3)
WHERE company_id BETWEEN 1101 AND 1110 AND days_min IS NULL;
