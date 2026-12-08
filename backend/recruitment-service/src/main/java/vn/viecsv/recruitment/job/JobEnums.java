package vn.viecsv.recruitment.job;

/**
 * Các kiểu liệt kê của phần tuyển dụng, khớp với ENUM trong backend/init-scripts/microservice/database/recruitment.sql.
 * Tên hằng viết thường để trùng đúng giá trị lưu trong database.
 */
public final class JobEnums {

    private JobEnums() {
    }

    public enum SalaryUnit { hour, shift, month }

    /** Hình thức làm việc. part_time: bán thời gian (làm lâu dài theo ca); seasonal: thời vụ (làm ngắn hạn theo đợt) */
    public enum EmploymentType { part_time, seasonal }

    public enum JobShift { morning, afternoon, evening, night }

    /**
     * pending: chờ quản trị viên duyệt; awaiting_payment: đã duyệt nội dung, chờ nhà tuyển dụng thanh toán;
     * approved: đang hiển thị; rejected: bị từ chối; closed: đã đóng.
     */
    public enum JobStatus { pending, approved, rejected, closed, awaiting_payment }

    /**
     * Loại tin, kèm đơn giá mỗi ngày hiển thị (đồng, xem JobFees). Thứ tự khai báo trùng thứ tự của ENUM job_tier
     * trong database: tin đứng sau được xếp trước trong kết quả tìm kiếm.
     */
    public enum JobTier {
        standard(1_000), featured(1_500), urgent(2_000);

        private final int perDay;

        JobTier(int perDay) {
            this.perDay = perDay;
        }

        /** Đơn giá mỗi ngày tin hiển thị (đồng). */
        public int perDay() {
            return perDay;
        }
    }

    public enum ApplicationStatus { pending, accepted, rejected, cancelled }
}
