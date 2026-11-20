package vn.viecsv.chat.support;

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
import vn.viecsv.chat.user.User;

/**
 * Cuộc trò chuyện giữa một người dùng (sinh viên / nhà tuyển dụng) và quản trị viên.
 * Hộp thư chung: quản trị viên nào trả lời cũng được, nên chỉ có một mốc "đã đọc" cho phía quản trị.
 */
@Entity
@Table(name = "support_threads")
public class SupportThread {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "user_last_read_id", nullable = false)
    private long userLastReadId;

    @Column(name = "admin_last_read_id", nullable = false)
    private long adminLastReadId;

    @Column(name = "last_message_at")
    private Instant lastMessageAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected SupportThread() {
    }

    public SupportThread(User user, Instant createdAt) {
        this.user = user;
        this.createdAt = createdAt;
    }

    /**
     * Đánh dấu đã đọc đến tin {@code messageId}, cho phía quản trị hoặc phía người dùng (không lùi lại).
     * Trả về true nếu mốc đã đọc thực sự tiến lên.
     */
    public boolean markRead(boolean admin, long messageId) {
        long before = admin ? adminLastReadId : userLastReadId;
        if (messageId <= before) {
            return false;
        }
        if (admin) {
            adminLastReadId = messageId;
        } else {
            userLastReadId = messageId;
        }
        return true;
    }

    public void touch(Instant at) {
        lastMessageAt = at;
    }

    public Long getId() { return id; }
    public User getUser() { return user; }
    public long getUserLastReadId() { return userLastReadId; }
    public long getAdminLastReadId() { return adminLastReadId; }
    public Instant getLastMessageAt() { return lastMessageAt; }
    public Instant getCreatedAt() { return createdAt; }
}
