package vn.viecsv.recruitment.post;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.recruitment.job.Cities;
import vn.viecsv.recruitment.job.CvSnapshots;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.web.Paging;
import vn.viecsv.recruitment.job.Category;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.job.JobEnums.SalaryUnit;
import vn.viecsv.recruitment.post.PostDtos.Contact;
import vn.viecsv.recruitment.post.PostDtos.PostCreateRequest;
import vn.viecsv.recruitment.post.PostDtos.PostSummary;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;

/**
 * Tin tìm việc của sinh viên: đăng, đóng, tìm kiếm công khai, kiểm duyệt.
 */
@Service
public class PostService {

    /** Mỗi sinh viên tối đa 3 tin đang chờ duyệt / đang hiển thị, tránh đăng tràn lan. */
    private static final int MAX_ACTIVE_POSTS = 3;

    private final StudentPostRepository posts;
    private final StudentProfileRepository profiles;
    private final CategoryRepository categories;
    private final CvSnapshots snapshots;

    private final NotificationService notifications;

    private final Cities cities;

    public PostService(StudentPostRepository posts, StudentProfileRepository profiles,
                       CategoryRepository categories, CvSnapshots snapshots,
                       NotificationService notifications, Cities cities) {
        this.posts = posts;
        this.profiles = profiles;
        this.categories = categories;
        this.snapshots = snapshots;
        this.notifications = notifications;
        this.cities = cities;
    }

    // ---------------------------------------------------------------- công khai

    @Transactional(readOnly = true)
    public List<PostSummary> search(String q, String city, String category, List<JobShift> shifts, int limit) {
        Specification<StudentPost> spec = Stream.of(
                        approved(), keyword(q), eq("city", city), categoryName(category), anyShift(shifts))
                .filter(Objects::nonNull)
                .reduce(Specification::and)
                .orElseThrow();
        return posts.findAll(spec, Sort.by("createdAt").descending()).stream()
                .limit(Math.clamp(limit, 1, 100))
                .map(PostSummary::from)
                .toList();
    }

