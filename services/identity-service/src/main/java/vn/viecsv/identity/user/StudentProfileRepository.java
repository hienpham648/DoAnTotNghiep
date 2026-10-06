package vn.viecsv.identity.user;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, Long> {

    boolean existsByCity(String city);
}
