package vn.viecsv.communication.notification;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Lựa chọn của một người dùng: có nhận email khi có thông báo quan trọng hay không.
 * Chưa có dòng nào cho một người thì coi là có nhận.
 */
@Entity
@Table(name = "email_settings")
public class EmailSetting {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected EmailSetting() {
    }

    public EmailSetting(Long userId, boolean enabled, Instant now) {
        this.userId = userId;
        this.enabled = enabled;
        this.updatedAt = now;
    }

    public void set(boolean enabled, Instant now) {
        this.enabled = enabled;
        this.updatedAt = now;
    }

    public boolean isEnabled() { return enabled; }
}
