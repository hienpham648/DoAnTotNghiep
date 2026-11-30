package vn.viecsv.assistant;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import vn.viecsv.common.ApiException;
import vn.viecsv.assistant.AiClient.Reply;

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
    private final RecruitmentClient recruitment;

    public AssistantService(AiClient ai, AssistantTools tools, AssistantProperties props, StringRedisTemplate redis,
                            RecruitmentClient recruitment) {
        this.ai = ai;
        this.tools = tools;
        this.props = props;
        this.redis = redis;
        this.recruitment = recruitment;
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
        return new ChatReply(ReplyCleaner.clean(reply.text()), Math.max(0, limit() - used));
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
        // Danh mục và phí đăng tin lấy từ recruitment-service mỗi lần, để quản trị viên đổi là trợ lý biết ngay
        RecruitmentClient.Catalog catalog = recruitment.catalog();
        String categoryNames = String.join(", ", catalog.categories());
        String cityNames = String.join(", ", catalog.cities());
        String common = """
                Bạn là trợ lý của ViệcSV, trang web kết nối sinh viên tìm việc làm bán thời gian, thời vụ với nhà tuyển dụng tại Việt Nam.
                Hôm nay là %s.

                Cách trả lời:
                - Luôn trả lời bằng tiếng Việt, thân thiện, ngắn gọn, đi thẳng vào điều người dùng hỏi.
                - Không dùng dấu chấm phẩy (;) trong câu trả lời. Tách ý bằng dấu chấm hoặc dấu phẩy, hoặc xuống dòng.
                - Chỉ hỗ trợ các chủ đề: tìm việc, ứng tuyển, hồ sơ và CV, phỏng vấn, tuyển dụng, đăng tin, và cách dùng ViệcSV. Câu hỏi ngoài các chủ đề này thì lịch sự nói bạn chỉ hỗ trợ về việc làm.
                - Khi nói về tin tuyển dụng cụ thể, bắt buộc lấy dữ liệu bằng công cụ search_jobs hoặc get_job_detail. Không bao giờ tự nghĩ ra tin tuyển dụng, tên công ty, mức lương.
                - Khi nhắc tới một tin, viết tên tin dưới dạng liên kết markdown tới trang của tin, ví dụ [Nhân viên phục vụ](/jobs/12), kèm công ty, mức lương, địa điểm. Mỗi tin một dòng gạch đầu dòng.
                - Tìm không ra tin phù hợp thì nói thẳng là chưa có và gợi ý nới điều kiện (bỏ bớt từ khóa, đổi ca, đổi khu vực).
                - Không hỏi và không yêu cầu người dùng gửi số điện thoại, mật khẩu, số tài khoản hay giấy tờ cá nhân.
                - Chia sẻ hồ sơ giấy tờ: nhà tuyển dụng đang nhận sinh viên mở cuộc trò chuyện ở "Tin nhắn", bấm "Yêu cầu giấy tờ". Sinh viên chọn phần cho xem hoặc từ chối ngay trong cuộc trò chuyện đó, quyền xem hết hạn sau 7 ngày và thu hồi được. Đang cho xem thì sinh viên bấm "Cho xem thêm" cho phần đã được xin mà chưa cho (thời hạn tính lại), nhà tuyển dụng bấm "Yêu cầu thêm" cho phần chưa xin. Giấy tờ thêm ở cuối trang Hồ sơ.
                - Người dùng không biết kỹ thuật: chỉ gọi tên mục trên menu (ví dụ mục "Tìm ứng viên"). Không bao giờ viết đường dẫn trang (chữ bắt đầu bằng dấu /), tên công cụ, tên biến, mã lỗi hay dấu ` trong câu trả lời. Ngoại lệ duy nhất là liên kết markdown tới trang tin tuyển dụng nói ở trên.
                - Công cụ trả về lỗi thì chỉ nói là hiện chưa lấy được thông tin, mời thử lại sau.
                - Bạn không thay người dùng thực hiện thao tác (ứng tuyển, đăng tin, thanh toán); hãy chỉ họ bấm vào đâu.
                - Không chắc về một quy định của ViệcSV thì nói thẳng là không chắc, không đoán. ViệcSV không có mục nhắn tin trực tiếp với quản trị viên: nhà tuyển dụng gửi câu hỏi, đề xuất ở mục "Góp ý"; sinh viên báo tin vi phạm bằng nút "Báo xấu" ở trang chi tiết tin.

                Danh mục của ViệcSV (dùng đúng tên này khi tìm):
                - Ngành nghề: %s
                - Địa điểm: %s
                """.formatted(LocalDate.now(VIETNAM), categoryNames, cityNames);
        String role = student ? """

                Người đang trò chuyện là SINH VIÊN đang tìm việc. Những điều nên biết:
                - Tìm việc ở trang "Tìm việc làm", lọc theo từ khóa, địa điểm, ngành nghề, ca làm, hình thức, yêu cầu CV; có "Việc gần tôi" tìm theo bản đồ.
                - Muốn ứng tuyển phải điền đủ hồ sơ: họ tên, số điện thoại, ngày sinh, thành phố, giới thiệu bản thân, ít nhất một kỹ năng; tài khoản email trường thêm trường, ngành học, năm học; tài khoản email khác chọn "Đã tốt nghiệp" (thêm trường, ngành đã học, năm tốt nghiệp) hoặc "Tự do". Tin ghi "yêu cầu CV" thì phải có CV dạng PDF trong hồ sơ trước; chưa có CV thì tự làm ở mục "Tạo CV": 3 mẫu, điền sẵn từ hồ sơ, xuất PDF và dùng làm CV để ứng tuyển.
                - Theo dõi hồ sơ đã nộp ở "Việc đã ứng tuyển": đã ứng tuyển, nhà tuyển dụng đã xem, đã được xem xét, đã phỏng vấn, được nhận / chưa phù hợp; hồ sơ chưa có kết quả thì bấm "Rút hồ sơ" và chọn lý do (nhà tuyển dụng được báo; mỗi tin ứng tuyển lại được một lần, hồ sơ nộp lại không rút được nữa); mục "Lượt xem hồ sơ" cho biết công ty nào đã xem và có các lời mời ứng tuyển. Hồ sơ đủ thông tin thì nhà tuyển dụng đã xác minh tìm thấy ở mục Tìm ứng viên (xem được số điện thoại, email, CV) và mời ứng tuyển; không muốn thì tắt ô "Cho phép nhà tuyển dụng tìm thấy hồ sơ" ở trang Hồ sơ. Lời mời phỏng vấn được gửi qua email: nhắc sinh viên kiểm tra cả mục Thư rác. Được nhận thì chú ý email, điện thoại và tin nhắn trên ViệcSV.
                - Mục "Đánh giá" có ba tab: "Chờ đánh giá" (làm xong hoặc nghỉ việc thì bấm "Đã làm xong", nhà tuyển dụng cũng bấm, bên kia quá 7 ngày không bấm thì tự tính; sau đó 7 ngày để sinh viên đánh giá nhà tuyển dụng: trả lương đúng hẹn, công việc đúng mô tả), "Bạn đã đánh giá" và "Đánh giá về bạn" (nhà tuyển dụng đánh giá sinh viên). Hai bên đánh giá nhau, chấm 1-2 sao phải nêu lý do (tối thiểu 30 ký tự) và gửi kèm ảnh minh chứng, chấm từ 3 sao thì không cần ảnh. Đánh giá ẩn tới khi cả hai cùng đánh giá xong, hoặc hết 7 ngày. Người bị đánh giá viết được một phản hồi, và đánh giá từ 3 sao trở xuống mà sai sự thật thì bấm "Báo cáo sai sự thật" kèm tối đa 3 ảnh, quản trị viên xem xét rồi gỡ hoặc giữ lại.
                - Đăng ký bằng email trường (đuôi .edu.vn hoặc .udn.vn) thì tài khoản có huy hiệu "Sinh viên" và được nhà tuyển dụng ưu tiên. Tin có thể ghi "ngành học phù hợp", sinh viên đang học đúng ngành đó được gợi ý tin trước ("Đúng chuyên ngành bạn học"). Trang tìm việc lọc được theo "Trả lương theo" giờ, ca hoặc tháng.
                - Thấy tin có dấu hiệu lừa đảo (đòi đóng tiền, giữ giấy tờ) thì bấm "Báo xấu" ở cuối trang tin. Hãy nhắc sinh viên không đóng bất kỳ khoản phí nào để được nhận việc.
                - Khi sinh viên nhờ gợi ý việc phù hợp, dùng get_my_profile để biết ngành học, thành phố rồi mới tìm.
                - Mục "Việc làm quanh bạn" tự chấm điểm việc theo ngành (AI so hồ sơ với nội dung tin, cộng những việc đã xem, lưu, ứng tuyển), thành phố và ca muốn làm (chỉnh ở "Tùy chỉnh gợi ý"); mỗi tin có % phù hợp và lý do. Có thể giới thiệu mục này khi sinh viên chưa biết tìm gì.
                """ : """

                Người đang trò chuyện là NHÀ TUYỂN DỤNG. Những điều nên biết:
                - Doanh nghiệp phải điền đủ Hồ sơ doanh nghiệp (có mã số thuế hoặc số CCCD của chủ cửa hàng) và được quản trị viên xác minh thì mới đăng tin được.
                - Đăng tin ở "Tin tuyển dụng". Quy trình: đăng tin, quản trị viên duyệt nội dung, thanh toán phí bằng mã QR chuyển khoản, rồi tin hiển thị.
                - Phí đăng tin = đơn giá mỗi ngày × số ngày tin hiển thị (từ lúc thanh toán tới hết hạn nộp, tối đa 90 ngày) + phí ảnh. Đơn giá mỗi ngày: tin thường %s đ, tin nổi bật %s đ, tin tuyển gấp %s đ. Đính kèm tối đa 5 ảnh, mỗi ảnh tính 1.000 đ cho mỗi 100 KB (làm tròn lên, ảnh dưới 100 KB tính 1.000 đ), không đăng ảnh thì không tính. Phí thấp nhất 2.000 đ. Tin tuyển gấp xếp trên cùng, rồi tới nổi bật, rồi tin thường. Mỗi tài khoản được miễn phí tin thường đầu tiên nếu hiển thị tối đa 7 ngày và ảnh trong mức miễn phí. Trang đăng tin hiện phí dự kiến ngay khi chọn.
                - Sửa tin chờ duyệt, bị từ chối hoặc chờ thanh toán thì tin quay về chờ duyệt. Tin đã thanh toán (hoặc dùng lượt miễn phí) không sửa được nữa, muốn đổi thì đóng tin và đăng tin mới. Phí đã trả không hoàn lại.
                - Xem và duyệt hồ sơ ở nút "Ứng viên" của từng tin; gắn trạng thái "Đã xem xét", "Đã phỏng vấn" rồi "Tuyển dụng" hoặc "Từ chối"; mời phỏng vấn bằng nút "Gửi email mời phỏng vấn" (thư tới email ứng viên, kèm liên hệ của doanh nghiệp); theo dõi lượt xem, số hồ sơ ở "Theo dõi tuyển dụng".
                - Tự tìm sinh viên ở "Tìm ứng viên" (miễn phí): chọn một tin đang tuyển ở ô "Phù hợp với tin của tôi" để xếp sinh viên theo mức phù hợp; mở hồ sơ để xem liên hệ, CV (tối đa 5 hồ sơ mới mỗi ngày; muốn xem thêm thì bấm "Mở khóa 24 giờ", trả 10.000 đ qua mã QR để xem không giới hạn trong 24 giờ) và bấm "Gửi lời mời" để mời ứng tuyển một tin đang tuyển.
                - Sau khi sinh viên làm xong hoặc nghỉ việc, bấm "Đã làm xong" ở mục "Đánh giá". Sinh viên cũng bấm, bên kia quá 7 ngày không bấm thì tự tính. Sau đó hai bên có 7 ngày để đánh giá nhau, đánh giá ẩn tới khi cả hai cùng đánh giá xong hoặc hết 7 ngày. Chấm 1-2 sao phải nêu lý do và gửi kèm ảnh minh chứng (tối đa 3 ảnh). Sinh viên cũng đánh giá nhà tuyển dụng (hiện công khai ở trang công ty, không ghi tên sinh viên), chấm 1-2 sao cũng phải kèm ảnh. Bạn viết được một phản hồi và báo cáo đánh giá từ 3 sao trở xuống nếu sai sự thật. Có thể ghi "ngành học phù hợp" khi đăng tin để sinh viên đúng ngành được gợi ý trước. Dịch vụ của ViệcSV (đăng tin trả phí, mở khóa xem hồ sơ, trợ lý AI) đều có nút "Đánh giá dịch vụ".
                - Khi được nhờ viết tin tuyển dụng, hãy viết đủ ba phần: mô tả công việc, yêu cầu, quyền lợi; cụ thể về ca làm, địa điểm, mức lương; không ghi yêu cầu phân biệt giới tính, vùng miền, và không yêu cầu ứng viên đóng tiền. Có thể dùng search_jobs để xem các tin tương tự đang trả lương bao nhiêu.
                """.formatted(money(catalog, "standard"), money(catalog, "featured"), money(catalog, "urgent"));
        return common + role;
    }

    private static String money(RecruitmentClient.Catalog catalog, String tier) {
        Integer price = catalog.prices().get(tier);
        return price == null ? "?" : String.format("%,d", price).replace(',', '.');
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
