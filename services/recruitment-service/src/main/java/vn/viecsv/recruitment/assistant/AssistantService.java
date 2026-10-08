package vn.viecsv.recruitment.assistant;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.viecsv.common.ApiException;
import vn.viecsv.recruitment.assistant.AiClient.Reply;
import vn.viecsv.recruitment.job.CategoryRepository;
import vn.viecsv.recruitment.job.CityRepository;
import vn.viecsv.recruitment.job.JobEnums.JobTier;

/**
 * Trợ lý AI cho sinh viên và nhà tuyển dụng: trả lời câu hỏi về việc làm và cách dùng ViệcSV,
 * tra tin tuyển dụng thật qua {@link AssistantTools}.
 *
 * Redis giữ hai thứ: mã cuộc trò chuyện đang dở của từng người (để AI nhớ các câu trước, tự hết sau 2 giờ
 * không dùng) và số câu đã hỏi trong ngày (để một người không dùng hết hạn mức miễn phí của cả hệ thống).
 */
@Service
public class AssistantService {

    private static final Logger log = LoggerFactory.getLogger(AssistantService.class);
    private static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Duration CONVERSATION_TTL = Duration.ofHours(2);
    private static final String CONVERSATION = "viecsv:ai:conv:";
    private static final String COUNT = "viecsv:ai:count:";

    private final AiClient ai;
    private final AssistantTools tools;
    private final AssistantProperties props;
    private final StringRedisTemplate redis;
    private final CategoryRepository categories;
    private final CityRepository cities;

    public AssistantService(AiClient ai, AssistantTools tools, AssistantProperties props, StringRedisTemplate redis,
                            CategoryRepository categories, CityRepository cities) {
        this.ai = ai;
        this.tools = tools;
        this.props = props;
        this.redis = redis;
        this.categories = categories;
        this.cities = cities;
    }

    /**
     * @param available đã cấu hình khóa API hay chưa (chưa thì web ẩn nút trợ lý)
     * @param remaining số câu còn được hỏi hôm nay
     */
    public record Status(boolean available, int remaining) {
    }

    public record ChatReply(String reply, int remaining) {
    }

    public Status status(Long userId) {
        return new Status(ai.isConfigured(), Math.max(0, limit() - used(userId)));
    }

    public ChatReply chat(Long userId, boolean student, String message) {
        if (!ai.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Trợ lý AI chưa được bật trên hệ thống.", "AI_NOT_CONFIGURED");
        }
        int used = countOne(userId);
        if (used > limit()) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Bạn đã hỏi đủ " + limit() + " câu hôm nay. Mai bạn quay lại hỏi tiếp nhé.", "AI_DAILY_LIMIT");
        }

