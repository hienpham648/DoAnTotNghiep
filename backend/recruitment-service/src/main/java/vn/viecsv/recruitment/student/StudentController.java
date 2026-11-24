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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.recruitment.student.StudentDtos.ApplyRequest;
import vn.viecsv.recruitment.student.StudentDtos.CancelRequest;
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

    // ---------------------------------------------------------------- gợi ý việc làm

    /** Việc làm phù hợp: chấm theo hồ sơ, tùy chỉnh gợi ý và hành vi (xem, lưu, ứng tuyển). */
    @GetMapping("/recommendations")
    public RecommendationService.Result recommendations(@AuthenticationPrincipal Jwt jwt,
                                                        @RequestParam(defaultValue = "30") int limit,
                                                        @RequestParam(required = false) Double lat,
                                                        @RequestParam(required = false) Double lng,
                                                        @RequestParam(defaultValue = "5") double radiusKm) {
        if (lat != null && lng != null && (Math.abs(lat) > 90 || Math.abs(lng) > 180)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vị trí không hợp lệ.");
        }
        return recommendationService.recommend(me(jwt), limit, lat, lng, radiusKm);
    }

    /** Độ phù hợp với một tin (trang chi tiết tin). */
    @GetMapping("/recommendations/jobs/{jobId}")
    public RecommendationService.Match match(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        return recommendationService.match(me(jwt), jobId);
    }

    /** "Không quan tâm": tin không còn được gợi ý, ngành của tin bị giảm điểm. DELETE để hoàn tác. */
    @PostMapping("/recommendations/{jobId}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        recommendationService.dismiss(me(jwt), jobId);
    }

    @DeleteMapping("/recommendations/{jobId}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void undoDismiss(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        recommendationService.undoDismiss(me(jwt), jobId);
    }

    /** Sinh viên bấm vào một tin từ danh sách gợi ý (để đo tỉ lệ bấm). */
    @PostMapping("/recommendations/{jobId}/click")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void click(@AuthenticationPrincipal Jwt jwt, @PathVariable Long jobId) {
        recommendationService.click(me(jwt), jobId);
    }

    @GetMapping("/job-preferences")
    public JobPreferences.Prefs preferences(@AuthenticationPrincipal Jwt jwt) {
        return recommendationService.preferences(me(jwt));
    }

    @PutMapping("/job-preferences")
    public JobPreferences.Prefs savePreferences(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody JobPreferences.Prefs prefs) {
        return recommendationService.savePreferences(me(jwt), prefs);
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
    public MyApplication cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                @Valid @RequestBody CancelRequest req) {
        return service.cancel(me(jwt), id, req.reason());
    }

    /** Nhà tuyển dụng đã xem hồ sơ của mình, mới xem trước. */
    @GetMapping("/viewers")
    public List<StudentDtos.Viewer> viewers(@AuthenticationPrincipal Jwt jwt) {
        return service.viewers(me(jwt));
    }

    /** Lời mời ứng tuyển từ nhà tuyển dụng (mục Tìm ứng viên). */
    @GetMapping("/invites")
    public List<StudentDtos.JobInvite> invites(@AuthenticationPrincipal Jwt jwt) {
        return service.invites(me(jwt));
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
