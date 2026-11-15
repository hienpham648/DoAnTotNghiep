package vn.viecsv.recruitment.candidate;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import vn.viecsv.common.SchoolEmail;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.common.web.Paging;
import vn.viecsv.recruitment.candidate.CandidateDtos.Card;
import vn.viecsv.recruitment.candidate.CandidateDtos.Detail;
import vn.viecsv.recruitment.candidate.CandidateDtos.Invite;
import vn.viecsv.recruitment.candidate.CandidateDtos.SearchResult;
import vn.viecsv.recruitment.employer.RatingClient;
import vn.viecsv.recruitment.job.Application;
import vn.viecsv.recruitment.job.ApplicationRepository;
import vn.viecsv.recruitment.job.Job;
import vn.viecsv.recruitment.job.JobEnums.ApplicationStatus;
import vn.viecsv.recruitment.job.JobEnums.JobShift;
import vn.viecsv.recruitment.job.JobRepository;
import vn.viecsv.recruitment.notification.NotificationService;
import vn.viecsv.recruitment.student.GeminiEmbeddings;
import vn.viecsv.recruitment.student.JobEmbeddings;
import vn.viecsv.recruitment.student.JobPreferences;
import vn.viecsv.recruitment.student.RecommendationService;
import vn.viecsv.recruitment.user.Company;
import vn.viecsv.recruitment.user.CompanyRepository;
import vn.viecsv.recruitment.user.Skill;
import vn.viecsv.recruitment.user.StudentProfile;
import vn.viecsv.recruitment.user.StudentProfileRepository;
import vn.viecsv.recruitment.user.VerificationStatus;

/**
 * Tìm ứng viên: nhà tuyển dụng đã xác minh tìm hồ sơ sinh viên và mời ứng tuyển vào tin của mình. Không thu phí.
 *
 * Chỉ hiện sinh viên đã bật "Cho phép nhà tuyển dụng tìm thấy hồ sơ" (mặc định bật), tài khoản đang hoạt động và
 * hồ sơ đã đủ thông tin để ứng tuyển. Mỗi nhà tuyển dụng mở tối đa 10 hồ sơ chi tiết mới mỗi ngày (mở lại hồ sơ đã mở
 * trong ngày không tính), để không ai lấy hàng loạt số điện thoại, email của sinh viên.
 *
 * Chọn một tin của mình thì danh sách xếp theo mức phù hợp với tin đó, cùng cách chấm với gợi ý việc làm nhưng đảo
 * chiều: hợp ngành (50, Gemini so theo nghĩa, không có vector thì bảng từ khóa) + cùng thành phố (30) + có ca sinh
 * viên muốn làm (20).
 */
@Service
public class CandidateService {

    private static final Logger log = LoggerFactory.getLogger(CandidateService.class);
    static final int DAILY_VIEWS = 10;
    static final int DAILY_INVITES = 30;
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Map<JobShift, String> SHIFT_NAMES = Map.of(JobShift.morning, "sáng", JobShift.afternoon, "chiều",
            JobShift.evening, "tối", JobShift.night, "đêm");

    /** Bộ lọc; trường null hoặc trống là không lọc. jobId: xếp theo mức phù hợp với tin này. */
    public record Filter(String q, String city, String school, Integer studyYear, String shift, Boolean hasCv,
                         Long jobId) {
    }

    private final StudentProfileRepository profiles;
    private final CompanyRepository companies;
    private final JobRepository jobs;
    private final ApplicationRepository applications;
    private final JobPreferences preferences;
    private final JobEmbeddings embeddings;
    private final RatingClient ratings;
    private final NotificationService notifications;
    private final JdbcTemplate jdbc;
    private final StringRedisTemplate redis;
    private final CandidatePasses passes;

    public CandidateService(StudentProfileRepository profiles, CompanyRepository companies, JobRepository jobs,
                            ApplicationRepository applications, JobPreferences preferences, JobEmbeddings embeddings,
                            RatingClient ratings, NotificationService notifications, JdbcTemplate jdbc,
                            StringRedisTemplate redis, CandidatePasses passes) {
        this.passes = passes;
        this.profiles = profiles;
        this.companies = companies;
        this.jobs = jobs;
        this.applications = applications;
        this.preferences = preferences;
        this.embeddings = embeddings;
        this.ratings = ratings;
        this.notifications = notifications;
        this.jdbc = jdbc;
        this.redis = redis;
    }

    // ---------------------------------------------------------------- danh sách

