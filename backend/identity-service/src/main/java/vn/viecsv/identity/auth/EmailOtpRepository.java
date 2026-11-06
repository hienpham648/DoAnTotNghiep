package vn.viecsv.identity.auth;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    /** Mã gần nhất (kể cả đã dùng), để tính thời gian chờ gửi lại. */
    Optional<EmailOtp> findFirstByUserIdAndPurposeOrderByCreatedAtDesc(Long userId, OtpPurpose purpose);

    /**
     * Mã chưa dùng mới nhất, khóa dòng (SELECT ... FOR UPDATE) để hai yêu cầu nhập mã cùng lúc
     * không đếm sai số lần nhập hoặc dùng một mã hai lần.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<EmailOtp> findFirstByUserIdAndPurposeAndUsedAtIsNullOrderByCreatedAtDesc(Long userId, OtpPurpose purpose);

    /** Xóa các mã chưa dùng khi cấp mã mới, để chỉ mã mới nhất còn hiệu lực. */
    @Modifying
    @Query("delete from EmailOtp o where o.userId = :userId and o.purpose = :purpose and o.usedAt is null")
    void deleteUnused(@Param("userId") Long userId, @Param("purpose") OtpPurpose purpose);
}
