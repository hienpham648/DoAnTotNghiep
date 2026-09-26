package vn.viecsv.backend.student;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.student.StudentDtos.ApplyRequest;
import vn.viecsv.backend.student.StudentDtos.MyApplication;
import vn.viecsv.backend.student.StudentDtos.ProfileResponse;
import vn.viecsv.backend.student.StudentDtos.ProfileUpdateRequest;
import vn.viecsv.backend.storage.FileDownload;

/**
 * API của sinh viên (chỉ tài khoản vai trò student gọi được, xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/student")
public class StudentController {

    private final StudentService service;
    private final CvService cvService;
    private final RecommendationService recommendationService;

    public StudentController(StudentService service, CvService cvService, RecommendationService recommendationService) {
        this.service = service;
        this.cvService = cvService;
        this.recommendationService = recommendationService;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/profile")
    public ProfileResponse profile(@AuthenticationPrincipal Jwt jwt) {
        return service.profile(me(jwt));
    }

    @PutMapping("/profile")
    public ProfileResponse updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileUpdateRequest req) {
        return service.updateProfile(me(jwt), req);
    }

    /** Việc làm gợi ý theo lịch rảnh, thành phố, ngành học / kỹ năng. */
    @GetMapping("/recommendations")
    public RecommendationService.Result recommendations(@AuthenticationPrincipal Jwt jwt) {
        return recommendationService.recommend(me(jwt));
    }

    // ---------------------------------------------------------------- CV (PDF)

    @PostMapping(value = "/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProfileResponse uploadCv(@AuthenticationPrincipal Jwt jwt, @RequestParam("file") MultipartFile file) {
        cvService.upload(me(jwt), file);
        return service.profile(me(jwt)); // đọc lại hồ sơ trong transaction mới (kỹ năng, lịch rảnh tải lười)
    }

    @DeleteMapping("/cv")
    public ProfileResponse deleteCv(@AuthenticationPrincipal Jwt jwt) {
        cvService.remove(me(jwt));
        return service.profile(me(jwt));
    }

    @GetMapping("/cv")
    public ResponseEntity<Resource> viewCv(@AuthenticationPrincipal Jwt jwt) {
        ProfileResponse p = service.profile(me(jwt));
        return FileDownload.pdf(cvService.load(me(jwt)), p.cvFileName());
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