    /** Như search nhưng trả một trang kèm tổng số tin; database chỉ đọc đúng số tin của trang đó. */
    @Transactional(readOnly = true)
    public Page<PostSummary> searchPage(String q, String city, String category, List<JobShift> shifts, int page, int size) {
        Specification<StudentPost> spec = Stream.of(
                        approved(), keyword(q), eq("city", city), categoryName(category), anyShift(shifts))
                .filter(Objects::nonNull)
                .reduce(Specification::and)
                .orElseThrow();
        return posts.findAll(spec, PageRequest.of(Paging.index(page), Paging.size(size),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")))).map(PostSummary::from);
    }

    /** viewerId: người đang xem (null nếu chưa đăng nhập), để biết có phải chủ tin không. */
    @Transactional(readOnly = true)
    public PostSummary detail(Long id, Long viewerId) {
        StudentPost p = publicPost(id);
        return PostSummary.from(p, p.getStudent().getUserId().equals(viewerId));
    }

    /**
     * Liên hệ của sinh viên: nhà tuyển dụng, quản trị viên, và chính chủ tin (xem SecurityConfig).
     * Sinh viên khác không xem được.
     */
    @Transactional(readOnly = true)
    public Contact contact(Long id, Long viewerId, boolean viewerIsStudent) {
        StudentPost p = publicPost(id);
        requireOwnerIfStudent(p, viewerId, viewerIsStudent);
        StudentProfile s = p.getStudent();
        return new Contact(s.getFullName(), s.getEmail(), s.getPhone());
    }

    @Transactional(readOnly = true)
    public StudentPost withCv(Long id, Long viewerId, boolean viewerIsStudent) {
        StudentPost p = publicPost(id);
        requireOwnerIfStudent(p, viewerId, viewerIsStudent);
        if (p.getCvFileKey() == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Sinh viên không đính kèm CV.");
        }
        return p;
    }

    // ---------------------------------------------------------------- sinh viên

    @Transactional(readOnly = true)
    public List<PostSummary> myPosts(Long studentId) {
        return posts.findByStudent_UserIdOrderByCreatedAtDesc(studentId).stream().map(PostSummary::from).toList();
    }

    @Transactional
    public PostSummary create(Long studentId, PostCreateRequest req) {
        StudentProfile student = profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
        List<String> missing = student.missingForApplying();
        if (!missing.isEmpty()) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Hãy cập nhật hồ sơ trước khi đăng tin tìm việc. Còn thiếu: " + String.join(", ", missing) + ".",
                    "PROFILE_INCOMPLETE");
        }
        if (posts.countByStudent_UserIdAndStatusIn(studentId, List.of(JobStatus.pending, JobStatus.approved))
                >= MAX_ACTIVE_POSTS) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Bạn đã có " + MAX_ACTIVE_POSTS + " tin đang hiển thị hoặc chờ duyệt. Hãy đóng bớt tin cũ trước.");
        }
        boolean hasSalary = req.expectedSalary() != null;
        boolean hasUnit = req.salaryUnit() != null && !req.salaryUnit().isBlank();
        if (hasSalary != hasUnit) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nhập mức lương mong muốn kèm đơn vị (giờ / ca / tháng), hoặc để trống cả hai.");
        }
        Category category = categories.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Ngành nghề không hợp lệ."));
        Set<JobShift> shifts = new LinkedHashSet<>();
        req.shifts().forEach(s -> shifts.add(JobShift.valueOf(s)));

        StudentPost post = new StudentPost(student, category, req.title().trim(), req.description().trim(),
                cities.require(req.city()), req.expectedSalary(), hasUnit ? SalaryUnit.valueOf(req.salaryUnit()) : null,
                shifts, snapshots.take(student.getCvKey(), "posts"), student.getCvFileName(), Instant.now());
        StudentPost saved = posts.save(post);
        notifications.notifyAdmins("post_pending", "Tin tìm việc mới chờ duyệt",
                student.getFullName() + ": " + saved.getTitle(), "/admin/posts");
        return PostSummary.from(saved);
    }

    /**
     * Sinh viên sửa tin tìm việc của mình. Sửa xong tin quay về "chờ duyệt": tin bị từ chối được xét lại,
     * tin đang hiển thị tạm ẩn cho tới khi được duyệt lại. Tin đã đóng không sửa được.
     * CV đính kèm được cập nhật theo CV hiện tại trong hồ sơ (chưa có CV thì giữ bản đang đính kèm).
     */
    @Transactional
    public PostSummary update(Long studentId, Long postId, PostCreateRequest req) {
        StudentPost p = posts.findById(postId)
                .filter(x -> x.getStudent().getUserId().equals(studentId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        if (p.getStatus() == JobStatus.closed) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin đã đóng không sửa được. Bạn có thể đăng tin mới.");
        }
        // Tin bị từ chối được gửi lại sẽ tính vào số tin đang hiển thị / chờ duyệt
        if (p.getStatus() == JobStatus.rejected
                && posts.countByStudent_UserIdAndStatusIn(studentId, List.of(JobStatus.pending, JobStatus.approved)) >= MAX_ACTIVE_POSTS) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Bạn đã có " + MAX_ACTIVE_POSTS + " tin đang hiển thị hoặc chờ duyệt. Hãy đóng bớt tin cũ trước.");
        }
        boolean hasSalary = req.expectedSalary() != null;
        boolean hasUnit = req.salaryUnit() != null && !req.salaryUnit().isBlank();
        if (hasSalary != hasUnit) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nhập mức lương mong muốn kèm đơn vị (giờ / ca / tháng), hoặc để trống cả hai.");
        }
        Category category = categories.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Ngành nghề không hợp lệ."));
        Set<JobShift> shifts = new LinkedHashSet<>();
        req.shifts().forEach(s -> shifts.add(JobShift.valueOf(s)));
        StudentProfile student = p.getStudent();
        boolean wasPending = p.getStatus() == JobStatus.pending;
        p.update(category, req.title().trim(), req.description().trim(), cities.require(req.city()), req.expectedSalary(),
                hasUnit ? SalaryUnit.valueOf(req.salaryUnit()) : null, shifts,
                snapshots.take(student.getCvKey(), "posts"), student.getCvFileName());
        p.resubmit();
        // Tin vốn đang chờ duyệt thì quản trị viên đã có thông báo rồi, không báo thêm
        if (!wasPending) {
            notifications.notifyAdmins("post_pending", "Tin tìm việc sửa lại chờ duyệt",
                    student.getFullName() + ": " + p.getTitle(), "/admin/posts");
        }
        return PostSummary.from(p);
    }

    @Transactional
    public PostSummary close(Long studentId, Long postId) {
        StudentPost p = posts.findById(postId)
                .filter(x -> x.getStudent().getUserId().equals(studentId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        if (p.getStatus() != JobStatus.pending && p.getStatus() != JobStatus.approved) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã đóng hoặc bị từ chối.");
        }
        p.close();
        return PostSummary.from(p);
    }

    // ---------------------------------------------------------------- quản trị

    @Transactional(readOnly = true)
    public List<PostSummary> byStatus(JobStatus status) {
        return posts.findByStatusOrderByCreatedAtDesc(status).stream().map(PostSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public Page<PostSummary> byStatusPage(JobStatus status, int page, int size) {
        return posts.findByStatus(status, PageRequest.of(Paging.index(page), Paging.size(size),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")))).map(PostSummary::from);
    }

    @Transactional
    public PostSummary approve(Long adminId, Long postId) {
        StudentPost p = pending(postId);
        p.approve(adminId, Instant.now());
        notifications.notify(p.getStudent().getUserId(), "post_approved", "Tin tìm việc đã được duyệt",
                "\"" + p.getTitle() + "\" đang hiển thị cho nhà tuyển dụng.", "/candidates/" + p.getId());
        return PostSummary.from(p);
    }

    @Transactional
    public PostSummary reject(Long adminId, Long postId, String reason) {
        StudentPost p = pending(postId);
        p.reject(adminId, reason.trim(), Instant.now());
        notifications.notify(p.getStudent().getUserId(), "post_rejected", "Tin tìm việc bị từ chối",
                "\"" + p.getTitle() + "\". Lý do: " + reason.trim(), "/student/posts");
        return PostSummary.from(p);
    }

    // ----------------------------------------------------------------

    private StudentPost publicPost(Long id) {
        return posts.findById(id)
                .filter(p -> p.getStatus() == JobStatus.approved)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
    }

    private static void requireOwnerIfStudent(StudentPost p, Long viewerId, boolean viewerIsStudent) {
        if (viewerIsStudent && !p.getStudent().getUserId().equals(viewerId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Chỉ nhà tuyển dụng mới xem được liên hệ và CV của sinh viên.");
        }
    }

    private StudentPost pending(Long id) {
        StudentPost p = posts.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        if (p.getStatus() != JobStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã được kiểm duyệt.");
        }
        return p;
    }

    private static Specification<StudentPost> approved() {
        return (root, query, cb) -> cb.equal(root.get("status"), JobStatus.approved);
    }

    private static Specification<StudentPost> eq(String field, String value) {
        return value == null || value.isBlank() ? null : (root, query, cb) -> cb.equal(root.get(field), value);
    }

    private static Specification<StudentPost> categoryName(String name) {
        return name == null || name.isBlank() ? null
                : (root, query, cb) -> cb.equal(root.get("category").get("name"), name);
    }

    /** Từ khóa khớp tiêu đề, giới thiệu, ngành nghề hoặc ngành học của sinh viên. */
    private static Specification<StudentPost> keyword(String q) {
        if (q == null || q.isBlank()) {
            return null;
        }
        String pattern = "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> cb.or(
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(root.get("description")), pattern),
                cb.like(cb.lower(root.get("category").get("name")), pattern),
                cb.like(cb.lower(root.get("student").get("major")), pattern));
    }

    private static Specification<StudentPost> anyShift(List<JobShift> shifts) {
        if (shifts == null || shifts.isEmpty()) {
            return null;
        }
        return (root, query, cb) -> {
            query.distinct(true);
            return root.join("shifts").in(shifts);
        };
    }
}
