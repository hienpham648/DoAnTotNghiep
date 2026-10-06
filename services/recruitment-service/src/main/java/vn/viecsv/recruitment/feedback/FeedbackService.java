package vn.viecsv.recruitment.feedback;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.category.CategoryService;
import vn.viecsv.recruitment.category.CityService;
import vn.viecsv.recruitment.feedback.Feedback.FeedbackKind;
import vn.viecsv.recruitment.feedback.Feedback.FeedbackStatus;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;

/**
 * Góp ý của nhà tuyển dụng gửi quản trị viên.
 *
 * Luồng: nhà tuyển dụng gửi góp ý (đề xuất ngành nghề mới, đề xuất địa điểm mới hoặc góp ý khác)
 * → mọi quản trị viên nhận thông báo → quản trị viên tiếp nhận hoặc không tiếp nhận, kèm phản hồi
 * → nhà tuyển dụng nhận thông báo kết quả.
 * Tiếp nhận một đề xuất ngành nghề / địa điểm thì mục đó được thêm vào danh mục ngay (quản trị viên sửa tên được).
 */
@Service
public class FeedbackService {

    /** Mỗi tài khoản tối đa 5 góp ý đang chờ, tránh gửi dồn dập */
    private static final int MAX_PENDING = 5;

    public record FeedbackRequest(
            @NotBlank @Pattern(regexp = "category|city|other", message = "Loại góp ý không hợp lệ.")
            String kind,
            @Size(max = 100, message = "Tên đề xuất tối đa 100 ký tự.")
            String suggestedName,
            @NotBlank(message = "Vui lòng nhập nội dung góp ý.")
            @Size(min = 10, max = 1000, message = "Nội dung góp ý từ 10 đến 1000 ký tự.")
            String content) {
    }

    /**
     * @param name tên ngành nghề / địa điểm sẽ thêm (để trống thì dùng tên nhà tuyển dụng đề xuất)
     * @param note phản hồi gửi nhà tuyển dụng
     */
    public record HandleRequest(
            @Size(max = 100, message = "Tên tối đa 100 ký tự.") String name,
            @Size(max = 500, message = "Phản hồi tối đa 500 ký tự.") String note) {
    }

    public record FeedbackView(Long id, String kind, String suggestedName, String content, String status,
                               String adminNote, Instant createdAt, Instant handledAt, Long companyId,
                               String companyName) {
        static FeedbackView from(Feedback f) {
            return new FeedbackView(f.getId(), f.getKind().name(), f.getSuggestedName(), f.getContent(),
                    f.getStatus().name(), f.getAdminNote(), f.getCreatedAt(), f.getHandledAt(),
                    f.getCompany().getUserId(), f.getCompany().getCompanyName());
        }
    }

    private final FeedbackRepository feedbacks;
    private final CompanyRepository companies;
    private final CategoryService categories;
    private final CityService cities;
    private final NotificationService notifications;

    public FeedbackService(FeedbackRepository feedbacks, CompanyRepository companies, CategoryService categories,
                           CityService cities, NotificationService notifications) {
        this.feedbacks = feedbacks;
        this.companies = companies;
        this.categories = categories;
        this.cities = cities;
        this.notifications = notifications;
    }

    // ---------------------------------------------------------------- nhà tuyển dụng

