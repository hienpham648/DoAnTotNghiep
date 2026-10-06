package vn.viecsv.recruitment.user;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {

    long countByCity(String city);
}
