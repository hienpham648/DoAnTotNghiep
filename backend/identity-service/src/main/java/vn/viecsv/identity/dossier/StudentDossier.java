package vn.viecsv.identity.dossier;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Lý lịch bổ sung của sinh viên (1-1 với hồ sơ): các thông tin có trong sơ yếu lý lịch nhưng hồ sơ thường không có.
 * Chỉ chính sinh viên xem được, dùng để xuất hồ sơ giấy.
 */
@Entity
@Table(name = "student_dossiers")
public class StudentDossier {

    @Id
    @Column(name = "student_id")
    private Long studentId;

    private String gender;
    private String ethnicity;
    private String hometown;

    @Column(name = "current_address")
    private String currentAddress;

    @Column(name = "permanent_address")
    private String permanentAddress;

    @Column(name = "id_number")
    private String idNumber;

    @Column(name = "emergency_name")
    private String emergencyName;

    @Column(name = "emergency_phone")
    private String emergencyPhone;

    @Column(name = "health_exam_date")
    private LocalDate healthExamDate;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    protected StudentDossier() {
    }

    public StudentDossier(Long studentId) {
        this.studentId = studentId;
    }

    public void update(DossierDtos.Info in) {
        this.gender = blankToNull(in.gender());
        this.ethnicity = blankToNull(in.ethnicity());
        this.hometown = blankToNull(in.hometown());
        this.currentAddress = blankToNull(in.currentAddress());
        this.permanentAddress = blankToNull(in.permanentAddress());
        this.idNumber = blankToNull(in.idNumber());
        this.emergencyName = blankToNull(in.emergencyName());
        this.emergencyPhone = blankToNull(in.emergencyPhone());
        this.healthExamDate = in.healthExamDate();
        this.updatedAt = Instant.now();
    }

    public DossierDtos.Info toInfo() {
        return new DossierDtos.Info(gender, ethnicity, hometown, currentAddress, permanentAddress, idNumber,
                emergencyName, emergencyPhone, healthExamDate);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
