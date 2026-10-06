package vn.viecsv.recruitment.review;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.pick.CandidatePick;
import vn.viecsv.recruitment.pick.CandidatePickRepository;
import vn.viecsv.recruitment.review.Review.ReviewDirection;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfile;

/**
 * Đánh giá sau khi làm việc (UC22), hai chiều.
 *
 * Một "lần làm việc" là một đơn ứng tuyển đã được nhận, hoặc một lần chốt ứng viên từ tin tìm việc.
 * - Nhà tuyển dụng bấm "Xác nhận đã làm xong" cho lần làm việc đó. Sau đó cả hai bên mới đánh giá nhau được
 *   (sinh viên không phải xác nhận gì).
 * - Mỗi lần làm việc chỉ đánh giá một lần cho mỗi chiều, gửi rồi không sửa được.
 *
 * Ai xem được gì:
 * - Đánh giá về sinh viên: chính sinh viên đó, mọi nhà tuyển dụng và quản trị viên (không công khai cho khách).
 * - Đánh giá về nhà tuyển dụng: công khai trên trang công ty, không hiện tên sinh viên viết.
 * Người bị đánh giá thấy đánh giá không đúng thì báo cáo cho quản trị viên kèm lý do. Quản trị viên chỉ xem
 * các đánh giá bị báo cáo, rồi gỡ (không hiển thị, không tính điểm trung bình) hoặc giữ lại; người báo cáo được báo kết quả.
 */
@Service
public class ReviewService {

    /** Gửi đúng một trong hai: applicationId (đơn ứng tuyển đã được nhận) hoặc pickId (lần chốt ứng viên). */
    public record ReviewRequest(
            Long applicationId,
            Long pickId,
            @NotNull(message = "Vui lòng chọn số sao.")
            @Min(value = 1, message = "Số sao từ 1 đến 5.") @Max(value = 5, message = "Số sao từ 1 đến 5.")
            Integer rating,
            @Size(max = 1000, message = "Nhận xét tối đa 1000 ký tự.")
            String comment) {
    }

    public record HideRequest(@Size(max = 500, message = "Lý do tối đa 500 ký tự.") String reason) {
    }

    public record ReportRequest(
            @NotBlank(message = "Vui lòng nêu lý do báo cáo.")
            @Size(min = 10, max = 500, message = "Lý do báo cáo từ 10 đến 500 ký tự.")
            String reason) {
    }

    /**
     * @param authorName tên người viết; null khi không được hiện (đánh giá của sinh viên về nhà tuyển dụng)
     * @param context    việc mà đánh giá nói tới (tên tin tuyển dụng hoặc tin tìm việc)
     * @param reportState  tình trạng báo cáo (pending / removed / kept), chỉ trả cho người bị đánh giá và quản trị viên
     * @param reportReason lý do người bị đánh giá nêu khi báo cáo
     * @param reportNote   ghi chú của quản trị viên khi giữ lại đánh giá
     */
    public record ReviewView(Long id, String direction, int rating, String comment, Instant createdAt,
                             Long authorId, String authorName, Long subjectId, String subjectName, String context,
                             boolean hidden, String hiddenReason,
                             String reportState, String reportReason, String reportNote, Instant reportedAt) {
    }

    /** Điểm trung bình, số lượt và các đánh giá còn hiển thị về một người. */
    public record Summary(double average, long count, List<ReviewView> items) {
    }

    /** Một lần làm việc: gửi đúng một trong hai, applicationId (đơn đã được nhận) hoặc pickId (lần chốt ứng viên). */
    public record WorkRef(Long applicationId, Long pickId) {
    }

    /**
     * Một lần làm việc chưa được người đang xem đánh giá.
     *
     * @param kind  application hoặc pick
     * @param ready nhà tuyển dụng đã xác nhận làm xong, hai bên đánh giá được
     */
    public record Engagement(String kind, Long id, Long partnerId, String partnerName, String context, Instant since,
                             boolean ready) {
    }

    /** Trang "Đánh giá" của một tài khoản: đánh giá nhận được, các lần làm việc chờ đánh giá, đánh giá đã viết. */
    public record Board(Summary received, List<Engagement> pending, List<ReviewView> given) {
    }

    private final ReviewRepository reviews;
    private final ApplicationRepository applications;
    private final CandidatePickRepository picks;
    private final CompanyRepository companies;
    private final NotificationService notifications;

    public ReviewService(ReviewRepository reviews, ApplicationRepository applications, CandidatePickRepository picks,
                         CompanyRepository companies, NotificationService notifications) {
        this.reviews = reviews;
        this.applications = applications;
        this.picks = picks;
        this.companies = companies;
        this.notifications = notifications;
    }

    // ---------------------------------------------------------------- trang đánh giá

