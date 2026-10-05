package vn.viecsv.recruitment.post;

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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.viecsv.recruitment.admin.AdminDtos.ReasonRequest;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.post.PostDtos.Contact;
import vn.viecsv.recruitment.post.PostDtos.PostCreateRequest;
import vn.viecsv.recruitment.post.PostDtos.PostSummary;
import vn.viecsv.common.storage.FileDownload;
import vn.viecsv.common.storage.FileStorage;

/**
 * API tin tìm việc của sinh viên. Phân quyền theo đường dẫn (xem SecurityConfig):
 * - /api/talent-posts, /api/talent-posts/{id}: ai cũng xem được
 * - /api/talent-posts/{id}/contact, /cv: nhà tuyển dụng, quản trị viên, và chính chủ tin
 * - /api/student/posts: sinh viên; /api/admin/posts: quản trị viên
 */
@RestController
public class PostController {

    private final PostService service;
    private final FileStorage storage;

    public PostController(PostService service, FileStorage storage) {
        this.service = service;
        this.storage = storage;
    }

    private static Long me(Jwt jwt) {
        return Long.valueOf(jwt.getSubject());
    }

    private static boolean isStudent(Jwt jwt) {
        return "student".equals(jwt.getClaimAsString("role"));
    }

    // ---------------------------------------------------------------- công khai

    @GetMapping("/api/talent-posts")
    public List<PostSummary> search(@RequestParam(required = false) String q,
                                    @RequestParam(required = false) String city,
                                    @RequestParam(required = false) String category,
                                    @RequestParam(required = false) List<JobShift> shifts,
                                    @RequestParam(defaultValue = "50") int limit) {
        return service.search(q, city, category, shifts, limit);
    }

    /** Ai cũng xem được; có đăng nhập thì báo thêm tin này có phải của mình không. */
    @GetMapping("/api/talent-posts/{id}")
    public PostSummary detail(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.detail(id, jwt == null ? null : me(jwt));
    }

    @GetMapping("/api/talent-posts/{id}/contact")
    public Contact contact(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return service.contact(id, me(jwt), isStudent(jwt));
    }

    @GetMapping("/api/talent-posts/{id}/cv")
    public ResponseEntity<Resource> cv(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        StudentPost p = service.withCv(id, me(jwt), isStudent(jwt));
        return FileDownload.pdf(storage.load(p.getCvFileKey()), p.getCvFileName());
    }

    // ---------------------------------------------------------------- sinh viên

    @GetMapping("/api/student/posts")
    public List<PostSummary> myPosts(@AuthenticationPrincipal Jwt jwt) {
        return service.myPosts(me(jwt));
    }

    @PostMapping("/api/student/posts")
    @ResponseStatus(HttpStatus.CREATED)
    public PostSummary create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PostCreateRequest req) {
        return service.create(me(jwt), req);
    }

    @PostMapping("/api/student/posts/{id}/close")
    public PostSummary close(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.close(me(jwt), id);
    }

    // ---------------------------------------------------------------- quản trị

    @GetMapping("/api/admin/posts")
    public List<PostSummary> byStatus(@RequestParam(defaultValue = "pending") JobStatus status) {
        return service.byStatus(status);
    }

    @PostMapping("/api/admin/posts/{id}/approve")
    public PostSummary approve(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return service.approve(me(jwt), id);
    }

    @PostMapping("/api/admin/posts/{id}/reject")
    public PostSummary reject(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                              @Valid @RequestBody ReasonRequest req) {
        return service.reject(me(jwt), id, req.reason());
    }
}
