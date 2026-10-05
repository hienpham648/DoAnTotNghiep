package vn.viecsv.recruitment.student;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.student.StudentDtos.ApplyRequest;
import vn.viecsv.recruitment.student.StudentDtos.MyApplication;

/**
 * API tuyển dụng của sinh viên (chỉ tài khoản vai trò student gọi được, xem SecurityConfig).
 * Hồ sơ và CV (/api/student/profile, /api/student/cv) nằm ở identity-service.
 */
@RestController
@RequestMapping("/api/student")
public class StudentController {

    private final StudentService service;
    private final RecommendationService recommendationService;

    public StudentController(StudentService service, RecommendationService recommendationService) {
        this.service = service;
        this.recommendationService = recommendationService;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    /** Việc làm gợi ý theo lịch rảnh, thành phố, ngành học / kỹ năng. */
    @GetMapping("/recommendations")
    public RecommendationService.Result recommendations(@AuthenticationPrincipal Jwt jwt) {
        return recommendationService.recommend(me(jwt));
    }

    // ---------------------------------------------------------------- ứng tuyển

    @GetMapping("/applications")
    public List<MyApplication> applications(@AuthenticationPrincipal Jwt jwt) {
        return service.myApplications(me(jwt));
    }

    @PostMapping("/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public MyApplication apply(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ApplyRequest req) {
        return service.apply(me(jwt), req);
    }

    @PostMapping("/applications/{id}/cancel")
    public MyApplication cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.cancel(me(jwt), id);
    }

    @GetMapping("/saved-jobs")
    public List<JobSummary> savedJobs(@AuthenticationPrincipal Jwt jwt) {
        return service.savedJobs(me(jwt));
    }

    @PutMapping("/saved-jobs/{jobId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        service.save(me(jwt), jobId);
    }

    @DeleteMapping("/saved-jobs/{jobId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        service.unsave(me(jwt), jobId);
    }
}
