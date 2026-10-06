package vn.viecsv.recruitment.pick;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.job.JobEnums.JobStatus;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.review.ReviewStats;
import vn.viecsv.recruitment.pick.PickDtos.PickStatus;
import vn.viecsv.recruitment.pick.PickDtos.PickView;
import vn.viecsv.recruitment.post.StudentPost;
import vn.viecsv.recruitment.post.StudentPostRepository;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.VerificationStatus;

/**
 * Chốt ứng viên: nhà tuyển dụng chốt một sinh viên từ tin tìm việc. Chốt xong mới được nhắn tin cho sinh viên.
 * Cuộc trò chuyện do communication-service quản lý; ở đây gọi sang để tạo / tra mã cuộc trò chuyện.
 */
@Service
public class PickService {

    private final CandidatePickRepository picks;
    private final StudentPostRepository posts;
    private final CompanyRepository companies;
    private final NotificationService notifications;
    private final ConversationClient conversations;
    private final ReviewStats reviewStats;

    public PickService(CandidatePickRepository picks, StudentPostRepository posts, CompanyRepository companies,
                       NotificationService notifications, ConversationClient conversations, ReviewStats reviewStats) {
        this.picks = picks;
        this.posts = posts;
        this.companies = companies;
        this.notifications = notifications;
        this.conversations = conversations;
        this.reviewStats = reviewStats;
    }

    /** Chốt sinh viên của một tin tìm việc và mở cuộc trò chuyện. Chốt lại lần nữa không lỗi. */
    @Transactional
    public PickView pick(Long companyId, Long postId) {
        StudentPost post = posts.findById(postId)
                .filter(p -> p.getStatus() == JobStatus.approved)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        Company company = companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
        StudentProfile student = post.getStudent();
        CandidatePick existing = picks.findByCompany_UserIdAndStudent_UserId(companyId, student.getUserId()).orElse(null);
        // Chốt lại người đã chốt thì không sao; chốt người mới thì doanh nghiệp phải được xác minh
        if (company.getVerificationStatus() != VerificationStatus.verified && existing == null) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Doanh nghiệp chưa được xác minh nên chưa chốt ứng viên được. Hãy cập nhật hồ sơ doanh nghiệp và chờ quản trị viên xác minh.",
                    "COMPANY_NOT_VERIFIED");
        }
        CandidatePick pick = existing != null ? existing : picks.save(new CandidatePick(company, post, Instant.now()));
        Long conversationId = conversations.open(student.getUserId(), companyId,
                "Chốt từ tin tìm việc: " + post.getTitle());
        // Chỉ báo lần chốt đầu tiên
        if (existing == null) {
            notifications.notify(student.getUserId(), "picked", "Nhà tuyển dụng đã chốt bạn",
                    company.getCompanyName() + " quan tâm tin \"" + post.getTitle() + "\" và có thể nhắn tin cho bạn.",
                    conversationId == null ? "/student/messages" : "/student/messages/" + conversationId);
        }
        return pickView(pick, conversationId, reviewStats.ofStudents(List.of(student.getUserId())));
    }

    @Transactional(readOnly = true)
    public List<PickView> picks(Long companyId) {
        Map<Long, Long> conversationByStudent = conversations.byCompany(companyId);
        List<CandidatePick> found = picks.findByCompany_UserIdOrderByCreatedAtDesc(companyId);
        Map<Long, ReviewStats.Stat> stats = reviewStats.ofStudents(
                found.stream().map(p -> p.getStudent().getUserId()).toList());
        return found.stream()
                .map(p -> pickView(p, conversationByStudent.get(p.getStudent().getUserId()), stats))
                .toList();
    }

    @Transactional(readOnly = true)
    public PickStatus pickStatus(Long companyId, Long postId) {
        StudentPost post = posts.findById(postId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tìm việc."));
        Long studentId = post.getStudent().getUserId();
        boolean picked = picks.findByCompany_UserIdAndStudent_UserId(companyId, studentId).isPresent();
        Long conversationId = picked ? conversations.byCompany(companyId).get(studentId) : null;
        boolean verified = companies.findById(companyId)
                .map(c -> c.getVerificationStatus() == VerificationStatus.verified).orElse(false);
        return new PickStatus(picked, conversationId, verified);
    }

    private static PickView pickView(CandidatePick p, Long conversationId, Map<Long, ReviewStats.Stat> stats) {
        StudentProfile s = p.getStudent();
        ReviewStats.Stat stat = stats.get(s.getUserId());
        StudentPost post = p.getPost();
        return new PickView(p.getId(), s.getUserId(), s.getFullName(), s.getSchool(), s.getMajor(),
                post == null ? null : post.getId(), post == null ? null : post.getTitle(),
                post != null && post.getStatus() == JobStatus.approved,
                p.getCreatedAt(), conversationId, stat == null ? null : stat.average(), stat == null ? 0 : stat.count());
    }
}
