package vn.viecsv.review.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Bản sao tên sinh viên của review-service, để hiện tên người viết / người bị đánh giá.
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

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Student() {
    }

    public Student(Long userId, String fullName, Instant now) {
        this.userId = userId;
        this.fullName = fullName;
        this.updatedAt = now;
    }

    public void rename(String fullName, Instant now) {
        this.fullName = fullName;
        this.updatedAt = now;
    }

    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
}