    @Transactional
    public SearchResult search(Long companyId, Filter f, Integer page, int size) {
        Company company = verified(companyId);
        Job job = f.jobId() == null ? null : ownOpenJob(companyId, f.jobId());

        List<StudentProfile> all = visible();
        Map<Long, Set<JobShift>> shifts = preferences.of(all.stream().map(StudentProfile::getUserId).toList());
        List<String> q = words(f.q()), school = words(f.school());
        JobShift shift = parseShift(f.shift());
        List<StudentProfile> found = all.stream()
                .filter(p -> matches(searchText(p), q))
                .filter(p -> blank(f.city()) || f.city().equals(p.getCity()))
                .filter(p -> matches(p.getSchool(), school))
                .filter(p -> f.studyYear() == null || f.studyYear().equals(p.getStudyYear()))
                .filter(p -> shift == null || shifts.getOrDefault(p.getUserId(), Set.of()).contains(shift))
                .filter(p -> f.hasCv() == null || f.hasCv() == (p.getCvKey() != null))
                .toList();

        Map<Long, Scored> scores = new HashMap<>();
        boolean ai = false;
        Set<Long> applied = new HashSet<>();
        if (job != null) {
            float[] jobVector = embeddings.jobVectors(List.of(job.getId())).get(job.getId());
            Map<Long, float[]> vectors = jobVector == null ? Map.of() : embeddings.studentVectors(found);
            ai = !vectors.isEmpty();
            for (StudentProfile p : found) {
                scores.put(p.getUserId(), score(job, p, jobVector, vectors.get(p.getUserId()),
                        shifts.getOrDefault(p.getUserId(), Set.of())));
            }
            applications.findByJob_IdAndStatusNotOrderByCreatedAtAsc(job.getId(), ApplicationStatus.cancelled)
                    .forEach(a -> applied.add(a.getStudent().getUserId()));
        }
        // Web ưu tiên sinh viên nhất: luôn xếp Sinh viên trước, rồi Đã tốt nghiệp, rồi Tự do; trong cùng loại mới xét điểm
        Comparator<StudentProfile> order = job != null
                ? Comparator.comparing(CandidateService::kindRank)
                        .thenComparing(Comparator.comparingInt((StudentProfile p) -> scores.get(p.getUserId()).score()).reversed())
                : Comparator.comparing(CandidateService::kindRank)
                        .thenComparing((StudentProfile p) -> p.getCvKey() == null);
        List<StudentProfile> sorted = found.stream()
                .sorted(order.thenComparing(StudentProfile::getUserId, Comparator.reverseOrder()))
                .toList();

        int from = page == null ? 0 : Math.min(Paging.index(page) * Paging.size(size), sorted.size());
        List<StudentProfile> slice = page == null ? sorted
                : sorted.subList(from, Math.min(from + Paging.size(size), sorted.size()));
        List<Long> ids = slice.stream().map(StudentProfile::getUserId).toList();
        Map<Long, RatingClient.Stat> stats = ratings.ofStudents(ids);
        Map<Long, Instant> viewed = viewedBy(company.getUserId(), ids);
        List<Card> items = slice.stream().map(p -> {
            RatingClient.Stat stat = stats.get(p.getUserId());
            Scored s = scores.get(p.getUserId());
            // Hồ sơ chưa mở: chỉ trả thông tin để chọn lọc (ngành, năm, thành phố, kỹ năng, ca, có CV),
            // giấu thông tin nhận diện (họ tên chỉ còn chữ cái đầu, trường, đánh giá). Mở hồ sơ (tính lượt xem) mới thấy đủ.
            // Giấu ngay ở đây để xem dữ liệu API cũng không lách được giới hạn lượt xem.
            boolean open = viewed.containsKey(p.getUserId());
            return new Card(p.getUserId(), open ? p.getFullName() : initials(p.getFullName()), open ? p.getSchool() : null,
                    p.getMajor(), p.getStudyYear(), p.getCity(),
                    skills(p), shiftNames(shifts.get(p.getUserId())), p.getCvKey() != null,
                    open && stat != null ? stat.average() : null, open && stat != null ? stat.count() : 0,
                    s == null ? null : s.score(), s == null ? List.of() : s.reasons(), applied.contains(p.getUserId()),
                    viewed.get(p.getUserId()), SchoolEmail.isSchool(p.getEmail()), p.getKind(), p.getGraduationYear());
        }).toList();
        return new SearchResult(items, sorted.size(), ai, viewsLeft(companyId), passes.activeUntil(companyId));
    }

