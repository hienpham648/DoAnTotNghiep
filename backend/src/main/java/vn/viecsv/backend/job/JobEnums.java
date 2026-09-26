package vn.viecsv.backend.job;

/**
 * Các kiểu liệt kê của phần tuyển dụng, khớp với ENUM trong database/05_jobs.sql.
 * Tên hằng viết thường để trùng đúng giá trị lưu trong database.
 */
public final class JobEnums {

    private JobEnums() {
    }

    public enum SalaryUnit { hour, shift, month }

    public enum JobShift { morning, afternoon, evening, night }

    public enum JobStatus { pending, approved, rejected, closed }

    public enum ApplicationStatus { pending, accepted, rejected, cancelled }
}
