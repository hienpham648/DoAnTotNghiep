package vn.viecsv.moderation.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Bản sao tên, email sinh viên của moderation-service (hiện người báo xấu cho quản trị viên).
 * Bản gốc do identity-service quản lý; bảng này chỉ được cập nhật khi nhận sự kiện identity.student.
 */
@Entity
@Table(name = "students")
public class Student {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    private String email;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Student() {
    }

    public Student(Long userId, String fullName, String email, Instant now) {
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.updatedAt = now;
    }

    public void sync(String fullName, String email, Instant now) {
        this.fullName = fullName;
        this.email = email;
        this.updatedAt = now;
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
}
