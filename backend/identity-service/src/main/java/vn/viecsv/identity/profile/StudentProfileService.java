package vn.viecsv.identity.profile;

import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.viecsv.common.ApiException;
import vn.viecsv.identity.events.IdentityEvents;
import vn.viecsv.identity.events.Notifications;
import vn.viecsv.identity.profile.ProfileDtos.ProfileResponse;
import vn.viecsv.identity.profile.ProfileDtos.ProfileUpdateRequest;
import vn.viecsv.identity.profile.ProfileDtos.Slot;
import vn.viecsv.identity.user.Availability;
import vn.viecsv.identity.user.Cities;
import vn.viecsv.identity.user.Skill;
import vn.viecsv.identity.user.SkillRepository;
import vn.viecsv.identity.user.StudentProfile;
import vn.viecsv.identity.user.StudentProfileRepository;
import vn.viecsv.identity.user.User;
import vn.viecsv.identity.user.UserRepository;
import vn.viecsv.identity.user.WorkShift;

/**
 * Hồ sơ sinh viên (UC11). studentId luôn lấy từ access token, không lấy từ dữ liệu người dùng gửi lên.
 * Mỗi lần hồ sơ thay đổi thì phát sự kiện để các dịch vụ khác cập nhật bản sao.
 */
@Service
public class StudentProfileService {

    private final StudentProfileRepository profiles;
    private final UserRepository users;
    private final SkillRepository skills;
    private final Cities cities;
    private final IdentityEvents events;
    private final Notifications notifications;

    public StudentProfileService(StudentProfileRepository profiles, UserRepository users, SkillRepository skills,
                                 Cities cities, IdentityEvents events, Notifications notifications) {
        this.notifications = notifications;
        this.profiles = profiles;
        this.users = users;
        this.skills = skills;
        this.cities = cities;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public ProfileResponse profile(Long studentId) {
        return toResponse(profile0(studentId));
    }

    @Transactional
    public ProfileResponse updateProfile(Long studentId, ProfileUpdateRequest req) {
        StudentProfile p = profile0(studentId);
        // Ngành học và năm học chỉ có với tài khoản đăng ký bằng email trường (.edu.vn), tài khoản khác thì bỏ trống
        boolean school = vn.viecsv.common.SchoolEmail.isSchool(user(studentId).getEmail());
        boolean wasComplete = p.missingForApplying(school).isEmpty();
        // Sinh viên (email trường): trường, ngành, năm học. Đã tốt nghiệp: trường và năm tốt nghiệp tùy chọn.
        // Tự do: không có trường và năm. Loại tài khoản chỉ có ở email không phải email trường.
        String kind = school ? null : blankToNull(req.profileKind());
        boolean free = !school && !"graduate".equals(kind);
        p.updateInfo(req.fullName().trim(), blankToNull(req.phone()), req.dateOfBirth(),
                free ? null : blankToNull(req.school()),
                school || !free ? blankToNull(req.major()) : null, school ? req.studyYear() : null,
                cities.optional(req.city()), blankToNull(req.bio()));
        p.setKind(kind, "graduate".equals(kind) ? req.graduationYear() : null);
        // Kỹ năng: dùng lại kỹ năng đã có trong danh mục (không phân biệt hoa thường), chưa có thì thêm mới
        Set<Skill> newSkills = new LinkedHashSet<>();
        if (req.skills() != null) {
            for (String raw : req.skills()) {
                String name = raw.trim();
                newSkills.add(skills.findByNameIgnoreCase(name).orElseGet(() -> skills.save(new Skill(name))));
            }
        }
        p.getSkills().clear();
        p.getSkills().addAll(newSkills);
        p.getAvailability().clear();
        if (req.availability() != null) {
            req.availability().forEach(s -> p.getAvailability().add(new Availability(s.day(), WorkShift.valueOf(s.shift()))));
        }
        events.accountChanged(user(studentId));
        // Hồ sơ vừa đủ thông tin: báo cho sinh viên biết nhà tuyển dụng đã tìm thấy hồ sơ (và cách tắt)
        if (!wasComplete && p.missingForApplying(school).isEmpty() && p.isSearchable()) {
            notifications.notify("ProfileDiscoverable", studentId, "profile_discoverable",
                    "Nhà tuyển dụng đã có thể tìm thấy hồ sơ của bạn",
                    "Hồ sơ của bạn đã đủ thông tin nên hiện ở mục Tìm ứng viên của các nhà tuyển dụng đã xác minh: họ xem được "
                            + "hồ sơ, CV, số điện thoại, email và có thể mời bạn ứng tuyển. Không muốn thì tắt ô \"Cho phép nhà "
                            + "tuyển dụng tìm thấy hồ sơ\" ở trang Hồ sơ.",
                    "/student/profile");
        }
        return toResponse(p);
    }

    /** Bật / tắt cho nhà tuyển dụng tìm thấy hồ sơ ở mục Tìm ứng viên. */
    @Transactional
    public ProfileResponse setSearchable(Long studentId, boolean searchable) {
        StudentProfile p = profile0(studentId);
        if (p.isSearchable() != searchable) {
            p.setSearchable(searchable);
            events.accountChanged(user(studentId));
        }
        return toResponse(p);
    }

    private StudentProfile profile0(Long studentId) {
        return profiles.findById(studentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ sinh viên."));
    }

    private User user(Long id) {
        return users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));
    }

    private ProfileResponse toResponse(StudentProfile p) {
        String email = users.findById(p.getUserId()).map(u -> u.getEmail()).orElse(null);
        List<String> skillNames = p.getSkills().stream().map(Skill::getName).toList();
        List<Slot> slots = p.getAvailability().stream()
                .sorted(Comparator.comparingInt(Availability::getDayOfWeek).thenComparing(Availability::getShift))
                .map(a -> new Slot(a.getDayOfWeek(), a.getShift().name()))
                .toList();
        return new ProfileResponse(p.getFullName(), email, p.getPhone(), p.getDateOfBirth(), p.getSchool(),
                p.getMajor(), p.getStudyYear(), p.getCity(), p.getBio(), skillNames, slots, p.getCvFileName(),
                p.getCvUploadedAt(), p.isSearchable(), vn.viecsv.common.SchoolEmail.isSchool(email),
                kindOf(email, p.getProfileKind()), p.getGraduationYear());
    }

    /** student (email trường), graduate, free; null khi tài khoản email thường chưa chọn. */
    static String kindOf(String email, String kind) {
        return vn.viecsv.common.SchoolEmail.isSchool(email) ? "student" : kind;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
