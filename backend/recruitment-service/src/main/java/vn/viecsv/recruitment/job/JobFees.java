package vn.viecsv.recruitment.job;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import vn.viecsv.recruitment.job.JobEnums.JobTier;

/**
 * Cách tính phí đăng tin (đồng). Phí phụ thuộc thời gian tin hiển thị và dung lượng ảnh đính kèm:
 *
 * <pre>phí = đơn giá mỗi ngày theo loại tin × số ngày hiển thị + phí ảnh vượt mức miễn phí</pre>
 *
 * - Số ngày hiển thị: từ hôm thanh toán tới hết hạn nộp hồ sơ (tính cả hai ngày), tối thiểu 1, tối đa MAX_DAYS.
 * - Ảnh: miễn phí tới FREE_IMAGE_BYTES, vượt thì tính IMAGE_PRICE_PER_MB mỗi MB (làm tròn lên).
 * - Tin thường đầu tiên của mỗi tài khoản được miễn phí nếu hiển thị tối đa FREE_POST_MAX_DAYS ngày và ảnh trong mức miễn phí.
 * - Phí thấp nhất MIN_FEE (mức tối thiểu của một giao dịch chuyển khoản).
 */
public final class JobFees {

    public static final int MAX_DAYS = 90;
    public static final int FREE_POST_MAX_DAYS = 7;
    public static final long FREE_IMAGE_BYTES = 2L * 1024 * 1024;
    public static final int IMAGE_PRICE_PER_MB = 1_000;
    public static final int MAX_IMAGES = 5;
    public static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    public static final int MIN_FEE = 2_000;
    private static final long MB = 1024L * 1024;
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    private JobFees() {
    }

    public static LocalDate today() {
        return LocalDate.now(VN);
    }

    /** Số ngày tin hiển thị nếu thanh toán hôm nay: hôm nay tới hết hạn nộp, trong khoảng 1 tới MAX_DAYS. */
    public static int days(LocalDate deadline) {
        long d = ChronoUnit.DAYS.between(today(), deadline) + 1;
        return (int) Math.max(1, Math.min(MAX_DAYS, d));
    }

    /** Phí ảnh: phần dung lượng vượt mức miễn phí, mỗi MB (làm tròn lên) IMAGE_PRICE_PER_MB. */
    public static int imageFee(long imageBytes) {
        if (imageBytes <= FREE_IMAGE_BYTES) {
            return 0;
        }
        long extraMb = (imageBytes - FREE_IMAGE_BYTES + MB - 1) / MB;
        return (int) (extraMb * IMAGE_PRICE_PER_MB);
    }

    public static int fee(JobTier tier, int days, long imageBytes) {
        return Math.max(MIN_FEE, tier.perDay() * days + imageFee(imageBytes));
    }

    /** Phí của một tin nếu thanh toán hôm nay. */
    public static int fee(Job job) {
        return fee(job.getTier(), days(job.getDeadline()), job.imageBytes());
    }

    /** Tin đủ điều kiện dùng lượt đăng miễn phí của tài khoản (nếu tài khoản còn lượt). */
    public static boolean freeEligible(Job job) {
        return job.getTier() == JobTier.standard && days(job.getDeadline()) <= FREE_POST_MAX_DAYS
                && job.imageBytes() <= FREE_IMAGE_BYTES;
    }
}