    @Transactional
    public FeedbackView submit(Long companyId, FeedbackRequest req) {
        Company company = companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
        FeedbackKind kind = FeedbackKind.valueOf(req.kind());
        String name = null;
        if (kind != FeedbackKind.other) {
            String what = noun(kind);
            name = blankToNull(req.suggestedName());
            if (name == null || name.length() < 2) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên " + what + " muốn đề xuất (từ 2 ký tự).");
            }
            name = name.replaceAll("\\s+", " ");
            if (inCatalog(kind, name)) {
                throw new ApiException(HttpStatus.CONFLICT,
                        capitalize(what) + " \"" + name + "\" đã có trong danh mục, bạn chọn được ngay khi đăng tin.");
            }
        }
        if (feedbacks.countByCompany_UserIdAndStatus(companyId, FeedbackStatus.pending) >= MAX_PENDING) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Bạn đang có " + MAX_PENDING + " góp ý chờ quản trị viên xem. Vui lòng chờ phản hồi rồi gửi tiếp.");
        }
        Feedback saved = feedbacks.save(new Feedback(company, kind, name, req.content().trim(), Instant.now()));
        notifications.notifyAdmins("feedback_new",
                kind == FeedbackKind.other ? "Góp ý mới từ nhà tuyển dụng" : "Đề xuất " + noun(kind) + " mới",
                company.getCompanyName() + (name != null ? " đề xuất " + noun(kind) + " \"" + name + "\"" : ": " + saved.getContent()),
                "/admin/feedback");
        return FeedbackView.from(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackView> mine(Long companyId) {
        return feedbacks.findByCompany_UserIdOrderByCreatedAtDesc(companyId).stream().map(FeedbackView::from).toList();
    }

    // ---------------------------------------------------------------- quản trị viên

    @Transactional(readOnly = true)
    public List<FeedbackView> list(FeedbackStatus status) {
        return feedbacks.findByStatusOrderByCreatedAtDesc(status).stream().map(FeedbackView::from).toList();
    }

    /** Tiếp nhận góp ý. Với đề xuất ngành nghề / địa điểm: thêm vào danh mục (bỏ qua nếu đã có sẵn). */
    @Transactional
    public FeedbackView accept(Long adminId, Long id, HandleRequest req) {
        Feedback f = pending(id);
        String note = req == null ? null : blankToNull(req.note());
        String body;
        if (f.getKind() == FeedbackKind.other) {
            body = "Quản trị viên đã tiếp nhận góp ý của bạn.";
        } else {
            String name = req != null && blankToNull(req.name()) != null ? req.name().trim() : f.getSuggestedName();
            if (name.length() < 2) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Tên " + noun(f.getKind()) + " từ 2 đến 100 ký tự.");
            }
            if (!inCatalog(f.getKind(), name)) {
                name = f.getKind() == FeedbackKind.category ? categories.create(name).name() : cities.create(name).name();
            }
            body = capitalize(noun(f.getKind())) + " \"" + name + "\" đã có trong danh mục, bạn chọn được khi đăng tin.";
        }
        f.handle(FeedbackStatus.accepted, adminId, note, Instant.now());
        notifications.notify(f.getCompany().getUserId(), "feedback_accepted", "Góp ý của bạn đã được tiếp nhận",
                body + (note != null ? " Phản hồi: " + note : ""), "/employer/feedback");
        return FeedbackView.from(f);
    }

    @Transactional
    public FeedbackView decline(Long adminId, Long id, HandleRequest req) {
        Feedback f = pending(id);
        String note = req == null ? null : blankToNull(req.note());
        f.handle(FeedbackStatus.declined, adminId, note, Instant.now());
        String what = f.getKind() == FeedbackKind.other
                ? "Góp ý của bạn chưa được tiếp nhận."
                : "Đề xuất " + noun(f.getKind()) + " \"" + f.getSuggestedName() + "\" chưa được thêm vào danh mục.";
        notifications.notify(f.getCompany().getUserId(), "feedback_declined", "Góp ý của bạn đã được xem xét",
                what + (note != null ? " Phản hồi: " + note : ""), "/employer/feedback");
        return FeedbackView.from(f);
    }

    // ----------------------------------------------------------------

    private Feedback pending(Long id) {
        Feedback f = feedbacks.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy góp ý."));
        if (f.getStatus() != FeedbackStatus.pending) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Góp ý này đã được xử lý.");
        }
        return f;
    }

    private boolean inCatalog(FeedbackKind kind, String name) {
        return kind == FeedbackKind.category ? categories.exists(name) : cities.exists(name);
    }

    /** Tên gọi của thứ được đề xuất, dùng trong câu thông báo. */
    private static String noun(FeedbackKind kind) {
        return kind == FeedbackKind.category ? "ngành nghề" : "địa điểm";
    }

    private static String capitalize(String s) {
        return s.substring(0, 1).toUpperCase() + s.substring(1);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