    /** Trang "Đánh giá" của nhà tuyển dụng (employer = true) hoặc sinh viên. */
    @Transactional(readOnly = true)
    public Board board(Long userId, boolean employer) {
        List<Review> given = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_student)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_employer);
        Set<Long> doneApps = ids(given, true);
        Set<Long> donePicks = ids(given, false);
        List<Engagement> pending = works(userId, employer).stream()
                .filter(w -> !(w.application() != null ? doneApps : donePicks).contains(w.id()))
                .map(w -> engagement(w, employer))
                // Lần nào đánh giá được ngay thì lên đầu
                .sorted(Comparator.comparing(Engagement::ready).reversed()
                        .thenComparing(Comparator.comparing(Engagement::since).reversed()))
                .toList();
        List<Review> aboutMe = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_employer)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_student);
        // Nhà tuyển dụng không thấy tên sinh viên đã đánh giá mình
        return new Board(summary(aboutMe, !employer, true), pending, given.stream().map(r -> view(r, true, false)).toList());
    }

    // ---------------------------------------------------------------- xác nhận đã làm xong

    /**
     * Nhà tuyển dụng xác nhận sinh viên đã làm xong lần làm việc này. Từ lúc đó hai bên đánh giá nhau được.
     * Xác nhận rồi không rút lại; bấm lại lần nữa không lỗi.
     */
    @Transactional
    public Engagement confirm(Long companyId, WorkRef ref) {
        Work w = work(companyId, true, ref);
        if (w.done()) {
            return engagement(w, true);
        }
        Instant now = Instant.now();
        if (w.application() != null) {
            w.application().confirmDone(now);
        } else {
            w.pick().confirmDone(now);
        }
        notifications.notify(w.student().getUserId(), "work_confirmed", "Nhà tuyển dụng xác nhận bạn đã làm xong",
                w.company().getCompanyName() + " xác nhận bạn đã làm xong \"" + w.context()
                        + "\". Bạn có thể đánh giá nhà tuyển dụng.", "/student/reviews");
        return engagement(w.application() != null ? Work.of(w.application()) : Work.of(w.pick()), true);
    }

    // ---------------------------------------------------------------- viết đánh giá

    /** Viết đánh giá cho một lần làm việc mà nhà tuyển dụng đã xác nhận làm xong. */
    @Transactional
    public ReviewView review(Long userId, boolean employer, ReviewRequest req) {
        Work w = work(userId, employer, new WorkRef(req.applicationId(), req.pickId()));
        ReviewDirection direction = employer ? ReviewDirection.to_student : ReviewDirection.to_employer;
        boolean exists = w.application() != null
                ? reviews.existsByDirectionAndApplication_Id(direction, w.id())
                : reviews.existsByDirectionAndPick_Id(direction, w.id());
        if (exists) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã đánh giá cho lần làm việc này rồi.");
        }
        if (!w.done()) {
            throw new ApiException(HttpStatus.FORBIDDEN, employer
                    ? "Hãy xác nhận sinh viên đã làm xong công việc rồi mới đánh giá."
                    : "Bạn đánh giá được sau khi nhà tuyển dụng xác nhận bạn đã làm xong công việc.", "WORK_NOT_CONFIRMED");
        }
        Review saved = reviews.save(new Review(direction, w.company(), w.student(), w.application(), w.pick(),
                req.rating(), blankToNull(req.comment()), Instant.now()));
        if (employer) {
            notifications.notify(w.student().getUserId(), "review_received", "Bạn có đánh giá mới",
                    w.company().getCompanyName() + " đánh giá bạn " + req.rating() + "/5 sao cho \"" + w.context() + "\".",
                    "/student/reviews");
        } else {
            // Không nêu tên sinh viên: đánh giá về nhà tuyển dụng hiển thị ẩn danh
            notifications.notify(w.company().getUserId(), "review_received", "Doanh nghiệp có đánh giá mới",
                    "Một sinh viên đánh giá " + req.rating() + "/5 sao cho \"" + w.context() + "\".", "/employer/reviews");
        }
        return view(saved, true, false);
    }

    // ---------------------------------------------------------------- lần làm việc

    /**
     * Một lần làm việc: gom đơn ứng tuyển đã được nhận và lần chốt ứng viên về cùng một dạng.
     * employerDoneAt: thời điểm nhà tuyển dụng xác nhận đã làm xong (null là chưa).
     */
    private record Work(Long id, Company company, StudentProfile student, String context, Instant since,
                        Instant employerDoneAt, Application application, CandidatePick pick) {

        static Work of(Application a) {
            // Đơn rất cũ không ghi thời điểm duyệt thì lấy lúc nộp
            Instant since = a.getReviewedAt() != null ? a.getReviewedAt() : a.getCreatedAt();
            return new Work(a.getId(), a.getJob().getCompany(), a.getStudent(), a.getJob().getTitle(), since,
                    a.getEmployerDoneAt(), a, null);
        }

        static Work of(CandidatePick p) {
            String context = p.getPost() == null ? "Chốt ứng viên" : "Chốt từ tin tìm việc: " + p.getPost().getTitle();
            return new Work(p.getId(), p.getCompany(), p.getStudent(), context, p.getCreatedAt(),
                    p.getEmployerDoneAt(), null, p);
        }

        boolean done() {
            return employerDoneAt != null;
        }
    }

    /** Mọi lần làm việc của một nhà tuyển dụng hoặc một sinh viên. */
    private List<Work> works(Long userId, boolean employer) {
        List<Work> all = new ArrayList<>();
        (employer
                ? applications.findByJob_Company_UserIdAndStatusOrderByReviewedAtDesc(userId, ApplicationStatus.accepted)
                : applications.findByStudent_UserIdAndStatusOrderByReviewedAtDesc(userId, ApplicationStatus.accepted))
                .forEach(a -> all.add(Work.of(a)));
        (employer
                ? picks.findByCompany_UserIdOrderByCreatedAtDesc(userId)
                : picks.findByStudent_UserIdOrderByCreatedAtDesc(userId))
                .forEach(p -> all.add(Work.of(p)));
        return all;
    }

    /** Tìm một lần làm việc và kiểm tra nó thuộc về người đang thao tác. */
    private Work work(Long userId, boolean employer, WorkRef ref) {
        if (ref == null || (ref.applicationId() == null) == (ref.pickId() == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thiếu thông tin lần làm việc.");
        }
        Work w = ref.applicationId() != null
                ? applications.findById(ref.applicationId())
                        .filter(a -> a.getStatus() == ApplicationStatus.accepted).map(Work::of).orElse(null)
                : picks.findById(ref.pickId()).map(Work::of).orElse(null);
        Long owner = w == null ? null : employer ? w.company().getUserId() : w.student().getUserId();
        if (!Objects.equals(owner, userId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lần làm việc.");
        }
        return w;
    }

    private static Engagement engagement(Work w, boolean employer) {
        return new Engagement(w.application() != null ? "application" : "pick", w.id(),
                employer ? w.student().getUserId() : w.company().getUserId(),
                employer ? w.student().getFullName() : w.company().getCompanyName(),
                w.context(), w.since(), w.done());
    }

    // ---------------------------------------------------------------- báo cáo đánh giá

    /**
     * Người bị đánh giá báo cáo một đánh giá về mình cho quản trị viên. Mỗi đánh giá chỉ báo cáo một lần;
     * đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định.
     */
    @Transactional
    public ReviewView report(Long userId, Long reviewId, String reason) {
        Review r = reviews.findById(reviewId)
                .filter(x -> x.subjectId().equals(userId) && !x.isHidden())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá."));
        if (r.getReportedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã báo cáo đánh giá này rồi. Quản trị viên sẽ xem xét.");
        }
        String why = reason.trim();
        r.report(why, Instant.now());
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        notifications.notifyAdmins("review_reported", "Có đánh giá bị báo cáo",
                (toStudent ? r.getStudent().getFullName() : r.getCompany().getCompanyName())
                        + " báo cáo một đánh giá " + r.getRating() + "/5 sao. Lý do: " + why, "/admin/reviews");
        return view(r, toStudent, true);
    }

    // ---------------------------------------------------------------- xem đánh giá về người khác

    /** Đánh giá về một sinh viên. Sinh viên chỉ xem được của chính mình; nhà tuyển dụng, quản trị viên xem được mọi người. */
    @Transactional(readOnly = true)
    public Summary studentSummary(Long viewerId, String viewerRole, Long studentId) {
        if ("student".equals(viewerRole) && !Objects.equals(viewerId, studentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không xem được đánh giá của sinh viên khác.");
        }
        return summary(reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(studentId, ReviewDirection.to_student), true, false);
    }

    /** Đánh giá về một nhà tuyển dụng, công khai, không hiện tên sinh viên viết. */
    @Transactional(readOnly = true)
    public Summary companySummary(Long companyId) {
        if (!companies.existsById(companyId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng.");
        }
        return summary(reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(companyId, ReviewDirection.to_employer), false, false);
    }

    // ---------------------------------------------------------------- quản trị viên

    /**
     * Các đánh giá bị báo cáo, theo tình trạng: pending (chờ xử lý), removed (đã gỡ), kept (giữ lại).
     * Đánh giá không ai báo cáo thì quản trị viên không cần xem.
     */
    @Transactional(readOnly = true)
    public List<ReviewView> reported(String state) {
        List<Review> list = switch (state) {
            case "removed" -> reviews.findByReportedAtIsNotNullAndHiddenTrueOrderByReportedAtDesc();
            case "kept" -> reviews.findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNotNullOrderByReportedAtDesc();
            default -> reviews.findByReportedAtIsNotNullAndHiddenFalseAndReportKeptAtIsNullOrderByReportedAtDesc();
        };
        return list.stream().map(r -> view(r, true, true)).toList();
    }

    /** Giữ lại một đánh giá bị báo cáo: đã xem xét và thấy đánh giá hợp lệ; người báo cáo được báo kết quả. */
    @Transactional
    public ReviewView keep(Long adminId, Long reviewId, String note) {
        Review r = pendingReport(reviewId);
        String n = blankToNull(note);
        r.keepAfterReport(n, Instant.now());
        notifications.notify(r.subjectId(), "review_report_kept", "Báo cáo đánh giá đã được xem xét",
                "Quản trị viên đã xem đánh giá bạn báo cáo (\"" + r.context() + "\") và giữ lại đánh giá này."
                        + (n != null ? " Ghi chú: " + n : ""),
                r.getDirection() == ReviewDirection.to_student ? "/student/reviews" : "/employer/reviews");
        return view(r, true, true);
    }

    /** Gỡ một đánh giá bị báo cáo: không còn hiển thị, không tính điểm; người viết và người báo cáo đều được báo. */
    @Transactional
    public ReviewView hide(Long adminId, Long reviewId, String reason) {
        Review r = pendingReport(reviewId);
        String why = blankToNull(reason);
        r.hide(adminId, why, Instant.now());
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        notifications.notify(r.authorId(), "review_hidden", "Một đánh giá của bạn đã bị gỡ",
                "Đánh giá về " + (toStudent ? r.getStudent().getFullName() : r.getCompany().getCompanyName())
                        + " (\"" + r.context() + "\") đã bị quản trị viên gỡ." + (why != null ? " Lý do: " + why : ""),
                toStudent ? "/employer/reviews" : "/student/reviews");
        notifications.notify(r.subjectId(), "review_report_removed", "Đánh giá bạn báo cáo đã được gỡ",
                "Quản trị viên đã gỡ đánh giá về bạn (\"" + r.context() + "\"). Đánh giá này không còn hiển thị và không tính vào điểm trung bình.",
                toStudent ? "/student/reviews" : "/employer/reviews");
        return view(r, true, true);
    }

    // ----------------------------------------------------------------

    /** Đánh giá bị báo cáo và chưa được quản trị viên xử lý. */
    private Review pendingReport(Long reviewId) {
        Review r = reviews.findById(reviewId)
                .filter(x -> x.getReportedAt() != null)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá bị báo cáo."));
        if (!"pending".equals(r.reportState())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Báo cáo này đã được xử lý.");
        }
        return r;
    }

    private static Summary summary(List<Review> all, boolean showAuthor, boolean showReport) {
        List<Review> visible = all.stream().filter(r -> !r.isHidden()).toList();
        double average = visible.stream().mapToInt(Review::getRating).average().orElse(0);
        return new Summary(ReviewStats.round(average), visible.size(),
                visible.stream().map(r -> view(r, showAuthor, showReport)).toList());
    }

    /**
     * showAuthor = false: giấu người viết (đánh giá của sinh viên về nhà tuyển dụng khi hiển thị công khai).
     * showReport = true: kèm tình trạng báo cáo, chỉ dùng khi trả cho người bị đánh giá hoặc quản trị viên.
     */
    private static ReviewView view(Review r, boolean showAuthor, boolean showReport) {
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        Company c = r.getCompany();
        StudentProfile s = r.getStudent();
        boolean author = showAuthor || toStudent;
        return new ReviewView(r.getId(), r.getDirection().name(), r.getRating(), r.getComment(), r.getCreatedAt(),
                author ? r.authorId() : null,
                author ? (toStudent ? c.getCompanyName() : s.getFullName()) : null,
                toStudent ? s.getUserId() : c.getUserId(),
                toStudent ? s.getFullName() : c.getCompanyName(),
                r.context(), r.isHidden(), r.getHiddenReason(),
                showReport ? r.reportState() : null, showReport ? r.getReportReason() : null,
                showReport ? r.getReportNote() : null, showReport ? r.getReportedAt() : null);
    }

    /** Mã đơn ứng tuyển (applications = true) hoặc mã lần chốt (false) của các đánh giá. */
    private static Set<Long> ids(List<Review> list, boolean applications) {
        return list.stream()
                .map(r -> applications
                        ? (r.getApplication() == null ? null : r.getApplication().getId())
                        : (r.getPick() == null ? null : r.getPick().getId()))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
