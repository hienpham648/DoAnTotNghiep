package vn.viecsv.recruitment.payment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.JobTier;

/**
 * Một giao dịch thanh toán phí đăng tin. Mỗi giao dịch gắn với đúng một tin tuyển dụng.
 */
@Entity
@Table(name = "payments")
public class Payment {

    /** pending: chờ chuyển khoản; paid: đã nhận tiền; cancelled: người dùng hủy; expired: quá hạn chưa trả. */
    public enum PaymentStatus { pending, paid, cancelled, expired }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_id")
    private Job job;

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private JobTier tier;

    @Column(nullable = false)
    private int amount;

    /** Mã đơn gửi cho cổng thanh toán */
    @Column(name = "order_code", nullable = false)
    private long orderCode;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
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

    public Payment(Job job, int amount, long orderCode, String description, Instant expiresAt, Instant createdAt) {
        this.job = job;
        this.companyId = job.getCompany().getUserId();
        this.tier = job.getTier();
        this.amount = amount;
        this.orderCode = orderCode;
        this.description = description;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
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
    public Job getJob() { return job; }
    public Long getCompanyId() { return companyId; }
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
