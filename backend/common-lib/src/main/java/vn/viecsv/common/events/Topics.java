package vn.viecsv.common.events;

/**
 * Tên các topic Kafka. Mỗi topic có một dịch vụ phát (Producer) và một hoặc nhiều dịch vụ nhận (Consumer).
 */
public final class Topics {

    private Topics() {
    }

    /** Hàng đợi lỗi của một topic: nơi cất sự kiện bên nhận xử lý mãi không được (xem KafkaErrorConfig). */
    public static String deadLetter(String topic) {
        return topic + ".dlt";
    }

    /** identity phát; chat, notification nhận: tài khoản được tạo, đổi tên, khóa, mở khóa. */
    public static final String IDENTITY_USER = "identity.user";
    /** identity phát; recruitment, chat nhận: hồ sơ sinh viên thay đổi. */
    public static final String IDENTITY_STUDENT = "identity.student";
    /** identity phát; recruitment, chat nhận: hồ sơ doanh nghiệp thay đổi, được xác minh / từ chối. */
    public static final String IDENTITY_COMPANY = "identity.company";
    /** mọi dịch vụ nghiệp vụ phát; notification nhận: yêu cầu tạo thông báo cho người dùng. */
    public static final String NOTIFICATION_REQUESTED = "notification.requested";
    /** recruitment phát; identity, chat nhận: danh mục thành phố được thêm, đổi tên, xóa. */
    public static final String RECRUITMENT_CITY = "recruitment.city";
    /** identity phát, notification nhận: yêu cầu gửi email (mã OTP). */
    public static final String EMAIL_REQUESTED = "email.requested";
    /** payment phát, recruitment nhận: phí đăng tin đã được thanh toán, tin được hiển thị. */
    public static final String PAYMENT_PAID = "payment.paid";
    /** recruitment phát, review nhận: nhà tuyển dụng nhận một hồ sơ, bắt đầu một lần làm việc. */
    public static final String RECRUITMENT_WORK = "recruitment.work";
    /** review phát, recruitment nhận: một lần làm việc đã hoàn thành (hai bên xác nhận làm xong, hoặc bên kia quá hạn tự xác nhận). */
    public static final String REVIEW_WORK_DONE = "review.work_done";
}