    // ---------------------------------------------------------------- hồ sơ chi tiết

    /** Mở hồ sơ chi tiết: tính vào giới hạn 10 hồ sơ mỗi ngày (trừ khi đang có gói mở khóa 24 giờ), ghi lượt xem để sinh viên thấy ở mục Lượt xem hồ sơ. */
    @Transactional
    public Detail detail(Long companyId, Long studentId) {
        Company company = verified(companyId);
        StudentProfile p = visibleStudent(studentId);
        countView(companyId, studentId);
        // xmax = 0: dòng vừa được thêm (lần đầu mở), khác 0: dòng đã có và vừa được cập nhật
        Boolean first = jdbc.queryForObject("""
                insert into recruitment.candidate_views (company_id, student_id) values (?, ?)
                on conflict (company_id, student_id) do update set viewed_at = now()
                returning (xmax = 0)""", Boolean.class, companyId, studentId);
        if (Boolean.TRUE.equals(first)) {
            notifications.notify(studentId, "candidate_viewed", "Nhà tuyển dụng đã xem hồ sơ của bạn",
                    company.getCompanyName() + " đã xem hồ sơ của bạn ở mục Tìm ứng viên.", "/student/viewers");
        }

        RatingClient.Stat stat = ratings.ofStudents(List.of(studentId)).get(studentId);
        List<Invite> invites = jdbc.query("""
                select i.job_id, j.title, i.created_at from recruitment.candidate_invites i
                join recruitment.jobs j on j.id = i.job_id
                where i.company_id = ? and i.student_id = ? order by i.created_at desc""",
                (rs, n) -> new Invite(rs.getLong(1), rs.getString(2), rs.getTimestamp(3).toInstant()),
                companyId, studentId);
        List<Long> appliedJobs = applications.findByStudent_UserIdOrderByCreatedAtDesc(studentId).stream()
                .filter(a -> a.getStatus() != ApplicationStatus.cancelled
                        && a.getJob().getCompany().getUserId().equals(companyId))
                .map(a -> a.getJob().getId()).distinct().toList();
        return new Detail(p.getUserId(), p.getFullName(), p.getEmail(), p.getPhone(), p.getSchool(), p.getMajor(),
                p.getStudyYear(), p.getCity(), p.getDateOfBirth(), p.getBio(), skills(p),
                shiftNames(preferences.get(studentId).shiftSet()), p.getCvFileName(),
                stat == null ? null : stat.average(), stat == null ? 0 : stat.count(), invites, appliedJobs,
                viewsLeft(companyId), passes.activeUntil(companyId), SchoolEmail.isSchool(p.getEmail()),
                p.getKind(), p.getGraduationYear());
    }

