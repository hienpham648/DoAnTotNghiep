package vn.viecsv.payment.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Một giao dịch thanh toán: phí đăng tin (gắn với đúng một tin tuyển dụng) hoặc mở khóa xem hồ sơ ứng viên 24 giờ
 * (không gắn với tin nào: jobId, tier để trống, jobTitle ghi tên gói).
 * Tin tuyển dụng thuộc recruitment-service: ở đây chỉ giữ mã tin, cùng tên tin và tên công ty lúc tạo giao dịch
 * (để lịch sử giao dịch hiện được mà không phải hỏi dịch vụ khác).
 */
@Entity
@Table(name = "payments")
public class Payment {

    /** pending: chờ chuyển khoản; paid: đã nhận tiền; cancelled: người dùng hủy; expired: quá hạn chưa trả. */
    public enum PaymentStatus { pending, paid, cancelled, expired }

    /** Loại tin, quyết định số tiền: thường, nổi bật, tuyển gấp (giá do recruitment-service báo khi tạo giao dịch). */
    public enum JobTier { standard, featured, urgent }

    /** job_fee: phí đăng tin; candidate_pass: mở khóa xem hồ sơ ứng viên không giới hạn trong 24 giờ. */
    public enum Kind { job_fee, candidate_pass }

    /** Tên gói mở khóa, ghi vào cột job_title để lịch sử giao dịch hiện được như phí đăng tin */
    public static final String PASS_TITLE = "Mở khóa xem hồ sơ ứng viên 24 giờ";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Kind kind = Kind.job_fee;

    @Column(name = "job_id")
    private Long jobId;

    /** Tên tin lúc tạo giao dịch */
    @Column(name = "job_title", nullable = false)
    private String jobTitle;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    /** Tên công ty lúc tạo giao dịch */
    @Column(name = "company_name", nullable = false)
    private String companyName;

    @Enumerated(EnumType.STRING)
    private JobTier tier;

    @Column(nullable = false)
    private int amount;

    /** Mã đơn gửi cho cổng thanh toán */
    @Column(name = "order_code", nullable = false)
    private long orderCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status = PaymentStatus.pending;

    /** Nội dung chuyển khoản */
    @Column(nullable = false)
    private String description;

    @Column(name = "payment_link_id")
    private String paymentLinkId;

    @Column(name = "checkout_url")
    private String checkoutUrl;

    /** Chuỗi mã VietQR để web vẽ thành hình QR */
    @Column(name = "qr_code")
    private String qrCode;

    @Column(name = "account_name")
    private String accountName;

    @Column(name = "account_number")
    private String accountNumber;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "paid_at")
    private Instant paidAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Payment() {
    }

    public Payment(Long jobId, String jobTitle, Long companyId, String companyName, JobTier tier, int amount,
                   long orderCode, String description, Instant expiresAt, Instant createdAt) {
        this.jobId = jobId;
        this.jobTitle = jobTitle;
        this.companyId = companyId;
        this.companyName = companyName;
        this.tier = tier;
        this.amount = amount;
        this.orderCode = orderCode;
        this.description = description;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
    }

    /** Giao dịch mở khóa xem hồ sơ ứng viên 24 giờ. */
    public static Payment candidatePass(Long companyId, String companyName, int amount, long orderCode,
                                        String description, Instant expiresAt, Instant createdAt) {
        Payment p = new Payment(null, PASS_TITLE, companyId, companyName, null, amount, orderCode, description,
                expiresAt, createdAt);
        p.kind = Kind.candidate_pass;
        return p;
    }

    /** Ghi lại thông tin cổng thanh toán trả về sau khi tạo đơn. */
    public void attachLink(PaymentGateway.Link link) {
        this.paymentLinkId = link.paymentLinkId();
        this.checkoutUrl = link.checkoutUrl();
        this.qrCode = link.qrCode();
        this.accountName = link.accountName();
        this.accountNumber = link.accountNumber();
    }

    public void markPaid(Instant now) {
        this.status = PaymentStatus.paid;
        this.paidAt = now;
    }

    public void close(PaymentStatus result) {
        this.status = result;
    }

    public boolean isPending() { return status == PaymentStatus.pending; }

    public Long getId() { return id; }
    public Kind getKind() { return kind; }
    public boolean isCandidatePass() { return kind == Kind.candidate_pass; }
    public Long getJobId() { return jobId; }
    public String getJobTitle() { return jobTitle; }
    public Long getCompanyId() { return companyId; }
    public String getCompanyName() { return companyName; }
    public JobTier getTier() { return tier; }
    public int getAmount() { return amount; }
    public long getOrderCode() { return orderCode; }
    public PaymentStatus getStatus() { return status; }
    public String getDescription() { return description; }
    public String getCheckoutUrl() { return checkoutUrl; }
    public String getQrCode() { return qrCode; }
    public String getAccountName() { return accountName; }
    public String getAccountNumber() { return accountNumber; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getPaidAt() { return paidAt; }
    public Instant getCreatedAt() { return createdAt; }
}
