package vn.viecsv.recruitment.job;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import vn.viecsv.recruitment.job.JobEnums.JobTier;

/**
 * Cách tính phí đăng tin (đồng). Phí phụ thuộc thời gian tin hiển thị và dung lượng ảnh đính kèm:
 *
 * <pre>phí = đơn giá mỗi ngày theo loại tin × số ngày hiển thị + phí ảnh</pre>
 *
 * - Số ngày hiển thị: từ hôm thanh toán tới hết hạn nộp hồ sơ (tính cả hai ngày), tối thiểu 1, tối đa MAX_DAYS.
 * - Ảnh: không đăng ảnh thì không tính. Mỗi ảnh tính IMAGE_PRICE_PER_MB cho mỗi MB, làm tròn lên từng ảnh
 *   (ảnh 0,3 MB tính 1 MB, ảnh 1,2 MB tính 2 MB), tối đa MAX_IMAGES ảnh.
 * - Tin thường đầu tiên của mỗi tài khoản được miễn phí nếu hiển thị tối đa FREE_POST_MAX_DAYS ngày và không đăng ảnh.
 * - Phí thấp nhất MIN_FEE (mức tối thiểu của một giao dịch chuyển khoản).
 */
public final class JobFees {

    public static final int MAX_DAYS = 90;
    public static final int FREE_POST_MAX_DAYS = 7;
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

    /** Phí ảnh: cộng từng ảnh, mỗi ảnh số MB làm tròn lên (ít nhất 1 MB) nhân IMAGE_PRICE_PER_MB. Không có ảnh thì 0. */
    public static int imageFee(List<Long> imageSizes) {
        long mb = 0;
        for (long size : imageSizes) {
            mb += Math.max(1, (size + MB - 1) / MB);
        }
        return (int) (mb * IMAGE_PRICE_PER_MB);
    }

    public static int fee(JobTier tier, int days, List<Long> imageSizes) {
        return Math.max(MIN_FEE, tier.perDay() * days + imageFee(imageSizes));
    }

    /** Phí của một tin nếu thanh toán hôm nay. */
    public static int fee(Job job) {
        return fee(job.getTier(), days(job.getDeadline()), job.imageSizes());
    }

    /** Tin đủ điều kiện dùng lượt đăng miễn phí của tài khoản (nếu tài khoản còn lượt). */
    public static boolean freeEligible(Job job) {
        return job.getTier() == JobTier.standard && days(job.getDeadline()) <= FREE_POST_MAX_DAYS
                && job.imageCount() == 0;
    }
}
