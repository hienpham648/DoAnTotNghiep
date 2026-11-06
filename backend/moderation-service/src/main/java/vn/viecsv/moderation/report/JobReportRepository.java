package vn.viecsv.moderation.report;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.viecsv.moderation.report.JobReport.ReportStatus;

public interface JobReportRepository extends JpaRepository<JobReport, Long> {

    boolean existsByJobIdAndReporter_UserId(Long jobId, Long reporterId);

    List<JobReport> findByStatusOrderByCreatedAtDesc(ReportStatus status);

    List<JobReport> findByJobIdAndStatus(Long jobId, ReportStatus status);

    /** Số báo xấu (mọi trạng thái) theo từng tin, để quản trị viên biết tin nào bị nhiều người báo. */
    @Query("select r.jobId, count(r) from JobReport r group by r.jobId")
    List<Object[]> countByJob();
}
