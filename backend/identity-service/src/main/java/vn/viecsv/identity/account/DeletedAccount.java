package vn.viecsv.identity.account;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/** Dấu vết của một tài khoản đã xóa: SHA-256 của email và số điện thoại, để chặn đăng ký lại trong 90 ngày. */
@Entity
@Table(name = "deleted_accounts")
public class DeletedAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "email_hash", nullable = false)
    private String emailHash;

    @Column(name = "phone_hash")
    private String phoneHash;

    @Column(name = "deleted_at", nullable = false)
    private Instant deletedAt;

    protected DeletedAccount() {
    }

    public DeletedAccount(String emailHash, String phoneHash, Instant deletedAt) {
        this.emailHash = emailHash;
        this.phoneHash = phoneHash;
        this.deletedAt = deletedAt;
    }

    public Instant getDeletedAt() { return deletedAt; }
}
