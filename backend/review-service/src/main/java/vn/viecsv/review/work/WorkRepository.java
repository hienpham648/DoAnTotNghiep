package vn.viecsv.review.work;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WorkRepository extends JpaRepository<Work, Long> {

    Optional<Work> findByKindAndSourceId(String kind, Long sourceId);

    List<Work> findByCompany_UserIdOrderBySinceDesc(Long companyId);

    List<Work> findByStudent_UserIdOrderBySinceDesc(Long studentId);

    /** Lần làm việc đã có người bấm "Đã làm xong" mà chưa báo hoàn thành (ứng viên cho bộ quét hạn tự xác nhận). */
    @Query("select w from Work w where w.doneAnnouncedAt is null and (w.employerDoneAt is not null or w.studentDoneAt is not null)")
    List<Work> findUnannounced();
}
