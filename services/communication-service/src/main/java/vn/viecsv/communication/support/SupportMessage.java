package vn.viecsv.communication.support;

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

/**
 * Tin nhắn giữa người dùng và quản trị viên. fromAdmin cho biết phía gửi; senderId là tài khoản gửi.
 */
@Entity
@Table(name = "support_messages")
public class SupportMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "thread_id")
    private SupportThread thread;

    @Column(name = "sender_id")
    private Long senderId;

    @Column(name = "from_admin", nullable = false)
    private boolean fromAdmin;

    @Column(nullable = false)
    private String content;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected SupportMessage() {
    }

    public SupportMessage(SupportThread thread, Long senderId, boolean fromAdmin, String content, Instant createdAt) {
        this.thread = thread;
        this.senderId = senderId;
        this.fromAdmin = fromAdmin;
        this.content = content;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public SupportThread getThread() { return thread; }
    public Long getSenderId() { return senderId; }
    public boolean isFromAdmin() { return fromAdmin; }
    public String getContent() { return content; }
    public Instant getCreatedAt() { return createdAt; }
}
