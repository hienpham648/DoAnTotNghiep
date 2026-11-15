package vn.viecsv.identity.user;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Hồ sơ sinh viên (1-1 với users).
 */
@Entity
@Table(name = "student_profiles")
public class StudentProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    // Luôn là student; database dùng cột này trong khóa ngoại (user_id, role) để chặn gắn sai vai trò
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false, updatable = false)
    private UserRole role = UserRole.student;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    private String phone;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    private String school;

    private String major;

    /** Thành phố đang ở, dùng để gợi ý việc làm */
    private String city;

    @Column(name = "study_year")
    private Short studyYear;

    /** graduate (đã tốt nghiệp) hoặc free (tự do); null với tài khoản email trường (sinh viên) hoặc chưa chọn */
    @Column(name = "profile_kind")
    private String profileKind;

    @Column(name = "graduation_year")
    private Short graduationYear;

    private String bio;

    @Column(name = "cv_url")
    private String cvUrl;

    @Column(name = "cv_file_name")
    private String cvFileName;

    @Column(name = "cv_uploaded_at")
    private Instant cvUploadedAt;

    /** Cho phép nhà tuyển dụng tìm thấy hồ sơ ở mục Tìm ứng viên (mặc định bật) */
    @Column(nullable = false)
    private boolean searchable = true;

    @ManyToMany
    @JoinTable(name = "student_skills",
            joinColumns = @JoinColumn(name = "student_id"),
            inverseJoinColumns = @JoinColumn(name = "skill_id"))
    @BatchSize(size = 50)
    private Set<Skill> skills = new LinkedHashSet<>();

    @ElementCollection
    @CollectionTable(name = "student_availabilities", joinColumns = @JoinColumn(name = "student_id"))
    @BatchSize(size = 50)
    private Set<Availability> availability = new LinkedHashSet<>();

    protected StudentProfile() {
    }

    public StudentProfile(Long userId, String fullName, String phone) {
        this.userId = userId;
        this.fullName = fullName;
        this.phone = phone;
    }

    /**
     * Thông tin còn thiếu để ứng tuyển / đăng tin tìm việc (rỗng = hồ sơ đã đủ).
     * Nhà tuyển dụng cần các thông tin này để liên hệ và xét hồ sơ. Web kiểm tra giống hệt (lib/profile.ts).
     * Ngành học và năm học chỉ bắt buộc với tài khoản sinh viên đăng ký bằng email trường (.edu.vn).
     */
    public List<String> missingForApplying(boolean schoolStudent) {
        List<String> missing = new ArrayList<>();
        if (isBlank(phone)) missing.add("số điện thoại");
        if (schoolStudent) {
            if (isBlank(school)) missing.add("trường");
            if (isBlank(major)) missing.add("ngành học");
            if (studyYear == null) missing.add("năm học");
        } else if (profileKind == null) {
            missing.add("loại tài khoản (đã tốt nghiệp hoặc tự do)");
        } else if ("graduate".equals(profileKind)) {
            if (isBlank(school)) missing.add("trường");
            if (isBlank(major)) missing.add("ngành học");
            if (graduationYear == null) missing.add("năm tốt nghiệp");
        }
        if (dateOfBirth == null) missing.add("ngày sinh");
        if (isBlank(city)) missing.add("thành phố đang ở");
        if (isBlank(bio)) missing.add("giới thiệu bản thân");
        if (skills.isEmpty()) missing.add("kỹ năng");
        return missing;
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getPhone() { return phone; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getSchool() { return school; }
    public String getMajor() { return major; }
    public String getCity() { return city; }
    public Integer getStudyYear() { return studyYear == null ? null : studyYear.intValue(); }
    public String getProfileKind() { return profileKind; }
    public Integer getGraduationYear() { return graduationYear == null ? null : graduationYear.intValue(); }

    public void setKind(String profileKind, Integer graduationYear) {
        this.profileKind = profileKind;
        this.graduationYear = graduationYear == null ? null : graduationYear.shortValue();
    }
    public String getBio() { return bio; }
    /** Khóa file CV trong kho lưu trữ (cột cv_url) */
    public String getCvKey() { return cvUrl; }
    public String getCvFileName() { return cvFileName; }
    public Instant getCvUploadedAt() { return cvUploadedAt; }

    public void setCv(String key, String fileName, Instant uploadedAt) {
        this.cvUrl = key;
        this.cvFileName = fileName;
        this.cvUploadedAt = uploadedAt;
    }

    public void clearCv() {
        setCv(null, null, null);
    }

    public boolean isSearchable() { return searchable; }
    public void setSearchable(boolean searchable) { this.searchable = searchable; }

    /** Xóa tài khoản: bỏ mọi thông tin cá nhân, tên thành "Người dùng đã xóa". File CV do người gọi xóa. */
    public void anonymize() {
        this.fullName = "Người dùng đã xóa";
        this.phone = null;
        this.dateOfBirth = null;
        this.school = null;
        this.major = null;
        this.studyYear = null;
        this.city = null;
        this.bio = null;
        this.profileKind = null;
        this.graduationYear = null;
        this.searchable = false;
        this.skills.clear();
        this.availability.clear();
        clearCv();
    }

    public Set<Skill> getSkills() { return skills; }
    public Set<Availability> getAvailability() { return availability; }

    public void setFullName(String fullName) { this.fullName = fullName; }
    public void setPhone(String phone) { this.phone = phone; }

    public void updateInfo(String fullName, String phone, LocalDate dateOfBirth, String school, String major,
                           Integer studyYear, String city, String bio) {
        this.city = city;
        this.fullName = fullName;
        this.phone = phone;
        this.dateOfBirth = dateOfBirth;
        this.school = school;
        this.major = major;
        this.studyYear = studyYear == null ? null : studyYear.shortValue();
        this.bio = bio;
    }
}
