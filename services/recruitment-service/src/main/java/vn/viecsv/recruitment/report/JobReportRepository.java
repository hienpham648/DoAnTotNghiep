package vn.viecsv.recruitment.report;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.viecsv.recruitment.report.JobReport.ReportStatus;

public interface JobReportRepository extends JpaRepository<JobReport, Long> {

    boolean existsByJob_IdAndReporter_UserId(Long jobId, Long reporterId);

    List<JobReport> findByStatusOrderByCreatedAtDesc(ReportStatus status);

    List<JobReport> findByJob_IdAndStatus(Long jobId, ReportStatus status);

    /** Số báo xấu (mọi trạng thái) theo từng tin, để quản trị viên biết tin nào bị nhiều người báo. */
    @Query("select r.job.id, count(r) from JobReport r group by r.job.id")
    List<Object[]> countByJob();
}
