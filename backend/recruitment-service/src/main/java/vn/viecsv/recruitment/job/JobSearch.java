package vn.viecsv.recruitment.job;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import org.springframework.data.jpa.domain.Specification;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.EmploymentType;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.JobTier;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;

/**
 * Điều kiện tìm kiếm tin tuyển dụng (UC02), ghép lại bằng Specification của Spring Data JPA.
 * Tham số nào trống thì bỏ qua điều kiện đó.
 */
public final class JobSearch {

    private JobSearch() {
    }

    /**
     * Đang tuyển: đã duyệt, còn hạn nộp và chưa nhận đủ người
     * (số đơn đã nhận nhỏ hơn số lượng cần tuyển). Tin đủ người không hiện ở trang chủ, tìm kiếm, gợi ý.
     */
    public static Specification<Job> open(LocalDate today) {
        return (root, query, cb) -> {
            Subquery<Long> accepted = query.subquery(Long.class);
            Root<Application> a = accepted.from(Application.class);
            accepted.select(cb.count(a)).where(
                    cb.equal(a.get("job"), root),
                    cb.equal(a.get("status"), ApplicationStatus.accepted));
            return cb.and(
                    cb.equal(root.get("status"), JobStatus.approved),
                    cb.greaterThanOrEqualTo(root.get("deadline"), today),
                    cb.lt(accepted, root.<Number>get("slots")));
        };
    }

    public static Specification<Job> company(Long companyId) {
        return (root, query, cb) -> cb.equal(root.get("company").get("userId"), companyId);
    }

    /** Từ khóa khớp tên tin, ngành nghề hoặc tên công ty (không phân biệt hoa thường). */
    public static Specification<Job> keyword(String q) {
        if (q == null || q.isBlank()) {
            return null;
        }
        String pattern = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(root.get("category").get("name")), pattern),
                cb.like(cb.lower(root.get("targetMajors")), pattern),
                cb.like(cb.lower(root.get("company").get("companyName")), pattern));
    }

    public static Specification<Job> city(String city) {
        return city == null || city.isBlank() ? null : (root, query, cb) -> cb.equal(root.get("city"), city);
    }

    /** Hình thức làm việc: bán thời gian hoặc thời vụ. */
    public static Specification<Job> employmentType(EmploymentType type) {
        return type == null ? null : (root, query, cb) -> cb.equal(root.get("employmentType"), type);
    }

    /** true: chỉ tin yêu cầu CV; false: chỉ việc không cần CV. */
    public static Specification<Job> cvRequired(Boolean required) {
        return required == null ? null : (root, query, cb) -> cb.equal(root.get("cvRequired"), required);
    }

    /** Loại tin: thường, nổi bật, tuyển gấp. */
    public static Specification<Job> tier(JobTier tier) {
        return tier == null ? null : (root, query, cb) -> cb.equal(root.get("tier"), tier);
    }

    public static Specification<Job> category(String category) {
        return category == null || category.isBlank()
                ? null
                : (root, query, cb) -> cb.equal(root.get("category").get("name"), category);
    }

    /** Đơn vị trả lương: theo giờ, theo ca hoặc theo tháng. */
    public static Specification<Job> salaryUnit(SalaryUnit unit) {
        return unit == null ? null : (root, query, cb) -> cb.equal(root.get("salaryUnit"), unit);
    }

    /** Lương theo giờ tối thiểu: chỉ so với tin trả lương theo giờ. */
    public static Specification<Job> minHourly(Integer min) {
        return min == null || min <= 0 ? null : (root, query, cb) -> cb.and(
                cb.equal(root.get("salaryUnit"), SalaryUnit.hour),
                cb.greaterThanOrEqualTo(root.get("salaryMax"), min));
    }

    /**
     * Có tọa độ và nằm trong khung vuông quanh điểm (lat, lng) cạnh 2 × radiusKm.
     * Lọc thô bằng chỉ mục (latitude, longitude); khoảng cách chính xác tính sau bằng GeoUtils.
     */
    public static Specification<Job> nearBox(Double lat, Double lng, double radiusKm) {
        if (lat == null || lng == null) {
            return null;
        }
        double dLat = GeoUtils.latDelta(radiusKm);
        double dLng = GeoUtils.lngDelta(radiusKm, lat);
        return (root, query, cb) -> cb.and(
                cb.between(root.get("latitude"), lat - dLat, lat + dLat),
                cb.between(root.get("longitude"), lng - dLng, lng + dLng));
    }

    /** Có ít nhất một trong các ca đã chọn. */
    public static Specification<Job> anyShift(List<JobShift> shifts) {
        if (shifts == null || shifts.isEmpty()) {
            return null;
        }
        return (root, query, cb) -> {
            query.distinct(true);
            Join<Job, JobShift> s = root.join("shifts");
            return s.in(shifts);
        };
    }
}
