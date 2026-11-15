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
 * Đánh giá sau khi làm việc (UC22), hai chiều: nhà tuyển dụng đánh giá sinh viên và sinh viên đánh giá nhà tuyển dụng.
 *
 * Một "lần làm việc" (Work) là một đơn ứng tuyển đã được nhận (recruitment-service báo qua sự kiện recruitment.work),
 * hoặc một lần chốt ứng viên trước đây.
 * - Làm xong: nhà tuyển dụng bấm "Xác nhận đã làm xong", không bấm thì 14 ngày sau khi nhận tự coi là làm xong.
 * - Từ lúc làm xong, mỗi bên có 14 ngày để đánh giá bên kia. Đánh giá hiện ngay, không chờ bên kia.
 * - Mỗi đánh giá gồm số sao chung, hai tiêu chí và nhận xét. Chấm 1-2 sao (cả hai bên) thì nhận xét tối thiểu
 *   30 ký tự và bắt buộc kèm 1-3 ảnh minh chứng, chấm từ 3 sao thì không cần ảnh. Gửi rồi không sửa được.
 * - Người bị đánh giá viết được một phản hồi công khai dưới đánh giá. Đánh giá từ 3 sao trở xuống thì người bị đánh giá
 *   báo cáo được cho quản trị viên là sai sự thật, kèm tường thuật và tối đa 3 ảnh minh chứng. Quản trị viên gỡ hoặc giữ lại.
 *
 * Ai xem được: đánh giá về sinh viên thì chính sinh viên đó, mọi nhà tuyển dụng và quản trị viên xem được.
 * Đánh giá về nhà tuyển dụng công khai ở trang công ty (không hiện tên sinh viên viết).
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
     * @param reportState  tình trạng báo cáo (pending / removed / kept), chỉ trả cho người bị đánh giá và quản trị viên
     * @param reportReason lý do người bị đánh giá nêu khi báo cáo
     * @param reportNote   ghi chú của quản trị viên khi giữ lại đánh giá
     * @param reportImages số ảnh minh chứng kèm báo cáo (tải từng ảnh qua /api/reviews/{id}/report-images/{thứ tự})
     * @param evidenceImages số ảnh minh chứng gửi kèm đánh giá thấp (tải qua /api/reviews/{id}/evidence-images/{thứ tự}),
     *                       công khai cùng đánh giá
     */
    public record ReviewView(Long id, String direction, int rating, Integer criterion1, Integer criterion2,
                             String comment, Instant createdAt,
                             Long authorId, String authorName, Long subjectId, String subjectName, String context,
                             String reply, Instant repliedAt, boolean published, Instant publishAt,
                             boolean hidden, String hiddenReason,
                             String reportState, String reportReason, String reportNote, Instant reportedAt,
                             int reportImages, int evidenceImages) {
    }

    /**
     * Điểm và các đánh giá đang hiển thị về một người. average là null khi chưa có đánh giá; criterion1, criterion2 là null khi chưa có đánh giá nào chấm tiêu chí.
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
     * @param ready            đánh giá được ngay (đã làm xong, còn hạn)
     * @param confirmed        mình đã bấm "Đã làm xong"
     * @param partnerConfirmed bên kia đã bấm "Đã làm xong"
     * @param doneAt           lúc làm xong; mới một bên bấm thì là lúc bên kia hết hạn bấm theo; chưa ai bấm thì null
     * @param deadline         hạn cuối để đánh giá (null khi chưa ai bấm)
     * @param partnerReviewed  bên kia đã đánh giá (chưa cho xem nội dung)
     */
    public record Engagement(String kind, Long id, Long partnerId, String partnerName, String context, Instant since,
                             boolean ready, boolean confirmed, boolean partnerConfirmed, Instant doneAt, Instant deadline,
                             boolean partnerReviewed) {
    }

    /** Trang "Đánh giá" của một tài khoản: đánh giá nhận được, các lần làm việc chờ đánh giá, đánh giá đã viết. */
    public record Board(Summary received, List<Engagement> pending, List<ReviewView> given) {
    }

    private static final int MAX_EVIDENCE = 3;
    private static final long MAX_EVIDENCE_BYTES = 5L * 1024 * 1024;
    private static final String EVIDENCE_PREFIX = "recruitment/review-report/";
    private static final String LOW_EVIDENCE_PREFIX = "review/evidence/";
    /** Chấm từ chừng này sao trở xuống thì phải nêu lý do. */
    private static final int LOW_RATING = 2;
    private static final int LOW_RATING_MIN_COMMENT = 30;
    /** Sinh viên chỉ báo cáo được đánh giá từ chừng này sao trở xuống. */
    private static final int REPORT_MAX_RATING = 3;
    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh"));

    /** Mốc chung khi dựng nhiều đánh giá: thời điểm hiện tại (bothSides chỉ còn để tương thích, không ảnh hưởng việc hiển thị). */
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

    /**
     * Trang "Đánh giá" của một tài khoản: đánh giá nhận được, các lần làm việc chờ mình đánh giá, đánh giá đã viết.
     * employer = true là nhà tuyển dụng (nhận đánh giá của sinh viên, viết đánh giá sinh viên), false là sinh viên.
     */
    @Transactional(readOnly = true)
    public Board board(Long userId, boolean employer) {
        Instant now = Instant.now();
        ReviewDirection received = employer ? ReviewDirection.to_employer : ReviewDirection.to_student;
        ReviewDirection written = employer ? ReviewDirection.to_student : ReviewDirection.to_employer;
        List<Review> aboutMe = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, received)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, received);
        List<Review> given = employer
                ? reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(userId, written)
                : reviews.findByStudent_UserIdAndDirectionOrderByCreatedAtDesc(userId, written);
        Set<Long> done = given.stream().map(r -> r.getWork().getId()).collect(Collectors.toSet());
        Set<Long> partnerDone = aboutMe.stream().map(r -> r.getWork().getId()).collect(Collectors.toSet());
        List<Work> mine = employer ? works.findByCompany_UserIdOrderBySinceDesc(userId) : works.findByStudent_UserIdOrderBySinceDesc(userId);
        List<Engagement> pending = mine.stream()
                .filter(w -> !done.contains(w.getId()) && !w.isNotWorked())
                // Hết hạn đánh giá thì thôi không nhắc nữa (chưa ai bấm "Đã làm xong" thì chưa có hạn)
                .filter(w -> w.reviewDeadline() == null || now.isBefore(w.reviewDeadline()))
                .map(w -> engagement(w, employer, partnerDone.contains(w.getId()), now))
                // Lần nào đánh giá được ngay thì lên đầu
                .sorted(Comparator.comparing(Engagement::ready).reversed()
                        .thenComparing(Comparator.comparing(Engagement::since).reversed()))
                .toList();
        List<Review> both = new java.util.ArrayList<>(aboutMe);
        both.addAll(given);
        Ctx ctx = new Ctx(visibility.bothSides(both), now);
        // Nhà tuyển dụng không thấy tên sinh viên viết đánh giá về mình, sinh viên thấy tên nhà tuyển dụng
        return new Board(summary(aboutMe, ctx, !employer, true), pending,
                given.stream().map(r -> view(r, ctx, true, false, true)).toList());
    }

    // ---------------------------------------------------------------- xác nhận đã làm xong

    /**
     * Một bên (employer = true là nhà tuyển dụng) bấm "Đã làm xong". Bên kia được báo và có 7 ngày để bấm theo, quá hạn
     * thì tự coi như đã bấm. Cả hai đã bấm thì hai bên có 7 ngày để đánh giá nhau. Bấm rồi không rút lại, bấm lại không lỗi.
     */
    @Transactional
    public Engagement confirm(Long userId, boolean employer, WorkRef ref) {
        Work w = work(userId, employer, ref);
        Instant now = Instant.now();
        if (w.isNotWorked()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Lần làm việc này không được đánh giá.");
        }
        if (!w.confirmedBy(employer) && !w.isDone(now)) {
            w.confirmDone(employer, now);
            Long partner = employer ? w.getStudent().getUserId() : w.getCompany().getUserId();
            String who = employer ? w.getCompany().getCompanyName() : w.getStudent().getFullName();
            String link = employer ? "/student/reviews" : "/employer/reviews";
            if (w.isDone(now)) {
                String until = DAY.format(w.reviewDeadline());
                notifications.notify(partner, "work_done", "Hai bên đã xác nhận làm xong",
                        who + " cũng đã xác nhận làm xong \"" + w.getContext() + "\". Hai bên đánh giá nhau được tới hết ngày "
                                + until + ". Đánh giá chỉ hiện khi cả hai cùng đánh giá xong, hoặc khi hết hạn.", link);
            } else {
                String until = DAY.format(w.doneAt());
                notifications.notify(partner, "work_confirmed", who + " xác nhận đã làm xong",
                        who + " xác nhận đã làm xong \"" + w.getContext() + "\". Hãy bấm \"Đã làm xong\" ở mục Đánh giá trước hết ngày "
                                + until + ", quá hạn hệ thống tự xác nhận. Sau đó hai bên có 7 ngày để đánh giá nhau.", link);
            }
        }
        return engagement(w, employer, reviews.existsByDirectionAndWork_Id(
                employer ? ReviewDirection.to_employer : ReviewDirection.to_student, w.getId()), now);
    }

    // ---------------------------------------------------------------- viết đánh giá

    /**
     * Đánh giá bên kia của một lần làm việc đã làm xong, trong hạn 14 ngày: nhà tuyển dụng đánh giá sinh viên,
     * sinh viên đánh giá nhà tuyển dụng. Chấm từ 2 sao trở xuống thì phải gửi kèm 1-3 ảnh minh chứng.
     */
    @Transactional
    public ReviewView review(Long userId, boolean employer, ReviewRequest req, List<MultipartFile> images) {
        List<MultipartFile> files = images == null ? List.of() : images.stream().filter(f -> f != null && !f.isEmpty()).toList();
        if (files.size() > MAX_EVIDENCE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Gửi kèm tối đa " + MAX_EVIDENCE + " ảnh minh chứng.");
        }
        if (req.rating() != null && req.rating() <= LOW_RATING && files.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chấm " + req.rating()
                    + " sao thì vui lòng gửi kèm ảnh minh chứng (tối đa " + MAX_EVIDENCE + " ảnh).", "EVIDENCE_REQUIRED");
        }
        List<String> types = files.stream().map(ReviewService::imageType).toList();
        Work w = work(userId, employer, new WorkRef(req.applicationId(), req.pickId()));
        Instant now = Instant.now();
        ReviewDirection direction = employer ? ReviewDirection.to_student : ReviewDirection.to_employer;
        if (reviews.existsByDirectionAndWork_Id(direction, w.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã đánh giá cho lần làm việc này rồi.");
        }
        if (!w.isDone(now)) {
            throw new ApiException(HttpStatus.FORBIDDEN, employer
                    ? "Hai bên cần xác nhận đã làm xong rồi mới đánh giá được."
                    : "Hai bên cần xác nhận đã làm xong rồi mới đánh giá được.",
                    "WORK_NOT_CONFIRMED");
        }
        if (w.isNotWorked()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quản trị viên xác định sinh viên chưa đi làm nên lần làm việc này không được đánh giá.");
        }
        if (!w.isReviewOpen(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đã hết hạn đánh giá (7 ngày sau khi làm xong).", "REVIEW_CLOSED");
        }
        String comment = blankToNull(req.comment());
        if (req.rating() <= LOW_RATING && (comment == null || comment.length() < LOW_RATING_MIN_COMMENT)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chấm " + req.rating() + " sao thì vui lòng nêu rõ lý do (tối thiểu "
                    + LOW_RATING_MIN_COMMENT + " ký tự), để đánh giá công bằng và có ích cho người khác.", "COMMENT_REQUIRED");
        }
        Review saved = reviews.save(new Review(direction, w, req.rating(), req.criterion1(), req.criterion2(), comment, now));
        if (!files.isEmpty()) {
            saved.attachEvidence(saveImages(LOW_EVIDENCE_PREFIX + saved.getId() + "/", files, types));
        }

        // Đánh giá ẩn tới khi cả hai bên cùng viết, hoặc hết hạn. Thông báo không ghi số sao để không lộ trước
        ReviewDirection other = employer ? ReviewDirection.to_employer : ReviewDirection.to_student;
        boolean bothDone = reviews.existsByDirectionAndWork_Id(other, w.getId());
        Long subject = employer ? w.getStudent().getUserId() : w.getCompany().getUserId();
        Long author = employer ? w.getCompany().getUserId() : w.getStudent().getUserId();
        String subjectLink = employer ? "/student/reviews" : "/employer/reviews";
        String authorLink = employer ? "/employer/reviews" : "/student/reviews";
        String who = employer ? w.getCompany().getCompanyName() : "Sinh viên " + w.getStudent().getFullName();
        if (bothDone) {
            notifications.notify(subject, "review_received", "Đánh giá của hai bên đã được công bố",
                    who + " đã đánh giá bạn cho \"" + w.getContext() + "\". Đánh giá của hai bên giờ đã hiện ở mục Đánh giá."
                            + " Nếu đánh giá không đúng sự thật, bạn có thể báo cáo cho quản trị viên kèm minh chứng.", subjectLink);
            notifications.notify(author, "review_published", "Đánh giá của hai bên đã được công bố",
                    "Cả hai bên đã đánh giá xong \"" + w.getContext() + "\". Đánh giá bên kia viết về bạn đã hiện ở mục Đánh giá.",
                    authorLink);
        } else {
            notifications.notify(subject, "review_received", "Bạn có đánh giá mới",
                    who + " đã đánh giá bạn cho \"" + w.getContext() + "\". Đánh giá sẽ hiện khi bạn đánh giá lại, hoặc sau ngày "
                            + DAY.format(w.reviewDeadline()) + ".", subjectLink);
        }
        return view(saved, new Ctx(bothDone ? Set.of(w.getId()) : Set.of(), now), true, false, true);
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
        return new Engagement(w.getKind(), w.getSourceId(),
                employer ? w.getStudent().getUserId() : w.getCompany().getUserId(),
                employer ? w.getStudent().getFullName() : w.getCompany().getCompanyName(),
                w.getContext(), w.getSince(), w.isReviewOpen(now), w.confirmedBy(employer), w.confirmedBy(!employer),
                w.doneAt(), w.reviewDeadline(), partnerReviewed);
    }

    // ---------------------------------------------------------------- báo cáo đánh giá

    /**
     * Người bị đánh giá (sinh viên hoặc nhà tuyển dụng) báo cáo một đánh giá về mình là sai sự thật, kèm tường thuật và tối đa 3 ảnh minh chứng.
     * Chỉ báo cáo được đánh giá từ 3 sao trở xuống, mỗi đánh giá một lần. Đánh giá vẫn hiển thị cho tới khi
     * quản trị viên quyết định.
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
        if (r.getRating() > REPORT_MAX_RATING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ báo cáo được đánh giá từ " + REPORT_MAX_RATING
                    + " sao trở xuống.", "REPORT_NOT_ALLOWED");
        }
        if (r.getReportedAt() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã báo cáo đánh giá này rồi. Quản trị viên sẽ xem xét.");
        }
        List<String> keys = saveImages(EVIDENCE_PREFIX + reviewId + "/", files, types);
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
        return image(r.reportImageKeys(), index);
    }

    /**
     * Một ảnh minh chứng gửi kèm đánh giá thấp. Ảnh công khai như chính đánh giá, để ai đọc đánh giá thấp
     * cũng xem được bằng chứng: đánh giá về nhà tuyển dụng thì ai cũng xem được (kể cả khách),
     * đánh giá về sinh viên thì những người xem được đánh giá đó (quản trị viên, nhà tuyển dụng, chính sinh viên).
     * Đánh giá chưa công bố hoặc đã bị gỡ thì chỉ quản trị viên, người viết và người bị đánh giá xem được ảnh.
     *
     * @param viewerId null khi khách chưa đăng nhập
     * @param index    thứ tự ảnh, từ 0
     */
    @Transactional(readOnly = true)
    public Evidence reviewEvidence(Long viewerId, String viewerRole, Long reviewId, int index) {
        Review r = reviews.findById(reviewId)
                .filter(x -> canSeeEvidence(x, viewerId, viewerRole))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh minh chứng."));
        return image(r.evidenceImageKeys(), index);
    }

    private boolean canSeeEvidence(Review r, Long viewerId, String viewerRole) {
        if ("admin".equals(viewerRole) || r.subjectId().equals(viewerId) || r.authorId().equals(viewerId)) {
            return true;
        }
        Instant now = Instant.now();
        if (r.isHidden() || !ReviewVisibility.published(r, visibility.bothSides(List.of(r)), now)) {
            return false;
        }
        return r.getDirection() == ReviewDirection.to_employer || "employer".equals(viewerRole);
    }

    private Evidence image(List<String> keys, int index) {
        if (index < 0 || index >= keys.size()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh minh chứng.");
        }
        String key = keys.get(index);
        MediaType type = key.endsWith(".png") ? MediaType.IMAGE_PNG
                : key.endsWith(".webp") ? MediaType.parseMediaType("image/webp") : MediaType.IMAGE_JPEG;
        return new Evidence(storage.load(key), type);
    }

    /** Lưu các ảnh đã kiểm tra loại vào kho file dưới thư mục folder, trả về khóa theo đúng thứ tự. */
    private List<String> saveImages(String folder, List<MultipartFile> files, List<String> types) {
        List<String> keys = new ArrayList<>();
        for (int i = 0; i < files.size(); i++) {
            String type = types.get(i);
            String key = folder + UUID.randomUUID() + "." + type.substring(type.indexOf('/') + 1);
            try (InputStream in = files.get(i).getInputStream()) {
                storage.save(key, in);
            } catch (IOException e) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh minh chứng, vui lòng thử lại.");
            }
            keys.add(key);
        }
        return keys;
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
        // Ảnh minh chứng kèm đánh giá về sinh viên hiện cho mọi nhà tuyển dụng và quản trị viên
        return summary(list, new Ctx(visibility.bothSides(list), Instant.now()), true, false, true);
    }

    /** Đánh giá về một nhà tuyển dụng, công khai ở trang công ty. Không hiện tên sinh viên viết, không hiện ảnh minh chứng. */
    @Transactional(readOnly = true)
    public Summary companySummary(Long companyId) {
        if (!companies.existsById(companyId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà tuyển dụng.");
        }
        List<Review> list = reviews.findByCompany_UserIdAndDirectionOrderByCreatedAtDesc(companyId, ReviewDirection.to_employer);
        return summary(list, new Ctx(visibility.bothSides(list), Instant.now()), false, false, false);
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
        return summary(all, ctx, showAuthor, showReport, showReport);
    }

    private static Summary summary(List<Review> all, Ctx ctx, boolean showAuthor, boolean showReport, boolean showEvidence) {
        List<Review> visible = all.stream()
                .filter(r -> !r.isHidden() && ReviewVisibility.published(r, ctx.bothSides(), ctx.now())).toList();
        return new Summary(ReviewVisibility.average(visible.stream().map(Review::getRating).toList()), visible.size(),
                ReviewVisibility.average(visible.stream().map(Review::getCriterion1).toList()),
                ReviewVisibility.average(visible.stream().map(Review::getCriterion2).toList()),
                visible.stream().map(r -> view(r, ctx, showAuthor, showReport, showEvidence)).toList());
    }

    /**
     * showAuthor = false: giấu người viết (đánh giá của sinh viên về nhà tuyển dụng khi hiển thị công khai).
     * showReport = true: kèm tình trạng báo cáo, chỉ dùng khi trả cho người bị đánh giá hoặc quản trị viên.
     */
    /** Ảnh minh chứng kèm đánh giá hiện cùng thông tin báo cáo: cho quản trị viên và chính người bị đánh giá. */
    private static ReviewView view(Review r, Ctx ctx, boolean showAuthor, boolean showReport) {
        return view(r, ctx, showAuthor, showReport, showReport);
    }

    private static ReviewView view(Review r, Ctx ctx, boolean showAuthor, boolean showReport, boolean showEvidence) {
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
                published, published ? null : r.getWork().reviewDeadline(),
                r.isHidden(), r.getHiddenReason(),
                showReport ? r.reportState() : null, showReport ? r.getReportReason() : null,
                showReport ? r.getReportNote() : null, showReport ? r.getReportedAt() : null,
                showReport ? r.reportImageKeys().size() : 0,
                // Ảnh minh chứng kèm đánh giá thấp luôn đi cùng đánh giá, ai xem được đánh giá thì xem được ảnh
                r.evidenceImageKeys().size());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
