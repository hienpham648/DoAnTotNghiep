package vn.viecsv.communication.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Bản sao hồ sơ sinh viên, chỉ gồm các cột cần để hiện tên người trò chuyện (tên, trường, ngành).
 * Bản gốc do identity-service quản lý; bảng này chỉ được cập nhật khi nhận sự kiện identity.student.
 */
@Entity
@Table(name = "student_profiles")
public class StudentProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    private String school;

    private String major;

    protected StudentProfile() {
    }

    public StudentProfile(Long userId, String fullName) {
        this.userId = userId;
        this.fullName = fullName;
    }

    public void sync(String fullName, String school, String major) {
        this.fullName = fullName;
        this.school = school;
        this.major = major;
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getSchool() { return school; }
    public String getMajor() { return major; }
}