    /** CV hiện tại của sinh viên; chỉ mở được sau khi đã mở hồ sơ chi tiết (đã tính vào giới hạn mỗi ngày). */
    @Transactional(readOnly = true)
    public StudentProfile withCv(Long companyId, Long studentId) {
        verified(companyId);
        StudentProfile p = visibleStudent(studentId);
        Integer views = jdbc.queryForObject("""
                select count(*) from recruitment.candidate_views where company_id = ? and student_id = ?""",
                Integer.class, companyId, studentId);
        if (views == null || views == 0) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Hãy mở hồ sơ của ứng viên trước khi xem CV.");
        }
        if (p.getCvKey() == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Ứng viên chưa có CV.");
        }
        return p;
    }

    // ---------------------------------------------------------------- mời ứng tuyển

    /** Mời sinh viên ứng tuyển một tin đang tuyển của mình. Sinh viên nhận thông báo và email có liên kết tới tin. */
    @Transactional
    public Detail invite(Long companyId, Long studentId, Long jobId) {
        Company company = verified(companyId);
        StudentProfile p = visibleStudent(studentId);
        if (jobId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Hãy chọn tin tuyển dụng muốn mời ứng tuyển.");
        }
        Job job = ownOpenJob(companyId, jobId);
        if (applications.countByJob_IdAndStatus(jobId, ApplicationStatus.accepted) >= job.getSlots()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Tin này đã tuyển đủ người.");
        }
        if (applications.existsByJob_IdAndStudent_UserIdAndStatusNot(jobId, studentId, ApplicationStatus.cancelled)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ứng viên đã ứng tuyển tin này.", "ALREADY_APPLIED");
        }
        Integer today = jdbc.queryForObject("""
                select count(*) from recruitment.candidate_invites where company_id = ? and created_at > now() - interval '1 day'""",
                Integer.class, companyId);
        if (today != null && today >= DAILY_INVITES) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Mỗi ngày bạn gửi được tối đa " + DAILY_INVITES + " lời mời ứng tuyển.", "INVITE_LIMIT");
        }
        int inserted = jdbc.update("""
                insert into recruitment.candidate_invites (company_id, student_id, job_id) values (?, ?, ?)
                on conflict (job_id, student_id) do nothing""", companyId, studentId, jobId);
        if (inserted == 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn đã mời ứng viên này ứng tuyển tin này rồi.", "ALREADY_INVITED");
        }
        notifications.notify(p.getUserId(), "job_invited", company.getCompanyName() + " mời bạn ứng tuyển",
                company.getCompanyName() + " đã xem hồ sơ của bạn và mời bạn ứng tuyển vào tin \"" + job.getTitle()
                        + "\". Mở tin để xem chi tiết và ứng tuyển nếu bạn quan tâm.",
                "/jobs/" + jobId);
        return detail(companyId, studentId);
    }

    // ---------------------------------------------------------------- chấm điểm

    private record Scored(int score, List<String> reasons) {
    }

    private Scored score(Job job, StudentProfile p, float[] jobVector, float[] studentVector, Set<JobShift> shifts) {
        List<String> reasons = new ArrayList<>();
        double fit;
        if (jobVector != null && studentVector != null) {
            fit = RecommendationService.semanticFit(GeminiEmbeddings.dot(studentVector, jobVector), p.getMajor() != null);
            if (fit >= 0.5) reasons.add(p.getMajor() != null ? "AI: ngành học, kỹ năng hợp với tin"
                    : "AI: kỹ năng, kinh nghiệm hợp với tin");
        } else {
            String why = RecommendationService.profileCategories(p.getMajor(), skills(p), p.getBio()).get(job.getCategory().getName());
            fit = why != null ? 1 : 0;
            if (why != null) reasons.add(why);
        }
        if (RecommendationService.matchesMajor(job, p.getMajor())) {
            fit = 1;
            reasons.add("Đúng chuyên ngành tin cần");
        }
        double city = job.getCity().equals(p.getCity()) ? 1 : 0;
        if (city == 1) reasons.add("Ở " + p.getCity());
        double shift;
        if (shifts.isEmpty()) {
            shift = 0.5;
        } else {
            List<String> common = job.getShifts().stream().filter(shifts::contains).sorted().map(SHIFT_NAMES::get).toList();
            shift = common.isEmpty() ? 0 : 1;
            if (!common.isEmpty()) reasons.add("Muốn làm ca " + String.join(", ", common));
        }
        return new Scored((int) Math.round(50 * fit + 30 * city + 20 * shift), reasons);
    }

    // ---------------------------------------------------------------- giới hạn số hồ sơ mở mỗi ngày (Redis)

    private String viewKey(Long companyId) {
        return "viecsv:candidate-views:" + companyId + ":" + LocalDate.now(VN);
    }

    private void countView(Long companyId, Long studentId) {
        // Đang có gói mở khóa 24 giờ: xem không giới hạn
        if (passes.activeUntil(companyId) != null) {
            return;
        }
        try {
            String key = viewKey(companyId);
            String member = String.valueOf(studentId);
            if (Boolean.TRUE.equals(redis.opsForSet().isMember(key, member))) {
                return;
            }
            Long opened = redis.opsForSet().size(key);
            if (opened != null && opened >= DAILY_VIEWS) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Hôm nay bạn đã xem đủ " + DAILY_VIEWS
                        + " hồ sơ. Thanh toán " + String.format("%,d", CandidatePasses.PRICE).replace(',', '.')
                        + " đ để xem không giới hạn trong 24 giờ.", "CANDIDATE_VIEW_LIMIT");
            }
            redis.opsForSet().add(key, member);
            redis.expire(key, Duration.ofDays(2));
        } catch (ApiException e) {
            throw e;
        } catch (RuntimeException e) {
            log.warn("Không dùng được Redis để đếm hồ sơ ứng viên đã mở: {}", e.getMessage());
        }
    }

    private int viewsLeft(Long companyId) {
        try {
            Long opened = redis.opsForSet().size(viewKey(companyId));
            return (int) Math.max(0, DAILY_VIEWS - (opened == null ? 0 : opened));
        } catch (RuntimeException e) {
            return DAILY_VIEWS;
        }
    }

    // ----------------------------------------------------------------

    /** Sinh viên hiện ở mục Tìm ứng viên: đã bật, tài khoản hoạt động (identity-service tính sẵn), hồ sơ đủ thông tin. */
    private List<StudentProfile> visible() {
        return profiles.findBySearchableTrue().stream().filter(p -> p.missingForApplying().isEmpty()).toList();
    }

    private StudentProfile visibleStudent(Long studentId) {
        return profiles.findById(studentId)
                .filter(p -> p.isSearchable() && p.missingForApplying().isEmpty())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND,
                        "Hồ sơ này không còn hiển thị (sinh viên đã tắt tìm kiếm hồ sơ hoặc tài khoản bị khóa)."));
    }

    private Company verified(Long companyId) {
        Company c = companies.findById(companyId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ nhà tuyển dụng."));
        if (c.getVerificationStatus() != VerificationStatus.verified) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Doanh nghiệp cần được quản trị viên xác minh trước khi tìm ứng viên.", "COMPANY_NOT_VERIFIED");
        }
        return c;
    }

    private Job ownOpenJob(Long companyId, Long jobId) {
        Job job = jobs.findById(jobId).filter(j -> j.getCompany().getUserId().equals(companyId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tin tuyển dụng."));
        if (!job.isOpen(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ chọn được tin đang tuyển và còn hạn nộp hồ sơ.");
        }
        return job;
    }

    /** Họ tên chỉ còn chữ cái đầu mỗi chữ, ví dụ "Phạm Quang Hiền" thành "P. Q. H.". */
    static String initials(String fullName) {
        if (fullName == null || fullName.isBlank()) {
            return "Ứng viên";
        }
        StringBuilder sb = new StringBuilder();
        for (String w : fullName.trim().split("\\s+")) {
            sb.append(w.substring(0, w.offsetByCodePoints(0, 1)).toUpperCase()).append(". ");
        }
        return sb.toString().trim();
    }

    private Map<Long, Instant> viewedBy(Long companyId, Collection<Long> studentIds) {
        Map<Long, Instant> result = new HashMap<>();
        if (studentIds.isEmpty()) {
            return result;
        }
        String ids = studentIds.stream().map(String::valueOf).collect(Collectors.joining(","));
        jdbc.query("select student_id, viewed_at from recruitment.candidate_views where company_id = ? and student_id in ("
                + ids + ")", rs -> {
                    result.put(rs.getLong(1), rs.getTimestamp(2).toInstant());
                }, companyId);
        return result;
    }

    private static String searchText(StudentProfile p) {
        return String.join(" ", nz(p.getFullName()), nz(p.getMajor()), nz(p.getSchool()), nz(p.getBio()),
                String.join(" ", skills(p)));
    }

    private static List<String> skills(StudentProfile p) {
        return p.getSkills().stream().map(Skill::getName).sorted().toList();
    }

    private static List<String> shiftNames(Set<JobShift> shifts) {
        return shifts == null ? List.of() : shifts.stream().sorted().map(Enum::name).toList();
    }

    private static JobShift parseShift(String s) {
        if (blank(s)) {
            return null;
        }
        try {
            return JobShift.valueOf(s);
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ca làm không hợp lệ.");
        }
    }

    /** Các từ của từ khóa, viết thường (trống thì không lọc). */
    private static List<String> words(String s) {
        return blank(s) ? List.of() : List.of(s.trim().toLowerCase(Locale.ROOT).split("[\\s,.;:/()\\-]+"));
    }

    /**
     * Mỗi từ của từ khóa phải khớp với đầu một từ trong nội dung ("pha" khớp "pha chế", "cao" không khớp "ảo").
     * Từ gõ có dấu thì so có dấu ("ảo" không khớp "áo"); gõ không dấu thì so bỏ dấu ("tieng" khớp "tiếng").
     */
    private static boolean matches(String text, List<String> query) {
        if (query.isEmpty()) {
            return true;
        }
        List<String> textWords = words(text);
        List<String> plainWords = textWords.stream().map(RecommendationService::normalize).toList();
        for (String w : query) {
            boolean plain = RecommendationService.normalize(w).equals(w);
            List<String> pool = plain ? plainWords : textWords;
            if (pool.stream().noneMatch(t -> t.startsWith(w))) {
                return false;
            }
        }
        return true;
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }

    /** Sinh viên (email trường) xếp trước, rồi đã tốt nghiệp, rồi tự do hoặc chưa chọn. */
    static int kindRank(StudentProfile p) {
        String kind = p.getKind();
        return "student".equals(kind) ? 0 : "graduate".equals(kind) ? 1 : 2;
    }
}
