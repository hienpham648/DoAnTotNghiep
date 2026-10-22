package vn.viecsv.moderation.report;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.MessageResponse;
import vn.viecsv.moderation.recruitment.RecruitmentClient.JobRef;
import vn.viecsv.moderation.report.JobReport.ReportStatus;
import vn.viecsv.moderation.report.ReportService.NoteRequest;
import vn.viecsv.moderation.report.ReportService.RemoveRequest;
import vn.viecsv.moderation.report.ReportService.ReportRequest;
import vn.viecsv.moderation.report.ReportService.ReportState;
import vn.viecsv.moderation.report.ReportService.ReportView;

/**
 * Báo xấu tin tuyển dụng. Phân quyền theo đường dẫn (xem SecurityConfig):
 * /api/student/**: sinh viên gửi báo xấu; /api/admin/**: quản trị viên xử lý.
 */
@RestController
public class ReportController {

    private final ReportService service;

    public ReportController(ReportService service) {
        this.service = service;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    // ---------------------------------------------------------------- sinh viên

    @PostMapping("/api/student/jobs/{jobId}/report")
    @ResponseStatus(HttpStatus.CREATED)
    public ReportState report(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId,
                              @Valid @RequestBody ReportRequest req) {
        return service.report(me(jwt), jobId, req.reason());
    }

    @GetMapping("/api/student/jobs/{jobId}/report")
    public ReportState state(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        return service.state(me(jwt), jobId);
    }

    // ---------------------------------------------------------------- quản trị viên

    @GetMapping("/api/admin/reports")
    public List<ReportView> list(@RequestParam(defaultValue = "pending") ReportStatus status) {
        return service.list(status);
    }

    @PostMapping("/api/admin/reports/{id}/remove-job")
    public MessageResponse removeJob(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                     @Valid @RequestBody(required = false) NoteRequest req) {
        service.removeJob(me(jwt), id, req == null ? null : req.note());
        return new MessageResponse("Đã gỡ tin tuyển dụng.");
    }

    /** Quản trị viên gỡ thẳng một tin đang hiển thị, không cần báo xấu. */
    @PostMapping("/api/admin/jobs/{jobId}/remove")
    public JobRef removeDirectly(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId,
                                     @Valid @RequestBody RemoveRequest req) {
        return service.removeJobDirectly(me(jwt), jobId, req.reason());
    }

    @PostMapping("/api/admin/reports/{id}/dismiss")
    public MessageResponse dismiss(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                   @Valid @RequestBody(required = false) NoteRequest req) {
        service.dismiss(me(jwt), id, req == null ? null : req.note());
        return new MessageResponse("Đã bỏ qua báo xấu.");
    }
}
