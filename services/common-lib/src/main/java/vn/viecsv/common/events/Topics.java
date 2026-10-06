package vn.viecsv.common.events;

/**
 * Tên các topic Kafka. Mỗi topic có một dịch vụ phát (Producer) và một hoặc nhiều dịch vụ nhận (Consumer).
 */
public final class Topics {

    private Topics() {
    }

    /** identity phát, communication nhận: tài khoản được tạo, đổi tên, khóa, mở khóa. */
    public static final String IDENTITY_USER = "identity.user";
    /** identity phát; recruitment, communication nhận: hồ sơ sinh viên thay đổi. */
    public static final String IDENTITY_STUDENT = "identity.student";
    /** identity phát; recruitment, communication nhận: hồ sơ doanh nghiệp thay đổi, được xác minh / từ chối. */
    public static final String IDENTITY_COMPANY = "identity.company";
    /** identity, recruitment phát; communication nhận: yêu cầu tạo thông báo cho người dùng. */
    public static final String NOTIFICATION_REQUESTED = "notification.requested";
    /** recruitment phát; identity, communication nhận: danh mục thành phố được thêm, đổi tên, xóa. */
    public static final String RECRUITMENT_CITY = "recruitment.city";
    /** identity phát, communication nhận: yêu cầu gửi email (mã OTP). */
    public static final String EMAIL_REQUESTED = "email.requested";
}
