package vn.viecsv.backend.employer;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.backend.employer.EmployerDtos.Applicant;
import vn.viecsv.backend.employer.EmployerDtos.CompanyProfile;
import vn.viecsv.backend.employer.EmployerDtos.CompanyProfileUpdate;
import vn.viecsv.backend.employer.EmployerDtos.Dashboard;
import vn.viecsv.backend.employer.EmployerDtos.JobApplicants;
import vn.viecsv.backend.employer.EmployerDtos.JobCreateRequest;
import vn.viecsv.backend.employer.EmployerDtos.MyJob;
import vn.viecsv.backend.employer.EmployerDtos.ReviewRequest;
import vn.viecsv.backend.job.Application;
import vn.viecsv.backend.job.JobDtos.JobSummary;
import vn.viecsv.backend.storage.FileDownload;
import vn.viecsv.backend.storage.FileStorage;

/**
 * API của nhà tuyển dụng (chỉ tài khoản vai trò employer gọi được, xem SecurityConfig).
 */
@RestController
@RequestMapping("/api/employer")
public class EmployerController {

    private final EmployerService service;
    private final FileStorage storage;

    public EmployerController(EmployerService service, FileStorage storage) {
        this.service = service;
        this.storage = storage;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/profile")
    public CompanyProfile profile(@AuthenticationPrincipal Jwt jwt) {
        return service.profile(me(jwt));
    }

    @PutMapping("/profile")
    public CompanyProfile updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CompanyProfileUpdate req) {
        return service.updateProfile(me(jwt), req);
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal Jwt jwt) {
        return service.dashboard(me(jwt));
    }

    @GetMapping("/jobs")
    public List<MyJob> jobs(@AuthenticationPrincipal Jwt jwt) {
        return service.myJobs(me(jwt));
    }

    @PostMapping("/jobs")
    @ResponseStatus(HttpStatus.CREATED)
    public JobSummary create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody JobCreateRequest req) {
        return service.createJob(me(jwt), req);
    }

    @PostMapping("/jobs/{id}/close")
    public JobSummary close(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.closeJob(me(jwt), id);
    }

    @GetMapping("/jobs/{id}/applications")
    public JobApplicants applicants(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.applicants(me(jwt), id);
    }

    /** UC20: xem CV ứng viên đã gửi kèm đơn (bản lúc nộp). */
    @GetMapping("/applications/{id}/cv")
    public ResponseEntity<Resource> applicantCv(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        Application a = service.applicationWithCv(me(jwt), id);
        return FileDownload.pdf(storage.load(a.getCvFileKey()), a.getCvFileName());
    }

    @PostMapping("/applications/{id}/review")
    public Applicant review(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                            @Valid @RequestBody ReviewRequest req) {
        return service.review(me(jwt), id, req);
    }
}
