package vn.viecsv.identity.dossier;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DossierShareRepository extends JpaRepository<DossierShare, Long> {

    Optional<DossierShare> findByStudentIdAndCompanyId(Long studentId, Long companyId);

    /** Xóa tài khoản (sinh viên hoặc nhà tuyển dụng): bỏ mọi quyền xem liên quan. */
    @Modifying
    @Query("delete from DossierShare s where s.studentId = :userId or s.companyId = :userId")
    void deleteByUser(@Param("userId") Long userId);
}
