package vn.viecsv.payment.payment;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.viecsv.payment.payment.Payment.PaymentStatus;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    /** Khóa dòng giao dịch khi xác nhận, để web và cổng thanh toán báo cùng lúc không ghi nhận hai lần. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.orderCode = :orderCode")
    Optional<Payment> findByOrderCodeForUpdate(@Param("orderCode") long orderCode);

    List<Payment> findByJobIdAndStatus(Long jobId, PaymentStatus status);

    List<Payment> findByCompanyIdOrderByCreatedAtDesc(Long companyId);

    List<Payment> findByCompanyIdAndKindAndStatus(Long companyId, Payment.Kind kind, PaymentStatus status);

    List<Payment> findTop300ByOrderByCreatedAtDesc();

    List<Payment> findTop300ByStatusOrderByCreatedAtDesc(PaymentStatus status);

    long countByStatus(PaymentStatus status);

    /** Tổng tiền của các giao dịch ở một trạng thái, cho thống kê doanh thu của quản trị viên. */
    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.status = :status")
    long sumAmountByStatus(@Param("status") PaymentStatus status);

    long countByKindAndStatus(Payment.Kind kind, PaymentStatus status);

    /** Tổng tiền của một loại giao dịch (phí đăng tin hoặc mở khóa xem hồ sơ) ở một trạng thái. */
    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.kind = :kind and p.status = :status")
    long sumAmountByKindAndStatus(@Param("kind") Payment.Kind kind, @Param("status") PaymentStatus status);
}
