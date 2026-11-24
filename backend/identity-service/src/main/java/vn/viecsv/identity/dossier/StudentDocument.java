package vn.viecsv.identity.dossier;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * Một giấy tờ sinh viên tải lên: văn bằng (nhiều), CCCD mặt trước, mặt sau, giấy khám sức khỏe (mỗi loại một).
 * File nằm trong kho file (S3 riêng tư), bảng này chỉ giữ khóa file.
 */
@Entity
@Table(name = "student_documents")
public class StudentDocument {

    public static final String DEGREE = "degree";
    public static final String ID_FRONT = "id_front";
    public static final String ID_BACK = "id_back";
    public static final String HEALTH = "health";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false, updatable = false)
    private Long studentId;

    @Column(nullable = false, updatable = false)
    private String kind;

    private String title;
    private String issuer;

    @Column(name = "issued_year")
    private Short issuedYear;

    @Column(name = "file_key", nullable = false)
    private String fileKey;

    @Column(name = "file_name", nullable = false)
    private String fileName;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private int sizeBytes;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected StudentDocument() {
    }

    public StudentDocument(Long studentId, String kind, String title, String issuer, Integer issuedYear,
                           String fileKey, String fileName, String contentType, int sizeBytes) {
        this.studentId = studentId;
        this.kind = kind;
        this.title = title;
        this.issuer = issuer;
        this.issuedYear = issuedYear == null ? null : issuedYear.shortValue();
        this.fileKey = fileKey;
        this.fileName = fileName;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
    }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public String getKind() { return kind; }
    public String getTitle() { return title; }
    public String getIssuer() { return issuer; }
    public Integer getIssuedYear() { return issuedYear == null ? null : issuedYear.intValue(); }
    public String getFileKey() { return fileKey; }
    public String getFileName() { return fileName; }
    public String getContentType() { return contentType; }
    public int getSizeBytes() { return sizeBytes; }
    public Instant getCreatedAt() { return createdAt; }
}