        String system = systemPrompt(student);
        String previous = read(CONVERSATION + userId);
        Reply reply;
        try {
            reply = send(userId, student, system, previous, message);
        } catch (ApiException e) {
            // Cuộc trò chuyện cũ có thể đã hết hạn phía Google: thử lại một lần như cuộc mới
            if (previous == null || !"AI_ERROR".equals(e.getCode())) {
                throw e;
            }
            log.info("Gửi tiếp cuộc trò chuyện cũ của người dùng {} không được, bắt đầu cuộc mới", userId);
            reply = send(userId, student, system, null, message);
        }
        if (reply.conversationId() != null) {
            write(CONVERSATION + userId, reply.conversationId(), CONVERSATION_TTL);
        }
        return new ChatReply(reply.text(), Math.max(0, limit() - used));
    }

    /** Bắt đầu cuộc trò chuyện mới: AI quên những gì đã nói trước đó. */
    public void reset(Long userId) {
        try {
            redis.delete(CONVERSATION + userId);
        } catch (RuntimeException e) {
            log.warn("Không xóa được cuộc trò chuyện với trợ lý trong Redis: {}", e.getMessage());
        }
    }

    private Reply send(Long userId, boolean student, String system, String previous, String message) {
        return ai.send(system, previous, message, tools.forRole(student),
                (name, args) -> tools.run(userId, student, name, args));
    }

    private String systemPrompt(boolean student) {
        String categoryNames = categories.findAllByOrderByNameAsc().stream().map(c -> c.getName()).collect(Collectors.joining(", "));
        String cityNames = cities.findAllByOrderBySortOrderAscNameAsc().stream().map(c -> c.getName()).collect(Collectors.joining(", "));
        String common = """
                Bạn là trợ lý của ViệcSV, trang web kết nối sinh viên tìm việc làm bán thời gian, thời vụ với nhà tuyển dụng tại Việt Nam.
                Hôm nay là %s.

                Cách trả lời:
                - Luôn trả lời bằng tiếng Việt, thân thiện, ngắn gọn, đi thẳng vào điều người dùng hỏi.
                - Chỉ hỗ trợ các chủ đề: tìm việc, ứng tuyển, hồ sơ và CV, phỏng vấn, tuyển dụng, đăng tin, và cách dùng ViệcSV. Câu hỏi ngoài các chủ đề này thì lịch sự nói bạn chỉ hỗ trợ về việc làm.
                - Khi nói về tin tuyển dụng cụ thể, bắt buộc lấy dữ liệu bằng công cụ search_jobs hoặc get_job_detail. Không bao giờ tự nghĩ ra tin tuyển dụng, tên công ty, mức lương.
                - Khi nhắc tới một tin, viết tên tin dưới dạng liên kết markdown tới trang của tin, ví dụ [Nhân viên phục vụ](/jobs/12), kèm công ty, mức lương, địa điểm. Mỗi tin một dòng gạch đầu dòng.
                - Tìm không ra tin phù hợp thì nói thẳng là chưa có và gợi ý nới điều kiện (bỏ bớt từ khóa, đổi ca, đổi khu vực).
                - Không hỏi và không yêu cầu người dùng gửi số điện thoại, mật khẩu, số tài khoản hay giấy tờ cá nhân.
                - Bạn không thay người dùng thực hiện thao tác (ứng tuyển, đăng tin, thanh toán); hãy chỉ họ bấm vào đâu.
                - Không chắc về một quy định của ViệcSV thì nói thẳng là không chắc, không đoán. ViệcSV không có mục nhắn tin trực tiếp với quản trị viên: nhà tuyển dụng gửi câu hỏi, đề xuất ở mục "Góp ý"; sinh viên báo tin vi phạm bằng nút "Báo xấu" ở trang chi tiết tin.

                Danh mục của ViệcSV (dùng đúng tên này khi tìm):
                - Ngành nghề: %s
                - Địa điểm: %s
                """.formatted(LocalDate.now(VIETNAM), categoryNames, cityNames);
        String role = student ? """

                Người đang trò chuyện là SINH VIÊN đang tìm việc. Những điều nên biết:
                - Tìm việc ở trang "Danh sách việc làm" (/jobs), lọc theo từ khóa, địa điểm, ngành nghề, ca làm, hình thức, yêu cầu CV; có "Việc gần tôi" tìm theo bản đồ.
                - Muốn ứng tuyển hoặc đăng tin tìm việc phải điền đủ hồ sơ (/student/profile): số điện thoại, trường, ngành học, năm học, thành phố. Tin ghi "yêu cầu CV" thì phải tải CV dạng PDF lên hồ sơ trước.
                - Theo dõi hồ sơ đã nộp ở "Việc đã ứng tuyển" (/student/applications). Được nhận hay không sẽ có thông báo ở cái chuông và email.
                - Sinh viên có thể tự đăng "tin tìm việc" (/student/posts) để nhà tuyển dụng chủ động liên hệ; tin được quản trị viên duyệt trước khi hiển thị.
                - Sau khi nhà tuyển dụng xác nhận đã làm xong, hai bên đánh giá nhau ở mục "Đánh giá".
                - Thấy tin có dấu hiệu lừa đảo (đòi đóng tiền, giữ giấy tờ) thì bấm "Báo xấu" ở cuối trang tin. Hãy nhắc sinh viên không đóng bất kỳ khoản phí nào để được nhận việc.
                - Khi sinh viên nhờ gợi ý việc phù hợp, dùng get_my_profile để biết ngành học, thành phố rồi mới tìm.
                """ : """

                Người đang trò chuyện là NHÀ TUYỂN DỤNG. Những điều nên biết:
                - Doanh nghiệp phải điền đủ Hồ sơ doanh nghiệp (/employer/profile, có mã số thuế hoặc số CCCD của chủ cửa hàng) và được quản trị viên xác minh thì mới đăng tin được.
                - Đăng tin ở "Tin tuyển dụng" (/employer/jobs). Quy trình: đăng tin, quản trị viên duyệt nội dung, thanh toán phí bằng mã QR chuyển khoản, rồi tin hiển thị.
                - Phí đăng tin: tin thường %s đ, tin nổi bật %s đ, tin tuyển gấp %s đ. Tin tuyển gấp xếp trên cùng, rồi tới nổi bật, rồi tin thường. Mỗi tài khoản được miễn phí tin thường đầu tiên.
                - Sửa tin đã đăng thì tin quay về chờ duyệt; tin đã tính phí không đổi được loại tin và hạn nộp.
                - Xem và duyệt hồ sơ ở nút "Ứng viên" của từng tin; theo dõi lượt xem, số hồ sơ ở "Theo dõi tuyển dụng" (/employer/stats).
                - Có thể tìm sinh viên chủ động ở "Danh sách ứng viên" (/candidates) và bấm "Chốt ứng viên".
                - Sau khi sinh viên làm xong, bấm "Xác nhận đã làm xong" ở mục "Đánh giá" thì hai bên mới đánh giá nhau được.
                - Khi được nhờ viết tin tuyển dụng, hãy viết đủ ba phần: mô tả công việc, yêu cầu, quyền lợi; cụ thể về ca làm, địa điểm, mức lương; không ghi yêu cầu phân biệt giới tính, vùng miền, và không yêu cầu ứng viên đóng tiền. Có thể dùng search_jobs để xem các tin tương tự đang trả lương bao nhiêu.
                """.formatted(money(JobTier.standard), money(JobTier.featured), money(JobTier.urgent));
        return common + role;
    }

    private static String money(JobTier tier) {
        return String.format("%,d", tier.price()).replace(',', '.');
    }

    private int limit() {
        return props.dailyLimit() > 0 ? props.dailyLimit() : 40;
    }

    private String countKey(Long userId) {
        return COUNT + userId + ":" + LocalDate.now(VIETNAM);
    }

    private int used(Long userId) {
        String v = read(countKey(userId));
        return v == null ? 0 : Integer.parseInt(v);
    }

    /** Tăng số câu đã hỏi hôm nay và trả về số mới. Redis ngừng thì không chặn người dùng. */
    private int countOne(Long userId) {
        try {
            String key = countKey(userId);
            Long n = redis.opsForValue().increment(key);
            if (n != null && n == 1) {
                redis.expire(key, Duration.ofDays(1));
            }
            return n == null ? 0 : n.intValue();
        } catch (RuntimeException e) {
            log.warn("Không đếm được số câu hỏi trợ lý trong Redis: {}", e.getMessage());
            return 0;
        }
    }

    private String read(String key) {
        try {
            return redis.opsForValue().get(key);
        } catch (RuntimeException e) {
            log.warn("Không đọc được Redis cho trợ lý: {}", e.getMessage());
            return null;
        }
    }

    private void write(String key, String value, Duration ttl) {
        try {
            redis.opsForValue().set(key, value, ttl);
        } catch (RuntimeException e) {
            log.warn("Không ghi được Redis cho trợ lý: {}", e.getMessage());
        }
    }
}
