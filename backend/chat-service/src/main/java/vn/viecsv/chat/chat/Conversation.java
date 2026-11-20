package vn.viecsv.chat.chat;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import vn.viecsv.chat.user.Company;
import vn.viecsv.chat.user.StudentProfile;

/**
 * Cuộc trò chuyện giữa một sinh viên và một nhà tuyển dụng (mỗi cặp một cuộc).
 */
@Entity
@Table(name = "conversations")
public class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id")
    private StudentProfile student;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id")
    private Company company;

    /** Lý do mở cuộc trò chuyện, ví dụ "Ứng tuyển: Nhân viên phục vụ" */
    @Column(nullable = false)
    private String topic;

    /** Id tin nhắn cuối mỗi bên đã đọc; tin có id lớn hơn là chưa đọc */
    @Column(name = "student_last_read_id", nullable = false)
    private long studentLastReadId;

    @Column(name = "company_last_read_id", nullable = false)
    private long companyLastReadId;

    @Column(name = "last_message_at")
    private Instant lastMessageAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Conversation() {
    }

    public Conversation(StudentProfile student, Company company, String topic, Instant createdAt) {
        this.student = student;
        this.company = company;
        this.topic = topic.length() > 255 ? topic.substring(0, 255) : topic;
        this.createdAt = createdAt;
    }

    public boolean isStudent(Long userId) {
        return student.getUserId().equals(userId);
    }

    public boolean isCompany(Long userId) {
        return company.getUserId().equals(userId);
    }

    /**
     * Đánh dấu đã đọc đến tin {@code messageId} cho người {@code userId} (không lùi lại).
     * Trả về true nếu mốc đã đọc thực sự tiến lên (để biết có cần báo số tin chưa đọc đã đổi không).
     */
    public boolean markRead(Long userId, long messageId) {
        boolean student = isStudent(userId);
        long before = student ? studentLastReadId : companyLastReadId;
        if (messageId <= before) {
            return false;
        }
        if (student) {
            studentLastReadId = messageId;
        } else {
            companyLastReadId = messageId;
        }
        return true;
    }

    public void touch(Instant at) {
        lastMessageAt = at;
    }

    public Long getId() { return id; }
    public StudentProfile getStudent() { return student; }
    public Company getCompany() { return company; }
    public String getTopic() { return topic; }
    public long getStudentLastReadId() { return studentLastReadId; }
    public long getCompanyLastReadId() { return companyLastReadId; }
    public Instant getLastMessageAt() { return lastMessageAt; }
    public Instant getCreatedAt() { return createdAt; }
}
