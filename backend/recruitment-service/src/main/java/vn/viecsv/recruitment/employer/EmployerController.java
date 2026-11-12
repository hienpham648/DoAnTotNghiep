package vn.viecsv.recruitment.employer;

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
import vn.viecsv.recruitment.employer.EmployerDtos.Applicant;
import vn.viecsv.recruitment.employer.EmployerDtos.Dashboard;
import vn.viecsv.recruitment.employer.EmployerDtos.JobApplicants;
import vn.viecsv.recruitment.employer.EmployerDtos.JobCreateRequest;
import vn.viecsv.recruitment.employer.EmployerDtos.JobEdit;
import vn.viecsv.recruitment.employer.EmployerDtos.MyJob;
import vn.viecsv.recruitment.employer.EmployerDtos.Pricing;
import vn.viecsv.recruitment.employer.EmployerDtos.ReviewRequest;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.JobDtos.JobSummary;
import vn.viecsv.common.storage.FileDownload;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.recruitment.job.JobImageService;

/**
 * API tuyển dụng của nhà tuyển dụng (chỉ tài khoản vai trò employer gọi được, xem SecurityConfig).
 * Hồ sơ doanh nghiệp (/api/employer/profile) nằm ở identity-service.
 */
@RestController
@RequestMapping("/api/employer")
public class EmployerController {

    private final EmployerService service;
    private final EmployerStatsService statsService;
    private final FileStorage storage;
    private final ApplicationStageService stages;
    private final JobImageService images;

    public EmployerController(EmployerService service, EmployerStatsService statsService, FileStorage storage,
                              ApplicationStageService stages, JobImageService images) {
        this.images = images;
        this.service = service;
        this.statsService = statsService;
        this.storage = storage;
        this.stages = stages;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard(@AuthenticationPrincipal Jwt jwt) {
        return service.dashboard(me(jwt));
    }

    /** UC23: theo dõi tiến độ tuyển dụng của từng tin và số hồ sơ nhận được trong 30 ngày gần nhất. */
    @GetMapping("/stats")
    public EmployerStatsService.EmployerStats stats(@AuthenticationPrincipal Jwt jwt) {
        return statsService.stats(me(jwt), 30);
    }

    @GetMapping("/jobs")
    public List<MyJob> jobs(@AuthenticationPrincipal Jwt jwt) {
        return service.myJobs(me(jwt));
    }

    @GetMapping("/pricing")
    public Pricing pricing(@AuthenticationPrincipal Jwt jwt) {
        return service.pricing(me(jwt));
    }

    @PostMapping("/jobs")
    @ResponseStatus(HttpStatus.CREATED)
    public JobSummary create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody JobCreateRequest req) {
        return service.createJob(me(jwt), req);
    }

    /** Dữ liệu một tin của mình để sửa. */
    @GetMapping("/jobs/{id}")
    public JobEdit job(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.jobForEdit(me(jwt), id);
    }

    /** Sửa tin; sửa xong tin quay về chờ duyệt. */
    @PutMapping("/jobs/{id}")
    public JobSummary update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                             @Valid @RequestBody JobCreateRequest req) {
        return service.updateJob(me(jwt), id, req);
    }

    /** Thêm ảnh vào tin (tin đang chờ duyệt). Dung lượng ảnh được tính vào phí đăng tin. Trả về số ảnh hiện có. */
    @PostMapping(path = "/jobs/{id}/images", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public java.util.Map<String, Integer> addImages(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                     @org.springframework.web.bind.annotation.RequestPart("images") java.util.List<org.springframework.web.multipart.MultipartFile> files) {
        return java.util.Map.of("imageCount", images.add(me(jwt), id, files));
    }

    @org.springframework.web.bind.annotation.DeleteMapping("/jobs/{id}/images/{index}")
    public java.util.Map<String, Integer> removeImage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @PathVariable int index) {
        return java.util.Map.of("imageCount", images.remove(me(jwt), id, index));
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

    /** Gắn trạng thái cho hồ sơ đang chờ: reviewed (đã xem xét) hoặc interviewed (đã phỏng vấn). */
    @PostMapping("/applications/{id}/stage")
    public ApplicationStageService.Progress stage(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                  @RequestBody ApplicationStageService.StageRequest req) {
        return stages.changeStage(me(jwt), id, req);
    }

    /** Gửi email mời phỏng vấn do nhà tuyển dụng tự soạn tới ứng viên. */
    @PostMapping("/applications/{id}/interview-invite")
    public ApplicationStageService.Progress invite(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                   @RequestBody ApplicationStageService.InviteRequest req) {
        return stages.invite(me(jwt), id, req);
    }

    @PostMapping("/applications/{id}/review")
    public Applicant review(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                            @Valid @RequestBody ReviewRequest req) {
        return service.review(me(jwt), id, req);
    }
}
