-- Báo cáo đánh giá: người bị đánh giá thấy đánh giá không đúng thì báo cho quản trị viên kèm lý do.
-- Quản trị viên chỉ xem các đánh giá bị báo cáo, rồi gỡ đánh giá hoặc giữ lại.
SET search_path = recruitment;

ALTER TABLE reviews
  -- Lý do người bị đánh giá nêu khi báo cáo; NULL là chưa ai báo cáo
  ADD COLUMN report_reason  VARCHAR(500) NULL,
  ADD COLUMN reported_at    TIMESTAMPTZ  NULL,
  -- Quản trị viên xem xét và giữ lại đánh giá (không gỡ), kèm ghi chú gửi người báo cáo
  ADD COLUMN report_kept_at TIMESTAMPTZ  NULL,
  ADD COLUMN report_note    VARCHAR(500) NULL;

CREATE INDEX idx_reviews_reported ON reviews (reported_at) WHERE reported_at IS NOT NULL;
