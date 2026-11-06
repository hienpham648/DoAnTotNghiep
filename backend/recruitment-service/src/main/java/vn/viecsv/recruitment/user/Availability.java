package vn.viecsv.recruitment.user;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.util.Objects;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Một ca rảnh trong tuần của sinh viên (một dòng trong bảng student_availabilities).
 */
@Embeddable
public class Availability {

    /** 1 = Thứ Hai ... 7 = Chủ nhật */
    @Column(name = "day_of_week", nullable = false)
    private short dayOfWeek;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(nullable = false)
    private WorkShift shift;

    protected Availability() {
    }

    public Availability(int dayOfWeek, WorkShift shift) {
        this.dayOfWeek = (short) dayOfWeek;
        this.shift = shift;
    }

    public int getDayOfWeek() { return dayOfWeek; }
    public WorkShift getShift() { return shift; }

    @Override
    public boolean equals(Object o) {
        return o instanceof Availability a && a.dayOfWeek == dayOfWeek && a.shift == shift;
    }

    @Override
    public int hashCode() {
        return Objects.hash(dayOfWeek, shift);
    }
}
