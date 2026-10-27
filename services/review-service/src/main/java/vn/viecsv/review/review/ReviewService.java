package vn.viecsv.review.review;

import java.io.IOException;
import java.io.InputStream;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.storage.FileStorage;
import vn.viecsv.review.review.Review.ReviewDirection;
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.CompanyRepository;
import vn.viecsv.review.user.Student;
import vn.viecsv.review.work.Work;
import vn.viecsv.review.work.WorkRepository;

/**
 * Đánh giá sau khi làm việc (UC22), hai chiều, có các cơ chế chống đánh giá sai sự thật
 * (tham khảo Upwork, Airbnb, Glassdoor).
 *
 * Một "lần làm việc" (Work) là một đơn ứng tuyển đã được nhận (recruitment-service báo qua sự kiện recruitment.work),
 * hoặc một lần chốt ứng viên trước đây.
 * - Làm xong: nhà tuyển dụng bấm "Xác nhận đã làm xong". Nhà tuyển dụng không xác nhận sau 14 ngày kể từ lúc nhận
 *   thì sinh viên tự xác nhận được.
 * - Nhà tuyển dụng xác nhận mà sinh viên chưa đi làm thì sinh viên bấm "Tôi chưa đi làm": đánh giá của nhà tuyển
 *   dụng bị tạm giữ, quản trị viên xem xét. Quản trị viên thấy sinh viên đúng là chưa đi làm thì đánh giá đó bị gỡ.
 * - Từ lúc làm xong, hai bên có 14 ngày để đánh giá. Đánh giá mù hai chiều: chỉ công bố khi cả hai bên đã gửi,
 *   hoặc khi hết 14 ngày (xem ReviewVisibility).
 * - Mỗi đánh giá gồm số sao chung, hai tiêu chí riêng và nhận xét; chấm 1–2 sao thì nhận xét tối thiểu 30 ký tự.
 *   Gửi rồi không sửa được.
 * - Người bị đánh giá viết được một phản hồi công khai dưới đánh giá (giống Glassdoor), và báo cáo đánh giá sai
 *   cho quản trị viên kèm ảnh minh chứng.
 * - Điểm trung bình chỉ hiện khi đã có từ 3 đánh giá.
 *
 * Ai xem được gì:
 * - Đánh giá về sinh viên: chính sinh viên đó, mọi nhà tuyển dụng và quản trị viên (không công khai cho khách).
 * - Đánh giá về nhà tuyển dụng: công khai trên trang công ty, không hiện tên sinh viên viết.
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
            @NotNull(message = "Vui lòng chấm đủ các tiêu chí.")
            @Min(value = 1, message = "Số sao từ 1 đến 5.") @Max(value = 5, message = "Số sao từ 1 đến 5.")
            Integer criterion1,
            @NotNull(message = "Vui lòng chấm đủ các tiêu chí.")
            @Min(value = 1, message = "Số sao từ 1 đến 5.") @Max(value = 5, message = "Số sao từ 1 đến 5.")
            Integer criterion2,
            @Size(max = 1000, message = "Nhận xét tối đa 1000 ký tự.")
            String comment) {
    }

    public record HideRequest(@Size(max = 500, message = "Lý do tối đa 500 ký tự.") String reason) {
    }

    public record ReportRequest(
            @NotBlank(message = "Vui lòng nêu lý do báo cáo.")
            @Size(min = 10, max = 1000, message = "Nội dung báo cáo từ 10 đến 1000 ký tự.")
            String reason) {
    }

    public record ReplyRequest(
            @NotBlank(message = "Vui lòng nhập nội dung phản hồi.")
            @Size(min = 5, max = 500, message = "Phản hồi từ 5 đến 500 ký tự.")
            String content) {
    }

    /** Sinh viên cho biết chưa đi làm: lần làm việc nào và lời giải thích. */
    public record DisputeRequest(
            Long applicationId,
            Long pickId,
            @NotBlank(message = "Vui lòng cho biết vì sao bạn chưa đi làm.")
            @Size(min = 10, max = 500, message = "Lời giải thích từ 10 đến 500 ký tự.")
            String note) {
    }

    /** Quản trị viên kết luận tranh chấp: worked = sinh viên có đi làm (nhà tuyển dụng đúng). */
    public record ResolveRequest(
            @NotNull(message = "Vui lòng chọn kết luận.") Boolean worked,
            @Size(max = 500, message = "Ghi chú tối đa 500 ký tự.") String note) {
    }

    /** Một ảnh minh chứng để trả về cho trình duyệt. */
    public record Evidence(Resource content, MediaType type) {
    }

    /**
     * @param authorName  tên người viết; null khi không được hiện (đánh giá của sinh viên về nhà tuyển dụng)
     * @param context     việc mà đánh giá nói tới (tên tin tuyển dụng)
     * @param criterion1  tiêu chí 1 (to_student: đúng giờ; to_employer: trả lương đúng hẹn), null với đánh giá cũ
     * @param criterion2  tiêu chí 2 (to_student: thái độ; to_employer: công việc đúng mô tả)
     * @param reply       phản hồi công khai của người bị đánh giá
     * @param published   đã công bố (cả hai bên đã đánh giá, hoặc hết hạn đánh giá)
     * @param publishAt   chưa công bố thì là lúc sẽ tự công bố (hết hạn đánh giá)
     * @param held        đánh giá của nhà tuyển dụng đang tạm giữ vì sinh viên cho biết chưa đi làm
     * @param reportState  tình trạng báo cáo (pending / removed / kept), chỉ trả cho người bị đánh giá và quản trị viên
     * @param reportReason lý do người bị đánh giá nêu khi báo cáo
     * @param reportNote   ghi chú của quản trị viên khi giữ lại đánh giá
     * @param reportImages số ảnh minh chứng kèm báo cáo (tải từng ảnh qua /api/reviews/{id}/report-images/{thứ tự})
     */
    public record ReviewView(Long id, String direction, int rating, Integer criterion1, Integer criterion2,
                             String comment, Instant createdAt,
                             Long authorId, String authorName, Long subjectId, String subjectName, String context,
                             String reply, Instant repliedAt, boolean published, Instant publishAt, boolean held,
                             boolean hidden, String hiddenReason,
                             String reportState, String reportReason, String reportNote, Instant reportedAt,
                             int reportImages) {
    }

    /**
     * Điểm và các đánh giá đang hiển thị về một người. average, criterion1, criterion2 là null khi chưa đủ 3 đánh giá.
     */
    public record Summary(Double average, long count, Double criterion1, Double criterion2, List<ReviewView> items) {
    }

    /** Một lần làm việc: gửi đúng một trong hai, applicationId (đơn đã được nhận) hoặc pickId (lần chốt ứng viên). */
    public record WorkRef(Long applicationId, Long pickId) {
    }

    /**
     * Một lần làm việc chưa được người đang xem đánh giá.
     *
     * @param kind            application hoặc pick
     * @param ready           đánh giá được ngay (đã làm xong, còn hạn, không vướng tranh chấp)
     * @param doneBy          ai xác nhận làm xong: employer / student; null khi chưa
     * @param deadline        hạn cuối để đánh giá
     * @param selfConfirmFrom lúc sinh viên được tự xác nhận làm xong (khi nhà tuyển dụng chưa xác nhận)
     * @param canSelfConfirm  sinh viên tự xác nhận được ngay
     * @param canDispute      sinh viên bấm "Tôi chưa đi làm" được
     * @param partnerReviewed bên kia đã đánh giá (chưa cho xem nội dung)
     * @param disputeState    pending (chờ quản trị viên) / worked / not_worked; null khi không có tranh chấp
     */
    public record Engagement(String kind, Long id, Long partnerId, String partnerName, String context, Instant since,
                             boolean ready, String doneBy, Instant deadline, Instant selfConfirmFrom,
                             boolean canSelfConfirm, boolean canDispute, boolean partnerReviewed,
                             String disputeState, String disputeNote, String disputeAdminNote) {
    }

    /** Trang "Đánh giá" của một tài khoản: đánh giá nhận được, các lần làm việc chờ đánh giá, đánh giá đã viết. */
    public record Board(Summary received, List<Engagement> pending, List<ReviewView> given) {
    }

    /** Một tranh chấp "đã làm xong" cho quản trị viên xem, kèm đánh giá nhà tuyển dụng đã viết (nếu có). */
    public record Dispute(Long workId, Long companyId, String companyName, Long studentId, String studentName,
                          String context, Instant since, Instant employerDoneAt, Instant disputedAt, String disputeNote,
                          String result, Instant resolvedAt, String adminNote, ReviewView employerReview) {
    }

    private static final int MAX_EVIDENCE = 3;
    private static final long MAX_EVIDENCE_BYTES = 5L * 1024 * 1024;
    private static final String EVIDENCE_PREFIX = "recruitment/review-report/";
    /** Chấm từ chừng này sao trở xuống thì phải nêu lý do. */
    private static final int LOW_RATING = 2;
    private static final int LOW_RATING_MIN_COMMENT = 30;
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    /** Mốc chung khi dựng nhiều đánh giá: lần làm việc nào đã có đủ hai chiều, và thời điểm hiện tại. */
    private record Ctx(Set<Long> bothSides, Instant now) {
    }

    private final ReviewRepository reviews;
    private final WorkRepository works;
    private final CompanyRepository companies;
    private final Notifications notifications;
    private final FileStorage storage;
    private final ReviewVisibility visibility;

    public ReviewService(ReviewRepository reviews, WorkRepository works, CompanyRepository companies,
                         Notifications notifications, FileStorage storage, ReviewVisibility visibility) {
        this.storage = storage;
        this.reviews = reviews;
        this.works = works;
        this.companies = companies;
        this.notifications = notifications;
        this.visibility = visibility;
    }

    // ---------------------------------------------------------------- trang đánh giá

    /** Trang "Đánh giá" của nhà tuyển dụng (employer = true) hoặc sinh viên. */
    @Transactional(readOnly = true)
    public Board board(Long userId, boolean employer) {
        Instant now = Instant.now();
        List<Review> given = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_student)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_employer);
        List<Review> aboutMe = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_employer)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, ReviewDirection.to_student);
        Set<Long> done = given.stream().map(r -> r.getWork().getId()).collect(Collectors.toSet());
        // Bên kia đã đánh giá ở lần làm việc nào (kể cả chưa công bố), để nhắc "bên kia đã đánh giá bạn"
        Set<Long> partnerReviewed = aboutMe.stream().map(r -> r.getWork().getId()).collect(Collectors.toSet());

        List<Engagement> pending = (employer ? works.findByCompany_UserIdOrderBySinceDesc(userId)
                : works.findByStudent_UserIdOrderBySinceDesc(userId)).stream()
                .filter(w -> !done.contains(w.getId()) && !w.isNotWorked())
                // Hết hạn đánh giá thì thôi không nhắc nữa
                .filter(w -> !w.isDone() || w.isDisputePending() || now.isBefore(w.reviewDeadline()))
                .map(w -> engagement(w, employer, partnerReviewed.contains(w.getId()), now))
                // Lần nào đánh giá được ngay thì lên đầu
                .sorted(Comparator.comparing(Engagement::ready).reversed()
                        .thenComparing(Comparator.comparing(Engagement::since).reversed()))
                .toList();

        List<Review> all = new ArrayList<>(given);
        all.addAll(aboutMe);
        Ctx ctx = new Ctx(visibility.bothSides(all), now);
        // Nhà tuyển dụng không thấy tên sinh viên đã đánh giá mình
        return new Board(summary(aboutMe, ctx, !employer, true), pending,
                given.stream().map(r -> view(r, ctx, true, false)).toList());
    }

    // ---------------------------------------------------------------- xác nhận đã làm xong

    /**
     * Nhà tuyển dụng xác nhận sinh viên đã làm xong lần làm việc này. Từ lúc đó hai bên có 14 ngày để đánh giá;
     * sinh viên được hỏi có đúng là đã đi làm không. Xác nhận rồi không rút lại; bấm lại lần nữa không lỗi.
     */
    @Transactional
    public Engagement confirm(Long companyId, WorkRef ref) {
        Work w = work(companyId, true, ref);
        Instant now = Instant.now();
        if (!w.isDone()) {
            w.confirmDone(now);
            notifications.notify(w.getStudent().getUserId(), "work_confirmed", "Nhà tuyển dụng xác nhận bạn đã làm xong",
                    w.getCompany().getCompanyName() + " xác nhận bạn đã làm xong \"" + w.getContext()
                            + "\". Nếu đúng, hãy đánh giá nhà tuyển dụng trước ngày " + DAY.format(w.reviewDeadline())
                            + ". Nếu bạn chưa đi làm, hãy bấm \"Tôi chưa đi làm\" ở mục Đánh giá.", "/student/reviews");
        }
        return engagement(w, true, reviews.existsByDirectionAndWork_Id(ReviewDirection.to_employer, w.getId()), now);
    }

    /**
     * Sinh viên tự xác nhận đã làm xong, khi đã quá 14 ngày kể từ lúc được nhận mà nhà tuyển dụng chưa xác nhận.
     * Để nhà tuyển dụng không thể chặn sinh viên đánh giá bằng cách không bao giờ xác nhận.
     */
    @Transactional
    public Engagement confirmByStudent(Long studentId, WorkRef ref) {
        Work w = work(studentId, false, ref);
        Instant now = Instant.now();
        if (!w.isDone()) {
            if (now.isBefore(w.selfConfirmFrom())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn tự xác nhận được từ ngày " + DAY.format(w.selfConfirmFrom())
                        + " nếu nhà tuyển dụng vẫn chưa xác nhận.", "SELF_CONFIRM_TOO_EARLY");
            }
            w.confirmDoneByStudent(now);
            notifications.notify(w.getCompany().getUserId(), "work_self_confirmed", "Sinh viên xác nhận đã làm xong",
                    w.getStudent().getFullName() + " xác nhận đã làm xong \"" + w.getContext()
                            + "\" vì bạn chưa xác nhận sau 14 ngày. Hai bên đánh giá nhau được tới ngày "
                            + DAY.format(w.reviewDeadline()) + ".", "/employer/reviews");
        }
        return engagement(w, false, reviews.existsByDirectionAndWork_Id(ReviewDirection.to_student, w.getId()), now);
    }

    /**
     * Sinh viên cho biết chưa đi làm dù nhà tuyển dụng đã xác nhận làm xong. Đánh giá của nhà tuyển dụng (nếu có)
     * bị tạm giữ, hai bên tạm chưa đánh giá được cho tới khi quản trị viên xem xét.
     */
    @Transactional
    public Engagement dispute(Long studentId, DisputeRequest req) {
        Work w = work(studentId, false, new WorkRef(req.applicationId(), req.pickId()));
        Instant now = Instant.now();
        if (reviews.existsByDirectionAndWork_Id(ReviewDirection.to_employer, w.getId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Bạn đã đánh giá lần làm việc này nên không phản đối được nữa.");
        }
        if (!w.canDispute(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, w.getDisputedAt() != null
                    ? "Bạn đã báo chưa đi làm cho lần làm việc này rồi."
                    : "Chỉ phản đối được khi nhà tuyển dụng đã xác nhận làm xong và còn hạn đánh giá.");
        }
        String note = req.note().trim();
        w.dispute(note, now);
        notifications.notify(w.getCompany().getUserId(), "work_disputed", "Sinh viên cho biết chưa đi làm",
                w.getStudent().getFullName() + " cho biết chưa đi làm \"" + w.getContext()
                        + "\" dù bạn đã xác nhận làm xong. Quản trị viên sẽ xem xét; trong lúc đó đánh giá của bạn tạm chưa hiển thị.",
                "/employer/reviews");
        notifications.notifyAdmins("work_disputed", "Có tranh chấp \"đã làm xong\"",
                w.getStudent().getFullName() + " cho biết chưa đi làm \"" + w.getContext() + "\" tại "
                        + w.getCompany().getCompanyName() + ". Lời giải thích: "
                        + (note.length() > 200 ? note.substring(0, 200) + "…" : note), "/admin/reviews?tab=disputes");
        return engagement(w, false, false, now);
    }

    // ---------------------------------------------------------------- viết đánh giá

    /** Viết đánh giá cho một lần làm việc đã làm xong, trong hạn 14 ngày. */
    @Transactional
    public ReviewView review(Long userId, boolean employer, ReviewRequest req) {
        Work w = work(userId, employer, new WorkRef(req.applicationId(), req.pickId()));
        Instant now = Instant.now();
        ReviewDirection direction = employer ? ReviewDirection.to_student : ReviewDirection.to_employer;
        ReviewDirection other = employer ? ReviewDirection.to_employer : ReviewDirection.to_student;
        if (reviews.existsByDirectionAndWork_Id(direction, w.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã đánh giá cho lần làm việc này rồi.");
        }
        if (!w.isDone()) {
            throw new ApiException(HttpStatus.FORBIDDEN, employer
                    ? "Hãy xác nhận sinh viên đã làm xong công việc rồi mới đánh giá."
                    : "Bạn đánh giá được sau khi nhà tuyển dụng xác nhận bạn đã làm xong công việc.", "WORK_NOT_CONFIRMED");
        }
        if (w.isDisputePending()) {
            throw new ApiException(HttpStatus.CONFLICT, "Lần làm việc này đang chờ quản trị viên xem xét (sinh viên cho biết chưa đi làm).",
                    "WORK_DISPUTED");
        }
        if (w.isNotWorked()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quản trị viên xác định sinh viên chưa đi làm nên lần làm việc này không được đánh giá.");
        }
        if (!w.isReviewOpen(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đã hết hạn đánh giá (14 ngày sau khi làm xong).", "REVIEW_CLOSED");
        }
        String comment = blankToNull(req.comment());
        if (req.rating() <= LOW_RATING && (comment == null || comment.length() < LOW_RATING_MIN_COMMENT)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chấm " + req.rating() + " sao thì vui lòng nêu rõ lý do (tối thiểu "
                    + LOW_RATING_MIN_COMMENT + " ký tự), để đánh giá công bằng và có ích cho người khác.", "COMMENT_REQUIRED");
        }
        Review saved = reviews.save(new Review(direction, w, req.rating(), req.criterion1(), req.criterion2(), comment, now));

        Long partner = employer ? w.getStudent().getUserId() : w.getCompany().getUserId();
        String partnerPage = employer ? "/student/reviews" : "/employer/reviews";
        String myPage = employer ? "/employer/reviews" : "/student/reviews";
        if (reviews.existsByDirectionAndWork_Id(other, w.getId())) {
            // Cả hai bên đã đánh giá: công bố cùng lúc
            notifications.notify(partner, "review_published", "Đánh giá đã được công bố",
                    "Hai bên đã đánh giá nhau cho \"" + w.getContext() + "\". Bạn xem được đánh giá về mình ở mục Đánh giá.", partnerPage);
            notifications.notify(userId, "review_published", "Đánh giá đã được công bố",
                    "Hai bên đã đánh giá nhau cho \"" + w.getContext() + "\". Bạn xem được đánh giá về mình ở mục Đánh giá.", myPage);
        } else {
            // Không nêu số sao: bên kia chỉ xem được sau khi tự đánh giá hoặc khi hết hạn
            String who = employer ? w.getCompany().getCompanyName() : "Một sinh viên";
            notifications.notify(partner, "review_received", employer ? "Bạn có đánh giá mới" : "Doanh nghiệp có đánh giá mới",
                    who + " đã đánh giá " + (employer ? "bạn" : "doanh nghiệp") + " cho \"" + w.getContext()
                            + "\". Đánh giá sẽ hiện khi bạn đánh giá lại, hoặc sau ngày " + DAY.format(w.reviewDeadline()) + ".",
                    partnerPage);
        }
        return view(saved, new Ctx(visibility.bothSides(List.of(saved)), now), true, false);
    }

    // ---------------------------------------------------------------- phản hồi

    /** Người bị đánh giá viết một phản hồi công khai dưới đánh giá đã công bố. Viết một lần, không sửa. */
    @Transactional
    public ReviewView reply(Long userId, Long reviewId, String content) {
        Instant now = Instant.now();
        Review r = reviews.findById(reviewId)
                .filter(x -> x.subjectId().equals(userId) && !x.isHidden())
                .filter(x -> ReviewVisibility.published(x, visibility.bothSides(List.of(x)), now))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá."));
        if (r.getReply() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã phản hồi đánh giá này rồi.");
        }
        r.reply(content.trim(), now);
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        notifications.notify(r.authorId(), "review_reply", "Có phản hồi cho đánh giá của bạn",
                (toStudent ? r.getStudent().getFullName() : r.getCompany().getCompanyName())
                        + " đã phản hồi đánh giá của bạn cho \"" + r.context() + "\".",
                toStudent ? "/employer/reviews" : "/student/reviews");
        return view(r, new Ctx(visibility.bothSides(List.of(r)), now), toStudent, true);
    }

    // ---------------------------------------------------------------- lần làm việc

    /**
     * Tìm một lần làm việc và kiểm tra nó thuộc về người đang thao tác. Web gửi mã gốc bên recruitment-service:
     * applicationId (đơn ứng tuyển đã được nhận) hoặc pickId (lần chốt ứng viên trước đây).
     */
    private Work work(Long userId, boolean employer, WorkRef ref) {
        if (ref == null || (ref.applicationId() == null) == (ref.pickId() == null)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thiếu thông tin lần làm việc.");
        }
        Work w = ref.applicationId() != null
                ? works.findByKindAndSourceId(Work.APPLICATION, ref.applicationId()).orElse(null)
                : works.findByKindAndSourceId(Work.PICK, ref.pickId()).orElse(null);
        Long owner = w == null ? null : employer ? w.getCompany().getUserId() : w.getStudent().getUserId();
        if (!Objects.equals(owner, userId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lần làm việc.");
        }
        return w;
    }

    private static Engagement engagement(Work w, boolean employer, boolean partnerReviewed, Instant now) {
        String doneBy = w.getEmployerDoneAt() != null ? "employer" : w.getStudentDoneAt() != null ? "student" : null;
        String disputeState = w.getDisputedAt() == null ? null : w.isDisputePending() ? "pending" : w.getDisputeResult();
        return new Engagement(w.getKind(), w.getSourceId(),
                employer ? w.getStudent().getUserId() : w.getCompany().getUserId(),
                employer ? w.getStudent().getFullName() : w.getCompany().getCompanyName(),
                w.getContext(), w.getSince(), w.isReviewOpen(now), doneBy, w.reviewDeadline(),
                w.isDone() ? null : w.selfConfirmFrom(),
                !employer && !w.isDone() && !now.isBefore(w.selfConfirmFrom()),
                !employer && w.canDispute(now),
                partnerReviewed, disputeState, w.getDisputeNote(), w.getDisputeAdminNote());
    }

    // ---------------------------------------------------------------- tranh chấp "đã làm xong" (quản trị viên)

    /** Tranh chấp theo tình trạng: pending (chờ xem xét, cũ nhất trước) hoặc resolved (đã kết luận). */
    @Transactional(readOnly = true)
    public List<Dispute> disputes(String state) {
        List<Work> list = "resolved".equals(state)
                ? works.findByDisputeResolvedAtIsNotNullOrderByDisputeResolvedAtDesc()
                : works.findByDisputedAtIsNotNullAndDisputeResolvedAtIsNullOrderByDisputedAtAsc();
        Instant now = Instant.now();
        return list.stream().map(w -> toDispute(w, now)).toList();
    }

    /**
     * Quản trị viên kết luận tranh chấp. worked: sinh viên có đi làm, đánh giá của nhà tuyển dụng được giải phóng và
     * hai bên có thêm 14 ngày để đánh giá. not worked: đánh giá của nhà tuyển dụng bị gỡ, lần làm việc không được đánh giá.
     */
    @Transactional
    public Dispute resolve(Long adminId, Long workId, ResolveRequest req) {
        Work w = works.findById(workId).filter(Work::isDisputePending)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tranh chấp đang chờ xem xét."));
        Instant now = Instant.now();
        String note = blankToNull(req.note());
        boolean worked = req.worked();
        w.resolveDispute(adminId, worked, note, now);
        String suffix = note != null ? " Ghi chú: " + note : "";
        if (worked) {
            String until = DAY.format(w.reviewDeadline());
            notifications.notify(w.getStudent().getUserId(), "dispute_resolved", "Kết quả xem xét \"đã làm xong\"",
                    "Quản trị viên xác định bạn đã làm việc \"" + w.getContext() + "\" tại " + w.getCompany().getCompanyName()
                            + ". Hai bên đánh giá nhau được tới ngày " + until + "." + suffix, "/student/reviews");
            notifications.notify(w.getCompany().getUserId(), "dispute_resolved", "Kết quả xem xét \"đã làm xong\"",
                    "Quản trị viên xác định " + w.getStudent().getFullName() + " đã làm việc \"" + w.getContext()
                            + "\". Đánh giá của bạn được giữ; hai bên đánh giá nhau được tới ngày " + until + "." + suffix,
                    "/employer/reviews");
        } else {
            reviews.findByWork_Id(w.getId()).stream()
                    .filter(r -> r.getDirection() == ReviewDirection.to_student && !r.isHidden())
                    .forEach(r -> r.hide(adminId, "Sinh viên chưa đi làm việc này (quản trị viên đã xem xét).", now));
            notifications.notify(w.getStudent().getUserId(), "dispute_resolved", "Kết quả xem xét \"đã làm xong\"",
                    "Quản trị viên xác định bạn chưa đi làm việc \"" + w.getContext()
                            + "\". Đánh giá của nhà tuyển dụng cho lần này (nếu có) đã bị gỡ." + suffix, "/student/reviews");
            notifications.notify(w.getCompany().getUserId(), "dispute_resolved", "Kết quả xem xét \"đã làm xong\"",
                    "Quản trị viên xác định " + w.getStudent().getFullName() + " chưa đi làm việc \"" + w.getContext()
                            + "\". Lần làm việc này không được đánh giá, đánh giá của bạn (nếu có) đã bị gỡ." + suffix,
                    "/employer/reviews");
        }
        return toDispute(w, now);
    }

    private Dispute toDispute(Work w, Instant now) {
        List<Review> list = reviews.findByWork_Id(w.getId());
        Ctx ctx = new Ctx(visibility.bothSides(list), now);
        ReviewView employerReview = list.stream().filter(r -> r.getDirection() == ReviewDirection.to_student)
                .findFirst().map(r -> view(r, ctx, true, false)).orElse(null);
        return new Dispute(w.getId(), w.getCompany().getUserId(), w.getCompany().getCompanyName(),
                w.getStudent().getUserId(), w.getStudent().getFullName(), w.getContext(), w.getSince(),
                w.getEmployerDoneAt(), w.getDisputedAt(), w.getDisputeNote(), w.getDisputeResult(),
                w.getDisputeResolvedAt(), w.getDisputeAdminNote(), employerReview);
    }

    // ---------------------------------------------------------------- báo cáo đánh giá

    /**
     * Người bị đánh giá báo cáo một đánh giá về mình cho quản trị viên. Mỗi đánh giá chỉ báo cáo một lần;
     * đánh giá vẫn hiển thị cho tới khi quản trị viên quyết định.
     */
    @Transactional
    public ReviewView report(Long userId, Long reviewId, String reason, List<MultipartFile> images) {
        String why = reason == null ? "" : reason.trim();
        if (why.length() < 10 || why.length() > 1000) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Nội dung báo cáo từ 10 đến 1000 ký tự.");
        }
        List<MultipartFile> files = images == null ? List.of() : images.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (files.size() > MAX_EVIDENCE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Gửi kèm tối đa " + MAX_EVIDENCE + " ảnh minh chứng.");
        }
        // Kiểm tra mọi ảnh trước khi lưu, để không lưu dở dang khi có một ảnh sai
        List<String> types = files.stream().map(ReviewService::imageType).toList();

        Instant now = Instant.now();
        // Chỉ báo cáo được đánh giá đã công bố (đánh giá chưa công bố thì người bị đánh giá chưa thấy)
        Review r = reviews.findById(reviewId)
                .filter(x -> x.subjectId().equals(userId) && !x.isHidden())
                .filter(x -> ReviewVisibility.published(x, visibility.bothSides(List.of(x)), now))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đánh giá."));
        if (r.getReportedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã báo cáo đánh giá này rồi. Quản trị viên sẽ xem xét.");
        }
        List<String> keys = new ArrayList<>();
        for (int i = 0; i < files.size(); i++) {
            String type = types.get(i);
            String key = EVIDENCE_PREFIX + reviewId + "/" + UUID.randomUUID() + "." + type.substring(type.indexOf('/') + 1);
            try (InputStream in = files.get(i).getInputStream()) {
                storage.save(key, in);
            } catch (IOException e) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh minh chứng, vui lòng thử lại.");
            }
            keys.add(key);
        }
        r.report(why, keys, now);
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        notifications.notifyAdmins("review_reported", "Có đánh giá bị báo cáo",
                (toStudent ? r.getStudent().getFullName() : r.getCompany().getCompanyName())
                        + " báo cáo một đánh giá " + r.getRating() + "/5 sao"
                        + (keys.isEmpty() ? "" : ", kèm " + keys.size() + " ảnh minh chứng")
                        + ". Lý do: " + (why.length() > 200 ? why.substring(0, 200) + "…" : why), "/admin/reviews");
        return view(r, new Ctx(visibility.bothSides(List.of(r)), now), toStudent, true);
    }

    /**
     * Một ảnh minh chứng của báo cáo. Chỉ quản trị viên và chính người đã báo cáo xem được,
     * vì ảnh có thể chứa tin nhắn riêng hoặc thông tin cá nhân.
     *
     * @param index thứ tự ảnh, từ 0
     */
    @Transactional(readOnly = true)
    public Evidence evidence(Long viewerId, String viewerRole, Long reviewId, int index) {
        Review r = reviews.findById(reviewId)
                .filter(x -> "admin".equals(viewerRole) || x.subjectId().equals(viewerId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh minh chứng."));
        List<String> keys = r.reportImageKeys();
        if (index < 0 || index >= keys.size()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh minh chứng.");
        }
        String key = keys.get(index);
        MediaType type = key.endsWith(".png") ? MediaType.IMAGE_PNG
                : key.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return new Evidence(storage.load(key), type);
    }

    /** Nhận JPG, PNG, WebP, mỗi ảnh tối đa 5 MB. Xác định loại bằng các byte đầu của file, không tin vào tên file. */
    private static String imageType(MultipartFile file) {
        if (file.getSize() > MAX_EVIDENCE_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Mỗi ảnh minh chứng tối đa 5 MB.");
        }
        byte[] head = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(head, 0, head.length);
        } catch (IOException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không đọc được file ảnh.");
        }
        if (read >= 3 && (head[0] & 0xFF) == 0xFF && (head[1] & 0xFF) == 0xD8 && (head[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (read >= 8 && (head[0] & 0xFF) == 0x89 && head[1] == 'P' && head[2] == 'N' && head[3] == 'G') {
            return "image/png";
        }
        if (read >= 12 && head[0] == 'R' && head[1] == 'I' && head[2] == 'F' && head[3] == 'F'
                && head[8] == 'W' && head[9] == 'E' && head[10] == 'B' && head[11] == 'P') {
            return "image/webp";
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Ảnh minh chứng chỉ nhận JPG, PNG hoặc WebP.");
    }

    // ---------------------------------------------------------------- xem đánh giá về người khác

    /** Đánh giá về một sinh viên. Sinh viên chỉ xem được của chính mình; nhà tuyển dụng, quản trị viên xem được mọi người. */
    @Transactional(readOnly = true)
    public Summary studentSummary(Long viewerId, String viewerRole, Long studentId) {
        if ("student".equals(viewerRole) && !Objects.equals(viewerId, studentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không xem được đánh giá của sinh viên khác.");
        }
        List<Review> list = reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(studentId, ReviewDirection.to_student);
        return summary(list, new Ctx(visibility.bothSides(list), Instant.now()), true, false);
    }

    /** Đánh giá về một nhà tuyển dụng, công khai, không hiện tên sinh viên viết. */
    @Transactional(readOnly = true)
    public Summary companySummary(Long companyId) {
        if (!companies.existsById(companyId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng.");
        }
        List<Review> list = reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(companyId, ReviewDirection.to_employer);
        return summary(list, new Ctx(visibility.bothSides(list), Instant.now()), false, false);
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
        Ctx ctx = new Ctx(visibility.bothSides(list), Instant.now());
        return list.stream().map(r -> view(r, ctx, true, true)).toList();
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
        return view(r, new Ctx(visibility.bothSides(List.of(r)), Instant.now()), true, true);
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
        return view(r, new Ctx(visibility.bothSides(List.of(r)), Instant.now()), true, true);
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

    /** Chỉ tính các đánh giá đang hiển thị: đã công bố và chưa bị gỡ. */
    private static Summary summary(List<Review> all, Ctx ctx, boolean showAuthor, boolean showReport) {
        List<Review> visible = all.stream()
                .filter(r -> !r.isHidden() && ReviewVisibility.published(r, ctx.bothSides(), ctx.now())).toList();
        return new Summary(ReviewVisibility.average(visible.stream().map(Review::getRating).toList()), visible.size(),
                ReviewVisibility.average(visible.stream().map(Review::getCriterion1).toList()),
                ReviewVisibility.average(visible.stream().map(Review::getCriterion2).toList()),
                visible.stream().map(r -> view(r, ctx, showAuthor, showReport)).toList());
    }

    /**
     * showAuthor = false: giấu người viết (đánh giá của sinh viên về nhà tuyển dụng khi hiển thị công khai).
     * showReport = true: kèm tình trạng báo cáo, chỉ dùng khi trả cho người bị đánh giá hoặc quản trị viên.
     */
    private static ReviewView view(Review r, Ctx ctx, boolean showAuthor, boolean showReport) {
        boolean toStudent = r.getDirection() == ReviewDirection.to_student;
        Company c = r.getCompany();
        Student s = r.getStudent();
        boolean author = showAuthor || toStudent;
        boolean published = ReviewVisibility.published(r, ctx.bothSides(), ctx.now());
        return new ReviewView(r.getId(), r.getDirection().name(), r.getRating(), r.getCriterion1(), r.getCriterion2(),
                r.getComment(), r.getCreatedAt(),
                author ? r.authorId() : null,
                author ? (toStudent ? c.getCompanyName() : s.getFullName()) : null,
                toStudent ? s.getUserId() : c.getUserId(),
                toStudent ? s.getFullName() : c.getCompanyName(),
                r.context(), r.getReply(), r.getRepliedAt(),
                published, published ? null : r.getWork().reviewDeadline(), ReviewVisibility.held(r),
                r.isHidden(), r.getHiddenReason(),
                showReport ? r.reportState() : null, showReport ? r.getReportReason() : null,
                showReport ? r.getReportNote() : null, showReport ? r.getReportedAt() : null,
                showReport ? r.reportImageKeys().size() : 0);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
