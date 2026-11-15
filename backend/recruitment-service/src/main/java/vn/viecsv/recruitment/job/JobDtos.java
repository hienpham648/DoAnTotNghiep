package vn.viecsv.recruitment.job;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.VerificationStatus;

/**
 * Dữ liệu tin tuyển dụng trả về cho web / app, và hàm chuyển từ entity sang.
 * Các hàm from(...) phải gọi trong transaction vì đọc quan hệ lazy (công ty, ngành, ca làm).
 */
public final class JobDtos {

    private JobDtos() {
    }

    /** openJobs: số tin đang hiển thị và còn hạn nộp của ngành đó, để trang chủ đưa ngành nhiều việc lên trước. */
    public record CategoryInfo(Integer id, String name, long openJobs) {
    }

    /** Thông tin công ty hiển thị công khai (không có mã số thuế). */
    public record CompanyInfo(Long id, String name, String industry, String size, String address, String city,
                              String description, String contactName, String contactEmail, String phone,
                              String website, boolean verified, String verificationStatus, String rejectReason) {
        public static CompanyInfo from(Company c) {
            return new CompanyInfo(c.getUserId(), c.getCompanyName(), c.getIndustry(), c.getCompanySize(),
                    c.getAddress(), c.getCity(), c.getDescription(), c.getContactName(), c.getContactEmail(),
                    c.getPhone(), c.getWebsite(),
                    c.getVerificationStatus() == VerificationStatus.verified,
                    c.getVerificationStatus().name(), c.getRejectReason());
        }
    }

    /** Tin tuyển dụng dạng ngắn, dùng cho thẻ việc làm trong danh sách. */
    /**
     * @param distanceKm khoảng cách tới vị trí người tìm (chỉ có khi tìm việc gần)
     * @param tier       loại tin: standard, featured, urgent
     * @param price      phí đăng tin nếu thanh toán hôm nay: đơn giá mỗi ngày của loại tin × số ngày hiển thị + phí ảnh (đồng)
     * @param freePost   tin dùng lượt miễn phí của tài khoản
     * @param cvRequired tin yêu cầu ứng viên có file CV; false là việc không cần CV
     */
    public record JobSummary(Long id, String title, Long companyId, String companyName, boolean companyVerified,
                             Integer categoryId, String category, String city, String address,
                             Double latitude, Double longitude, Double distanceKm,
                             int salaryMin, int salaryMax, String salaryUnit, String employmentType,
                             List<String> shifts, int slots,
                             LocalDate deadline, Instant postedAt, String status, String rejectReason,
                             String tier, int price, boolean freePost, boolean cvRequired,
                             Double hoursPerShift, Integer daysMin, Integer daysMax,
                             Integer weeklyMin, Integer weeklyMax) {
        public static JobSummary from(Job j) {
            return from(j, null);
        }

        public static JobSummary from(Job j, Double distanceKm) {
            Company c = j.getCompany();
            int[] week = j.weeklyIncome();
            return new JobSummary(j.getId(), j.getTitle(), c.getUserId(), c.getCompanyName(),
                    c.getVerificationStatus() == VerificationStatus.verified,
                    j.getCategory().getId(), j.getCategory().getName(), j.getCity(), j.getAddress(),
                    j.getLatitude(), j.getLongitude(), distanceKm,
                    j.getSalaryMin(), j.getSalaryMax(), j.getSalaryUnit().name(), j.getEmploymentType().name(),
                    j.getShifts().stream().sorted().map(Enum::name).toList(), j.getSlots(),
                    j.getDeadline(), j.getCreatedAt(), j.getStatus().name(), j.getRejectReason(),
                    j.getTier().name(), JobFees.fee(j), j.isFreePost(), j.isCvRequired(),
                    j.getHoursPerShift(), j.getDaysMin(), j.getDaysMax(),
                    week == null ? null : week[0], week == null ? null : week[1]);
        }
    }

    /** Tin tuyển dụng đầy đủ, dùng cho trang chi tiết. */
    /** filled: đã nhận đủ số lượng cần tuyển (không nhận thêm đơn). */
    public record JobDetail(JobSummary job, String description, List<String> requirements, List<String> benefits,
                            CompanyInfo company, boolean filled, int imageCount, List<String> targetMajors) {
        public static JobDetail from(Job j, boolean filled) {
            return new JobDetail(JobSummary.from(j), j.getDescription(), lines(j.getRequirements()),
                    lines(j.getBenefits()), CompanyInfo.from(j.getCompany()), filled, j.imageCount(), j.targetMajorList());
        }
    }

    /**
     * Một trang kết quả tìm việc.
     *
     * @param total      tổng số tin khớp điều kiện tìm (trên mọi trang)
     * @param page       số thứ tự trang, bắt đầu từ 1
     * @param size       số tin mỗi trang
     */
    public record JobPage(List<JobSummary> items, long total, int page, int size, int totalPages) {
    }

    /** Trang công ty: thông tin công ty và các tin đang tuyển. */
    public record CompanyPage(CompanyInfo company, List<JobSummary> openJobs) {
    }

    /** Tách văn bản nhiều dòng thành danh sách, bỏ dòng trống. */
    public static List<String> lines(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return Arrays.stream(text.split("\\R")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
