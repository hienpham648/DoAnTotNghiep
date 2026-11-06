package vn.viecsv.recruitment.job;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;

/**
 * Việc làm sinh viên đã lưu.
 */
@Entity
@Table(name = "saved_jobs")
public class SavedJob {

    @Embeddable
    public record Key(@Column(name = "student_id") Long studentId, @Column(name = "job_id") Long jobId)
            implements Serializable {
    }

    @EmbeddedId
    private Key id;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected SavedJob() {
    }

    public SavedJob(Long studentId, Long jobId, Instant createdAt) {
        this.id = new Key(studentId, jobId);
        this.createdAt = createdAt;
    }

    public Key getId() { return id; }
    public Instant getCreatedAt() { return createdAt; }
}
